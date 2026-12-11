fermata.screen("S-01", {
  name: "Home",
  purpose: "What opens first. Pick a theme to watch, or go to what you saved.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: ["app/index.html", "app/main.js"],
  route: "#1",
  url: "/#1",
  html: `
    <div class="wf-bar">
      <button type="button" class="wf-link">Home</button>
      <button type="button" class="wf-link" data-n="1">Saved</button>
    </div>
    <ul class="wf-list" data-n="2"></ul>
  `,
  items: {
    1: {
      name: "Saved tab", kind: "link",
      outcomes: [{ id: "saved", type: "success", when: "pressed", go: "S-03", from: "app/main.js:31" }],
    },
    2: {
      name: "Themes", kind: "list", data: "Theme names", from: "app/main.js:2",
      outcomes: [{ id: "open", type: "success", when: "a theme is pressed", go: "S-02", from: ["app/main.js:32", "app/main.js:13"] }],
    },
  },
  setup(screen) {
    screen.el(2).innerHTML = ["Cooking", "Travel"].map((name) => `<li class="wf-row"><span class="wf-text">${name}</span></li>`).join("");
    screen.on(1, "click", () => screen.outcome("saved"));
    screen.on(2, "click", () => screen.outcome("open"));
  },
});
