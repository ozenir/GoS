@echo off
cd /d "%~dp0"
python -m pip install -r requirements.txt
echo.
echo Agora baixe o modelo de voz em portugues (veja o README) e descompacte em models\
pause
