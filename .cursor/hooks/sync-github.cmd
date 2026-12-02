@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0..\..\scripts\sync-github.ps1" -Quiet >nul 2>&1
exit /b 0