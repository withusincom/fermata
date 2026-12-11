// Written whole: no rough place. A picture's place (wf-area) and a message box (wf-empty), which
// are parts of the screen as the app has it, so not dashed.
fermata.screen("S-04", {
  name: "결과",
  purpose: "찾은 곳을 지도로 본다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: "app/results.js",
  route: "#/results",
  states: { ok: "결과 있음", empty: "결과 없음" },
  html: `
    <button type="button" class="wf-link" data-n="1">← 홈</button>
    <div class="wf-area" data-n="2">찾은 곳 지도</div>
    <p class="wf-empty" data-n="3" hidden></p>
  `,
  items: {
    1: { name: "뒤로", kind: "link", outcomes: [{ id: "back", type: "back", when: "누르면", go: "S-01", from: "app/results.js:7" }] },
    2: {
      name: "지도", kind: "area", data: "찾은 곳", from: "app/results.js:3",
      outcomes: [{ id: "empty", type: "empty", when: "찾은 것이 없으면", message: "결과가 없어요", show: 3, from: "app/results.js:5", how: "'결과 없음' 상태 고르기" }],
    },
    3: { name: "안내 문구", kind: "message" },
  },
  setup(screen) {
    if (screen.state === "empty") {
      screen.el(2).hidden = true;
      screen.outcome("empty");
    }
    screen.on(1, "click", () => screen.outcome("back"));
  },
});
