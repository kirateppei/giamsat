"""Ô hiển thị một camera trong lưới."""
from __future__ import annotations

import time

from PySide6.QtCore import QRect, Qt, Signal
from PySide6.QtGui import QColor, QFont, QImage, QPainter, QPen
from PySide6.QtWidgets import QFrame, QHBoxLayout, QLabel, QToolButton, QVBoxLayout, QWidget

from .config import Camera
from .stream import StreamWorker

# Các thread đã được yêu cầu dừng nhưng chưa kết thúc (giữ tham chiếu để không bị huỷ giữa chừng)
_retired: set[StreamWorker] = set()


def retire_worker(w: StreamWorker) -> None:
    for sig in (w.frame_ready, w.state_changed, w.motion):
        try:
            sig.disconnect()
        except (RuntimeError, TypeError):
            pass
    w.stop()
    if w.isRunning():
        _retired.add(w)
        w.finished.connect(lambda w=w: _retired.discard(w))


def wait_all_workers(timeout_ms: int = 10000) -> None:
    deadline = time.time() + timeout_ms / 1000
    for w in list(_retired):
        left = max(0, int((deadline - time.time()) * 1000))
        w.wait(left)


STATE_TEXT = {
    "connecting": "Đang kết nối…",
    "live": "",
    "error": "Mất kết nối – đang thử lại…",
    "idle": "",
}


class VideoView(QWidget):
    double_clicked = Signal()

    def __init__(self, parent=None):
        super().__init__(parent)
        self._img: QImage | None = None
        self.state = "connecting"
        self.motion_until = 0.0
        self.placeholder = ""
        self.setMinimumSize(160, 90)
        self.setAttribute(Qt.WidgetAttribute.WA_OpaquePaintEvent)

    def set_image(self, img: QImage) -> None:
        self._img = img
        self.update()

    def image(self) -> QImage | None:
        return self._img

    def paintEvent(self, _e) -> None:
        p = QPainter(self)
        p.fillRect(self.rect(), QColor(12, 12, 14))
        if self._img is not None and not self._img.isNull():
            iw, ih = self._img.width(), self._img.height()
            scale = min(self.width() / iw, self.height() / ih)
            w, h = int(iw * scale), int(ih * scale)
            target = QRect((self.width() - w) // 2, (self.height() - h) // 2, w, h)
            p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
            p.drawImage(target, self._img)
        msg = self.placeholder or STATE_TEXT.get(self.state, "")
        if msg:
            p.setPen(QColor(220, 220, 220))
            f = QFont(self.font())
            f.setPointSize(11)
            p.setFont(f)
            if self._img is not None:
                p.fillRect(QRect(0, self.height() // 2 - 16, self.width(), 32), QColor(0, 0, 0, 150))
            p.drawText(self.rect(), Qt.AlignmentFlag.AlignCenter, msg)
        if time.time() < self.motion_until:
            p.setPen(QPen(QColor(255, 60, 60), 4))
            p.drawRect(self.rect().adjusted(2, 2, -2, -2))
        p.end()

    def mouseDoubleClickEvent(self, _e) -> None:
        self.double_clicked.emit()


def _tool(text: str, tip: str) -> QToolButton:
    b = QToolButton()
    b.setText(text)
    b.setToolTip(tip)
    b.setAutoRaise(True)
    b.setCursor(Qt.CursorShape.PointingHandCursor)
    return b


class CameraTile(QFrame):
    snapshot_clicked = Signal(str)
    record_clicked = Signal(str)
    expand_clicked = Signal(str)
    motion_detected = Signal(str)

    def __init__(self, cam: Camera | None, parent=None):
        super().__init__(parent)
        self.cam = cam
        self.worker: StreamWorker | None = None
        self.setObjectName("tile")

        self.view = VideoView()
        lay = QVBoxLayout(self)
        lay.setContentsMargins(0, 0, 0, 0)
        lay.setSpacing(0)

        if cam is None:
            self.view.placeholder = "Trống"
            self.view.state = "idle"
            lay.addWidget(self.view)
            return

        bar = QWidget()
        bar.setObjectName("tilebar")
        hb = QHBoxLayout(bar)
        hb.setContentsMargins(8, 2, 2, 2)
        hb.setSpacing(2)
        self.dot = QLabel("●")
        self.name = QLabel(cam.name)
        self.name.setObjectName("tilename")
        self.rec = QLabel("REC")
        self.rec.setObjectName("rec")
        self.rec.hide()
        self.btn_snap = _tool("📷", "Chụp ảnh")
        self.btn_rec = _tool("⏺", "Bắt đầu / dừng ghi hình")
        self.btn_exp = _tool("⛶", "Xem riêng camera này (nhấp đúp vào hình cũng được)")
        hb.addWidget(self.dot)
        hb.addWidget(self.name, 1)
        hb.addWidget(self.rec)
        hb.addWidget(self.btn_snap)
        hb.addWidget(self.btn_rec)
        hb.addWidget(self.btn_exp)
        lay.addWidget(bar)
        lay.addWidget(self.view, 1)

        self.btn_snap.clicked.connect(lambda: self.snapshot_clicked.emit(cam.id))
        self.btn_rec.clicked.connect(lambda: self.record_clicked.emit(cam.id))
        self.btn_exp.clicked.connect(lambda: self.expand_clicked.emit(cam.id))
        self.view.double_clicked.connect(lambda: self.expand_clicked.emit(cam.id))
        self._set_state("connecting")

    # ---------- luồng ----------
    def start_stream(self, url: str, motion: bool, sensitivity: int) -> None:
        self.stop_stream()
        w = StreamWorker(url, motion, sensitivity)
        w.frame_ready.connect(self.view.set_image)
        w.state_changed.connect(self._set_state)
        w.motion.connect(self._on_motion)
        self.worker = w
        w.start()

    def stop_stream(self) -> None:
        if self.worker is not None:
            retire_worker(self.worker)
            self.worker = None

    def set_expanded(self, expanded: bool) -> None:
        self.btn_exp.setText("▦" if expanded else "⛶")
        self.btn_exp.setToolTip("Quay lại lưới" if expanded else "Xem riêng camera này")

    def set_recording(self, on: bool) -> None:
        self.rec.setVisible(on)
        self.btn_rec.setText("⏹" if on else "⏺")

    def last_image(self) -> QImage | None:
        return self.view.image()

    def _set_state(self, state: str) -> None:
        self.view.state = state
        color = {"live": "#3ecf5a", "connecting": "#e0b030", "error": "#e04848"}.get(state, "#888")
        self.dot.setStyleSheet(f"color: {color};")
        self.view.update()

    def _on_motion(self, _ratio: float) -> None:
        self.view.motion_until = time.time() + 1.5
        self.motion_detected.emit(self.cam.id)
