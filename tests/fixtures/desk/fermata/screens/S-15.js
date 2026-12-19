fermata.screen("S-15", {
  name: "Member form",
  purpose: "Sign up a new member, or change a member's details. One long form, saved at once.",
  device: "desktop",
  version: 1,
  updated: "2026-12-16",
  html: `<div class="wf-bar"><h1 class="wf-title">New member</h1><button type="button" class="wf-link" data-n="1">Cancel</button></div>
<form style="display:flex; flex-direction:column; gap:20px; width:560px">
  <label class="wf-text">First name<input class="wf-input" data-n="2"></label>
  <label class="wf-text">Last name<input class="wf-input" data-n="3"></label>
  <label class="wf-text">Date of birth<input class="wf-input" data-n="4" placeholder="YYYY-MM-DD"></label>
  <label class="wf-text">Card type<select class="wf-select" data-n="5"><option>Adult</option><option>Child</option><option>Visitor</option></select></label>
  <label class="wf-text">Street and number<input class="wf-input" data-n="6"></label>
  <label class="wf-text">Town<input class="wf-input" data-n="7"></label>
  <label class="wf-text">Postcode<input class="wf-input" data-n="8"></label>
  <label class="wf-text">Email<input class="wf-input" data-n="9"></label>
  <label class="wf-text">Phone<input class="wf-input" data-n="10"></label>
  <fieldset class="wf-text" data-n="11" style="margin:0; padding:16px; border:1px solid var(--wf-line); border-radius:8px">
    <legend class="wf-meta">For a child's card</legend>
    <label class="wf-text">Guardian's name<input class="wf-input"></label>
    <label class="wf-text">Guardian's phone<input class="wf-input"></label>
  </fieldset>
  <div class="wf-bar"><span>Send due-date reminders</span><input type="checkbox" class="wf-toggle" data-n="12" checked></div>
  <div class="wf-bar"><span>Send news from the library</span><input type="checkbox" class="wf-toggle" data-n="13"></div>
  <div class="wf-area" data-n="14">Photo</div>
  <label class="wf-text">Notes<textarea class="wf-input" rows="3" data-n="15"></textarea></label>
  <button type="button" class="wf-button is-primary" data-n="16">Save member</button>
</form>`,
  items: {
    1: { name: "Cancel", kind: "link", outcomes: [{ id: "cancel", type: "back", when: "pressed", text: "Nothing is saved." }] },
    2: { name: "First name", kind: "input", rules: "Required." },
    3: { name: "Last name", kind: "input", rules: "Required." },
    4: { name: "Date of birth", kind: "input", rules: ["Required.", "A child's card under 16."] },
    5: { name: "Card type", kind: "select", default: "Adult", data: ["Adult", "Child", "Visitor"] },
    6: { name: "Street and number", kind: "input", rules: "Required, except on a visitor's card." },
    7: { name: "Town", kind: "input" },
    8: { name: "Postcode", kind: "input", rules: "Five digits." },
    9: { name: "Email", kind: "input", rules: "An email or a phone number, at least one." },
    10: { name: "Phone", kind: "input" },
    11: { name: "Guardian", kind: "area", desc: "Who answers for a child's card", rules: "Shown only for a child's card." },
    12: { name: "Reminders", kind: "toggle", default: "On" },
    13: { name: "News", kind: "toggle", default: "Off" },
    14: { name: "Photo", kind: "area", want: "Take the photo with the desk camera." },
    15: { name: "Notes", kind: "input" },
    16: {
      name: "Save member", kind: "button",
      outcomes: [
        { id: "saved", type: "success", when: "pressed with every required field filled", go: "S-05", message: "Member saved." },
        { id: "missing", type: "failure", when: "a required field is empty", text: "The first empty field is marked and takes the focus." },
      ],
    },
  },
});
