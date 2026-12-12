@echo off
cd /d "%~dp0"
if exist ".venv\Scripts\python.exe" (set PY=.venv\Scripts\python.exe) else (set PY=python)
start "Simulador" %PY% -m jgassist.mock_server --speed 5
timeout /t 2 >nul
%PY% -m jgassist --url http://127.0.0.1:2999/liveclientdata/allgamedata --no-vision
pause
