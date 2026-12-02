일본어 한글 짝맞추기 (오프라인 가능)

■ 바로 시작 (인터넷·와이파이 불필요)
  1. offline-links.html 더블클릭 → 모바일/PC 버전 선택
  또는
  2. mobile.html (휴대폰·작은 화면)
     pc.html (PC·큰 화면)

■ Windows에서 편하게 열기
  open-offline-links.bat
  open-offline-mobile.bat
  open-offline-pc.bat

■ 휴대폰
  이 폴더 전체를 폰에 복사한 뒤, mobile.html을 브라우저로 엽니다.

■ PC에서 로컬 서버 (선택, Python 필요)
  start-local-pc.bat → http://127.0.0.1:8080/pc.html
  start-local.bat    → http://127.0.0.1:8080/

■ 기록
  오답노트·학년 진행은 브라우저에 저장됩니다(localStorage).
  mobile.html과 pc.html은 기록이 따로일 수 있으니 한쪽만 쓰는 것을 권장합니다.

■ GitHub 자동 반영
  start-github-sync.bat — 창을 켜 두면 수정 후 몇 초 뒤 push
  push-github-now.bat — 지금 즉시 push
  kanji-lexicon.js — 단어장 한자 훈·음독 데이터
  Cursor에서 AI가 수정한 뒤에도 hooks가 push 시도 (GitHub 로그인 필요)
  공개 주소: https://lidam5227.github.io/memortcardgame/pc.html