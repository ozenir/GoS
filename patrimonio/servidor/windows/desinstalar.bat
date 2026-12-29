@echo off
title Servidor do Patrimonio
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0arquivos\windows\desinstalar.ps1"
if errorlevel 1 pause
