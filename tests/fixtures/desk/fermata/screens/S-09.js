fermata.screen("S-09", {
  name: "Holds",
  purpose: "Books held for members, in the order they were asked for.",
  device: "desktop",
  version: 1,
  updated: "2026-12-15",
  html: `<ul class="wf-list" data-n="1"><li class="wf-row">Night Ferry · for Lena Ward · waits on L-20433</li></ul>
<button type="button" class="wf-button" data-n="2">Release hold</button>`,
  items: {
    1: { name: "Hold's loan", kind: "list", outcomes: [{ id: "loan", type: "success", when: "the loan it waits on is pressed", go: "S-04" }] },
    2: { name: "Release hold", kind: "button" },
  },
});
