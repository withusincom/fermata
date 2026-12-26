fermata.screen("S-02", {
  name: "Plan",
  purpose: "Shows the plan saved.",
  device: "phone",
  version: 1,
  updated: "2026-12-20",
  html: `
    <h1 class="wf-title" data-n="1">Family</h1>
    <button type="button" class="wf-button" data-n="2">Rename</button>
  `,
  items: {
    1: { name: "Its name", kind: "display", desc: "The name it was saved under." },
    2: { name: "Rename", kind: "button", desc: "Opens the first screen.", outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-01" }] },
  },
  setup(screen) { screen.on(2, "click", () => screen.outcome("back")); },
});
