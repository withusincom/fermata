fermata.screen("S-11", {
  name: "Returns desk",
  purpose: "Check in returned books by scanning them, one after another.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<input class="wf-input" data-n="1" placeholder="Scan a barcode">
<button type="button" class="wf-link" data-n="2">Last: The Salt Road · L-20418</button>
<ul class="wf-list" data-n="3"><li class="wf-row">Night Ferry · 10:42</li></ul>`,
  items: {
    1: { name: "Barcode", kind: "input", rules: "Ten digits from the scanner." },
    2: { name: "Last return", kind: "link", outcomes: [{ id: "loan", type: "success", when: "pressed", go: "S-04" }] },
    3: { name: "Checked in today", kind: "list" },
  },
});
