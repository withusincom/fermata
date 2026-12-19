fermata.screen("S-10", {
  name: "Fines",
  purpose: "What members owe, by loan.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<ul class="wf-list" data-n="1"><li class="wf-row">L-20418 · $4.50</li></ul>
<button type="button" class="wf-button" data-n="2">Waive</button>`,
  items: {
    1: { name: "Fined loan", kind: "list", outcomes: [{ id: "loan", type: "success", when: "a row is pressed", go: "S-04" }] },
    2: { name: "Waive", kind: "button", rules: "Only a supervisor can waive a fine." },
  },
});
