@echo off
rem Instala tudo (Python, bibliotecas, modelo de voz) e cria os atalhos na Area de Trabalho.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows\instalar.ps1"
pause
