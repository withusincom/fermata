fermata.screen("RULE-01", {
  name: "공통 규칙",
  purpose: "여러 화면이 함께 따르는 규칙. 화면의 부품에는 이 규칙과 다른 점만 쓴다.",
  device: "none",
  version: 1,
  updated: "2026-12-10",
  source: ["src/format.js", "src/toast.js", "src/router.js", "src/session.js"],
  items: {
    1: {
      name: "날짜와 시각 표기",
      desc: "어느 화면에서나 날짜와 시각을 같은 꼴로 읽는다",
      rules: ["시각은 24시간제로, 시와 분을 두 자리씩 쓴다 (09:05)", "날짜는 'N월 N일'로 쓴다 (12월 9일)"],
      from: ["src/format.js:4", "src/format.js:8"],
    },
    2: {
      name: "알림",
      desc: "결과를 화면 아래의 알림으로 잠깐 본다",
      rules: ["알림은 2.5초 동안 보인 뒤 사라진다", "알림이 보이는 동안 새 알림이 오면 새 알림으로 바뀌고, 다시 2.5초 동안 보인다"],
      from: ["src/toast.js:5", "src/toast.js:6", "src/toast.js:7", "src/toast.js:8", "src/toast.js:10"],
    },
    3: {
      name: "화면 바꾸기",
      desc: "다른 화면으로 가면 그 화면을 처음부터 본다",
      rules: "다른 화면으로 가면 그 화면의 맨 위부터 보인다",
      from: "src/router.js:28",
    },
    4: {
      name: "없는 주소",
      desc: "주소가 없거나 틀려도 로그인 화면에서 시작한다",
      rules: ["주소 없이 열면 로그인 화면이 열린다", "앱에 없는 주소로 열면 로그인 화면으로 간다"],
      from: ["src/router.js:3", "src/router.js:19", "src/router.js:32"],
    },
    5: {
      name: "로그인 상태",
      desc: "한 번 로그인하면 이 브라우저에서는 로그인이 이어진다",
      rules: "로그인 상태는 이 브라우저에 남고, 로그아웃해야 지워진다",
      from: ["src/session.js:9", "src/session.js:13"],
    },
  },
});
