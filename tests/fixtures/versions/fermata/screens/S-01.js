// As it is before the change: v2/screens/S-01.js takes part 2 out, so 3, 4 and 5 move up, changes
// what is 3 here, and adds a part.
const PLANS = ["Family", "Solo"];

fermata.screen("S-01", {
  name: "Save a plan",
  purpose: "Give the plan a name and save it.",
  pre: ["Signed in.", "A plan is picked."],
  device: "phone",
  version: 1,
  updated: "2026-12-20",
  html: `
    <input class="wf-input" data-n="1" placeholder="Name">
    <input class="wf-input" data-n="2" placeholder="Invite code">
    <button type="button" class="wf-button is-primary" data-n="3">Save</button>
    <ul class="wf-list"></ul>
    <button type="button" class="wf-link" data-n="5">Compare</button>
  `,
  items: {
    1: {
      name: "Name", kind: "input", desc: "What the plan is saved under.",
      rules: ["Latin letters only.", "Up to 20 characters.", "Spaces at its ends go."],
    },
    2: { name: "Invite code", kind: "input", desc: "Fills in who invited you.", rules: "Six digits.", want: "Read it from the link." },
    3: {
      name: "Save", kind: "button", desc: "Saves the plan.",
      outcomes: [
        { id: "saved", type: "success", when: "a name is written", go: "S-02" },
        { id: "no-name", type: "failure", when: "no name is written", message: "Write a name" },
        { id: "slow", type: "loading", when: "it takes over a second", text: "The button waits." },
      ],
    },
    4: { name: "Saved plans", kind: "list", desc: "The plans saved so far.", data: "The user's plans, the newest first." },
    5: {
      name: "Compare", kind: "link", desc: "Opens the plans side by side.",
      outcomes: [{ id: "compare", type: "success", when: "pressed", go: "S-03" }],
    },
  },
  setup(screen) {
    document.querySelector(".wf-list").innerHTML = PLANS.map((plan) => `<li class="wf-row" data-n="4">${plan}</li>`).join("");
    screen.on(3, "click", () => screen.outcome(screen.el(1).value ? "saved" : "no-name"));
    screen.on(5, "click", () => screen.outcome("compare"));
  },
});
