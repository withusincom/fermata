// A skeleton, as an existing app's spec starts: a title and its main blocks held as rough
// places, in the real screen's order, and no items.
fermata.screen("S-02", {
  name: "테마",
  purpose: "테마마다 수집처를 켜고 끈다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: "app/themes.js",
  route: "#/themes",
  html: `
    <h1 class="wf-title">테마</h1>
    <div class="wf-rough">테마 목록</div>
    <div class="wf-rough">테마 표: 수집처 켜고 끄기, 걸음마다 나온 수</div>
  `,
});
