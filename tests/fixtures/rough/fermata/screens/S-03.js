// A skeleton with rough places only; the first screen of its entry page.
fermata.screen("S-03", {
  name: "설정",
  purpose: "계정과 수집 일정을 바꾼다.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: "app/settings.js",
  route: "#/settings",
  html: `
    <div class="wf-rough">계정</div>
    <div class="wf-rough">수집 일정</div>
  `,
});
