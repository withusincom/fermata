fermata.screen("S-04", {
  name: "Saved tags",
  purpose: "The tags on what you kept, to find a clip again.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: "app/main.js",
  route: "#saved-tags",
  url: "/#saved-tags",
  html: `
    <button type="button" class="wf-link" data-n="1">All saved</button>
    <p class="wf-empty" data-n="2" hidden></p>
  `,
  items: {
    1: {
      name: "All saved", kind: "link",
      outcomes: [{ id: "all", type: "back", when: "pressed", go: "S-03", from: "app/main.js:33" }],
    },
    2: {
      name: "Hint", kind: "message",
      outcomes: [{ id: "hint", type: "info", when: "the page opens", message: "Tags help you find clips again", show: 2, from: "app/main.js:58" }],
    },
  },
  setup(screen) {
    screen.outcome("hint");
    screen.on(1, "click", () => screen.outcome("all"));
  },
});
