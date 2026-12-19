fermata.screen("S-06", {
  name: "Book",
  purpose: "One title and its copies, and who has each copy now.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<div class="wf-bar"><h1 class="wf-title" data-n="1">The Salt Road</h1></div>
<p class="wf-meta">Copy 2 is out</p>
<button type="button" class="wf-link" data-n="2">Current loan: L-20418</button>
<ul class="wf-list" data-n="3"><li class="wf-row">Copy 1 · on shelf</li><li class="wf-row">Copy 2 · out</li></ul>`,
  items: {
    1: { name: "Title", kind: "display" },
    2: { name: "Current loan", kind: "link", outcomes: [{ id: "loan", type: "success", when: "pressed", go: "S-04" }] },
    3: { name: "Copies", kind: "list", data: "Each copy's number and where it is." },
  },
});
