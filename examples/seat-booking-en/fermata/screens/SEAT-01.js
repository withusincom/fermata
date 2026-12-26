fermata.screen("SEAT-01", {
  name: "Seat list",
  purpose: "See how many seats are free and look at All or Free seats. Pressing a seat opens its details to start booking.",
  version: 4,
  updated: "2026-12-10",
  source: "src/screens/seats.js",
  route: "#/seats",
  url: "/#/seats",
  seen: "2026-12-09",
  states: { ok: "Normal", nofree: "No free seats", empty: "No seats" },
  html: `<div class="wf-bar">
  <h1 class="wf-title">Seats</h1>
  <button type="button" class="wf-link" data-n="1">My bookings</button>
</div>
<p data-n="2"><span class="wf-sample">5</span> free seats left</p>
<div class="wf-bar" data-n="3">
  <button type="button" class="wf-button is-primary" data-view="all">All</button>
  <button type="button" class="wf-button" data-view="free">Free</button>
</div>
<ul data-n="4" class="wf-list"></ul>
<p data-n="6" class="wf-empty" hidden></p>`,
  items: {
    1: {
      name: "My bookings link", kind: "link",
      desc: "Go to My bookings",
      outcomes: [{ id: "to-me", type: "success", when: "When pressed", go: "MY-01", from: "src/screens/seats.js:24" }],
    },
    2: {
      name: "Free seat count", kind: "display",
      desc: "See how many seats are free now",
      data: "The number of seats whose status is 'Free'. It reads 'N free seats left'",
      from: "src/screens/seats.js:18",
    },
    3: {
      name: "View switch", kind: "toggle",
      desc: "Switch between every seat and the free seats only",
      default: "All",
      rules: "All shows every seat; Free shows only the seats whose status is 'Free'",
      from: "src/screens/seats.js:40",
      outcomes: [
        {
          id: "view", type: "success", when: "When 'All' or 'Free' is pressed",
          text: "The one pressed shows as pressed. All → Free leaves the free seats only; Free → All shows every seat again",
          from: ["src/screens/seats.js:55", "src/screens/seats.js:57", "src/screens/seats.js:59"], how: "Press 'Free'",
        },
        { id: "view-free", type: "empty", when: "If no seat is free while viewing 'Free'", message: "No free seats right now.", show: 6, from: ["src/screens/seats.js:32", "src/screens/seats.js:50"], how: "Pick the 'No free seats' state, then press 'Free'" },
      ],
      na: {
        failure: "All and Free are the only values to pick",
        back: "It switches at once, with no step to give up",
        error: "It picks from the seats already loaded and asks the server nothing",
        exception: "It works without logging in, and nothing blocks it",
      },
    },
    4: {
      name: "Seat list", kind: "list",
      desc: "See each seat's name, zone and status",
      rules: ["In the order of the seat data", "Every seat at once"],
      data: "Each seat's name, zone and status (Free, In use, Closed)",
      from: ["src/screens/seats.js:3", "src/screens/seats.js:41"],
      outcomes: [
        {
          id: "no-seats", type: "empty", when: "If there is no seat to show (the same when the seats can't load)", text: "The list is just empty, with no message. 0 seats show as free",
          from: ["src/screens/seats.js:15", "src/screens/seats.js:41"], how: "Pick the 'No seats' state",
        },
      ],
      unsure: { text: "Today, if the seats can't load, the list is just empty and 0 seats show as free. Add a message for it?", choices: ["Add a message that the seats couldn't load (Recommended)", "Leave it as it is today"] },
    },
    5: {
      name: "Seat row", kind: "item",
      desc: "Press a seat to see its details",
      rules: "Seats in use or closed can be pressed too, to see their details",
      from: "src/screens/seats.js:43",
      outcomes: [{ id: "open", type: "success", when: "When a seat is pressed", go: "SEAT-02", from: "src/screens/seats.js:43", how: "Press a seat row" }],
    },
    6: {
      name: "No free seats message", kind: "message",
      desc: "Says no seat is free",
      pre: "While viewing 'Free' with no seat free",
      from: "src/screens/seats.js:50",
    },
  },
  setup(screen) {
    const LABEL = { free: "Free", taken: "In use", closed: "Closed" };
    let seats = [
      { name: "A1", zone: "Quiet room", status: "free" },
      { name: "A2", zone: "Quiet room", status: "taken" },
      { name: "A3", zone: "Quiet room", status: "free" },
      { name: "A4", zone: "Quiet room", status: "closed" },
      { name: "B1", zone: "Window", status: "free" },
      { name: "B2", zone: "Window", status: "taken" },
      { name: "B3", zone: "Window", status: "taken" },
      { name: "C1", zone: "Standing", status: "free" },
      { name: "C2", zone: "Standing", status: "taken" },
    ];
    if (screen.state === "nofree") seats = seats.map((s) => (s.status === "free" ? { ...s, status: "taken" } : s));
    if (screen.state === "empty") seats = [];
    const freeCount = seats.filter((s) => s.status === "free").length;
    screen.el(2).querySelector(".wf-sample").textContent = freeCount;

    let view = "all";
    const draw = (pressed) => {
      const shown = view === "free" ? seats.filter((s) => s.status === "free") : seats;
      screen.el(4).innerHTML = shown.map((s) => `
        <li class="wf-row" data-n="5">
          <div class="wf-text"><strong class="wf-sample">${s.name}</strong><span class="wf-meta wf-sample">${s.zone}</span></div>
          <span class="wf-meta">${LABEL[s.status]}</span>
        </li>`).join("");
      if (view === "free" && shown.length === 0) screen.outcome("view-free");
      else if (pressed) screen.outcome("view");
      else screen.el(6).hidden = true;
    };

    screen.el(3).querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => {
        view = button.dataset.view;
        screen.el(3).querySelectorAll("[data-view]").forEach((b) => b.classList.toggle("is-primary", b === button));
        draw(true);
      });
    });
    screen.on(1, "click", () => screen.outcome("to-me"));
    screen.on(5, "click", () => screen.outcome("open"));
    draw();
    if (screen.state === "empty") screen.outcome("no-seats");
  },
});
