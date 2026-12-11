fermata.screen("S-03", {
  name: "좌석",
  purpose: "좌석 하나의 남은 자리를 본다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: "src/pages/seat.js",
  route: "#/seats/:id",
  url: "/#/seats/3",
  html: `
    <div class="wf-bar">
      <button type="button" class="wf-link" data-n="1">← 좌석 목록</button>
    </div>
    <p data-n="2" class="wf-empty" hidden></p>
  `,
  items: {
    1: {
      name: "뒤로", kind: "link",
      outcomes: [{ id: "back", type: "back", when: "누르면", go: "S-02", from: "src/pages/seat.js:10" }],
    },
    2: {
      name: "남은 자리", kind: "message",
      outcomes: [{ id: "left", type: "info", when: "화면을 열면", message: "남은 자리 {n}개", show: 2, from: "src/pages/seat.js:5" }],
    },
  },
  setup(screen) {
    screen.outcome("left", { n: 3 });
    screen.on(1, "click", () => screen.outcome("back"));
  },
});
