@echo off
cd /d "%~dp0"
start "Simulador" python -m jgassist.mock_server --speed 5
timeout /t 2 >nul
python -m jgassist --url http://127.0.0.1:2999/liveclientdata/allgamedata
pause
