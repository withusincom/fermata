fermata.screen("S-02", {
  name: "Theme",
  purpose: "A theme's clips. Keep the ones to watch later.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: "app/main.js",
  route: "#1/:theme/list",
  url: "/#1/t1/list",
  html: `
    <div class="wf-bar">
      <button type="button" class="wf-link" data-n="1">Home</button>
    </div>
    <ul class="wf-list" data-n="2"></ul>
  `,
  items: {
    1: {
      name: "Home tab", kind: "link",
      outcomes: [{ id: "home", type: "success", when: "pressed", go: "S-01", from: "app/main.js:31" }],
    },
    2: { name: "Clips", kind: "list", data: "Clip titles", from: "app/main.js:74" },
    3: {
      name: "Keep", kind: "button",
      outcomes: [
        { id: "kept", type: "success", when: "pressed and saved", message: "Kept. Find it under Saved", from: "app/main.js:71", how: "press Keep on Knife skills" },
        { id: "keep-failed", type: "failure", when: "pressed and not saved", message: "Couldn’t save. Try again", from: "app/main.js:71", how: "press Keep on Stock" },
      ],
    },
  },
  setup(screen) {
    screen.el(2).innerHTML = ["Knife skills", "Stock"]
      .map((clip) => `<li class="wf-row"><span class="wf-text">${clip}</span><button type="button" class="wf-button" data-n="3">Keep</button></li>`)
      .join("");
    screen.on(1, "click", () => screen.outcome("home"));
    screen.on(3, "click", (event, el) => {
      if (el.parentNode.textContent.includes("Knife")) screen.outcome("kept");
      else screen.outcome("keep-failed");
    });
  },
});
