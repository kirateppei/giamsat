@echo off
REM Dong goi thanh file .exe (ket qua nam trong dist\GiamSatTapo)
cd /d "%~dp0"
if not exist .venv (
  py -3 -m venv .venv || python -m venv .venv
)
.venv\Scripts\pip install -r requirements.txt pyinstaller
.venv\Scripts\pyinstaller --noconfirm --windowed --name GiamSatTapo ^
  --collect-data imageio_ffmpeg --collect-submodules keyring main.py
echo.
echo Xong! Mo dist\GiamSatTapo\GiamSatTapo.exe de chay.
pause
