@echo off
cd /d "%~dp0"
echo.
echo   일본어 한글 짝맞추기 - PC 버전 (로컬 서버)
echo.
echo   PC 접속 주소:
echo     http://127.0.0.1:8080/pc.html
echo     http://localhost:8080/pc.html
echo.
echo   (모바일 화면용: http://127.0.0.1:8080/mobile.html)
echo   (기본 index:   http://127.0.0.1:8080/)
echo.
echo   같은 Wi-Fi 휴대폰: ipconfig 로 IPv4 확인 후
echo     http://(IPv4):8080/mobile.html
echo.
echo   종료: 이 창에서 Ctrl+C
echo.
start "" "http://127.0.0.1:8080/pc.html"
py -3 -m http.server 8080 --bind 0.0.0.0
pause