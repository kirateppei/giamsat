"""Cửa sổ chính: lưới camera, danh sách camera, nhật ký sự kiện."""
from __future__ import annotations

import logging
import math
import time
from datetime import datetime
from pathlib import Path

from PySide6.QtCore import QSize, Qt, QTimer, QUrl
from PySide6.QtGui import QAction, QDesktopServices, QKeySequence
from PySide6.QtWidgets import (
    QComboBox, QDockWidget, QGridLayout, QLabel, QListWidget, QListWidgetItem, QMainWindow,
    QMenu, QMessageBox, QToolBar, QWidget,
)

from . import __version__
from .config import Camera, Store, safe_name
from .dialogs import CameraDialog, SettingsDialog
from .recorder import Recorder, cleanup_old_recordings, find_ffmpeg
from .widgets import CameraTile, wait_all_workers

log = logging.getLogger(__name__)

STYLE = """
QMainWindow, QWidget#grid { background: #1b1c1f; }
QFrame#tile { background: #0c0c0e; border: 1px solid #2c2d31; }
QWidget#tilebar { background: #222327; }
QLabel#tilename { color: #e8e8e8; font-weight: 600; }
QLabel#rec { color: white; background: #d22; border-radius: 3px; padding: 0 4px; font-weight: 700; }
QWidget#tilebar QToolButton { color: #ddd; font-size: 14px; padding: 2px 5px; }
QWidget#tilebar QToolButton:hover { background: #3a3b40; }
QToolBar { background: #26272b; border: none; padding: 3px; spacing: 4px; }
QToolBar QToolButton { padding: 4px 8px; }
QListWidget { background: #202124; border: none; }
QListWidget::item { padding: 4px; }
QDockWidget::title { background: #26272b; padding: 5px; }
QLabel#empty { color: #aaa; font-size: 15px; }
"""

GRID_CHOICES = [1, 4, 6, 9, 16]
MOTION_LOG_COOLDOWN = 15  # giây


def _grid_shape(n: int) -> tuple[int, int]:
    if n == 6:
        return 2, 3
    c = math.ceil(math.sqrt(n))
    return math.ceil(n / c), c


class MainWindow(QMainWindow):
    def __init__(self, store: Store):
        super().__init__()
        self.store = store
        self.ffmpeg = find_ffmpeg()
        self.recorders: dict[str, Recorder] = {}
        self.want_record: set[str] = set()
        self.tiles: dict[str, CameraTile] = {}
        self.single_id: str | None = None
        self.page = 0
        self._last_motion_log: dict[str, float] = {}

        self.setWindowTitle(f"Giám sát Tapo {__version__}")
        self.resize(1280, 800)
        self.setStyleSheet(STYLE)

        self._build_toolbar()
        self._build_docks()

        self.grid_host = QWidget()
        self.grid_host.setObjectName("grid")
        self.grid = QGridLayout(self.grid_host)
        self.grid.setContentsMargins(4, 4, 4, 4)
        self.grid.setSpacing(4)
        self.setCentralWidget(self.grid_host)

        self.watchdog = QTimer(self)
        self.watchdog.timeout.connect(self._check_recorders)
        self.watchdog.start(10_000)
        self.cleanup_timer = QTimer(self)
        self.cleanup_timer.timeout.connect(self._cleanup)
        self.cleanup_timer.start(3600_000)
        QTimer.singleShot(5000, self._cleanup)

        self.refresh_camera_list()
        self.rebuild_grid()
        for cam in self.store.cameras:
            if cam.record_always:
                self.start_recording(cam.id, quiet=True)
        self.log_event("Khởi động phần mềm.")
        if not self.ffmpeg:
            self.log_event("⚠ Không tìm thấy ffmpeg – chức năng ghi hình sẽ không hoạt động.")

    # ================= giao diện =================
    def _build_toolbar(self) -> None:
        tb = QToolBar("Công cụ")
        tb.setMovable(False)
        tb.setIconSize(QSize(16, 16))
        tb.setToolButtonStyle(Qt.ToolButtonStyle.ToolButtonTextOnly)
        self.addToolBar(tb)

        a_add = QAction("＋ Thêm camera", self)
        a_add.setShortcut(QKeySequence("Ctrl+N"))
        a_add.triggered.connect(self.add_camera)
        tb.addAction(a_add)
        tb.addSeparator()

        tb.addWidget(QLabel(" Bố cục: "))
        self.grid_combo = QComboBox()
        for n in GRID_CHOICES:
            self.grid_combo.addItem(f"{n} ô", n)
        idx = self.grid_combo.findData(self.store.settings.grid)
        self.grid_combo.setCurrentIndex(idx if idx >= 0 else 1)
        self.grid_combo.currentIndexChanged.connect(self._grid_changed)
        tb.addWidget(self.grid_combo)

        self.a_prev = QAction("◀", self)
        self.a_prev.setToolTip("Trang trước (PgUp)")
        self.a_prev.setShortcut(QKeySequence(Qt.Key.Key_PageUp))
        self.a_prev.triggered.connect(lambda: self.go_page(-1))
        self.a_next = QAction("▶", self)
        self.a_next.setToolTip("Trang sau (PgDown)")
        self.a_next.setShortcut(QKeySequence(Qt.Key.Key_PageDown))
        self.a_next.triggered.connect(lambda: self.go_page(1))
        self.page_label = QLabel()
        tb.addAction(self.a_prev)
        tb.addWidget(self.page_label)
        tb.addAction(self.a_next)
        tb.addSeparator()

        a_rec_all = QAction("⏺ Ghi tất cả", self)
        a_rec_all.triggered.connect(self.record_all)
        a_stop_all = QAction("⏹ Dừng ghi tất cả", self)
        a_stop_all.triggered.connect(self.stop_all_recording)
        tb.addAction(a_rec_all)
        tb.addAction(a_stop_all)
        tb.addSeparator()

        a_rec_dir = QAction("📁 Bản ghi", self)
        a_rec_dir.triggered.connect(lambda: self._open_dir(self.store.settings.record_dir))
        a_snap_dir = QAction("🖼 Ảnh chụp", self)
        a_snap_dir.triggered.connect(lambda: self._open_dir(self.store.settings.snapshot_dir))
        tb.addAction(a_rec_dir)
        tb.addAction(a_snap_dir)
        tb.addSeparator()

        a_settings = QAction("⚙ Cài đặt", self)
        a_settings.triggered.connect(self.open_settings)
        tb.addAction(a_settings)
        a_full = QAction("⛶ Toàn màn hình", self)
        a_full.setShortcut(QKeySequence(Qt.Key.Key_F11))
        a_full.triggered.connect(self.toggle_fullscreen)
        tb.addAction(a_full)
        self.addAction(a_full)

        a_esc = QAction(self)
        a_esc.setShortcut(QKeySequence(Qt.Key.Key_Escape))
        a_esc.triggered.connect(self._escape)
        self.addAction(a_esc)

    def _build_docks(self) -> None:
        self.cam_list = QListWidget()
        self.cam_list.setContextMenuPolicy(Qt.ContextMenuPolicy.CustomContextMenu)
        self.cam_list.customContextMenuRequested.connect(self._cam_menu)
        self.cam_list.itemDoubleClicked.connect(lambda it: self.show_single(it.data(Qt.ItemDataRole.UserRole)))
        d1 = QDockWidget("Camera", self)
        d1.setObjectName("dock_cams")
        d1.setWidget(self.cam_list)
        d1.setFeatures(QDockWidget.DockWidgetFeature.DockWidgetMovable | QDockWidget.DockWidgetFeature.DockWidgetClosable)
        self.addDockWidget(Qt.DockWidgetArea.LeftDockWidgetArea, d1)

        self.events = QListWidget()
        d2 = QDockWidget("Nhật ký sự kiện", self)
        d2.setObjectName("dock_events")
        d2.setWidget(self.events)
        d2.setFeatures(QDockWidget.DockWidgetFeature.DockWidgetMovable | QDockWidget.DockWidgetFeature.DockWidgetClosable)
        self.addDockWidget(Qt.DockWidgetArea.LeftDockWidgetArea, d2)
        self.docks = [d1, d2]

    def refresh_camera_list(self) -> None:
        self.cam_list.clear()
        for cam in self.store.cameras:
            rec = "  ⏺" if cam.id in self.want_record else ""
            it = QListWidgetItem(f"{cam.name}{rec}\n   {cam.host}")
            it.setData(Qt.ItemDataRole.UserRole, cam.id)
            self.cam_list.addItem(it)

    def _cam_menu(self, pos) -> None:
        it = self.cam_list.itemAt(pos)
        m = QMenu(self)
        if it is None:
            m.addAction("Thêm camera", self.add_camera)
        else:
            cid = it.data(Qt.ItemDataRole.UserRole)
            m.addAction("Xem riêng", lambda: self.show_single(cid))
            m.addAction("Chụp ảnh", lambda: self.snapshot(cid))
            m.addAction("Dừng ghi" if cid in self.want_record else "Ghi hình", lambda: self.toggle_record(cid))
            m.addSeparator()
            m.addAction("Lên trên", lambda: self._move(cid, -1))
            m.addAction("Xuống dưới", lambda: self._move(cid, 1))
            m.addSeparator()
            m.addAction("Sửa…", lambda: self.edit_camera(cid))
            m.addAction("Xoá", lambda: self.remove_camera(cid))
        m.exec(self.cam_list.mapToGlobal(pos))

    # ================= lưới =================
    def _page_count(self) -> int:
        n = self.store.settings.grid
        return max(1, math.ceil(len(self.store.cameras) / n))

    def rebuild_grid(self) -> None:
        while self.grid.count():
            w = self.grid.takeAt(0).widget()
            if isinstance(w, CameraTile):
                w.stop_stream()
            if w is not None:
                w.deleteLater()
        self.tiles.clear()
        for i in range(6):
            self.grid.setRowStretch(i, 0)
            self.grid.setColumnStretch(i, 0)

        s = self.store.settings
        cams = self.store.cameras
        if self.single_id and self.store.get(self.single_id) is None:
            self.single_id = None

        if not cams:
            lbl = QLabel("Chưa có camera nào.\nBấm “＋ Thêm camera” (Ctrl+N) để bắt đầu.")
            lbl.setObjectName("empty")
            lbl.setAlignment(Qt.AlignmentFlag.AlignCenter)
            self.grid.addWidget(lbl, 0, 0)
            self._update_page_label()
            return

        if self.single_id:
            shown: list[Camera | None] = [self.store.get(self.single_id)]
            rows, cols = 1, 1
        else:
            self.page = min(self.page, self._page_count() - 1)
            n = s.grid
            shown = list(cams[self.page * n:(self.page + 1) * n])
            rows, cols = _grid_shape(n)
            if len(cams) < n:  # ít camera: thu gọn lưới cho hình to hơn
                k = len(shown)
                rows, cols = (1, 2) if k == 2 else _grid_shape(k)
            shown += [None] * (rows * cols - len(shown))

        # Xem 1 camera thì dùng luồng HD (stream1), xem lưới thì dùng luồng SD (stream2) cho nhẹ
        main_stream = len([c for c in shown if c]) == 1
        for i, cam in enumerate(shown):
            tile = CameraTile(cam)
            self.grid.addWidget(tile, i // cols, i % cols)
            if cam is None:
                continue
            tile.snapshot_clicked.connect(self.snapshot)
            tile.record_clicked.connect(self.toggle_record)
            tile.expand_clicked.connect(self._toggle_single)
            tile.motion_detected.connect(self._on_motion)
            tile.set_expanded(self.single_id == cam.id)
            tile.set_recording(cam.id in self.want_record)
            tile.start_stream(self.store.url(cam, main_stream), cam.motion_detect, s.motion_sensitivity)
            self.tiles[cam.id] = tile
        for r in range(rows):
            self.grid.setRowStretch(r, 1)
        for c in range(cols):
            self.grid.setColumnStretch(c, 1)
        self._update_page_label()

    def _update_page_label(self) -> None:
        if self.single_id:
            self.page_label.setText("  Xem riêng  ")
            self.a_prev.setEnabled(False)
            self.a_next.setEnabled(False)
            return
        pc = self._page_count()
        self.page_label.setText(f"  Trang {self.page + 1}/{pc}  ")
        self.a_prev.setEnabled(self.page > 0)
        self.a_next.setEnabled(self.page < pc - 1)

    def go_page(self, d: int) -> None:
        if self.single_id:
            return
        p = max(0, min(self._page_count() - 1, self.page + d))
        if p != self.page:
            self.page = p
            self.rebuild_grid()

    def _grid_changed(self) -> None:
        self.store.settings.grid = self.grid_combo.currentData()
        self.store.save()
        self.page = 0
        self.single_id = None
        self.rebuild_grid()

    def show_single(self, cam_id: str) -> None:
        self.single_id = cam_id
        self.rebuild_grid()

    def _toggle_single(self, cam_id: str) -> None:
        if self.single_id == cam_id:
            self.single_id = None
        else:
            self.single_id = cam_id
        self.rebuild_grid()

    def _escape(self) -> None:
        if self.isFullScreen():
            self.toggle_fullscreen()
        elif self.single_id:
            self._toggle_single(self.single_id)

    def toggle_fullscreen(self) -> None:
        if self.isFullScreen():
            self.showNormal()
            for d in self.docks:
                d.show()
        else:
            for d in self.docks:
                d.hide()
            self.showFullScreen()

    # ================= camera =================
    def add_camera(self) -> None:
        dlg = CameraDialog(self)
        if dlg.exec():
            cam = dlg.camera()
            self.store.add_camera(cam, dlg.password() or "")
            self.log_event(f"Đã thêm camera “{cam.name}”.")
            self.refresh_camera_list()
            self.page = self._page_count() - 1
            self.rebuild_grid()
            if cam.record_always:
                self.start_recording(cam.id)

    def edit_camera(self, cam_id: str) -> None:
        cam = self.store.get(cam_id)
        if not cam:
            return
        old_pw = self.store.get_password(cam_id)
        dlg = CameraDialog(self, cam, has_password=bool(old_pw))
        dlg.set_existing_password(old_pw)
        if dlg.exec():
            new = dlg.camera()
            self.store.update_camera(new, dlg.password())
            was_rec = cam_id in self.want_record
            if was_rec:
                self.stop_recording(cam_id, quiet=True)
            if was_rec or new.record_always:
                self.start_recording(cam_id, quiet=True)
            self.refresh_camera_list()
            self.rebuild_grid()

    def remove_camera(self, cam_id: str) -> None:
        cam = self.store.get(cam_id)
        if not cam:
            return
        r = QMessageBox.question(self, "Xoá camera", f"Xoá camera “{cam.name}”?\n(Các bản ghi đã lưu vẫn được giữ lại.)")
        if r != QMessageBox.StandardButton.Yes:
            return
        self.stop_recording(cam_id, quiet=True)
        self.store.remove_camera(cam_id)
        self.log_event(f"Đã xoá camera “{cam.name}”.")
        self.refresh_camera_list()
        self.rebuild_grid()

    def _move(self, cam_id: str, d: int) -> None:
        self.store.move_camera(cam_id, d)
        self.refresh_camera_list()
        self.rebuild_grid()

    # ================= chụp ảnh / ghi hình =================
    def snapshot(self, cam_id: str) -> None:
        cam = self.store.get(cam_id)
        tile = self.tiles.get(cam_id)
        img = tile.last_image() if tile else None
        if cam is None or img is None:
            QMessageBox.information(self, "Chụp ảnh", "Camera chưa có hình. Hãy mở camera trên màn hình rồi thử lại.")
            return
        folder = Path(self.store.settings.snapshot_dir) / safe_name(cam.name)
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / f"{safe_name(cam.name)}_{datetime.now():%Y-%m-%d_%H-%M-%S}.jpg"
        if img.save(str(path), "JPG", 92):
            self.log_event(f"📷 {cam.name}: đã lưu ảnh {path.name} ({img.width()}x{img.height()})")
        else:
            QMessageBox.warning(self, "Chụp ảnh", f"Không lưu được ảnh vào:\n{path}")

    def toggle_record(self, cam_id: str) -> None:
        if cam_id in self.want_record:
            self.stop_recording(cam_id)
        else:
            self.start_recording(cam_id)

    def start_recording(self, cam_id: str, quiet: bool = False) -> None:
        cam = self.store.get(cam_id)
        if cam is None:
            return
        if not self.ffmpeg:
            if not quiet:
                QMessageBox.warning(self, "Ghi hình", "Không tìm thấy ffmpeg. Hãy cài gói imageio-ffmpeg hoặc ffmpeg.")
            return
        s = self.store.settings
        rec = Recorder(
            self.ffmpeg,
            self.store.url(cam, main=True),
            Path(s.record_dir) / safe_name(cam.name),
            safe_name(cam.name),
            s.segment_minutes * 60,
        )
        try:
            rec.start()
        except OSError as e:
            QMessageBox.warning(self, "Ghi hình", f"Không chạy được ffmpeg: {e}")
            return
        self.recorders[cam_id] = rec
        self.want_record.add(cam_id)
        self.log_event(f"⏺ {cam.name}: bắt đầu ghi hình.")
        self._recording_changed(cam_id)

    def stop_recording(self, cam_id: str, quiet: bool = False) -> None:
        rec = self.recorders.pop(cam_id, None)
        self.want_record.discard(cam_id)
        if rec:
            rec.stop()
        cam = self.store.get(cam_id)
        if cam and not quiet:
            self.log_event(f"⏹ {cam.name}: dừng ghi hình.")
        self._recording_changed(cam_id)

    def record_all(self) -> None:
        for cam in self.store.cameras:
            if cam.id not in self.want_record:
                self.start_recording(cam.id, quiet=True)

    def stop_all_recording(self) -> None:
        for cid in list(self.want_record):
            self.stop_recording(cid)

    def _recording_changed(self, cam_id: str) -> None:
        t = self.tiles.get(cam_id)
        if t:
            t.set_recording(cam_id in self.want_record)
        self.refresh_camera_list()

    def _check_recorders(self) -> None:
        """Nếu ffmpeg bị dừng (mất mạng, camera khởi động lại...) thì chạy lại."""
        for cid in list(self.want_record):
            rec = self.recorders.get(cid)
            cam = self.store.get(cid)
            if rec is None or cam is None or rec.running:
                continue
            if rec.restarts > 0 and time.time() - rec.started_at < 30:
                continue  # vừa thử lại thất bại: chờ thêm rồi thử tiếp
            err = rec.last_error()
            rec.stop()
            rec.restarts += 1
            self.log_event(f"⚠ {cam.name}: ghi hình bị gián đoạn, đang thử lại… {err[:120]}")
            try:
                rec.start()
            except OSError:
                pass

    def _cleanup(self) -> None:
        s = self.store.settings
        n = cleanup_old_recordings(s.record_dir, s.retain_days)
        if n:
            self.log_event(f"🧹 Đã xoá {n} bản ghi cũ hơn {s.retain_days} ngày.")

    # ================= khác =================
    def _on_motion(self, cam_id: str) -> None:
        now = time.time()
        if now - self._last_motion_log.get(cam_id, 0) < MOTION_LOG_COOLDOWN:
            return
        self._last_motion_log[cam_id] = now
        cam = self.store.get(cam_id)
        if cam:
            self.log_event(f"🔴 {cam.name}: phát hiện chuyển động.")

    def log_event(self, text: str) -> None:
        self.events.insertItem(0, f"{datetime.now():%H:%M:%S}  {text}")
        while self.events.count() > 500:
            self.events.takeItem(self.events.count() - 1)
        log.info(text)

    def _open_dir(self, path: str) -> None:
        Path(path).mkdir(parents=True, exist_ok=True)
        QDesktopServices.openUrl(QUrl.fromLocalFile(path))

    def open_settings(self) -> None:
        dlg = SettingsDialog(self.store.settings, self)
        if dlg.exec():
            self.store.settings = dlg.settings()
            self.store.save()
            # Ghi lại với cấu hình mới (thư mục / độ dài đoạn)
            for cid in list(self.want_record):
                self.stop_recording(cid, quiet=True)
                self.start_recording(cid, quiet=True)
            self.rebuild_grid()

    def closeEvent(self, e) -> None:
        if self.want_record:
            r = QMessageBox.question(
                self, "Thoát",
                "Đang ghi hình. Thoát phần mềm sẽ dừng ghi.\nBạn có chắc muốn thoát?",
            )
            if r != QMessageBox.StandardButton.Yes:
                e.ignore()
                return
        for rec in self.recorders.values():
            rec.stop()
        for t in self.tiles.values():
            t.stop_stream()
        wait_all_workers(10000)
        e.accept()
