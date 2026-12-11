// The controls a wireframe has, some set by setup (a typed value, a picked option, a box ticked),
// for export.mjs to carry into its SVG and PDF: inputs, a dropdown, toggles on and off, a checkbox
// and radios, a text that wraps, a link, a disabled and a primary button, an icon, a picture's
// place, a rough place and a message shown in one state. Part 3 has a want of its own, part 6 an
// unsure.
fermata.screen("S-01", {
  name: "Profile",
  purpose: "Change the name, the e-mail and the reminders, then save.",
  device: "phone",
  version: 1,
  updated: "2026-12-09",
  states: { ok: "Saved", failed: "Not saved" },
  html: `
    <div class="wf-bar">
      <h1 class="wf-title">Profile &amp; <em>you</em></h1>
      <button type="button" class="wf-link" data-n="1">Done</button>
    </div>
    <input class="wf-input" data-n="2" placeholder="Your name">
    <input class="wf-input" data-n="3" placeholder="E-mail">
    <select class="wf-select" data-n="4"><option>Daily</option><option>Weekly</option><option>Never</option></select>
    <label class="wf-bar">Reminders <input type="checkbox" class="wf-toggle" data-n="5" checked></label>
    <label class="wf-bar">Sounds <input type="checkbox" class="wf-toggle" data-n="6"></label>
    <div class="wf-bar">
      <label><input type="checkbox" data-n="7"> Show my plans</label>
      <span><label><input type="radio" name="size" data-n="8"> Small</label> <label><input type="radio" name="size" data-n="8" checked> Large</label></span>
    </div>
    <p class="wf-meta" data-n="9">A line of help long enough to wrap onto a second line in the phone, kept where the page breaks it.</p>
    <div class="wf-area" data-n="10">Profile photo</div>
    <div class="wf-rough">Badges earned, as the app lists them</div>
    <p class="wf-empty" data-n="11" hidden></p>
    <div class="wf-bar">
      <button type="button" class="wf-button" data-n="12" disabled>Delete</button>
      <button type="button" class="wf-button is-primary" data-n="13"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M4 12l5 5L20 6"/></svg> Save</button>
    </div>
  `,
  items: {
    1: { name: "Done", kind: "link" },
    2: { name: "Name", kind: "input", default: "Empty, with the hint 'Your name'" },
    3: { name: "E-mail", kind: "input", default: "The member's e-mail", want: "Shown filled in" },
    4: { name: "Reminders how often", kind: "select", default: "Weekly" },
    5: { name: "Reminders", kind: "toggle", default: "On" },
    6: { name: "Sounds", kind: "toggle", default: "Off", unsure: "Off or on for new members?" },
    7: { name: "Show my plans", kind: "toggle", default: "Ticked" },
    8: { name: "Size", kind: "select", default: "Large" },
    9: { name: "Help", kind: "message" },
    10: { name: "Photo", kind: "area" },
    11: { name: "Error", kind: "message" },
    12: { name: "Delete", kind: "button", rules: "Only for a member with no plans" },
    13: {
      name: "Save", kind: "button",
      outcomes: [
        { id: "saved", type: "success", when: "pressed", message: "Saved" },
        { id: "failed", type: "failure", when: "the save fails", message: "Couldn't save the profile", show: 11, how: "Pick the state Not saved" },
      ],
    },
  },
  setup(screen) {
    screen.el(3).value = "ann@example.com";
    screen.el(4).selectedIndex = 1;
    screen.el(7).checked = true;
    if (screen.state === "failed") screen.outcome("failed");
    screen.on(13, "click", () => screen.outcome("saved"));
  },
});
