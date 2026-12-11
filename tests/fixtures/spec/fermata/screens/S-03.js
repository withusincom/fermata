// A new screen: no `source`, in a spec whose other screens have one.
fermata.screen("S-03", {
  name: "Compare",
  purpose: "The plans side by side.",
  device: "phone",
  version: 1,
  updated: "2026-12-08",
  html: `
    <h1 class="wf-title" data-n="1">Compare</h1>
    <button type="button" class="wf-link" data-n="2">Back</button>
  `,
  items: {
    1: { name: "Title", kind: "display" },
    2: { name: "Back", kind: "link", outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-01" }] },
  },
  setup(screen) {
    screen.on(2, "click", () => screen.outcome("back"));
  },
});
