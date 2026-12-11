fermata.screen("S-04", {
  name: "Desk",
  purpose: "What the staff watch.",
  device: "desktop",
  version: 1,
  updated: "2026-12-08",
  source: ["app/desk.js"],
  route: "#/desk",
  html: `
    <h1 class="wf-title" data-n="1">Desk</h1>
    <button type="button" class="wf-link" data-n="2">Plans</button>
  `,
  items: {
    1: { name: "Title", kind: "display", from: "app/desk.js:3" },
    2: { name: "Plans", kind: "link", from: "app/desk.js:4", outcomes: [{ id: "plans", type: "success", when: "pressed", go: "S-01", from: "app/desk.js:4" }] },
  },
  setup(screen) {
    screen.on(2, "click", () => screen.outcome("plans"));
  },
});
