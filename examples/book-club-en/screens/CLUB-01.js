fermata.screen("CLUB-01", {
  name: "Book list",
  purpose: "The first screen you see when you open the app. Pick a book to read with a club.",
  device: "phone",
  version: 4,
  updated: "2026-12-10",
  states: { ok: "Normal", loading: "Loading", failed: "Couldn't load", "no-books": "No books", "join-error": "Couldn't join" },
  html: `
    <input data-n="1" class="wf-input" placeholder="Search by title or author" maxlength="50">
    <ul data-n="2" class="wf-list"></ul>
    <p data-n="3" class="wf-empty" hidden></p>
  `,
  items: {
    1: {
      name: "Search", kind: "input",
      desc: "Find a book by its title or author",
      pre: "Once the book list has loaded with a book in it (not while it loads, if it couldn't load, or with no books)",
      default: "Empty, with the hint 'Search by title or author'",
      rules: ["Not required", "Any format", "Takes up to 50 characters"],
      process: [
        "Looks for the search text in titles and authors, spaces at either end left out, capitals or not",
        "Looks only in the list already loaded, without asking the server",
      ],
      outcomes: [
        { id: "found", type: "success", when: "With each letter typed", text: "Only books whose title or author contains the search text stay", how: "Type 'Hesse'" },
        { id: "none", type: "empty", when: "When no book matches", message: "No books match", show: 3, how: "Type 'zzz'" },
        { id: "cleared", type: "back", when: "When the search text is all deleted", text: "Every book shows again", how: "Delete all the letters typed" },
        { id: "blank", type: "exception", when: "When only spaces are typed", text: "Taken as no search text: every book shows", how: "Type one space" },
      ],
      na: { failure: "Any text is taken", error: "Asks the server nothing" },
      example: "Typing 'Hesse' leaves only Demian; deleting every letter shows all six books again",
    },
    2: {
      name: "Book list", kind: "list",
      desc: "See the books with a meeting set, and pick one to join",
      default: "With no search text, every book with a meeting set",
      rules: [
        "Soonest next meeting first; on the same date, by title from A to Z",
        "Up to 20 books at once, and 20 more on scrolling to the end",
        "A book whose next meeting has passed doesn't show",
      ],
      data: "Each row: the title, and under it the author and the next meeting date",
      outcomes: [
        { id: "loading", type: "loading", when: "While the book list loads", message: "Loading books", show: 3, how: "Pick the 'Loading' state" },
        { id: "failed", type: "error", when: "If the book list can't load", message: "Couldn't load the books. Please open the app again in a moment", show: 3, text: "The list stays empty, and the search box can't be typed in", how: "Pick the 'Couldn't load' state" },
        { id: "no-books", type: "empty", when: "If no book has a meeting set", message: "No book has a meeting set yet", show: 3, how: "Pick the 'No books' state" },
      ],
      unsure: { text: "How many books should show at once?", choices: ["20 at a time, more on scrolling to the end (Recommended)", "All of them at once"] },
    },
    3: {
      name: "Status message", kind: "message",
      desc: "Says, where the list goes, what state the list is in",
      pre: "While the list loads, if it couldn't load, or with no book to show",
    },
    4: {
      name: "Join button", kind: "button",
      desc: "Join the club of the book picked",
      default: "'Join' on every row of the list",
      rules: "Pressed twice, it joins once",
      process: ["Asks the server to join this book's club", "Can't be pressed again until the answer comes"],
      outcomes: [
        { id: "joined", type: "success", when: "When Join is pressed on a row", message: "You joined the club", go: "CLUB-02", how: "Press Join on the '1984' row" },
        { id: "join-error", type: "error", when: "If the server can't be reached or can't take the request", message: "Couldn't join. Please press it again in a moment", text: "The list and the search text stay, and Join can be pressed again", how: "Pick the 'Couldn't join' state" },
        { id: "already", type: "exception", when: "If you're in that club already", message: "You're in this club already", go: "CLUB-02", how: "Press Join on the 'Demian' row" },
      ],
      na: { failure: "Takes no input", back: "Joins at once, with no confirm to cancel" },
      unsure: { text: "Should a confirm show before joining?", choices: ["No, join at once (Recommended)", "Show 'Join this club?'"] },
      example: "Someone already in the Demian club presses Join again: 'You're in this club already' shows, and the club details open",
    },
  },
  setup(screen) {
    // The states where the list can't show have the same keys as their outcome ids.
    if (["loading", "failed", "no-books"].includes(screen.state)) {
      screen.el(1).disabled = true;
      screen.outcome(screen.state);
      return;
    }

    // Fake data. Every row's Join button uses data-n="4". You're in Demian's club already.
    const books = [
      { title: "1984", author: "George Orwell", meets: "2026-11-18" },
      { title: "Demian", author: "Hermann Hesse", meets: "2026-11-04", joined: true },
      { title: "Land", author: "Pak Kyongni", meets: "2026-11-27" },
      { title: "The Little Prince", author: "Antoine de Saint-Exupéry", meets: "2026-11-07" },
      { title: "The Stranger", author: "Albert Camus", meets: "2026-11-21" },
      { title: "The Old Man and the Sea", author: "Ernest Hemingway", meets: "2026-11-12" },
    ].sort((a, b) => a.meets.localeCompare(b.meets) || a.title.localeCompare(b.title, "en"));

    const day = (iso) => {
      const [y, m, d] = iso.split("-").map(Number);
      const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(y, m - 1, d).getDay()];
      const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
      return `${weekday}, ${month} ${d}`;
    };

    const row = (book) => `
      <li class="wf-row">
        <div class="wf-text">
          <strong class="wf-sample">${book.title}</strong>
          <span class="wf-meta wf-sample">${book.author} · ${day(book.meets)}</span>
        </div>
        <button type="button" class="wf-button" data-n="4" data-book="${books.indexOf(book)}">Join</button>
      </li>`;

    // Draws the list again, and returns the outcome id for that search text.
    const show = (query) => {
      const q = query.trim().toLowerCase();
      const hits = books.filter((b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
      screen.el(2).innerHTML = hits.map(row).join("");
      if (query === "") return "cleared";
      if (q === "") return "blank";
      return hits.length ? "found" : "none";
    };

    screen.on(1, "input", (event) => screen.outcome(show(event.target.value)));
    screen.on(4, "click", (event, el) => {
      if (screen.state === "join-error") screen.outcome("join-error");
      else if (books[Number(el.dataset.book)].joined) screen.outcome("already");
      else screen.outcome("joined");
    });
    show("");
    if (screen.state === "join-error") screen.outcome("join-error");
  },
});
