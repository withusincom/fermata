fermata.screen("S-01", {
  name: "로그인",
  purpose: "이메일과 비밀번호로 들어온다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: ["src/screens/login.js"],
  route: "#/login",
  url: "/#/login",
  html: `
    <h1 class="wf-title">로그인</h1>
    <input class="wf-input" data-n="1" placeholder="이메일">
    <input class="wf-input" data-n="2" placeholder="비밀번호">
    <button type="button" class="wf-button is-primary" data-n="3">로그인</button>
  `,
  items: {
    1: { name: "이메일", kind: "input", from: "src/screens/login.js:15" },
    2: { name: "비밀번호", kind: "input", from: "src/screens/login.js:18" },
    3: {
      name: "로그인", kind: "button", from: "src/screens/login.js:21",
      outcomes: [{ id: "ok", type: "success", when: "맞는 계정", go: "S-02", from: "src/screens/login.js:51" }],
    },
  },
  setup(screen) {
    screen.on(3, "click", () => screen.outcome("ok"));
  },
});
