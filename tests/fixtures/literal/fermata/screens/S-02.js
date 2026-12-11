fermata.screen("S-02", {
  name: "좌석 목록",
  purpose: "로그인하면 보는 화면. 남은 좌석을 골라 들어간다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: "src/pages/seats.js",
  route: "#/seats",
  url: "/#/seats",
  states: { ok: "좌석 있음", none: "좌석 없음" },
  html: `
    <div class="wf-bar">
      <h1 class="wf-title">좌석</h1>
      <button type="button" class="wf-link" data-n="1">로그아웃</button>
    </div>
    <ul data-n="2" class="wf-list"></ul>
    <p data-n="3" class="wf-empty" hidden></p>
  `,
  items: {
    1: {
      name: "로그아웃", kind: "link",
      outcomes: [{ id: "logout", type: "success", when: "누르면", go: "S-01", from: "src/pages/seats.js:15" }],
    },
    2: {
      name: "좌석 목록", kind: "list", data: "좌석 이름", from: "src/pages/seats.js:9",
      outcomes: [
        { id: "open", type: "success", when: "좌석을 누르면", go: "S-03", from: "src/pages/seats.js:9" },
        { id: "none", type: "empty", when: "남은 좌석이 없으면", message: "남은 좌석이 없어요", show: 3, from: "src/pages/seats.js:6", how: "'좌석 없음' 상태 고르기" },
      ],
    },
    3: { name: "안내 문구", kind: "message" },
  },
  setup(screen) {
    screen.on(1, "click", () => screen.outcome("logout"));
    if (screen.state === "none") {
      screen.outcome("none");
      return;
    }
    screen.el(2).innerHTML = ["A1", "A2", "B4"].map((name) => `<li class="wf-row"><span class="wf-text">${name}</span></li>`).join("");
    screen.on(2, "click", () => screen.outcome("open"));
  },
});
