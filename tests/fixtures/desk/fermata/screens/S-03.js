fermata.screen("S-03", {
  name: "Loans",
  purpose: "Every loan on the desk, open or closed, to find one by member, book or date.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<div class="wf-bar"><h1 class="wf-title">Loans</h1><button type="button" class="wf-link" data-n="4">Online renewals</button><button type="button" class="wf-button" data-n="3">Export CSV</button></div>
<div class="wf-bar" data-n="1" style="justify-content:flex-start"><button type="button" class="wf-button is-primary">Open</button><button type="button" class="wf-button">Overdue</button><button type="button" class="wf-button">Closed</button></div>
<ul class="wf-list" data-n="2">
  <li class="wf-row"><span class="wf-text">L-20418 · The Salt Road</span><span class="wf-meta">due 2026-12-06</span></li>
  <li class="wf-row"><span class="wf-text">L-20433 · Night Ferry</span><span class="wf-meta">due 2026-12-12</span></li>
  <li class="wf-row"><span class="wf-text">L-20440 · A Field Guide to Moss</span><span class="wf-meta">due 2026-12-20</span></li>
</ul>`,
  items: {
    1: { name: "Status filter", kind: "toggle", default: "Open", rules: "One at a time." },
    2: {
      name: "Loan rows", kind: "list", desc: "Opens a loan",
      data: "Loan number, book, member and due date.",
      outcomes: [{ id: "open", type: "success", when: "a row is pressed", go: "S-04" }],
    },
    3: { name: "Export CSV", kind: "button", desc: "Saves the rows shown as a CSV file" },
    4: { name: "Online renewals", kind: "link", outcomes: [{ id: "renewals", type: "success", when: "pressed", go: "S-14" }] },
  },
  setup(screen) {
    screen.on(2, "click", () => screen.outcome("open"));
  },
});
