// The screen behind the login: the app sends someone signed out to #/login.
fermata.screen("S-03", {
  name: "내 예약",
  purpose: "내가 잡은 자리를 본다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: ["src/screens/my-reservations.js"],
  route: "#/me",
  url: "/#/me",
  html: `
    <h1 class="wf-title">내 예약</h1>
    <button type="button" class="wf-link" data-n="1">좌석 보기</button>
  `,
  items: {
    1: {
      name: "좌석 보기", kind: "link", from: "src/screens/my-reservations.js:23",
      outcomes: [{ id: "seats", type: "back", when: "누르면", go: "S-02", from: "src/screens/my-reservations.js:23" }],
    },
  },
  setup(screen) {
    screen.on(1, "click", () => screen.outcome("seats"));
  },
});
