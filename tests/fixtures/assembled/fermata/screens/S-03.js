fermata.screen("S-03", {
  name: "Saved",
  purpose: "The clips you kept, to watch them again.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: ["app/index.html", "app/main.js"],
  route: "#saved",
  url: "/#saved",
  states: { some: "Saved clips", none: "Nothing saved" },
  html: `
    <button type="button" class="wf-button" data-n="1">Tags</button>
    <ul class="wf-list" data-n="2"></ul>
    <p class="wf-empty" data-n="3" hidden></p>
  `,
  items: {
    1: {
      name: "Tags", kind: "button",
      outcomes: [{ id: "tags", type: "success", when: "pressed", go: "S-04", from: ["app/main.js:34", "app/main.js:65"] }],
    },
    2: {
      name: "Saved clips", kind: "list", data: "Clip titles, as kept", from: "app/main.js:52",
      outcomes: [{ id: "empty", type: "empty", when: "nothing is kept", message: "Nothing saved yet — tap ‘Keep’ on a clip", show: 3, from: "app/index.html:17", how: "pick the 'Nothing saved' state" }],
    },
    3: { name: "Empty note", kind: "message" },
  },
  setup(screen) {
    screen.on(1, "click", () => screen.outcome("tags"));
    if (screen.state === "none") {
      screen.outcome("empty");
      return;
    }
    screen.el(2).innerHTML = `<li class="wf-row"><span class="wf-text">Knife skills</span></li>`;
  },
});
