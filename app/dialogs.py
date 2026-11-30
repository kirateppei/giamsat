"""Hộp thoại thêm/sửa camera và cài đặt."""
from __future__ import annotations

from PySide6.QtCore import Qt
from PySide6.QtGui import QGuiApplication
from PySide6.QtWidgets import (
    QCheckBox, QComboBox, QDialog, QDialogButtonBox, QFileDialog, QFormLayout, QHBoxLayout,
    QLabel, QLineEdit, QMessageBox, QPushButton, QSlider, QSpinBox, QWidget,
)

from .config import Camera, Settings
from .stream import test_connection

TAPO_HINT = (
    "<small>Trong ứng dụng Tapo: chọn camera → ⚙ Cài đặt → Cài đặt nâng cao → "
    "<b>Tài khoản camera</b> để tạo tên đăng nhập / mật khẩu riêng.<br>"
    "Đây <b>không</b> phải tài khoản TP-Link ID (email).</small>"
)


class CameraDialog(QDialog):
    def __init__(self, parent=None, cam: Camera | None = None, has_password: bool = False):
        super().__init__(parent)
        self.setWindowTitle("Sửa camera" if cam else "Thêm camera")
        self.setMinimumWidth(440)
        self._cam = cam or Camera()
        self._editing = cam is not None

        self.name = QLineEdit(self._cam.name if cam else "")
        self.name.setPlaceholderText("VD: Cổng trước")
        self.host = QLineEdit(self._cam.host)
        self.host.setPlaceholderText("VD: 192.168.1.50")
        self.port = QSpinBox()
        self.port.setRange(1, 65535)
        self.port.setValue(self._cam.port)
        self.user = QLineEdit(self._cam.username)
        self.pw = QLineEdit()
        self.pw.setEchoMode(QLineEdit.EchoMode.Password)
        if self._editing and has_password:
            self.pw.setPlaceholderText("(để trống nếu không đổi)")
        self.motion = QCheckBox("Phát hiện chuyển động (viền đỏ + ghi nhật ký)")
        self.motion.setChecked(self._cam.motion_detect)
        self.always = QCheckBox("Luôn ghi hình liên tục khi mở phần mềm")
        self.always.setChecked(self._cam.record_always)

        self.btn_test = QPushButton("Kiểm tra kết nối")
        self.btn_test.clicked.connect(self._test)
        self.test_result = QLabel()
        self.test_result.setWordWrap(True)

        hint = QLabel(TAPO_HINT)
        hint.setWordWrap(True)
        hint.setTextFormat(Qt.TextFormat.RichText)

        form = QFormLayout(self)
        form.addRow("Tên hiển thị:", self.name)
        form.addRow("Địa chỉ IP:", self.host)
        form.addRow("Cổng RTSP:", self.port)
        form.addRow("Tên đăng nhập:", self.user)
        form.addRow("Mật khẩu:", self.pw)
        form.addRow(hint)
        form.addRow(self.motion)
        form.addRow(self.always)
        row = QWidget()
        hl = QHBoxLayout(row)
        hl.setContentsMargins(0, 0, 0, 0)
        hl.addWidget(self.btn_test)
        hl.addWidget(self.test_result, 1)
        form.addRow(row)

        bb = QDialogButtonBox(QDialogButtonBox.StandardButton.Ok | QDialogButtonBox.StandardButton.Cancel)
        bb.button(QDialogButtonBox.StandardButton.Ok).setText("Lưu")
        bb.button(QDialogButtonBox.StandardButton.Cancel).setText("Huỷ")
        bb.accepted.connect(self._accept)
        bb.rejected.connect(self.reject)
        form.addRow(bb)

        self._existing_pw: str | None = None

    def set_existing_password(self, pw: str) -> None:
        self._existing_pw = pw

    def _current_password(self) -> str:
        if self.pw.text() == "" and self._existing_pw is not None:
            return self._existing_pw
        return self.pw.text()

    def camera(self) -> Camera:
        c = Camera(**{**self._cam.__dict__})
        c.name = self.name.text().strip() or self.host.text().strip()
        c.host = self.host.text().strip()
        c.port = self.port.value()
        c.username = self.user.text().strip()
        c.motion_detect = self.motion.isChecked()
        c.record_always = self.always.isChecked()
        return c

    def password(self) -> str | None:
        """None = giữ nguyên mật khẩu cũ."""
        if self._editing and self.pw.text() == "":
            return None
        return self.pw.text()

    def _test(self) -> None:
        if not self.host.text().strip():
            self.test_result.setText("Nhập địa chỉ IP trước.")
            return
        self.test_result.setText("Đang thử…")
        self.test_result.repaint()
        QGuiApplication.setOverrideCursor(Qt.CursorShape.WaitCursor)
        try:
            ok, msg = test_connection(self.camera().rtsp_url(self._current_password(), main=False))
        finally:
            QGuiApplication.restoreOverrideCursor()
        color = "#2e9e44" if ok else "#d03b3b"
        self.test_result.setText(f'<span style="color:{color}">{msg}</span>')

    def _accept(self) -> None:
        if not self.host.text().strip():
            QMessageBox.warning(self, "Thiếu thông tin", "Vui lòng nhập địa chỉ IP của camera.")
            return
        if not self.user.text().strip():
            QMessageBox.warning(self, "Thiếu thông tin", "Vui lòng nhập tên đăng nhập (Tài khoản camera).")
            return
        self.accept()


class SettingsDialog(QDialog):
    def __init__(self, s: Settings, parent=None):
        super().__init__(parent)
        self.setWindowTitle("Cài đặt")
        self.setMinimumWidth(520)
        self._s = s

        self.rec_dir = QLineEdit(s.record_dir)
        self.snap_dir = QLineEdit(s.snapshot_dir)
        self.segment = QComboBox()
        for m in (5, 10, 15, 30, 60):
            self.segment.addItem(f"{m} phút", m)
        idx = self.segment.findData(s.segment_minutes)
        self.segment.setCurrentIndex(idx if idx >= 0 else 1)
        self.retain = QSpinBox()
        self.retain.setRange(0, 3650)
        self.retain.setSuffix(" ngày")
        self.retain.setSpecialValueText("Giữ mãi")
        self.retain.setValue(s.retain_days)
        self.sens = QSlider(Qt.Orientation.Horizontal)
        self.sens.setRange(1, 100)
        self.sens.setValue(s.motion_sensitivity)
        self.sens_label = QLabel(str(s.motion_sensitivity))
        self.sens.valueChanged.connect(lambda v: self.sens_label.setText(str(v)))

        form = QFormLayout(self)
        form.addRow("Thư mục ghi hình:", self._with_browse(self.rec_dir))
        form.addRow("Thư mục ảnh chụp:", self._with_browse(self.snap_dir))
        form.addRow("Độ dài mỗi tệp ghi:", self.segment)
        form.addRow("Tự xoá bản ghi cũ hơn:", self.retain)
        sens_row = QWidget()
        sl = QHBoxLayout(sens_row)
        sl.setContentsMargins(0, 0, 0, 0)
        sl.addWidget(self.sens, 1)
        sl.addWidget(self.sens_label)
        form.addRow("Độ nhạy chuyển động:", sens_row)

        bb = QDialogButtonBox(QDialogButtonBox.StandardButton.Ok | QDialogButtonBox.StandardButton.Cancel)
        bb.button(QDialogButtonBox.StandardButton.Ok).setText("Lưu")
        bb.button(QDialogButtonBox.StandardButton.Cancel).setText("Huỷ")
        bb.accepted.connect(self.accept)
        bb.rejected.connect(self.reject)
        form.addRow(bb)

    def _with_browse(self, edit: QLineEdit) -> QWidget:
        w = QWidget()
        hl = QHBoxLayout(w)
        hl.setContentsMargins(0, 0, 0, 0)
        hl.addWidget(edit, 1)
        b = QPushButton("Chọn…")
        b.clicked.connect(lambda: self._browse(edit))
        hl.addWidget(b)
        return w

    def _browse(self, edit: QLineEdit) -> None:
        d = QFileDialog.getExistingDirectory(self, "Chọn thư mục", edit.text())
        if d:
            edit.setText(d)

    def settings(self) -> Settings:
        s = Settings(**{**self._s.__dict__})
        s.record_dir = self.rec_dir.text().strip() or s.record_dir
        s.snapshot_dir = self.snap_dir.text().strip() or s.snapshot_dir
        s.segment_minutes = self.segment.currentData()
        s.retain_days = self.retain.value()
        s.motion_sensitivity = self.sens.value()
        return s
