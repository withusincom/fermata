fermata.screen("S-13", {
  name: "Activity",
  purpose: "Who did what at the desk, newest first.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<ul class="wf-list" data-n="1"><li class="wf-row">10:42 · Sam renewed L-20418</li></ul>`,
  items: {
    1: { name: "Logged loan", kind: "list", outcomes: [{ id: "loan", type: "success", when: "an entry about a loan is pressed", go: "S-04" }] },
  },
});
