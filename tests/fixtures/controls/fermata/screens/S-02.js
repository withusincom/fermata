// A desktop screen: a picture (an <img>, which the SVG holds a place for), members listed by
// setup, a text area with a value, a row wider than the frame (the SVG cuts it at the frame), and
// a table long enough to run onto more pages.
fermata.screen("S-02", {
  name: "Members",
  purpose: "See who is in the club, write them a note, and remove one.",
  device: "desktop",
  version: 1,
  updated: "2026-12-09",
  html: `
    <div class="wf-bar"><img data-n="15" alt="" width="40" height="40"><h1 class="wf-title" style="flex:1">Members</h1><button type="button" class="wf-button is-primary" data-n="1">Invite</button></div>
    <ul class="wf-list" data-n="2"></ul>
    <textarea class="wf-input" data-n="3" style="height:88px;padding:10px 14px" placeholder="A note to everyone"></textarea>
    <div class="wf-area" data-n="4" style="width:1200px">A row wider than the frame</div>
    <div class="wf-rough">Payments, as the app shows them</div>
    <div class="wf-bar" style="justify-content:flex-start;gap:28px">
      <span class="wf-meta" data-n="6">Rule 6</span><span class="wf-meta" data-n="7">Rule 7</span><span class="wf-meta" data-n="8">Rule 8</span>
      <span class="wf-meta" data-n="9">Rule 9</span><span class="wf-meta" data-n="10">Rule 10</span><span class="wf-meta" data-n="11">Rule 11</span>
      <span class="wf-meta" data-n="12">Rule 12</span><span class="wf-meta" data-n="13">Rule 13</span><span class="wf-meta" data-n="14">Rule 14</span>
    </div>
  `,
  items: {
    1: { name: "Invite", kind: "button", rules: ["Up to 50 members", "An invite lasts 7 days"] },
    2: { name: "Members", kind: "list", data: "Name and the date they joined, newest first" },
    3: { name: "Note", kind: "input", default: "Empty", rules: "At most 500 characters" },
    4: { name: "Wide row", kind: "area" },
    5: { name: "Remove", kind: "button", rules: ["Asks first", "Not the club's owner"] },
    6: { name: "Rule six", rules: ["A rule that makes the table longer", "Another line of it", "And one more"] },
    7: { name: "Rule seven", rules: ["A rule that makes the table longer", "Another line of it", "And one more"] },
    8: { name: "Rule eight", rules: ["A rule that makes the table longer", "Another line of it", "And one more"] },
    9: { name: "Rule nine", rules: ["A rule that makes the table longer", "Another line of it", "And one more"] },
    10: { name: "Rule ten", rules: ["A rule that makes the table longer", "Another line of it", "And one more"] },
    11: { name: "Rule eleven", rules: ["A rule that makes the table longer", "Another line of it", "And one more"] },
    12: { name: "Rule twelve", rules: ["A rule that makes the table longer", "Another line of it", "And one more"] },
    13: { name: "Rule thirteen", rules: ["A rule that makes the table longer", "Another line of it", "And one more"] },
    14: { name: "Rule fourteen", rules: ["A rule that makes the table longer", "Another line of it", "And one more"] },
    15: { name: "Club logo", kind: "display" },
  },
  setup(screen) {
    const people = [["Ann Lee", "2026-11-02"], ["Bo Kim", "2026-10-17"], ["Cy Park", "2026-09-30"]];
    screen.el(2).innerHTML = people.map(([name, joined]) => `
      <li class="wf-row">
        <div class="wf-text"><strong>${name}</strong><span class="wf-meta">Joined ${joined}</span></div>
        <button type="button" class="wf-button" data-n="5">Remove</button>
      </li>`).join("");
    screen.el(3).value = "See you on Friday.\nBring the book.";
  },
});
