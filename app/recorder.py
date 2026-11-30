"""Ghi hình bằng ffmpeg: sao chép nguyên luồng video (không nén lại, gần như
không tốn CPU), chuyển âm thanh G.711 của Tapo sang AAC, chia thành từng đoạn."""
from __future__ import annotations

import logging
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

from .config import data_dir

log = logging.getLogger(__name__)


def find_ffmpeg() -> str | None:
    try:
        import imageio_ffmpeg  # type: ignore
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return shutil.which("ffmpeg")


def redact(text: str) -> str:
    """Ẩn tài khoản/mật khẩu trong URL RTSP."""
    return re.sub(r"rtsp://[^@\s/]*@", "rtsp://***@", text)


_NO_WINDOW = subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0


def build_command(ffmpeg: str, url: str, out_dir: Path, prefix: str, segment_seconds: int) -> list[str]:
    pattern = str(out_dir / f"{prefix}_%Y-%m-%d_%H-%M-%S.mp4")
    return [
        ffmpeg, "-hide_banner", "-nostdin", "-loglevel", "error",
        "-rtsp_transport", "tcp", "-timeout", "10000000",
        "-i", url,
        "-map", "0:v:0", "-map", "0:a:0?",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "64k",
        "-f", "segment", "-segment_time", str(segment_seconds),
        "-reset_timestamps", "1", "-strftime", "1",
        # MP4 phân mảnh: tệp vẫn xem được dù máy tắt đột ngột khi đang ghi
        "-segment_format_options", "movflags=+frag_keyframe+empty_moov+default_base_moof",
        pattern,
    ]


class Recorder:
    def __init__(self, ffmpeg: str, url: str, out_dir: Path, prefix: str, segment_seconds: int):
        self.ffmpeg = ffmpeg
        self.url = url
        self.out_dir = Path(out_dir)
        self.prefix = prefix
        self.segment_seconds = segment_seconds
        self.proc: subprocess.Popen | None = None
        logs = data_dir() / "logs"
        logs.mkdir(exist_ok=True)
        self.log_path = logs / f"ffmpeg_{prefix}.log"
        self._log = None
        self.started_at = 0.0
        self.restarts = 0

    def start(self) -> None:
        if self.running:
            return
        self.out_dir.mkdir(parents=True, exist_ok=True)
        cmd = build_command(self.ffmpeg, self.url, self.out_dir, self.prefix, self.segment_seconds)
        # stderr ghi ra tệp (không dùng PIPE: ghi nhiều ngày có thể làm đầy bộ đệm và treo ffmpeg)
        self._close_log()
        self._log = open(self.log_path, "wb")
        self.proc = subprocess.Popen(
            cmd,
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=self._log,
            creationflags=_NO_WINDOW,
        )
        self.started_at = time.time()

    @property
    def running(self) -> bool:
        return self.proc is not None and self.proc.poll() is None

    def last_error(self) -> str:
        try:
            text = self.log_path.read_bytes()[-2000:].decode("utf-8", "replace").strip()
        except OSError:
            return ""
        lines = text.splitlines()
        return redact(lines[-1]) if lines else ""

    def _close_log(self) -> None:
        if self._log is not None:
            self._log.close()
            self._log = None

    def stop(self, timeout: float = 5.0) -> None:
        p = self.proc
        if p is None:
            return
        if p.poll() is None:
            try:
                if sys.platform == "win32":
                    p.terminate()  # MP4 phân mảnh nên dừng đột ngột vẫn an toàn
                else:
                    p.send_signal(2)  # SIGINT: ffmpeg đóng tệp gọn gàng
                p.wait(timeout)
            except Exception:
                p.kill()
        self._close_log()
        self.proc = None


def cleanup_old_recordings(record_dir: str, retain_days: int) -> int:
    """Xoá các tệp .mp4 cũ hơn retain_days trong thư mục ghi của từng camera."""
    if retain_days <= 0:
        return 0
    root = Path(record_dir)
    if not root.is_dir():
        return 0
    cutoff = time.time() - retain_days * 86400
    removed = 0
    for f in root.glob("*/*.mp4"):
        try:
            if f.stat().st_mtime < cutoff:
                f.unlink()
                removed += 1
        except OSError:
            pass
    return removed
