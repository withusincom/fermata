fermata.screen("S-03", {
  name: "Compare plans",
  purpose: "Puts two plans side by side.",
  pre: "Two plans are saved.",
  outcomes: [{ id: "few", type: "exception", when: "fewer than two are saved", text: "Goes back, and says why." }],
  device: "phone",
  version: 1,
  updated: "2026-12-20",
  html: `
    <h1 class="wf-title">Compare</h1>
    <ul class="wf-list"><li class="wf-row" data-n="1">Price</li><li class="wf-row" data-n="1">Data</li></ul>
    <button type="button" class="wf-button" data-n="2">Pick this one</button>
  `,
  items: {
    1: { name: "Rows", kind: "list", desc: "A row for each thing that differs.", data: "Price, data and calls." },
    2: {
      name: "Pick this one", kind: "button", desc: "Opens the plan picked.", unsure: "Does it save the plan too?",
      outcomes: [{ id: "picked", type: "success", when: "pressed", go: "S-02" }],
    },
  },
  setup(screen) { screen.on(2, "click", () => screen.outcome("picked")); },
});
