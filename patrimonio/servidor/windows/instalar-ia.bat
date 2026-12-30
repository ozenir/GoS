@echo off
title IA do Patrick
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0arquivos\windows\instalar-ia.ps1"
if errorlevel 1 pause
