// Parts have fixed heights (fermata.css), so a place on this screen's image is the same on any
// system's fonts: the tests press @500,115 (1), @500,187 (2) and @500,846 (nothing).
fermata.screen("S-01", {
  name: "Start",
  purpose: "Pick a plan and give it a name to save it under.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: ["app/start.js"],
  route: "#/start",
  html: `
    <input class="wf-input" data-n="1" placeholder="Name">
    <button type="button" class="wf-button is-primary" data-n="2">Next</button>
    <ul class="wf-list">
      <li class="wf-row" data-n="3"><span class="wf-text">Plan A</span></li>
      <li class="wf-row" data-n="3"><span class="wf-text">Plan B</span></li>
      <li class="wf-row" data-n="3" hidden><span class="wf-text">Plan C</span></li>
    </ul>
    <button type="button" class="wf-link" data-n="4">Compare</button>
    <p class="wf-meta" data-n="5">Version 1</p>
  `,
  items: {
    1: { name: "Name", kind: "input", from: "app/start.js:3" },
    2: {
      name: "Next", kind: "button", from: "app/start.js:4",
      outcomes: [{ id: "next", type: "success", when: "pressed", go: "S-02", from: "app/start.js:9" }],
    },
    3: { name: "Plans", kind: "list", data: "The plans on offer", from: "app/start.js:5", want: "Show each plan's price" },
    4: {
      name: "Compare", kind: "link", from: "app/start.js:6",
      outcomes: [{ id: "compare", type: "success", when: "pressed", go: "S-03", want: "Opens the new compare screen" }],
    },
    5: { name: "Version", kind: "display", from: "app/start.js:7" },
  },
  setup(screen) {
    screen.on(2, "click", () => screen.outcome("next"));
    screen.on(4, "click", () => screen.outcome("compare"));
  },
});
