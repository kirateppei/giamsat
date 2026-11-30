"""Lưu cấu hình camera và cài đặt. Mật khẩu được cất trong Windows Credential
Manager (qua thư viện keyring) thay vì ghi thẳng ra file."""
from __future__ import annotations

import json
import logging
import os
import re
import uuid
from dataclasses import asdict, dataclass, field, fields
from pathlib import Path
from urllib.parse import quote

APP_NAME = "GiamSatTapo"
log = logging.getLogger(__name__)

try:
    import keyring  # type: ignore
except Exception:  # pragma: no cover - keyring là tuỳ chọn
    keyring = None


def data_dir() -> Path:
    base = os.environ.get("APPDATA")
    p = Path(base) / APP_NAME if base else Path.home() / f".{APP_NAME.lower()}"
    p.mkdir(parents=True, exist_ok=True)
    return p


def default_media_dir(sub: str) -> str:
    videos = Path.home() / "Videos"
    root = videos if videos.is_dir() else Path.home()
    return str(root / APP_NAME / sub)


def safe_name(name: str) -> str:
    """Tên an toàn để làm tên thư mục / tệp trên Windows."""
    s = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", name).strip(" .")
    return s or "camera"


@dataclass
class Camera:
    name: str = "Camera"
    host: str = ""
    port: int = 554
    username: str = ""
    id: str = field(default_factory=lambda: uuid.uuid4().hex[:10])
    motion_detect: bool = False
    record_always: bool = False

    def rtsp_url(self, password: str, main: bool = True) -> str:
        stream = "stream1" if main else "stream2"  # stream1 = HD, stream2 = SD
        user = quote(self.username, safe="")
        pw = quote(password, safe="")
        return f"rtsp://{user}:{pw}@{self.host}:{self.port}/{stream}"


@dataclass
class Settings:
    record_dir: str = field(default_factory=lambda: default_media_dir("Recordings"))
    snapshot_dir: str = field(default_factory=lambda: default_media_dir("Snapshots"))
    segment_minutes: int = 10
    retain_days: int = 7          # 0 = giữ mãi
    motion_sensitivity: int = 50  # 1..100
    grid: int = 4                 # 1, 4, 9, 16


def _from_dict(cls, data: dict):
    names = {f.name for f in fields(cls)}
    return cls(**{k: v for k, v in data.items() if k in names})


class Store:
    def __init__(self, path: Path | None = None):
        self.path = path or data_dir() / "config.json"
        self.cameras: list[Camera] = []
        self.settings = Settings()
        self._plain_pw: dict[str, str] = {}  # chỉ dùng khi không có keyring
        self.load()

    # ---------- tệp cấu hình ----------
    def load(self) -> None:
        if not self.path.exists():
            return
        try:
            data = json.loads(self.path.read_text(encoding="utf-8"))
        except Exception:
            log.exception("Không đọc được %s", self.path)
            return
        self.settings = _from_dict(Settings, data.get("settings", {}))
        self.cameras = [_from_dict(Camera, c) for c in data.get("cameras", [])]
        self._plain_pw = dict(data.get("passwords", {}))

    def save(self) -> None:
        data = {
            "settings": asdict(self.settings),
            "cameras": [asdict(c) for c in self.cameras],
        }
        if self._plain_pw:
            data["passwords"] = self._plain_pw
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(tmp, self.path)

    # ---------- mật khẩu ----------
    def get_password(self, cam_id: str) -> str:
        if keyring is not None:
            try:
                pw = keyring.get_password(APP_NAME, cam_id)
                if pw is not None:
                    return pw
            except Exception:
                pass
        return self._plain_pw.get(cam_id, "")

    def set_password(self, cam_id: str, pw: str) -> None:
        if keyring is not None:
            try:
                keyring.set_password(APP_NAME, cam_id, pw)
                self._plain_pw.pop(cam_id, None)
                return
            except Exception as e:
                log.warning("Không lưu được vào keyring (%s), lưu vào tệp cấu hình", e)
        self._plain_pw[cam_id] = pw

    def delete_password(self, cam_id: str) -> None:
        self._plain_pw.pop(cam_id, None)
        if keyring is not None:
            try:
                keyring.delete_password(APP_NAME, cam_id)
            except Exception:
                pass

    # ---------- camera ----------
    def get(self, cam_id: str) -> Camera | None:
        return next((c for c in self.cameras if c.id == cam_id), None)

    def url(self, cam: Camera, main: bool) -> str:
        return cam.rtsp_url(self.get_password(cam.id), main)

    def add_camera(self, cam: Camera, password: str) -> None:
        self.cameras.append(cam)
        self.set_password(cam.id, password)
        self.save()

    def update_camera(self, cam: Camera, password: str | None) -> None:
        for i, c in enumerate(self.cameras):
            if c.id == cam.id:
                self.cameras[i] = cam
        if password is not None:
            self.set_password(cam.id, password)
        self.save()

    def remove_camera(self, cam_id: str) -> None:
        self.cameras = [c for c in self.cameras if c.id != cam_id]
        self.delete_password(cam_id)
        self.save()

    def move_camera(self, cam_id: str, delta: int) -> None:
        idx = next((i for i, c in enumerate(self.cameras) if c.id == cam_id), None)
        if idx is None:
            return
        j = idx + delta
        if 0 <= j < len(self.cameras):
            self.cameras[idx], self.cameras[j] = self.cameras[j], self.cameras[idx]
            self.save()
