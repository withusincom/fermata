fermata.screen("SEAT-03", {
  name: "Booking dialog",
  purpose: "Opens when Book is pressed on the seat details. Pick a duration and confirm. The booking starts right when confirmed.",
  version: 3,
  updated: "2026-12-10",
  source: "src/screens/reserve-dialog.js",
  route: "(a dialog over the seat details)",
  states: { ok: "Normal", limit: "Already booked 3 times today" },
  html: `<h1 class="wf-title">Confirm booking</h1>
<p data-n="1" class="wf-sample">A1 · Quiet room</p>
<div data-n="2" class="wf-text">
  <span class="wf-meta">Duration</span>
  <div class="wf-bar" style="justify-content:flex-start;gap:16px">
    <label><input type="radio" name="hours" value="1"> 1 hour</label>
    <label><input type="radio" name="hours" value="2" checked> 2 hours</label>
    <label><input type="radio" name="hours" value="4"> 4 hours</label>
  </div>
</div>
<p data-n="3" class="wf-empty" hidden></p>
<div class="wf-bar" style="margin-top:auto">
  <button type="button" class="wf-button" data-n="4">Cancel</button>
  <button type="button" class="wf-button is-primary" data-n="5">Confirm</button>
</div>`,
  items: {
    1: { name: "Seat name and zone", kind: "display", desc: "Check it is the seat to book", data: "The name and zone of the seat being booked", from: "src/screens/reserve-dialog.js:22" },
    2: {
      name: "Duration", kind: "select",
      desc: "Pick how long to use the seat",
      default: "2 hours",
      rules: "Pick 1, 2 or 4 hours. It starts when confirmed and ends the chosen hours after that",
      from: ["src/screens/reserve-dialog.js:7", "src/screens/reserve-dialog.js:8", "src/screens/reserve-dialog.js:49", "src/screens/reserve-dialog.js:50", "src/screens/reserve-dialog.js:51"],
    },
    3: {
      name: "Error message", kind: "message",
      desc: "Says no more bookings can be made",
      pre: "When Confirm is pressed with 3 bookings today already",
      from: ["src/screens/reserve-dialog.js:29", "src/screens/reserve-dialog.js:45"],
    },
    4: {
      name: "Cancel button", kind: "button",
      desc: "Give up booking",
      outcomes: [{ id: "cancel", type: "back", when: "When pressed", text: "Closes the dialog without booking. The seat details stay as they were", go: "SEAT-02", from: "src/screens/reserve-dialog.js:41", how: "Press Cancel" }],
    },
    5: {
      name: "Confirm button", kind: "button",
      desc: "Book the seat for the duration picked",
      rules: [
        "One person can book up to 3 times a day. With 3 bookings starting today already, no more can be made",
        "A booking can't be canceled or changed afterwards (My bookings has no button for it)",
        "Booking the same seat again for an overlapping time isn't blocked",
      ],
      process: ["Counts my bookings that start today", "With fewer than 3, saves the booking in this browser"],
      from: ["src/screens/reserve-dialog.js:9", "src/screens/reserve-dialog.js:11", "src/screens/reserve-dialog.js:12", "src/screens/reserve-dialog.js:13", "src/screens/reserve-dialog.js:44", "src/screens/reserve-dialog.js:52", "src/api.js:36"],
      outcomes: [
        {
          id: "limit", type: "exception", when: "If already booked 3 times today", message: "No more bookings today. You can book up to 3 times a day.", show: 3,
          from: ["src/screens/reserve-dialog.js:44", "src/screens/reserve-dialog.js:45", "src/messages.js:11"], how: "Pick the 'Already booked 3 times today' state",
        },
        {
          id: "ok", type: "success", when: "If within the limit", message: "Your seat is booked until {time}", go: "MY-01",
          text: "The dialog closes, a toast shows the end time, and My bookings opens",
          from: ["src/screens/reserve-dialog.js:52", "src/screens/reserve-dialog.js:59", "src/screens/reserve-dialog.js:60", "src/screens/reserve-dialog.js:61"],
          how: "Pick a duration, then press Confirm",
        },
      ],
      na: {
        failure: "The duration is always 1, 2 or 4 hours: nothing to refuse",
        back: "Giving up is the Cancel button's (4)",
        error: "It sends nothing to a server: it saves in this browser",
      },
    },
  },
  setup(screen) {
    if (screen.state === "limit") {
      screen.outcome("limit");
      screen.on(4, "click", () => screen.outcome("cancel"));
      screen.on(5, "click", () => screen.outcome("limit"));
      return;
    }
    screen.on(4, "click", () => screen.outcome("cancel"));
    screen.on(5, "click", () => {
      const checked = document.querySelector('input[name="hours"]:checked');
      const hours = Number(checked ? checked.value : 2);
      const end = new Date(Date.now() + hours * 60 * 60 * 1000);
      const pad = (n) => String(n).padStart(2, "0");
      screen.outcome("ok", { time: pad(end.getHours()) + ":" + pad(end.getMinutes()) });
    });
  },
});
