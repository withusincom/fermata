fermata.screen("S-12", {
  name: "Reports",
  purpose: "Loan counts for a period, and the loans kept longest.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  unsure: "Should reports count loans renewed online?",
  html: `<select class="wf-select" data-n="1" style="width:200px"><option>This month</option></select>
<ul class="wf-list" data-n="2"><li class="wf-row">L-20418 · 41 days</li></ul>
<button type="button" class="wf-link" data-n="3">Activity</button>`,
  items: {
    1: { name: "Period", kind: "select", default: "This month" },
    2: { name: "Longest loans", kind: "list", outcomes: [{ id: "loan", type: "success", when: "a row is pressed", go: "S-04" }] },
    3: { name: "Activity", kind: "link", outcomes: [{ id: "activity", type: "success", when: "pressed", go: "S-13" }] },
  },
});
