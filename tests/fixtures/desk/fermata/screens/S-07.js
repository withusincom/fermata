fermata.screen("S-07", {
  name: "Search",
  purpose: "Results for what was typed, members, books and loans apart.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<input class="wf-input" data-n="1" value="salt road">
<ul class="wf-list" data-n="2"><li class="wf-row">Loan L-20418 · The Salt Road</li><li class="wf-row">Book · The Salt Road</li></ul>
<p class="wf-empty" data-n="3" hidden>Nothing found.</p>`,
  items: {
    1: { name: "Query", kind: "input", rules: "Two characters at least." },
    2: { name: "Loan results", kind: "list", outcomes: [{ id: "loan", type: "success", when: "a loan is pressed", go: "S-04" }] },
    3: { name: "Nothing found", kind: "message" },
  },
});
