fermata.screen("S-05", {
  name: "Member",
  purpose: "One member: their card, what they have out and what they owe.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<div class="wf-bar"><h1 class="wf-title" data-n="1">Rosa Delgado</h1><button type="button" class="wf-button" data-n="4">Edit</button></div>
<div style="display:grid; grid-template-columns:2fr 1fr; gap:16px">
  <ul class="wf-list" data-n="2">
    <li class="wf-row"><span class="wf-text">The Salt Road</span><span class="wf-meta">due 2026-12-06</span></li>
  </ul>
  <button type="button" class="wf-link" data-n="3">Fines: $4.50</button>
</div>`,
  items: {
    1: { name: "Member name", kind: "display" },
    2: { name: "Open loans", kind: "list", data: "Their loans not returned yet.", outcomes: [{ id: "loan", type: "success", when: "a row is pressed", go: "S-04" }] },
    3: { name: "Fines", kind: "link", outcomes: [{ id: "fines", type: "success", when: "pressed", go: "S-10" }] },
    4: { name: "Edit", kind: "button", outcomes: [{ id: "edit", type: "success", when: "pressed", go: "S-15" }] },
  },
});
