> 이 폴더는 fermata의 예제입니다. 설계서는 [fermata/index.html](fermata/index.html)이고, fermata 스킬이 요청 네 번으로 쓴 것입니다. 이후 테스트 계정의 주소를 바꾸고, 상세 기능 화면(S-03~S-06)은 각 부분 설명·선행 조건·불가능한 경우를 현재 형식에 맞춰 손으로 다듬고 일부 경우를 추가·재정렬했으며, 공통 규칙(S-07)과 로그인 없이 '내 예약'을 열었을 때의 동작을 코드 기준으로 적었습니다. 런타임 파일은 릴리스에 맞춰 갱신합니다.

# 자리잡기

스터디카페 좌석 예약 웹앱. 빈자리를 보고, 좌석을 골라 1·2·4시간 단위로 예약한다.

## 실행

빌드가 없다. 이 폴더에서:

    python3 -m http.server 8000

브라우저로 http://localhost:8000 을 연다.

## 테스트 계정

- 이메일: test@example.com
- 비밀번호: test1234!

## 구조

- `index.html` — 앱 껍데기
- `src/main.js` — 경로 표
- `src/router.js` — 해시 라우터
- `src/screens/` — 화면 하나에 파일 하나
- `src/messages.js` — 문구
- `src/session.js` — 로그인 상태(localStorage)
- `src/api.js` — 데모용 가짜 백엔드(data/*.json, localStorage)
- `data/` — 좌석, 사용자
