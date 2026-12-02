@echo off
cd /d "%~dp0"
echo   파일 저장 시 GitHub에 자동 반영 (이 창을 켜 두세요)
echo   저장소: https://github.com/lidam5227/memortcardgame
echo   종료: Ctrl+C
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\watch-github.ps1"
pause