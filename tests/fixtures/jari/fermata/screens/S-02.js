fermata.screen("S-02", {
  name: "좌석",
  purpose: "빈자리를 본다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: ["src/screens/seats.js"],
  route: "#/seats",
  url: "/#/seats",
  html: `
    <h1 class="wf-title">좌석</h1>
    <button type="button" class="wf-link" data-n="1">내 예약</button>
  `,
  items: {
    1: {
      name: "내 예약", kind: "link", from: "src/screens/seats.js:23",
      outcomes: [{ id: "me", type: "success", when: "누르면", go: "S-03", from: "src/screens/seats.js:23" }],
    },
  },
  setup(screen) {
    screen.on(1, "click", () => screen.outcome("me"));
  },
});
