fermata.screen("S-01", {
  name: "로그인",
  purpose: "앱을 열면 보는 화면. 이메일과 비밀번호로 들어간다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: "src/pages/login.js",
  route: "#/login",
  url: "/#/login",
  html: `
    <h1 class="wf-title">로그인</h1>
    <input data-n="1" class="wf-input" placeholder="이메일">
    <input data-n="2" class="wf-input" type="password" placeholder="비밀번호">
    <button type="button" data-n="3" class="wf-button is-primary">로그인</button>
    <p data-n="4" class="wf-empty" hidden></p>
    <button type="button" data-n="5" class="wf-link">비밀번호 찾기</button>
  `,
  items: {
    1: { name: "이메일", kind: "input", rules: "@가 있어야 한다", from: "src/pages/login.js:5" },
    2: { name: "비밀번호", kind: "input", rules: "8자 이상", from: "src/pages/login.js:9" },
    3: {
      name: "로그인 버튼", kind: "button",
      outcomes: [
        { id: "bad-email", type: "failure", when: "이메일에 @가 없으면", message: "이메일 형식이 아니에요", show: 4, from: "src/pages/login.js:6", how: "'abc' 입력 뒤 로그인" },
        { id: "short", type: "failure", when: "비밀번호가 8자보다 짧으면", message: "비밀번호는 8자 이상이에요", show: 4, from: ["src/pages/login.js:10", "src/messages.json:2"], how: "'kim@ex.com', '123' 입력 뒤 로그인" },
        { id: "ok", type: "success", when: "둘 다 맞으면", message: "{name}님, 환영해요", from: "src/pages/login.js:13", go: "S-02", how: "'kim@ex.com', '12345678' 입력 뒤 로그인" },
      ],
    },
    4: { name: "안내 문구", kind: "message" },
    5: {
      name: "비밀번호 찾기", kind: "link",
      outcomes: [
        { id: "no-email", type: "failure", when: "이메일 칸이 비었으면", message: "이메일을 먼저 적어 주세요", show: 4, from: "src/pages/login.js:20", how: "빈 칸으로 비밀번호 찾기" },
        { id: "sent", type: "success", when: "이메일이 있으면", message: "메일로 링크를 보냈어요", show: 4, from: ["src/pages/login.js:24", "src/messages.json:3"], how: "'kim@ex.com' 입력 뒤 비밀번호 찾기" },
      ],
    },
  },
  setup(screen) {
    screen.on(3, "click", () => {
      const email = screen.el(1).value;
      if (!email.includes("@")) screen.outcome("bad-email");
      else if (screen.el(2).value.length < 8) screen.outcome("short");
      else screen.outcome("ok", { name: email.split("@")[0] });
    });
    screen.on(5, "click", () => {
      if (screen.el(1).value) screen.outcome("sent");
      else screen.outcome("no-email");
    });
  },
});
