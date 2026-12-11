// A unit with no screen: the PDF has its spec, and there is no SVG of it.
fermata.screen("S-03", {
  name: "Weekly digest",
  purpose: "Every Monday, tells each member what changed in the club.",
  device: "none",
  version: 1,
  updated: "2026-12-09",
  items: {
    1: { name: "When it runs", rules: "Mondays at 09:00" },
    2: { name: "What it says", outcomes: [{ id: "sent", type: "success", when: "there is news", message: "{count} things changed in {club}" }] },
  },
});
