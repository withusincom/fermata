fermata.screen("S-14", {
  name: "Renewals",
  purpose: "Renewals members asked for online, to approve or refuse.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<ul class="wf-list" data-n="1"><li class="wf-row">L-20433 · Amir Haddad</li></ul>
<button type="button" class="wf-button" data-n="2">Approve all</button>`,
  items: {
    1: { name: "Renewal requests", kind: "list", outcomes: [{ id: "loan", type: "success", when: "a request is pressed", go: "S-04" }] },
    2: { name: "Approve all", kind: "button" },
  },
});
