"""Luồng đọc hình từ camera (chạy trong thread riêng, tự kết nối lại)."""
from __future__ import annotations

import logging
import threading

import cv2
from PySide6.QtCore import QThread, Signal
from PySide6.QtGui import QImage

log = logging.getLogger(__name__)

OPEN_TIMEOUT_MS = 8000
READ_TIMEOUT_MS = 8000


def open_capture(url: str, open_timeout_ms: int = OPEN_TIMEOUT_MS) -> cv2.VideoCapture:
    params = [
        cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, open_timeout_ms,
        cv2.CAP_PROP_READ_TIMEOUT_MSEC, READ_TIMEOUT_MS,
    ]
    return cv2.VideoCapture(url, cv2.CAP_FFMPEG, params)


def motion_threshold(sensitivity: int) -> float:
    """Độ nhạy 1..100 -> tỉ lệ điểm ảnh thay đổi tối thiểu để coi là có chuyển động."""
    s = max(1, min(100, sensitivity))
    return 0.08 - (s - 1) / 99 * 0.078  # 1 -> 8%, 100 -> 0.2%


class StreamWorker(QThread):
    frame_ready = Signal(QImage)
    state_changed = Signal(str)   # "connecting" | "live" | "error"
    motion = Signal(float)        # tỉ lệ vùng thay đổi

    def __init__(self, url: str, motion_detect: bool = False, sensitivity: int = 50):
        super().__init__()  # không có parent: thread có thể sống lâu hơn widget
        self._url = url
        self._stop = threading.Event()
        self.motion_detect = motion_detect
        self.sensitivity = sensitivity

    def stop(self) -> None:
        self._stop.set()

    def run(self) -> None:
        backoff = 2.0
        while not self._stop.is_set():
            self.state_changed.emit("connecting")
            cap = open_capture(self._url)
            got_frames = False
            try:
                if cap.isOpened():
                    got_frames = self._read_loop(cap)
            finally:
                cap.release()
            if self._stop.is_set():
                break
            self.state_changed.emit("error")
            if got_frames:
                backoff = 2.0
            self._stop.wait(backoff)
            backoff = min(backoff * 2, 30.0)

    def _read_loop(self, cap: cv2.VideoCapture) -> bool:
        got_any = False
        prev = None
        n = 0
        while not self._stop.is_set():
            ok, frame = cap.read()
            if not ok or frame is None:
                return got_any
            if not got_any:
                got_any = True
                self.state_changed.emit("live")
            n += 1
            if self.motion_detect and n % 3 == 0:
                prev = self._check_motion(frame, prev)
            h, w = frame.shape[:2]
            img = QImage(frame.data, w, h, frame.strides[0], QImage.Format.Format_BGR888).copy()
            self.frame_ready.emit(img)
        return got_any

    def _check_motion(self, frame, prev):
        small = cv2.resize(frame, (160, 90), interpolation=cv2.INTER_AREA)
        gray = cv2.GaussianBlur(cv2.cvtColor(small, cv2.COLOR_BGR2GRAY), (5, 5), 0)
        if prev is not None:
            diff = cv2.absdiff(prev, gray)
            _, th = cv2.threshold(diff, 25, 255, cv2.THRESH_BINARY)
            ratio = cv2.countNonZero(th) / th.size
            if ratio >= motion_threshold(self.sensitivity):
                self.motion.emit(ratio)
        return gray


def test_connection(url: str, timeout_ms: int = 6000) -> tuple[bool, str]:
    cap = open_capture(url, timeout_ms)
    try:
        if not cap.isOpened():
            return False, "Không kết nối được. Kiểm tra IP, tài khoản camera và mạng."
        ok, frame = cap.read()
        if not ok or frame is None:
            return False, "Kết nối được nhưng không nhận được hình."
        h, w = frame.shape[:2]
        return True, f"Kết nối thành công ({w}x{h})."
    finally:
        cap.release()
