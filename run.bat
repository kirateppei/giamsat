@echo off
cd /d "%~dp0"
if not exist .venv (
  echo Dang cai dat lan dau, vui long cho...
  py -3 -m venv .venv || python -m venv .venv
  .venv\Scripts\python -m pip install --upgrade pip
  .venv\Scripts\pip install -r requirements.txt
)
start "" .venv\Scripts\pythonw main.py
