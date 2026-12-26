fermata.screen("CLUB-02", {
  name: "Club details",
  purpose: "See when the club you joined meets next, then go write a review.",
  pre: "A member of that club",
  outcomes: [
    {
      id: "not-member", type: "exception", when: "Opened by someone who isn't in that club", text: "The book list opens instead", go: "CLUB-01",
      unsure: { text: "What should happen when someone who isn't in the club opens its details?", choices: ["Send them to the book list (Recommended)", "Show the club's details and a Join button"], risky: true },
    },
  ],
  device: "phone",
  version: 5,
  updated: "2026-12-12",
  html: `
    <div class="wf-bar">
      <button type="button" class="wf-link" data-n="1">← Book list</button>
    </div>
    <h1 class="wf-title"><span class="wf-sample">(Book title)</span> reading club</h1>
    <div class="wf-area" data-n="2">Next meeting date, place, pages to read</div>
    <button type="button" class="wf-button is-primary" data-n="3" style="margin-top:auto">Write a review</button>
  `,
  items: {
    1: { name: "Back", kind: "link", desc: "Go back to the book list", outcomes: [{ id: "back", type: "back", when: "When pressed", go: "CLUB-01" }] },
    2: { name: "Club info", kind: "area", desc: "See the next meeting's date, place and pages to read" },
    3: { name: "Write a review button", kind: "button", desc: "Go write a review of this book", outcomes: [{ id: "write", type: "success", when: "When pressed", go: "CLUB-03" }] },
  },
  setup(screen) {
    screen.on(1, "click", () => screen.outcome("back"));
    screen.on(3, "click", () => screen.outcome("write"));
  },
});
