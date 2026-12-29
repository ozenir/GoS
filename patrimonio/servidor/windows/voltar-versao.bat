@echo off
title Servidor do Patrimonio
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0voltar-versao.ps1"
if errorlevel 1 pause
