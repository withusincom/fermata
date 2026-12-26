fermata.screen("SEAT-02", {
  name: "Seat details",
  purpose: "See the chosen seat's zone, outlet and status, and start booking. Book can be pressed only when the seat is free.",
  version: 3,
  updated: "2026-12-10",
  source: "src/screens/seat-detail.js",
  route: "#/seats/:id",
  url: "/#/seats/1",
  seen: "2026-12-09",
  states: {
    ok: "Logged in · Free",
    loggedout: "Logged out · Free",
    taken: "Seat in use",
    closed: "Closed seat",
    none: "No such seat number",
  },
  html: `<p data-n="1" class="wf-empty" hidden></p>
<h1 data-n="2" class="wf-title wf-sample">A1</h1>
<div data-n="3" class="wf-text">
  <span>Zone <strong class="wf-sample">Quiet room</strong></span>
  <span>Outlet <strong>Yes</strong></span>
  <span>Status <strong>Free</strong></span>
</div>
<p data-n="4" class="wf-empty" hidden></p>
<div class="wf-bar" style="margin-top:auto">
  <button type="button" class="wf-button" data-n="5">Back</button>
  <button type="button" class="wf-button is-primary" data-n="6">Book</button>
</div>`,
  items: {
    1: {
      name: "No such seat message", kind: "message",
      desc: "Says the seat in the address doesn't exist",
      pre: "When the seat number in the address doesn't exist",
      from: "src/screens/seat-detail.js:13",
    },
    2: { name: "Seat name", kind: "display", desc: "See which seat this is", data: "The seat's name (A1…)", from: "src/screens/seat-detail.js:26" },
    3: {
      name: "Seat info", kind: "display",
      desc: "See the seat's zone, outlet and status",
      data: ["Zone (Quiet room, Window, Standing)", "Outlet: Yes or No", "Status (Free, In use, Closed)"],
      from: ["src/screens/seat-detail.js:29", "src/screens/seat-detail.js:30", "src/screens/seat-detail.js:31"],
      outcomes: [
        {
          id: "no-seat", type: "failure", when: "If the seat number in the address doesn't exist (the same when the seats can't load)", message: "This seat doesn't exist.", show: 1,
          from: ["src/screens/seat-detail.js:13", "src/screens/seat-detail.js:15"], how: "Pick the 'No such seat number' state",
        },
      ],
    },
    4: {
      name: "Can't book message", kind: "message",
      desc: "Says this seat can't be booked now",
      pre: "When the seat is in use or closed",
      from: "src/screens/seat-detail.js:33",
    },
    5: {
      name: "Back button", kind: "button",
      desc: "Go back to the screen before",
      outcomes: [{ id: "back", type: "back", when: "When pressed", go: "SEAT-01", from: "src/screens/seat-detail.js:41", how: "Press Back" }],
    },
    6: {
      name: "Book button", kind: "button",
      desc: "Open the booking dialog for this seat",
      pre: "When the seat's status is 'Free' (it can't be pressed for a seat in use or closed)",
      process: "Checks whether you're logged in, from the login state saved in this browser",
      from: ["src/screens/seat-detail.js:24", "src/screens/seat-detail.js:36", "src/screens/seat-detail.js:43"],
      outcomes: [
        {
          id: "not-free", type: "exception", when: "If the seat is in use or closed (the button can't be pressed)", message: "This seat is not available to book right now.", show: 4,
          from: "src/screens/seat-detail.js:33", how: "Pick the 'Seat in use' or 'Closed seat' state",
        },
        {
          id: "login", type: "exception", when: "If pressed without logging in", text: "Goes to the login screen with no message. After logging in, it goes to the seat list, not this seat",
          go: "AUTH-01", from: ["src/screens/seat-detail.js:44", "src/screens/login.js:52"], how: "Pick the 'Logged out · Free' state, then press Book",
        },
        {
          id: "open", type: "success", when: "If pressed while logged in", text: "The booking dialog for this seat opens",
          go: "SEAT-03", from: "src/screens/seat-detail.js:47", how: "Press Book",
        },
      ],
      na: {
        failure: "Takes no input",
        back: "The dialog opens at once, with no step to give up",
        error: "It asks the server nothing, only reads the login state in this browser",
      },
    },
  },
  setup(screen) {
    const seats = {
      ok: { name: "A1", zone: "Quiet room", outlet: "Yes", status: "Free" },
      loggedout: { name: "A1", zone: "Quiet room", outlet: "Yes", status: "Free" },
      taken: { name: "A2", zone: "Quiet room", outlet: "Yes", status: "In use" },
      closed: { name: "A4", zone: "Quiet room", outlet: "No", status: "Closed" },
    };
    const state = screen.state || "ok";

    if (state === "none") {
      screen.el(2).hidden = true;
      screen.el(3).hidden = true;
      screen.el(6).hidden = true;
      screen.outcome("no-seat");
      screen.on(5, "click", () => screen.outcome("back"));
      return;
    }

    const seat = seats[state];
    screen.el(2).textContent = seat.name;
    screen.el(3).innerHTML = '<span>Zone <strong class="wf-sample">' + seat.zone + "</strong></span>"
      + "<span>Outlet <strong>" + seat.outlet + "</strong></span>"
      + "<span>Status <strong>" + seat.status + "</strong></span>";

    screen.on(5, "click", () => screen.outcome("back"));
    if (state === "taken" || state === "closed") {
      screen.el(6).disabled = true;
      screen.outcome("not-free");
      return;
    }
    screen.on(6, "click", () => screen.outcome(state === "loggedout" ? "login" : "open"));
  },
});
