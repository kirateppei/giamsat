"""Chạy phần mềm: python main.py"""
import logging
import sys
from pathlib import Path

import app  # noqa: F401  (đặt biến môi trường cho OpenCV trước khi import cv2)
from app.config import Store, data_dir
from app.main_window import MainWindow
from PySide6.QtGui import QColor, QIcon, QPalette
from PySide6.QtWidgets import QApplication


def resource(rel: str) -> str:
    base = Path(getattr(sys, "_MEIPASS", Path(__file__).resolve().parent))
    return str(base / rel)


def dark_palette() -> QPalette:
    p = QPalette()
    c = QColor
    p.setColor(QPalette.ColorRole.Window, c(32, 33, 36))
    p.setColor(QPalette.ColorRole.WindowText, c(230, 230, 230))
    p.setColor(QPalette.ColorRole.Base, c(24, 25, 28))
    p.setColor(QPalette.ColorRole.AlternateBase, c(38, 39, 43))
    p.setColor(QPalette.ColorRole.Text, c(230, 230, 230))
    p.setColor(QPalette.ColorRole.Button, c(45, 46, 50))
    p.setColor(QPalette.ColorRole.ButtonText, c(230, 230, 230))
    p.setColor(QPalette.ColorRole.ToolTipBase, c(45, 46, 50))
    p.setColor(QPalette.ColorRole.ToolTipText, c(230, 230, 230))
    p.setColor(QPalette.ColorRole.Highlight, c(46, 125, 220))
    p.setColor(QPalette.ColorRole.HighlightedText, c(255, 255, 255))
    p.setColor(QPalette.ColorRole.Link, c(90, 160, 255))
    p.setColor(QPalette.ColorRole.PlaceholderText, c(130, 130, 130))
    for role in (QPalette.ColorRole.WindowText, QPalette.ColorRole.Text, QPalette.ColorRole.ButtonText):
        p.setColor(QPalette.ColorGroup.Disabled, role, c(110, 110, 110))
    return p


def main() -> int:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s: %(message)s",
        handlers=[logging.FileHandler(data_dir() / "giamsat.log", encoding="utf-8")],
    )
    qapp = QApplication(sys.argv)
    qapp.setApplicationName("Giám sát Tapo")
    qapp.setStyle("Fusion")
    qapp.setPalette(dark_palette())
    qapp.setWindowIcon(QIcon(resource("assets/icon.ico")))
    if sys.platform == "win32":
        # Để thanh taskbar hiện đúng icon của phần mềm thay vì icon Python
        try:
            import ctypes
            ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("GiamSatTapo.App")
        except Exception:
            pass
    win = MainWindow(Store())
    win.show()
    return qapp.exec()


if __name__ == "__main__":
    sys.exit(main())
