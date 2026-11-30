@echo off
REM Dong goi thanh bo cai dat setup.exe (ket qua nam trong thu muc dist)
REM Can cai Inno Setup 6: https://jrsoftware.org/isdl.php
cd /d "%~dp0"
if not exist .venv (
  py -3 -m venv .venv || python -m venv .venv
)
.venv\Scripts\pip install -r requirements.txt pyinstaller || goto :err
.venv\Scripts\pyinstaller --noconfirm --windowed --name GiamSatTapo --icon assets\icon.ico --add-data "assets;assets" ^
  --collect-data imageio_ffmpeg --collect-submodules keyring ^
  --exclude-module PySide6.QtQml --exclude-module PySide6.QtQuick --exclude-module PySide6.QtPdf --exclude-module PySide6.QtNetwork --exclude-module tkinter main.py || goto :err
set ISCC="%ProgramFiles(x86)%\Inno Setup 6\ISCC.exe"
if not exist %ISCC% (
  echo Chua cai Inno Setup 6 - chi tao duoc thu muc dist\GiamSatTapo, chua co setup.exe.
  pause
  exit /b 0
)
%ISCC% installer\GiamSatTapo.iss || goto :err
echo.
echo Xong! File cai dat nam trong thu muc dist.
pause
exit /b 0
:err
echo Co loi xay ra.
pause
exit /b 1
