fermata.screen("S-02", {
  name: "Today",
  purpose: "What the desk opens on: loans overdue, holds ready to collect and the returns waiting to be checked in.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<div class="wf-bar"><h1 class="wf-title">Today</h1><input class="wf-input" data-n="1" placeholder="Search members, books or loans" style="width:360px"></div>
<div style="display:grid; grid-template-columns:2fr 1fr; gap:16px">
  <ul class="wf-list" data-n="2">
    <li class="wf-row"><span class="wf-text">The Salt Road · Rosa Delgado</span><span class="wf-meta">9 days late</span></li>
    <li class="wf-row"><span class="wf-text">Night Ferry · Amir Haddad</span><span class="wf-meta">3 days late</span></li>
  </ul>
  <div style="display:flex; flex-direction:column; gap:12px">
    <button type="button" class="wf-button" data-n="3">Holds ready: 4</button>
    <button type="button" class="wf-button is-primary" data-n="4">Returns desk</button>
    <button type="button" class="wf-link" data-n="5">Notices sent today</button>
  </div>
</div>`,
  items: {
    1: { name: "Search", kind: "input", desc: "Finds a member, a book or a loan", outcomes: [{ id: "search", type: "success", when: "Enter is pressed", go: "S-07" }] },
    2: {
      name: "Overdue loans", kind: "list", desc: "Opens a loan that is past its due date",
      data: "Loans past their due date, the latest first.",
      outcomes: [{ id: "open", type: "success", when: "a row is pressed", go: "S-04" }],
    },
    3: { name: "Holds ready", kind: "button", outcomes: [{ id: "holds", type: "success", when: "pressed", go: "S-09" }] },
    4: { name: "Returns desk", kind: "button", outcomes: [{ id: "returns", type: "success", when: "pressed", go: "S-11" }] },
    5: { name: "Notices", kind: "link", outcomes: [{ id: "notices", type: "success", when: "pressed", go: "S-08" }] },
  },
  setup(screen) {
    screen.on(2, "click", () => screen.outcome("open"));
  },
});
