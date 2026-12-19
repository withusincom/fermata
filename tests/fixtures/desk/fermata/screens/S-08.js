fermata.screen("S-08", {
  name: "Notices",
  purpose: "Messages the system sent members today, and the ones that bounced.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<div class="wf-bar"><h1 class="wf-title">Notices</h1><button type="button" class="wf-button" data-n="2">Mark all read</button></div>
<ul class="wf-list" data-n="1"><li class="wf-row">Due tomorrow · L-20433</li><li class="wf-row">Overdue · L-20418</li></ul>`,
  items: {
    1: { name: "Due notices", kind: "list", outcomes: [{ id: "loan", type: "success", when: "a notice is pressed", go: "S-04" }] },
    2: { name: "Mark all read", kind: "button" },
  },
});
