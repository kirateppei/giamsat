"""Giám sát Tapo - phần mềm xem camera TP-Link Tapo trên PC qua RTSP."""
import os

# Phải đặt trước khi import cv2: dùng TCP cho RTSP để hình ổn định, ít vỡ hình.
os.environ.setdefault("OPENCV_FFMPEG_CAPTURE_OPTIONS", "rtsp_transport;tcp")
os.environ.setdefault("OPENCV_LOG_LEVEL", "ERROR")

__version__ = "1.0.0"
