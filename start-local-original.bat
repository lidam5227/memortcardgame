@echo off
cd /d "%~dp0original-version"
echo.
echo   일본어 한글 짝맞추기 - 이전 미니 퀴즈 버전 (로컬)
echo   PC:     http://127.0.0.1:8081/
echo   PC:     http://localhost:8081/
echo.
echo   예문 빈칸 버전은 포트 8080:
echo           start-local.bat 실행 후 http://127.0.0.1:8080/
echo.
echo   종료: 이 창에서 Ctrl+C
echo.
start "" "http://127.0.0.1:8081/"
py -3 -m http.server 8081 --bind 0.0.0.0
pause