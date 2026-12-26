fermata.screen("MY-01", {
  name: "My bookings",
  purpose: "Someone logged in sees their bookings and logs out.",
  pre: "Logged in",
  outcomes: [
    {
      id: "need-login", type: "exception", when: "Opened without logging in",
      text: "The login screen opens, with no message. After logging in, the seat list comes, not this screen",
      go: "AUTH-01", from: ["src/main.js:14", "src/router.js:23", "src/router.js:24", "src/screens/login.js:52"],
    },
  ],
  version: 4,
  updated: "2026-12-10",
  source: "src/screens/my-reservations.js",
  route: "#/me",
  url: "/#/me",
  seen: "2026-12-09",
  states: { ok: "Has bookings", empty: "No bookings" },
  html: `<div class="wf-bar">
  <h1 class="wf-title">My bookings</h1>
  <button type="button" class="wf-link" data-n="1">See seats</button>
</div>
<ul data-n="2" class="wf-list"></ul>
<p data-n="3" class="wf-empty" hidden></p>
<button type="button" class="wf-button" data-n="4" style="margin-top:auto">Log out</button>`,
  items: {
    1: {
      name: "See seats link", kind: "link",
      desc: "Go to the seat list",
      outcomes: [{ id: "to-seats", type: "success", when: "When pressed", go: "SEAT-01", from: "src/screens/my-reservations.js:23", how: "Press See seats" }],
    },
    2: {
      name: "Booking list", kind: "list",
      desc: "See the bookings I made",
      rules: [
        "The latest start first",
        "Every booking at once",
        "Only my bookings show (those saved with my email)",
        "Past bookings stay; none are removed. There is no button to cancel or change a booking",
      ],
      data: "Each booking's seat name, date and start and end times, as in 'Dec 9, 14:30–16:30'",
      from: ["src/screens/my-reservations.js:8", "src/screens/my-reservations.js:12", "src/screens/my-reservations.js:15"],
      outcomes: [
        {
          id: "empty", type: "empty", when: "If there are no bookings", message: "No bookings yet.", show: 3,
          from: ["src/screens/my-reservations.js:11", "src/messages.js:17"], how: "Pick the 'No bookings' state",
        },
      ],
    },
    3: {
      name: "No bookings message", kind: "message",
      desc: "Says there are no bookings",
      pre: "When there are no bookings",
      from: "src/screens/my-reservations.js:10",
    },
    4: {
      name: "Log out button", kind: "button",
      desc: "Log out",
      process: "Clears the login state saved in this browser",
      from: ["src/screens/my-reservations.js:31", "src/session.js:13"],
      outcomes: [{ id: "logout", type: "success", when: "When pressed", text: "The login screen opens", go: "AUTH-01", from: "src/screens/my-reservations.js:31", how: "Press Log out" }],
      na: {
        failure: "Takes no input",
        back: "It logs out at once, with no confirm to give up",
        error: "It asks the server nothing, only clears the login state in this browser",
        exception: "This screen opens only when logged in: nothing blocks it",
      },
    },
  },
  setup(screen) {
    const pad = (n) => String(n).padStart(2, "0");
    const t = (d) => pad(d.getHours()) + ":" + pad(d.getMinutes());
    const day = (d) => d.toLocaleString("en", { month: "short" }) + " " + d.getDate();
    const now = Date.now();
    const H = 60 * 60 * 1000;
    const rows = [
      { seat: "B1", start: new Date(now), hours: 2 },
      { seat: "A1", start: new Date(now - 26 * H), hours: 4 },
      { seat: "A3", start: new Date(now - 50 * H), hours: 1 },
    ];
    screen.on(1, "click", () => screen.outcome("to-seats"));
    screen.on(4, "click", () => screen.outcome("logout"));
    if (screen.state === "empty") {
      screen.outcome("empty");
      return;
    }
    screen.el(2).innerHTML = rows.map((r) => `
      <li class="wf-row">
        <div class="wf-text"><strong class="wf-sample">${r.seat}</strong><span class="wf-meta wf-sample">${day(r.start)}, ${t(r.start)}–${t(new Date(r.start.getTime() + r.hours * H))}</span></div>
      </li>`).join("");
  },
});
