@echo off
title IA do Patrick
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0instalar-ia.ps1" -Remover
if errorlevel 1 pause
