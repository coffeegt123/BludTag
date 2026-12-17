@echo off
cd /d "%~dp0"
title BludTag - game server
py --version >nul 2>nul
if not errorlevel 1 goto usepy
python --version >nul 2>nul
if not errorlevel 1 goto usepython
echo Python not found - using the built-in PowerShell server instead.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1"
goto end
:usepy
py "%~dp0serve.py"
goto end
:usepython
python "%~dp0serve.py"
:end
pause
