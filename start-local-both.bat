@echo off
cd /d "%~dp0"
echo   두 서버를 각각 새 창에서 실행합니다.
start "game-8080" cmd /k "%~dp0start-local.bat"
timeout /t 1 /nobreak >nul
start "original-8081" cmd /k "%~dp0start-local-original.bat"
echo   예문 빈칸: http://127.0.0.1:8080/
echo   이전 퀴즈: http://127.0.0.1:8081/