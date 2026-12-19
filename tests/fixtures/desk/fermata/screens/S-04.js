fermata.screen("S-04", {
  name: "Loan",
  purpose: "One loan from start to end: who has the book, until when, what it costs if late, and who waits for it. Staff renew, return or write it off from here.",
  pre: ["Signed in as staff.", "The loan exists, open or closed."],
  device: "desktop",
  version: 3,
  updated: "2026-12-16",
  want: "Show the member's other open loans beside this one.",
  states: { open: "Open", overdue: "Overdue", returned: "Returned" },
  outcomes: [
    { id: "gone", type: "exception", when: "the loan number doesn't exist", text: "Loans opens in its place.", message: "That loan no longer exists.", go: "S-03" },
  ],
  html: `<div class="wf-bar">
  <button type="button" class="wf-link" data-n="1">Loans</button>
  <div style="display:flex; gap:8px; align-items:center">
    <button type="button" class="wf-button is-primary" data-n="4">Renew</button>
    <button type="button" class="wf-button" data-n="5">Return</button>
    <button type="button" class="wf-button" data-n="6">Mark lost</button>
    <select class="wf-select" data-n="7" style="width:120px"><option>More</option></select>
  </div>
</div>
<div class="wf-bar" style="justify-content:flex-start">
  <h1 class="wf-title" data-n="2">Loan L-20418</h1>
  <span class="wf-meta" data-n="3">Overdue</span>
</div>
<div style="display:grid; grid-template-columns:1fr 1fr; gap:16px">
  <section class="wf-list" style="display:flex; flex-direction:column; gap:8px; padding:16px">
    <span class="wf-meta">Member</span>
    <button type="button" class="wf-link" data-n="8" style="align-self:flex-start">Rosa Delgado</button>
    <span data-n="9">Card 2207 4413</span>
    <span data-n="10">rosa.d@example.org · 555-0142</span>
    <span class="wf-meta" data-n="11">No blocks</span>
  </section>
  <section class="wf-list" style="display:flex; flex-direction:column; gap:8px; padding:16px">
    <span class="wf-meta">Book</span>
    <button type="button" class="wf-link" data-n="12" style="align-self:flex-start">The Salt Road</button>
    <span data-n="13">Ines Moreau</span>
    <span data-n="14">Copy 2 · 3104 2271 88</span>
  </section>
</div>
<div style="display:grid; grid-template-columns:repeat(5, 1fr); gap:16px">
  <div class="wf-text"><span class="wf-meta">Loaned</span><span data-n="15">2026-11-08</span></div>
  <div class="wf-text"><span class="wf-meta">Due</span><span data-n="16">2026-12-06</span></div>
  <div class="wf-text"><span class="wf-meta">Returned</span><span data-n="17">–</span></div>
  <div class="wf-text"><span class="wf-meta">Renewals</span><span data-n="18">1 of 2</span></div>
  <div class="wf-text"><span class="wf-meta">Late</span><span data-n="19">9 days</span></div>
</div>
<div class="wf-bar" style="justify-content:flex-start">
  <span data-n="20">Fine: $4.50</span>
  <button type="button" class="wf-button" data-n="21">Take payment</button>
</div>
<div style="display:grid; grid-template-columns:1fr 1fr; gap:16px">
  <div class="wf-text">
    <span class="wf-meta">Waiting for this book</span>
    <ul class="wf-list" data-n="22"></ul>
    <p class="wf-empty" data-n="28" hidden>No one waits for it.</p>
  </div>
  <div class="wf-text">
    <span class="wf-meta">Staff note</span>
    <textarea class="wf-input" rows="4" data-n="24">Called on 2026-12-10, no answer.</textarea>
    <button type="button" class="wf-button" data-n="25" style="align-self:flex-end">Save note</button>
  </div>
</div>
<ul class="wf-list" data-n="26">
  <li class="wf-row"><span class="wf-text">2026-12-10 · Overdue notice sent</span></li>
  <li class="wf-row"><span class="wf-text">2026-11-29 · Renewed by Sam at the desk</span></li>
  <li class="wf-row"><span class="wf-text">2026-11-08 · Loaned by Kim</span></li>
</ul>
<button type="button" class="wf-link" data-n="27" style="align-self:flex-start">Print slip</button>`,
  items: {
    1: {
      name: "Back to loans", kind: "link",
      outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-03" }],
    },
    2: { name: "Loan number", kind: "display" },
    3: {
      name: "Status", kind: "display",
      desc: "Says where the loan stands",
      rules: ["Open until the due date.", "Overdue from the day after it.", "Returned once checked in, whatever the date."],
    },
    4: {
      name: "Renew", kind: "button",
      desc: "Moves the due date on by the loan period",
      pre: "The loan is open or overdue.",
      rules: ["Two renewals per loan at most.", "A renewal starts from today, not from the old due date (so a late renewal doesn't shorten the loan)."],
      process: "Saves the new due date. Writes a line in the history. Sends the member a notice.",
      outcomes: [
        { id: "renewed", type: "success", when: "pressed", text: "The due date moves 28 days on from today. The renewals count goes up by one.", message: "Renewed until {due}." },
        {
          id: "max", type: "failure", when: "the loan has been renewed twice already", message: "This loan can't be renewed again.",
          unsure: { text: "Can a supervisor renew a third time?", choices: ["No, never (Recommended)", "Yes, with a reason"] },
        },
        {
          id: "held", type: "failure", when: "someone waits for the book", message: "Someone is waiting for this book.",
          unsure: { text: "Should a member be able to renew a book another member holds, if they pay a fee?", choices: ["No (Recommended)", "Yes, for a $1 fee"], risky: true },
        },
        { id: "renew-error", type: "error", when: "the server doesn't answer", message: "Couldn't renew. Try again." },
      ],
      na: { back: "Renews at once, with nothing to confirm", exception: "The screen's pre covers it" },
    },
    5: {
      name: "Return", kind: "button",
      desc: "Checks the book in from this screen, as the returns desk does",
      outcomes: [
        { id: "returned", type: "success", when: "pressed and confirmed", text: "The status becomes Returned. Its date is today.", message: "Checked in." },
        { id: "cancel", type: "back", when: "the confirmation is cancelled", text: "Nothing changes." },
        { id: "return-error", type: "error", when: "the server doesn't answer", message: "Couldn't check it in. Try again." },
      ],
    },
    6: {
      name: "Mark lost", kind: "button",
      desc: "Writes the copy off as lost",
      want: "New: mark the copy lost and bill the member its replacement price.",
      outcomes: [
        { id: "lost", type: "success", when: "pressed and confirmed", text: "The copy leaves the catalog. A fine of its price is added.", message: "Marked as lost." },
      ],
    },
    7: {
      name: "More", kind: "select",
      desc: "Less common actions",
      data: ["Change due date", "Move to another member", "Delete loan"],
      rules: "Delete loan shows only to supervisors.",
    },
    8: {
      name: "Member", kind: "link",
      outcomes: [{ id: "member", type: "success", when: "pressed", go: "S-05" }],
    },
    9: { name: "Card number", kind: "display" },
    10: { name: "Contact", kind: "display", data: "Email, then phone. Either may be missing." },
    11: {
      name: "Blocks", kind: "display",
      desc: "Says why the member can't borrow, if they can't",
      rules: ["A fine over $10 blocks borrowing.", "An expired card blocks borrowing."],
    },
    12: {
      name: "Book title", kind: "link",
      outcomes: [{ id: "book", type: "success", when: "pressed", go: "S-06" }],
    },
    13: { name: "Author", kind: "display" },
    14: { name: "Copy and barcode", kind: "display" },
    15: { name: "Loaned on", kind: "display" },
    16: {
      name: "Due date", kind: "display",
      rules: ["28 days after the loan or the last renewal.", "A day the library is closed moves it to the next open day."],
    },
    17: { name: "Returned on", kind: "display", default: "A dash while the loan is open." },
    18: { name: "Renewals", kind: "display", data: "Renewals used, of the two allowed." },
    19: { name: "Days late", kind: "display", rules: "Closed days don't count." },
    20: {
      name: "Fine", kind: "display",
      desc: "What the member owes for this loan",
      data: "The fine in dollars.",
      process: "Adds 50 cents a day late, up to the copy's price. Stops once the book is returned.",
    },
    21: {
      name: "Take payment", kind: "button",
      outcomes: [{ id: "pay", type: "success", when: "pressed", go: "S-10" }],
    },
    22: {
      name: "Waiting list", kind: "list",
      desc: "Who waits for this book, and in what order",
      data: "Each hold's member and the day they asked.",
      rules: "The first in the list gets the book when it comes back.",
      outcomes: [{ id: "nobody", type: "empty", when: "no one waits for it", show: 28 }],
    },
    23: { name: "A hold", kind: "item", desc: "One member waiting" },
    24: {
      name: "Staff note", kind: "input",
      desc: "A note for other staff about this loan",
      rules: ["Up to 500 characters.", "Only staff see it."],
      unsure: { text: "Should the member see the note on their own loan page?", choices: ["No, staff only (Recommended)", "Yes, as written"] },
    },
    25: {
      name: "Save note", kind: "button",
      outcomes: [
        { id: "saved", type: "success", when: "pressed", message: "Note saved." },
        { id: "too-long", type: "failure", when: "the note is over 500 characters", message: "Keep the note under 500 characters." },
      ],
    },
    26: { name: "History", kind: "list", data: "Each change to the loan, the newest first, with who made it." },
    27: { name: "Print slip", kind: "link", desc: "Prints a slip with the due date for the member" },
    28: { name: "No one waits", kind: "message" },
  },
  setup(screen) {
    screen.el(22).innerHTML = ["Lena Ward · asked 2026-11-30", "Omar Price · asked 2026-12-02"]
      .map((text) => `<li class="wf-row" data-n="23"><span class="wf-text">${text}</span></li>`).join("");
    screen.on(4, "click", () => screen.outcome("renewed", { due: "2026-12-30" }));
  },
});
