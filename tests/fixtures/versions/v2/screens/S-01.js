// The invite code (2) taken out, so Save, the list and Compare move up; Save renamed, its message
// changed, an outcome taken out and one added; a note added, not built yet; the name's rules changed.
const PLANS = ["Family", "Solo"];

fermata.screen("S-01", {
  name: "Save a plan",
  purpose: "Give the plan a name and a note, and save it.",
  pre: ["Signed in.", "A plan is picked."],
  device: "phone",
  version: 2,
  updated: "2026-12-26",
  html: `
    <input class="wf-input" data-n="1" placeholder="Name">
    <button type="button" class="wf-button is-primary" data-n="2">Save it</button>
    <ul class="wf-list"></ul>
    <button type="button" class="wf-link" data-n="4">Compare</button>
    <textarea class="wf-input" data-n="5" placeholder="Note"></textarea>
  `,
  items: {
    1: {
      name: "Name", kind: "input", desc: "What the plan is saved under.",
      rules: ["Up to 20 characters.", "Spaces at its ends go.", "Not one already used."],
    },
    2: {
      name: "Save it", kind: "button", desc: "Saves the plan.", unbuilt: true,
      outcomes: [
        { id: "saved", type: "success", when: "a name is written", go: "S-02" },
        { id: "no-name", type: "failure", when: "no name is written", message: "Give the plan a name" },
        { id: "used", type: "exception", when: "the name is used already", text: "The field says so.", unbuilt: true },
      ],
    },
    3: { name: "Saved plans", kind: "list", desc: "The plans saved so far.", data: "The user's plans, the newest first." },
    4: {
      name: "Compare", kind: "link", desc: "Opens the plans side by side.", want: "Say how many can be compared.",
      outcomes: [{ id: "compare", type: "success", when: "pressed", go: "S-04" }],
    },
    5: { name: "Note", kind: "input", desc: "A line about the plan.", rules: "Up to 80 characters.", unbuilt: "The app has no column for it yet (src/plan.js:12)." },
  },
  setup(screen) {
    document.querySelector(".wf-list").innerHTML = PLANS.map((plan) => `<li class="wf-row" data-n="3">${plan}</li>`).join("");
    screen.on(2, "click", () => screen.outcome(screen.el(1).value ? "saved" : "no-name"));
    screen.on(4, "click", () => screen.outcome("compare"));
  },
});
