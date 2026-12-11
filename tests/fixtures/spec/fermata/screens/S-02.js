// Two pairs of states that look alike: Saved and Saved again, Not saved and Not saved again.
fermata.screen("S-02", {
  name: "Saved",
  purpose: "Says the plan was saved, or that it couldn't be.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  source: ["app/saved.js"],
  route: "#/saved",
  states: { ok: "Saved", same: "Saved again", failed: "Not saved", failedSame: "Not saved again" },
  html: `
    <h1 class="wf-title" data-n="1">Saved</h1>
    <button type="button" class="wf-button" data-n="2">Save again</button>
    <p class="wf-meta" data-n="3" hidden></p>
    <button type="button" class="wf-link" data-n="4">Back</button>
  `,
  items: {
    1: { name: "Title", kind: "display", from: "app/saved.js:3" },
    2: {
      name: "Save again", kind: "button", from: "app/saved.js:4",
      outcomes: [
        { id: "saved", type: "success", when: "pressed", message: "Saved {name}", from: "app/saved.js:10" },
        { id: "failed", type: "failure", when: "the save fails", message: "Couldn't save", show: 3, from: "app/saved.js:12", how: "Pick the state Not saved" },
      ],
    },
    3: { name: "Error", kind: "message", from: "app/saved.js:5" },
    4: {
      name: "Back", kind: "link", from: "app/saved.js:6",
      outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-01", from: "app/saved.js:15" }],
    },
  },
  setup(screen) {
    if (screen.state === "failed" || screen.state === "failedSame") {
      screen.el(1).textContent = "Not saved";
      screen.outcome("failed");
    }
    screen.on(2, "click", () => screen.outcome("saved", { name: "Ann" }));
    screen.on(4, "click", () => screen.outcome("back"));
  },
});
