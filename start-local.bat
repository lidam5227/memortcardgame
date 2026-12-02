@echo off
cd /d "%~dp0"
echo.
echo   일본어 한글 짝맞추기 - 예문 빈칸 버전 (로컬)
echo   PC 화면용: http://127.0.0.1:8080/pc.html  (또는 start-local-pc.bat)
echo   기본:     http://127.0.0.1:8080/
echo   모바일:   http://127.0.0.1:8080/mobile.html
echo.
echo   이전 퀴즈(뜻/읽기 4지선다)는 포트 8081:
echo           start-local-original.bat 실행 후 http://127.0.0.1:8081/
echo.
echo   휴대폰(같은 Wi-Fi): ipconfig 로 IPv4 확인 후 http://(IPv4):8080/
echo   종료: 이 창에서 Ctrl+C
echo.
start "" "http://127.0.0.1:8080/"
py -3 -m http.server 8080 --bind 0.0.0.0
pause