# Screen file format

Read this before writing or changing a screen. Every field, value and class below comes from `assets/runtime/fermata.js` and `assets/runtime/fermata.css`; don't invent others.

## The screen file

- One file per screen, and per unit with no screen: `fermata/screens/<id>.js`. The id says what the file holds: capital letters (A–Z, whatever the spec's language), `-`, and a number of two digits or more, which starts at `01` for each prefix.

  | The file holds | Its id |
  | --- | --- |
  | a screen | the prefix of the entry page it mainly belongs to, two to four letters: `HOME-01`, `AUTH-01` (log in), `AUTH-02` (reset password), `CLUB-01`, `SEAT-01`, `MY-01` (my bookings), `ADM-01` (admin); never `RULE`, `JOB` or `COMM` (Community is `CMTY` or `FEED`, Jobs `WORK` or `HIRE`) |
  | what many screens share: a sidebar, a top bar, a tab bar, a footer (see Shared parts) | `COMM-01`, `COMM-02`, … |
  | the shared rules (`device: "none"`) | `RULE-01` |
  | work with no screen (`device: "none"`) | `JOB-01`, `JOB-02`, … |

  Each entry page in `flows.js` but `Shared` has a prefix of its own, which no other entry page has: with log in and sign up apart, `AUTH-01` and `JOIN-01`. A screen that several features or entry pages use has one id, under the entry page it mainly belongs to. A new one takes the number after the highest in use for its prefix (`SEAT-03` → `SEAT-04`); a number is never reused, and an id changes only with `version.mjs --rename` (see versions.js). A spec whose ids are `S-01`, `S-02`, … keeps them, and goes on with the next `S-NN`, until all of them are renamed (see Refining in SKILL.md): the two kinds never mix in one spec.
- A classic script (no `import`, `export` or modules) with a single call: `fermata.screen(id, def)`.
- `index.html` loads the runtime, then `flows.js`, then `versions.js` once there is one (see versions.js), then each screen file in order. The first screen loaded is the one the page opens on.
- At the page's top, a bar with the spec's title and Flow on the left, and what the colors stand for, the versions and Watch on the right. Under it, in one panel, the entry pages as folder tabs, the selected one's features as small capsules, the selected feature's `goal` in a faint line, and the current screen between cards of the screens that lead to it and those it leads to, the selected feature's first (each with a small preview, and the part that goes there: its `name`, or the outcome's `when` when more than one of its outcomes goes to a screen; back moves, the screen's own `outcomes` and a menu that four screens or more share left out; a unit with no screen right before or after it in the list gets a card too, without a preview; so does the next screen in the list while no move joins the two and the feature is `listed` or either isn't written yet, with a dashed line), then the spec; with no `flows.js`, a tab per screen in the bar. A screen's id at the end of the address, as in `#CLUB-01`, opens that screen, so a reload or a shared link keeps it; `#/flow` opens every screen with those same moves as lines, and beside each screen a tag for each `type` of outcome it has, from which the line of a move of that type leaves and which opens the first outcome of it (`other` has no tag). At first only the moves to the next screens show; those back, and those past a screen between, show as their screen or tag is pointed at, or all at once with All lines (Korean: 모든 선).
- The spec: the screen's own block, as a part's (see A number is a row): its id, name and version on the first line; under them its `purpose` (Korean: 기능 설명), its `pre` (사전조건), where it is entered from (들어오는 곳: a line for each other screen with parts that move to it, back moves left out: its id, a link to it, its name, and those parts' numbers and names), its own outcomes case by case, each with its `how` last, and its `unsure`; then the table, a part a block: its number, name and kind on the first line, which stays at the top while the block scrolls past, and under it, as wide as the table, what describes the part, each outcome with its `how` last (Korean: 테스트). A part of one name that moves to the screen from four other screens or more (a sidebar, a tab bar) is a menu they share: it shows once, after the other lines, as its numbers, its name and how many screens (`Sidebar · 24 screens`), the menus together on one line; which screens is in its tooltip, and printed, their ids are under it in small type.
- The spec's longer texts (the purpose, a part's `desc` and each line of its fields, an outcome's `text`, `want`, `unbuilt` and `unsure`) show a sentence a line. A sentence ends at `.`, `!` or `?` before a space (or `。`, `！` or `？`), never inside brackets or quotes, a number (`1.5`), an address (`example.com`) or an abbreviation (`e.g.`). Two lines or more show as a list, a dot before each. An aside in round brackets shows faint, and so does a sentence of a `want`, `unbuilt` or `unsure` that starts with `Today` or `Currently` (Korean: `지금은`, Chinese: `目前` or `现在`): today's behavior. A part shows its fields, its `want` or `unbuilt`, its outcomes case by case, its `unsure`, and its `example` last (see A number is a row); the screen's own block the same, with no `example`. An outcome shows its type and `when` on a first line, and after `when` what happens when it is one sentence; under them what happens when it is more, a sentence a line, its message, its move, and how to test it last. A `want`, an `unbuilt` with a text and an `unsure` each show in a box, their text under the tag. Names, `when`, messages and memos stay whole, and so does a text while it is changed on the page. The PDF shows the same. The files stay as they are written.
- With two `states` or more, the page shows only what the state picked has: on the wireframe its elements and their numbers, in the table its parts and outcomes (see What a state has). Look's images and the SVGs number all that shows on the wireframe, and the PDF has all of the spec.
- Served by `node <skill>/scripts/serve.mjs fermata --app http://localhost:5173`, at the address it prints, each screen the app has today with an address in the app (`url`, or a `route` that starts with `/` and has no parameters) gets Spec | App buttons above its device; App shows the running app at that address inside the device. `serve.mjs --show <that address>#CLUB-01 --n 3` moves every page open there to CLUB-01 and points at part 3 (a page opened later starts there), with or without `--app`. A `▶` beside `Watch` replays the spec's steps, the latest 200 at most, each on the screen it changed: a spec that has screens when it is first served starts with one for each of them, and the steps stay in `fermata/.serve/replay/` from one server to the next. While `Watch` is on, and in a replay, a cursor goes to each part that is new or changed and types its text in, from the files as you write them: there is nothing to add to a screen for it. What the user writes to you is always about the spec as it is now, as a replay is only to read. Opened by double-click, the page has none of these.
- `<html lang>` in `index.html` decides the table labels: `ko` → Korean, `zh` → Chinese, anything else → English. Write the screen's own text in the user's language.

## flows.js

`fermata/flows.js` holds the entry pages, the features under them and each feature's status, in one call. Each top-level item is an entry page:

```js
fermata.flows([
  {
    name: "Main",
    features: [
      { name: "Find books", goal: "Find a book to read with a club", status: "detailed", screens: ["CLUB-01"] },
      { name: "Join a club", goal: "Join the club reading a book you like, and know when it meets next", status: "flow", screens: ["CLUB-01", "CLUB-02", "CLUB-03"] },
    ],
  },
]);
```

- `goal`: what a user gets from the feature, in one line. Write one for each feature.
- An entry page is a page where a user enters the app: one for each of the app's top-level menus (a tab, a sidebar item, a top-bar menu), and one for each entry screen outside the menus (Onboarding, Sign up, Log in). It is named after that page as users know it, never after a situation such as "first launch". Its features' flows start at that page, and the ids of the screens that mainly belong to it have its prefix (see The screen file). The one other entry page is `Shared` (Korean: `공통`, Chinese: `公共`), first, which holds what is alike everywhere: the shared rules (`RULE-01`; see A unit with no screen) and the parts many screens share (`COMM-01`, …; see Shared parts), each in a feature of its own.
- `features` go in order, and each feature's `screens` in the order a user walks through them. Ids are screen ids; a unit with no screen goes in too (see A unit with no screen).
- `status` is `listed` (named only, or its screens are skeletons or, by the draft that first wrote `flows.js`, written only in part: see Rough places), `flow` (rough flow screens written) or `detailed` (screens filled in detail). The page doesn't show it; it records how far each feature has come.
- A screen may be in several features and entry pages. Clicking an entry page opens its first screen.
- An id with no screen file yet shows as a dashed card, but Stage 2 writes them all. A skeleton's card is dashed too, with its name.

## versions.js

`fermata/versions.js` keeps the spec's earlier versions: the `flows.js` and screen files of each as they were, clicks included. Only version.mjs writes it, before a change (see Where you are in SKILL.md): `node <skill>/scripts/version.mjs fermata --note "…"` keeps the spec as it is as v1, makes it v2 from then on, with the note on what v2 changes, and loads `versions.js` in `index.html` right after `flows.js`. Never write, edit or read it by hand: it grows with every version, and what the spec says now is in `flows.js` and `screens/` alone. It holds the latest 20 versions, the spec as it is now among them: past that the oldest is dropped, and version.mjs prints which.

- The spec's version goes up by one each time it is kept, whichever screens changed; it isn't a screen's own `version`. When nothing changed since the last one kept, none is made, and a `--note` only replaces the current one. `--list` prints them.
- A screen taken out of the spec has no file to carry an `unbuilt`, so what is left to do about it in the app is kept here: `node <skill>/scripts/version.mjs fermata --unbuilt CLUB-03 "…"` records it, or replaces its text, and `--built CLUB-03` takes it away once done. Each can be given more than once, never with `--note` or `--list`, and neither makes a version. `--unbuilt` takes only a screen that a version kept before has and `screens/` no longer does; `--built`, only one recorded so. The page shows it on that screen and in the overview, and the check counts it.
- An id changes in one way alone: `node <skill>/scripts/version.mjs fermata --rename S-01=HOME-01 S-02=SEAT-01 …`, every change in one run, swaps too (`SEAT-01=SEAT-02 SEAT-02=SEAT-01`). It renames the screen files, and changes the ids in `index.html`, `flows.js`, each `go`, a `wf-rough` that names a screen, `context.md`, the page's talk and every version kept here. Like `--unbuilt` and `--built`, it makes no new version and is run without `version.mjs --note` first; it takes none of the other options. The old ids are ones the spec or a version kept has; the new ones, ones neither has, a screen's taken out earlier included. While notes from the page wait it refuses, as they go by the old ids: apply them first. With anything wrong, nothing is written. Any other text that names a screen by its id (a `desc`, an `unsure`) stays as it was: go over those yourself.
- A change is one in what the spec says: `flows.js`, and a screen's `name`, `purpose`, `pre`, `outcomes`, `na`, `device`, `states`, `html`, `items` and `setup`. `version`, `updated`, `seen`, `source`, `route`, `url`, `from`, `want` and `unbuilt` aren't in it: a build changes only those, so it makes no version, and what the version changed still shows.
- A part is the same one as before by an outcome's `id`, by its kind and name, or, at the same number, by its kind and some of what it says. A part whose number only moved isn't changed; one with nothing in common with the part that had its number is a part taken out and another added. So keep an outcome's `id` when you change what it says.

On the right of the page's top bar, a button with the version (`v4`) opens a list of the versions, each with its note and date, where the user picks one, and a button beside it (Korean: 변경 표시) shows or hides what it changed since the one before, shown at first:

| | On the wireframe | In the spec, the cards and tabs, and the overview |
| --- | --- | --- |
| Added | its number and a box around it in green (on a screen that is new whole, the numbers only) | green, tagged `Added` (Korean: 추가) |
| Changed | its number and a box around it in blue | blue, tagged `Changed` (Korean: 수정), with what it said before (`Was …`, Korean: 이전) |
| Taken out | nothing: the wireframe is that version's own | red and struck through, tagged `Removed` (Korean: 삭제), where it was |

The overview lists them by screen. A version kept before, and a screen taken out, open as they were, to read only: no text to change, question to answer, memo, number to add or App. With `versions.js`, a screen's head shows its date without its `version`; without one, none of this shows. The PDF and the SVGs carry the marks too, and a PDF of the whole spec ends with the screens taken out; Look's images and walks carry none.

## Two levels

- **Flow screen** (the rough flow): the screen's main blocks and the elements that move between screens, each with its `desc`. Outcomes are mostly `go`, including back moves. Fake content (2–3 rows) only where something must be clickable. No `rules`, `default`, `data` or `process`, no failure, error, empty or loading outcomes, no detailed messages. `setup` only wires the clicks.
- **Detailed screen** (one feature at a time): the screen's `pre` when something must be true for it, and what happens when it opens while that isn't true (its own `outcomes`); each of the feature's items a row (see A number is a row); messages written once, with `show` slots; a `how` for every case the user can trigger on the page; and `setup` fake data that makes each case reachable.

A screen can be partly detailed: only the items of detailed features carry the full description. The two examples below come from the book-club spec above: CLUB-01 serves both features, and CLUB-02 belongs to `Join a club`, still at flow level.

## Example: detailed screen

An English spec, so its `index.html` has `lang="en"`. Searching for 'zzz' is a case the user can cause, so it gets a `how`; loading and failing to load are not, so they are `states`.

```js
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
      name: "Search", kind: "input", desc: "Find a book by its title or author",
      pre: "Once the book list has loaded",
      default: "Empty, with the hint 'Search by title or author'",
      rules: ["Not required", "Any format", "Takes up to 50 characters"],
      process: "Looks for the search text in the titles and authors already loaded, spaces at either end left out, capitals or not",
      outcomes: [
        { id: "found", type: "success", when: "With each letter typed", text: "Only books whose title or author contains the search text stay", how: "Type 'Hesse'" },
        { id: "none", type: "empty", when: "When no book matches", message: "No books match", show: 3, how: "Type 'zzz'" },
        { id: "cleared", type: "back", when: "When the search text is all deleted", text: "Every book shows again", how: "Delete all the letters typed" },
      ],
      na: { failure: "Any text is taken", error: "Asks the server nothing", exception: "Nothing blocks it" },
    },
    2: {
      name: "Book list", kind: "list", desc: "Pick a book to read",
      rules: ["Soonest next meeting first", "Up to 20 books at once, and 20 more on scrolling to the end"],
      data: "Each row: the title, and under it the author and the next meeting date",
      outcomes: [
        { id: "loading", type: "loading", when: "While the book list loads", message: "Loading books", show: 3, how: "Pick the 'Loading' state" },
        { id: "failed", type: "error", when: "If the book list can't load", message: "Couldn't load the books. Please open the app again in a moment", show: 3, text: "The search box can't be typed in", how: "Pick the 'Couldn't load' state" },
        { id: "no-books", type: "empty", when: "If no book has a meeting set", message: "No book has a meeting set yet", show: 3, how: "Pick the 'No books' state" },
      ],
    },
    3: { name: "Status message", kind: "message", desc: "Says what state the list is in", pre: "When the list can't show, or has no book to show" },
    4: {
      name: "Join button", kind: "button", desc: "Join the club of the book picked",
      process: "Asks the server to join this book's club",
      outcomes: [
        { id: "joined", type: "success", when: "When Join is pressed on a row", message: "You joined the club", go: "CLUB-02", how: "Press Join on the '1984' row" },
        { id: "join-error", type: "error", when: "If the join request fails", message: "Couldn't join. Please press it again in a moment", how: "Pick the 'Couldn't join' state" },
        { id: "already", type: "exception", when: "If you're in that club already", message: "You're in this club already", go: "CLUB-02", how: "Press Join on the 'Demian' row" },
      ],
      na: { failure: "Takes no input", back: "Joins at once, with no confirm to cancel" },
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

    // Fake data, soonest meeting first. Every row's Join button uses data-n="4".
    const books = [
      { title: "Demian", author: "Hermann Hesse", day: "Wed, Nov 4", joined: true },
      { title: "The Little Prince", author: "Antoine de Saint-Exupéry", day: "Sat, Nov 7" },
      { title: "1984", author: "George Orwell", day: "Wed, Nov 18" },
    ];
    const row = (book) => `
      <li class="wf-row">
        <div class="wf-text"><strong class="wf-sample">${book.title}</strong><span class="wf-meta wf-sample">${book.author} · ${book.day}</span></div>
        <button type="button" class="wf-button" data-n="4" data-book="${books.indexOf(book)}">Join</button>
      </li>`;

    // Draws the list again, and returns the outcome id for that search text.
    const show = (query) => {
      const q = query.trim().toLowerCase();
      const hits = books.filter((b) => b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q));
      screen.el(2).innerHTML = hits.map(row).join("");
      if (q === "") return "cleared";
      return hits.length ? "found" : "none";
    };

    screen.on(1, "input", (event) => screen.outcome(show(event.target.value)));
    screen.on(4, "click", (event, el) => {
      if (screen.state === "join-error") screen.outcome("join-error");
      else screen.outcome(books[el.dataset.book].joined ? "already" : "joined");
    });
    show("");
    if (screen.state === "join-error") screen.outcome("join-error");
  },
});
```

## Example: flow screen

Where CLUB-01's join goes. Only the blocks and the moves, and who can be here, with what happens to anyone else; details come when the meeting feature is detailed.

```js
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
  version: 1,
  updated: "2026-10-28",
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
    2: { name: "Club info", kind: "area", desc: "See the next meeting" },
    3: { name: "Write a review button", kind: "button", desc: "Go write a review", outcomes: [{ id: "write", type: "success", when: "When pressed", go: "CLUB-03" }] },
  },
  setup(screen) {
    screen.on(1, "click", () => screen.outcome("back"));
    screen.on(3, "click", () => screen.outcome("write"));
  },
});
```

## Rough places

A `wf-rough` box holds a place: something is there that the spec doesn't write exactly yet. On a screen the app has, it is what the app shows there; on any screen, it may be what isn't decided yet. Inside it, a few words say what is there, never how it works: `<div class="wf-rough">Theme table: sources on and off, how many each step found</div>`.

- No `data-n`, no item, outcome, move or `from`; pressing it does nothing.
- A screen may have several, each where the real screen has that block and in its order (the menu at the top, the table in the body).
- One may also hold the place of what another file describes, which it names in brackets: `Sidebar (COMM-01)` (see Shared parts, and A screen that holds a lot).
- It claims nothing, so nothing checks it: it needs no evidence, Look with `--app` doesn't compare it (whatever the app shows there fits), and Build leaves the app's code there as it is. What is written exactly beside it follows every rule here.

How far a screen is written shows in what it holds; there is no field for it:

- **Skeleton**: `html` holds only `wf-rough` boxes (a title may stay), and there are no `items`. A whole existing app's spec starts so (Skeleton in SKILL.md). It is never compared with the app, and a feature whose screens are skeletons stays `listed`.
- **In part**: numbered parts and `wf-rough` boxes. A draft writes the parts a request touches exactly and holds the rest so.
- **Whole**: no `wf-rough`, but for one that names another file. Flow and Detail write a screen whole.

## Shared parts

What many screens have alike (a sidebar, a top bar, a tab bar, a footer) is drawn and described once, on a screen of its own: `COMM-01`, `COMM-02`, …, one for each, in a spec whose ids are `S-NN` too. A sidebar, a top bar, a tab bar or a footer goes there even when the spec has only one or two screens so far, and is never numbered on another screen. `COMM` is theirs alone, never an entry page's prefix. It is a screen like any other: `device` `phone` or `desktop`, the shared part alone in its `html`, its links and buttons numbered, each with its row and its `go`. In `flows.js` it goes under `Shared` (Korean: `공통`), in a feature named after it: `{ name: "Sidebar", goal: "Go to any part of the app", status: "detailed", screens: ["COMM-01"] }`. Its script line goes after the other screens', so the page still opens on the app's first screen.

Every other screen that has it draws it with no `data-n`, as plain markup or as a place that names it, `<div class="wf-rough">Sidebar (COMM-01)</div>`, and leaves it out of `items`. Only what is different on that screen (a badge there alone, another button in the bar) is numbered there, and its row says only that. An `<aside>` is read as a sidebar, so a panel of the page's own (an edit panel beside a list) goes in a `<div>`.

Nothing need move to a `COMM-` screen, and it may move nowhere itself. Its moves stand for a way on from every screen, so one whose only way on is the sidebar needs no `go` of its own.

```js
fermata.screen("COMM-01", {
  name: "Sidebar",
  purpose: "On the left of every screen for the desk. Goes to any part of the app.",
  device: "desktop",
  version: 1,
  updated: "2026-12-26",
  html: `
    <nav style="display:flex; flex-direction:column; align-items:flex-start; gap:12px; width:220px">
      <button type="button" class="wf-link" data-n="1">Bookings</button>
      <button type="button" class="wf-link" data-n="2">Members</button>
    </nav>
  `,
  items: {
    1: { name: "Bookings", kind: "link", desc: "Go to today's bookings", outcomes: [{ id: "to-bookings", type: "success", when: "When pressed", go: "BOOK-01" }] },
    2: { name: "Members", kind: "link", desc: "Go to the members", outcomes: [{ id: "to-members", type: "success", when: "When pressed", go: "MEM-01" }] },
  },
  setup(screen) {
    screen.on(1, "click", () => screen.outcome("to-bookings"));
    screen.on(2, "click", () => screen.outcome("to-members"));
  },
});
```

## A screen that holds a lot

Each screen stays on one job. Even within one area or route, whenever a page divides into major branches that do different jobs (search and filters; a list and its bulk actions; a detail or edit panel; tabs; dialogs or sheets), or has more than 8 numbered parts, write a screen file for each branch, all with the prefix of the entry page the screen belongs to (`ORD-01`, `ORD-02`, … under Orders; `SEAT-01`, `SEAT-02`, … under Seats), the page as it opens first.

- A branch has several parts of its own. One search box over the list it narrows, as in `CLUB-01` above, is part of the list's.
- Each numbers and describes only its own parts. The rest of the page, which another of them or a `COMM-` screen describes, is drawn with no number, or held by a `wf-rough` that names it: `<div class="wf-rough">Order list (ORD-01)</div>`. So nothing is described twice.
- What opens one from another (a tab, a row, the button of a dialog) is a part of the one it is pressed on, with a `go` to the other; what closes it goes back.
- In `flows.js` each is in the `screens` of the features that use it, at its place in the walk.
- In an app that exists, they may have the same `source` and `route`.

## A unit with no screen

A unit with `device: "none"` writes down what has no screen of its own. There are two kinds, and no other:

- **Work with no screen** (`JOB-01`, `JOB-02`, …): what a feature does with no one at a screen, such as a scheduled job, a notification sent or what the server does by itself. In `flows.js`, list it in the feature's `screens` right after the screen whose action starts it, or alone in a feature of its own when no screen starts it, under the entry page of the people the work is for. Where a person runs, sets or sees that work, draw that screen too: the unit is only what happens with no screen.
- **Shared rules** (`RULE-01`; Korean: 공통 규칙): what many parts do alike, such as what stays after a failure, a second press counted once, or how dates are written. One unit per app, named `Shared rules` (Korean: `공통 규칙`), alone in a feature of that name under the first entry page in `flows.js`, `Shared` (Korean: `공통`). A number is a rule, written as a part's row (`desc`, `rules`, outcomes; see A number is a row); in an app that exists, each rule with its `from`. A question about a rule is an `unsure` on its number.

Either kind:

- It lives where screens live, its id naming its kind, never its entry page, and no entry page has `JOB` or `RULE` as its prefix: `screens/JOB-01.js`, `screens/RULE-01.js` (a spec whose ids are `S-NN` goes on with those; see The screen file). One script line in `index.html`.
- It needs `name`, `purpose`, `version`, `updated` and at least one item: its spec is all it shows. `source`, `route`, `want`, `unbuilt` and `unsure` work as on a screen.
- No `html`, `setup`, `states`, `url` or `seen`: there is nothing to draw, press or compare with the running app.
- Items are keyed 1, 2, 3… in the order a reader should read them; there is no markup to match them against. They take a part's fields (see Item fields); `kind` is optional and usually left out.
- Outcomes take `id`, `type`, `when`, `text`, `message` (with `{key}` placeholders), `from`, `want`, `unbuilt` and `unsure`. No `show`, `how` or `go`: there is no screen to show or try them on, and it moves nowhere.
- Nothing moves to it: no screen's `go` names it.
- In an app that exists, the evidence rules are the same as on a screen (see Existing screens).

The page shows only its spec: its own block and the table, centred, with no device, badges, state buttons or Spec | App. In the flow it has a card without a preview and sits beside its neighbours in the list: a screen shows its card when it comes right after or right before that screen in the feature's `screens`, since no move leads to it. Beside existing screens, one without `source` is marked `New` (Korean: `새로 추가`), not as a new screen. `look.mjs` skips it: there is nothing to shoot.

### Example: unit with no screen

The book club's reminder the night before a meeting: no one is at a screen when it goes out, and no screen starts it, so it is a feature of its own: `{ name: "Meeting reminders", goal: "Get a reminder the night before a club meets", status: "detailed", screens: ["JOB-01"] }`.

```js
fermata.screen("JOB-01", {
  name: "Reminder the day before a meeting",
  purpose: "Sends the club's members a reminder on the evening before a meeting. It runs with no one pressing anything.",
  device: "none",
  version: 1,
  updated: "2026-11-29",
  items: {
    1: { name: "When it's sent", rules: "20:00 the day before the meeting" },
    2: { name: "Who gets it", rules: "The members of that club", data: "Member's name, club name, meeting time" },
    3: {
      name: "Reminder",
      outcomes: [
        { id: "sent", type: "success", when: "If the club meets tomorrow", message: "'{club}' meets tomorrow at {time}" },
        { id: "none", type: "empty", when: "If there's no meeting tomorrow", text: "Nothing is sent" },
        { id: "failed", type: "error", when: "If it can't be sent", text: "Sent once more 1 hour later" },
      ],
    },
  },
});
```

### Example: shared rules

The book club's shared rules, first in `flows.js`: `{ name: "Shared", features: [{ name: "Shared rules", goal: "Every screen does the same thing the same way", status: "detailed", screens: ["RULE-01"] }] }`. A part that does the same says nothing of it; one that does otherwise says how.

```js
fermata.screen("RULE-01", {
  name: "Shared rules",
  purpose: "Rules the parts of several screens follow alike.",
  device: "none",
  version: 1,
  updated: "2026-12-10",
  items: {
    1: { name: "What was typed, after a failure", desc: "Nothing has to be typed again after a failure", rules: "When a request fails or can't reach the server, what was typed and picked stays" },
    2: {
      name: "A second press", desc: "The same request isn't sent twice",
      rules: "A button that sends to the server can't be pressed until the answer comes",
      outcomes: [{ id: "twice", type: "exception", when: "Pressed again before the answer comes", text: "Nothing happens" }],
    },
    3: { name: "Dates", desc: "Dates read the same on every screen", rules: "Written as the weekday, the month and the day, like 'Wed, Nov 4'" },
  },
});
```

## Screen fields

| Field | Value |
| --- | --- |
| `name` | Screen name, shown as the heading. |
| `purpose` | One or two sentences: when the user sees this screen and what they do on it. |
| `pre` | Optional. What must be true for the screen to show or work, a string or a list of them: `"Logged in"`, `"With at least one booking"`. |
| `outcomes` | Optional. What happens as the screen opens, as a part's outcomes (see Outcome fields): the checks on the way in, and above all what happens when its `pre` isn't true, an `exception` (see A number is a row). Their ids are apart from its parts' outcome ids. On a unit with no screen, no `show`, `how` or `go`. |
| `na` | Optional. As a part's: each case that can't happen as it opens, with why: `{ exception: "Seat details opens it only after checking" }`. |
| `device` | `phone` (375px frame, the default), `desktop` (1024px frame) or `none` (no screen: the page shows only the spec; see A unit with no screen). |
| `version` | A number. Starts at 1; add 1 when what the screen says changes, once a version of the spec (see versions.js). A build adds none. |
| `updated` | Date of the last change, `YYYY-MM-DD`. |
| `states` | Optional `{ key: "label", … }` for cases a user can't cause on the page: server data, failures, limits, loading. Keys are short identifiers, labels in the user's language. The first key is the default; with two or more, buttons above the device switch between them, and the address keeps the state (`#CLUB-01/loading`). The page shows only what the one picked has (see What a state has). |
| `html` | The wireframe markup, a template literal of wireframe parts (below). Every screen has it; a unit with no screen never does. |
| `items` | The numbered parts, keyed by number: `{ 1: {…}, 2: {…} }`. The table lists them in number order. Only a skeleton has none (see Rough places), and shows no table. |
| `setup` | Optional `setup(screen)` function: fake data and behavior. |
| `source` | Optional. A file path, or a list of them: the files that draw this screen in the app. A screen with `source` is one the app has today (see Existing screens). |
| `route` | Optional. The address or name the app's code calls this screen by, e.g. `/seats/:id`, `#/seats/:id`, `"Login"`. Parameters are written `:id`, `[id]`, `[...slug]`, `{id}` or `*`. |
| `url` | Optional. The path that opens this screen in the running app, starting with `/`, e.g. `/#/seats/3`. Without it, a `route` that starts with `/` and has no parameters is used. The page's App view opens it too. |
| `seen` | Optional. The date (`YYYY-MM-DD`) the screen was compared with the running app, with the app showing this screen itself, not a login or error page in its place: its parts written exactly, not its `wf-rough` places. Without it, the screen is from code only. A skeleton is never compared. |
| `want` | Optional. On an existing screen, a change to the screen as a whole that isn't in the app yet: a part taken away, blocks in another order. A non-empty string. |
| `unbuilt` | Optional. What the user has confirmed and the app doesn't have yet, in place of the `want` (see Existing screens): `true`, or what is left to build, a non-empty string or a list of them. A new screen takes one too: `true`, all of it. |
| `unsure` | Optional. A question, or a list of them, about the whole screen that still needs an answer. Each is a string, or `{ text, choices }`, with `risky: true` for one to answer before building (see Existing screens). |

## Item fields

| Field | Value |
| --- | --- |
| `name` | What the part is called. |
| `kind` | `input`, `button`, `link`, `toggle`, `select`, `list`, `item` (a list item), `message`, `display` (read-only value), `area`. |
| `states` | Optional. The state, or a list of them, the part is in, by the keys of the screen's `states`: `"empty"`, `["taken", "closed"]`. Its elements are hidden in the others. For a part that is only in some and that the rules under What a state has don't tell. |
| `desc` | What the user does with it, in one line. |
| `pre` | What must be true for it to show or work. |
| `default` | What it shows before the user acts. |
| `rules` | What always holds: allowed values, limits, order, format. |
| `data` | What data it shows, and in what order. |
| `process` | On a part that processes something (a button, a field, a dropdown, a toggle): what the app does when it is used: checks, saves, asks the server, changes a state. Left out on a part that only moves. |
| `outcomes` | What can happen with this part: an array of outcomes (below). |
| `example` | One case told whole, in a sentence or two: who, with what data, does what, and what shows. Only on a part whose outcomes are hard to follow; its values aren't policy. |
| `na` | Each case that can't happen on this part, with why: `{ failure: "Takes no input" }`; the five cases and `empty`. |
| `from` | Where the code sets its rules, default, data or process: `"path:line"`, or a list of them. |
| `want` | What isn't in the app yet (see Existing screens): a change the user wants, beside today's behavior; or, in a draft, what is new about this part or what it is today. A non-empty string. |
| `unbuilt` | What the user has confirmed and the app doesn't have yet, in place of the `want` (see Existing screens): `true`, or what is left to build, a non-empty string or a list of them. |
| `unsure` | A question, or a list of them, that still needs an answer. Each is a string, or `{ text, choices }`, with `risky: true` for one to answer before building (see Existing screens). |

`pre`, `default`, `rules`, `data` and `process` take a string, or an array of strings for several lines. Leave out what doesn't apply.

## Outcome fields

| Field | Value |
| --- | --- |
| `id` | Unique within the screen, its own outcomes and its parts' together. `setup` runs it by this id. |
| `type` | The five cases (see A number is a row); `loading`; `empty`; `info`; `other` (the default, shown with no tag). |
| `when` | The trigger, e.g. "when the user taps Join". |
| `text` | What happens, described in words. |
| `message` | The exact text the user sees. |
| `show` | Number of the element that displays `message`. Without it, `message` appears as a toast on a screen. |
| `go` | Id of the screen to switch to. |
| `how` | How a reader makes it happen on this page, e.g. "type 'zzz'". |
| `states` | Optional. The state, or a list of them, it happens in, by the keys of the screen's `states`. For one that its `id`, its `how` and `setup` don't tell (see What a state has). |
| `from` | Where the code shows the message, makes the move or does the work: `"path:line"`, or a list of them. |
| `want` | What isn't in the app yet (see Existing screens): a change the user wants, beside today's behavior; or, in a draft, what is new about this part or what it is today. A non-empty string. |
| `unbuilt` | What the user has confirmed and the app doesn't have yet, in place of the `want` (see Existing screens): `true`, or what is left to build, a non-empty string or a list of them. |
| `unsure` | A question, or a list of them, that still needs an answer. Each is a string, or `{ text, choices }`, with `risky: true` for one to answer before building (see Existing screens). |

A failure or an error says in `text` what stays and what is cleared (`"What was typed stays"`), unless a shared rule does (see A unit with no screen). A move with no `text` is for a part that only moves: a link, a tab.

A message with a count in it reads right for every number, 1 included: `Try again in {minutes} min.` or `Minutes left: {minutes}`, never `Try again in {minutes} minutes.` ("Try again in 1 minutes."). A message has one form, so it can't say "minute" for 1 and "minutes" for other numbers. This doesn't apply to a language whose words keep one form for every number, such as Korean or Chinese.

## A number is a row

Each numbered part is one row of a functional spec.

- Its fields go in this order: `desc` → `pre` → `default` → `rules` → `data` → `process` → `outcomes`, then its `unsure` and `example`.
- What the user does goes in an outcome's `when`; what the app does, in `process`.
- A part that processes something (a button, field, dropdown or toggle with a `process`, or an outcome that does more than move) settles five cases in turn: `success`, it worked; `failure`, what the user put in is refused; `back`, the user gives up (back, close, cancel); `error`, the server or the network fails; `exception`, it can't be done for the data's state, a limit, no right, a lock, a deadline, a second press, a change meanwhile or a login needed. A case that can happen is an outcome; one that can't on this part goes in `na`, with a short reason. Never make up an outcome to fill a case.
- What many parts do alike (what stays after a failure, a second press counted once) goes once in the shared rules unit, a rule a number (see A unit with no screen); a part says only how it differs.
- The screen's own block is a row too: its `purpose` says what it does, its `pre` what must be true for it. When it has a `pre`, what happens when it opens while that isn't true is an outcome of its own, an `exception` (`"If opened without logging in"`: the login screen opens, and after logging in this screen comes back), or goes in its `na`, with why it can't happen.
- What each kind settles:

  | Kind | Settles |
  | --- | --- |
  | link | where it goes: a `go` to a screen in the spec; else (a screen not in the spec, outside the app) a `text` saying where, and outside the app whether in a new window |
  | list | how many show at once, the order, the empty state |
  | input | required or not, the format, the length limit |
  | a text users wrote | its longest, and what shows past it |
  | a button with a confirm | an outcome for each of the confirm's buttons |
  | toggle | before → after |
  | a part shown only sometimes | when it shows (`pre`) |

- Numbers go 1, 2, 3… with none skipped. The values in the wireframe and fake data aren't policy: a limit, an order or a format goes in `rules`.

On the page, a part's number is an open dashed circle until its row is whole: a `desc`, each of the five cases settled when it processes something, and what its kind settles that the file can show (a list's `data` and empty case, a link's `go` or `text`, a field's `rules`). So is the screen's id, dashed, while it has a `pre` and neither an `exception` outcome of its own nor an `na.exception`. This holds on every screen but a unit with no screen; on a detailed feature's screens `check.mjs` warns about the same. A small "?" on a number marks a question (`unsure`) on that part with no answer yet; a "!" in its place, one that must be answered before building (`risky: true`).

## What a state has

With two `states` or more, the page shows of a screen only what the state picked has. The first state is the default one: what a user meets, and can make happen, with nothing else picked. Most of it needs no field:

- An outcome is in the states its `states` names; without them, in the one whose key is its `id` (`failed`), those whose label its `how` says (`"Pick the 'Couldn't load' state"`, word for word), and the one picked when `setup` ran it as the screen opened. Any other is in the default state, or in those its part names. The screen's own that moves to another screen is in the default one too, as the state that runs it leaves at once.
- The default state has the parts that show on the wireframe, those with an outcome in it, and the message slots such an outcome says its `message` in. A part a press brings up (a dialog, a menu) comes with its row.
- Any other has only its own: the parts with an outcome in it, the slots those say their message in, and the parts that `html` hides at first and that show in it.
- A state with nothing of its own, which only changes a value or a look (`Overdue`), shows what the default one does.

So write each state's outcome with its key as the `id`, or a `how` that names it, and the page tells the rest. Where it can't, say it: `states` on the part or the outcome, for a part only `setup` draws, say; and `data-state="empty"` (several with a space between) on an element of `html`, numbered or not, for what is on the wireframe in those states alone. The page hides both in the other states before `setup` runs, so `setup` needn't.

## setup(screen)

`setup` runs each time the screen is shown. `screen` has:

- `screen.state`: the current state key, or `null` when the screen has no `states`. `setup` runs again whenever the state changes.
- `screen.el(n)`: the first element with `data-n="n"`, or `null`.
- `screen.els(n)`: every element with that number, as an array (e.g. each row's button).
- `screen.on(n, event, handler)`: listens for `event` on elements numbered `n`, including ones `setup` adds later. `handler(event, el)` receives the matched element.
- `screen.outcome(id)`, or `screen.outcome(id, values)`: runs that outcome, a part's or the screen's own:
  1. Hides the `show` elements of the other outcomes in its list (the same item's, or the screen's own). An outcome without `message` still does this; in the example, `found` hides the empty-result message.
  2. With `show`: puts `message` into that element and unhides it. Without `show`: shows `message` as a toast. With `values`, each `{key}` in `message` is replaced by `values.key` first; a key with no value stays as written. With `go` to a registered screen as well, `message` doesn't go into `show`: it shows as a toast on that screen.
  3. With `go`: switches to that screen. If that screen isn't registered, a toast says `CLUB-03 · not built yet` (Korean: `아직 없는 화면`). Run while `setup` runs, it switches once this screen is drawn.

`setup` may run a screen's own outcome under a state, as a part's; one that only sends the user to another screen needs no state, and `setup` needn't run it.

Badges follow the markup, so `setup` can rebuild lists freely. A large region (72px high or more, or with numbered parts in it) has its badge at its top-left corner, a small part beside it, and a field or a button as wide as the screen at its top-right corner; each moves along when it would cover text, a control or another badge.

## Existing screens

A spec of an app that already exists (현행 화면설계서) writes down what the app does today, with where the code says so.

- A screen with `source` is an existing screen: the app has it today. A screen without `source` is a new one; once a spec has existing screens, the page marks the others as new. A new screen takes no `want`: all of it is new.
- `source` and `from` paths start at the folder that holds `fermata/` (usually the project root). A `from` is `"path:line"`, the line counted from 1: `"src/pages/login.js:15"`. Give a list when the evidence is in more than one place, e.g. the handler and the translation file.
- Evidence is the app's code (`from`) and the running app (`seen`), never notes: a `from` or `source` that points at a `.md`, `.mdx`, `.markdown` or `.txt` file, or into `fermata/`, is an error.
- On an existing screen, every outcome, the screen's own included, has a `from`, `want`, `unbuilt` or `unsure` (an outcome of a part with a `want` or an `unbuilt` needs none: the part is new or changed as a whole), and so has every item with `rules`, `default`, `data` or `process`. With an `unbuilt` of the screen's own, nothing on it needs one. A `process` says only what the code does; a processing the user wants is a `want`.
- `want` marks what isn't in the app yet, in one of two ways. Recording the app as it is: today's description and its `from` stay as they are, and `want` says the change the user wants. Drafting a change (Draft first in SKILL.md): the part is drawn and written as it will be, `want` says what is new or what it is today (`"New"`, `"Today it is up to 5 (src/cart.js:12)"`), and it needs no `from`. A `from` always means the code says what is written here: a planned message that keeps a `from` fails the check. A change to the whole screen (a part taken away, blocks in another order) goes in the screen's own `want`. Once the change is built, write it as today's behavior with a `from` at the new code and drop the `want`.
- `unbuilt` marks what the user has confirmed and the app doesn't have yet: a draft confirmed with the building put off (Confirmed, to build later in SKILL.md), or a part left for later in a build. It takes the place of the `want`, with the same text (`"Today it is up to 5 (src/cart.js:12)"`), or `true` when there is nothing to say but that the part is new; a new screen, which takes no `want`, takes `unbuilt: true` of its own. As with a `want`, it needs no `from`, and goes once it is built. One screen, part or outcome never has both: a change not confirmed yet is a `want`.
- `unsure` is a question that neither the code, the app nor the user has settled yet; what is written beside it stays as the value in use (on an existing screen, today's behavior). With likely answers, write it as `{ text: "…", choices: ["…", "…"] }`: two to four short choices, each different, the value in use first and marked as recommended ("(Recommended)", Korean: "(추천)"). The page shows them under the question, and the user picks one or writes another answer (see the notes below). A question with no likely choices stays a string, and the user answers in their own words. A question that touches money, deletion, rights, what others see or get, or the law must be answered before building: write it as an object with `risky: true`, the safe side first, e.g. `{ text: "Should a canceled booking be refunded too?", choices: ["Don't refund it (Recommended)", "Refund it in full"], risky: true }`.
- A `message` is the code's text word for word. A value inside it is a placeholder, `{key}` (letters, digits and `_`); the table shows the placeholder and `setup` fills it with `screen.outcome(id, { key: value })`. Placeholders work on new screens too.

The page shows under an existing screen's purpose whether it was checked in the app (`seen`) or is from code only, then the screen's own `want` or `unbuilt` and its `unsure` questions, and `want`, `unbuilt` and `unsure` as tagged boxes (an `unbuilt` of `true` as its tag alone). Its files and each `from` aren't written out: they show on pointing at them, the files on that checked line, a part's `from` on its name and an outcome's on its line. So do the code places a `want`, `unbuilt` or `unsure` gives in brackets (`"Today it is up to 5 (src/cart.js:12)"`, several with commas between): the box shows the rest. Write them as before; the files keep them.

What isn't in the app yet shows in the page's color, orange: the `want` tag; the number of a part that has a `want`, on itself or on one of its outcomes, on the screen and in the table; a border around a part with a `want` of its own; and a dot beside the id of a screen that has a `want` or is new, in the cards and tabs at the top. An `unbuilt` shows in the same places in purple, its tag `Confirmed · Unbuilt` (Korean: 확정 · 미구현). A number, a border or a dot has one color: while what a version changed shows (see versions.js), its green or blue, with the `want` or `unbuilt` tag beside its own; else a `want`'s, then an `unbuilt`'s. Once a change is built and its `want` or `unbuilt` dropped, that color goes with it. Look's images and walks carry no color. The colors are the page's marks, never part of the screen: wireframes stay grayscale.

Gray and dashed marks what isn't written exactly or whole yet: a `wf-rough` box; the `unsure` tag; the card of a screen not written yet; a skeleton's card and tab, which keep its name; and the number of a part whose row isn't whole (see A number is a row), an open dashed circle (in its color, when it has one), and so the id in the head of a screen whose own block isn't. Until its questions have answers, a small "?" sits on the number of a part with an `unsure` on itself or an outcome, and on the id of a screen with one of its own or on one of its own outcomes, in its head, card and tab; a "!" while one of them is `risky`. No other part of a wireframe is dashed. Look's images and walks show a `wf-rough`, which is part of the wireframe, and no mark for a row or an `unsure`.

On any spec's page the user can also leave notes: change a text of the table (a screen's `name` or `purpose` or a line of its `pre`, a part's `name`, a line of its `desc`, `pre`, `default`, `rules`, `data`, `process` or `example`, an outcome's `when`, `text` or `message`, the screen's own outcomes included), write a memo, a question or request, in the box a part's number or the screen's id opens (a skeleton's included), or in the one an element gets with a new number (+ above the screen; `add`), or answer an `unsure` question, by picking one of its `choices` or writing an answer. A `wf-rough` is no text of the table, so it takes none. The page never changes a screen file. Notes not sent yet stay in the browser. On a page `serve.mjs` serves, Send puts them in `fermata/.serve/notes.json`, as `{ "notes": [...] }`, until `serve.mjs --done`; `serve.mjs --notes fermata` prints them, one line each. Opened as a file, the page copies the same lines instead. While notes wait, `fermata/notes.md` lists them too, with what to do, so they show to anyone looking in the folder; `--done` writes it again with those left, or removes it. `serve.mjs` adds `notes.md` to `fermata/.gitignore`, making that file if there is none, so git leaves it out. `check.mjs` warns while notes wait. Each note:

```json
{ "id": 3, "at": "2026-12-08T12:00:00.000Z", "screen": "AUTH-01", "part": "4", "outcome": "to-seats", "field": "message", "from": "Go see the seats", "to": "See seats" }
{ "id": 4, "at": "2026-12-08T12:00:00.000Z", "screen": "AUTH-01", "part": "4", "memo": "Please take this button out" }
{ "id": 5, "at": "2026-12-08T12:00:00.000Z", "screen": "AUTH-01", "part": "2", "question": "CLAUDE.md: lock after 5 wrong passwords / code: no lock — which is right?", "answer": "Don't lock, as today (Recommended)" }
{ "id": 6, "at": "2026-12-08T12:00:00.000Z", "screen": "CLUB-02", "add": { "n": "4", "path": "1", "tag": "h1", "class": "wf-title", "text": "(Book title) reading club", "rect": [16, 68, 341, 28] }, "memo": "It's the club's name. Pressing it should open the club's introduction" }
```

`from` is the spec's text and `to` the user's; `line`, from 1, says which line of the field; a note on the screen itself, or on one of its own outcomes, has no `part`. `question` is the `unsure`'s text as the spec has it, and `answer` the choice picked or the text written; it has `outcome` when the question is an outcome's. `add` names the element by its place in the screen's `html` (`path`, each element's place among its parent's from 0, `>` between; `setup: true` when setup drew it), with its tag, class, text and box on the screen, and `inside`, the number of the part it is in: it takes its number inside that part's, a number inside a number, as each row's button of a numbered list does; a place pressed on the screen's frame itself has `at`, the point. A memo shows in that box, with the answers `serve.mjs --reply` gives it; they stay in `fermata/.serve/talk.json` after `--done`. Notes aren't in the spec yet, so they show in the page's color too, dashed: a changed text underlined, a new number ringed. A sent note can't be changed on the page any more, and shows until `--done` reloads the page. Look's images and walks carry none of them.

### Example: existing screen

The app's code, `src/pages/login.js`:

```js
14  if (!email.includes("@")) {
15    show("Please enter a valid email.");
    …
22  show(`Welcome, ${email.split("@")[0]}`);
23  location.hash = "#/seats";
```

and `src/messages.json` line 2: `"login.short": "The password must be at least 8 characters.",`. The screen, compared with the running app on 2026-11-02:

```js
fermata.screen("AUTH-01", {
  name: "Log in",
  purpose: "The screen you see when you open the app. Log in with an email and password.",
  device: "phone",
  version: 1,
  updated: "2026-11-02",
  source: "src/pages/login.js",
  route: "#/login",
  url: "/#/login",
  seen: "2026-11-02",
  html: `
    <h1 class="wf-title">Log in</h1>
    <input data-n="1" class="wf-input" placeholder="Email">
    <input data-n="2" class="wf-input" type="password" placeholder="Password">
    <button type="button" data-n="3" class="wf-button is-primary">Log in</button>
    <p data-n="4" class="wf-empty" hidden></p>
  `,
  items: {
    1: { name: "Email", kind: "input", desc: "Enter an email", rules: "Must have an @", from: "src/pages/login.js:14" },
    2: {
      name: "Password", kind: "input", desc: "Enter a password", rules: "At least 8 characters", from: "src/pages/login.js:18",
      unsure: { text: "CLAUDE.md: lock after 5 wrong passwords / code: no lock — which is right?", choices: ["Don't lock, as today (Recommended)", "Lock after 5 wrong passwords (CLAUDE.md)"] },
    },
    3: {
      name: "Log in button", kind: "button", desc: "Log in",
      outcomes: [
        { id: "bad-email", type: "failure", when: "If the email has no @", message: "Please enter a valid email.", show: 4, from: "src/pages/login.js:15", how: "Type 'abc' as the email, then Log in" },
        { id: "short", type: "failure", when: "If the password is shorter than 8 characters", message: "The password must be at least 8 characters.", show: 4, from: ["src/pages/login.js:19", "src/messages.json:2"], how: "Email 'kim@ex.com', password '123', then Log in" },
        { id: "ok", type: "success", when: "If both are right", message: "Welcome, {name}", from: "src/pages/login.js:22", go: "SEAT-01" },
      ],
      na: { back: "Logs in at once when pressed", error: "Asks the server nothing", exception: "No lock or limit" },
    },
    4: { name: "Status message", kind: "message", desc: "Says what was entered wrong" },
  },
  setup(screen) {
    screen.on(3, "click", () => {
      const email = screen.el(1).value;
      if (!email.includes("@")) screen.outcome("bad-email");
      else if (screen.el(2).value.length < 8) screen.outcome("short");
      else screen.outcome("ok", { name: email.split("@")[0] });
    });
  },
});
```

The check finds `Please enter a valid email.` within 5 lines of line 15, `Welcome,` (the text before `{name}`) near line 22, and SEAT-01's route (`#/seats`) near line 22 too; `short` passes on its second `from`.

### Example: a drafted change

The user asks to lock the login after 5 wrong passwords, and the draft adds it to the same AUTH-01. Only what changes is shown:

```js
  version: 2,
  updated: "2026-11-03",
  states: { ok: "Normal", locked: "Locked" },
  items: {
    3: {
      name: "Log in button", kind: "button", desc: "Log in",
      outcomes: [
        // bad-email, short, ok: as above, each with its from
        { id: "locked", type: "exception", when: "If the password is wrong 5 times", message: "Please log in again in 10 minutes", show: 4, how: "Pick the 'Locked' state", want: "New. Today it never locks, however many are wrong" },
      ],
    },
  },
  setup(screen) {
    if (screen.state === "locked") screen.outcome("locked");
    // the click handler as above
  },
```

`locked` has no `from`: the code doesn't have it yet, and a `from` would make the check look for its message there. Today's outcomes stay as they are, each with its `from`; `na.exception` goes, as `locked` is that case now; item 2's `unsure` goes, since the user has answered it.

Confirmed and left for later, `locked` has `unbuilt: "Today it never locks, however many are wrong"` in place of the `want`; once built, a `from` at the new code and neither. The screen stays at version 2 through both.

## Wireframe parts

| Class | Use | Snippet |
| --- | --- | --- |
| `wf-bar` | Horizontal row, children spread apart and centered vertically | `<div class="wf-bar"><h1 class="wf-title">Clubs</h1><button type="button" class="wf-button">New</button></div>` |
| `wf-title` | Screen title | `<h1 class="wf-title">Clubs</h1>` |
| `wf-text` | Stacked text that fills a row's free width | `<div class="wf-text"><strong class="wf-sample">Demian</strong><span class="wf-meta wf-sample">Hermann Hesse</span></div>` |
| `wf-meta` | Secondary text, small and gray | `<span class="wf-meta wf-sample">Nov 4 (Wed)</span>` |
| `wf-input` | Text field: white, with a light border | `<input class="wf-input" placeholder="Search by title or author">` |
| `wf-select` | Dropdown: a text field with an arrow | `<select class="wf-select"><option>Soonest first</option><option>Newest first</option></select>` |
| `wf-button` | Button: filled light gray, as tall as a text field | `<button type="button" class="wf-button">Join</button>` |
| `is-primary` | Main button, filled dark, with `wf-button` | `<button type="button" class="wf-button is-primary">Save</button>` |
| `wf-link` | Underlined text action | `<button type="button" class="wf-link">Forgot password?</button>` |
| `wf-toggle` | On/off switch, on a checkbox: gray off, dark on | `<label class="wf-bar">Reminders <input type="checkbox" class="wf-toggle" checked></label>` |
| `wf-list` | Bordered list, hidden while empty | `<ul class="wf-list"></ul>` |
| `wf-row` | List row, horizontal | `<li class="wf-row"><div class="wf-text">…</div><button type="button" class="wf-button">Join</button></li>` |
| `wf-empty` | Ruled box for an empty-state or other message | `<p class="wf-empty" hidden></p>` |
| `wf-area` | Gray block standing in for an image, map, chart or video | `<div class="wf-area">Map of nearby clubs</div>` |
| `wf-rough` | Gray dashed box holding the place of what isn't written exactly yet (see Rough places); never numbered | `<div class="wf-rough">Theme table: sources on and off</div>` |
| `wf-sample` | A made-up value where the app shows its own data (a book's title, a date, a count): gray, shaded with a dotted underline; pointing at it says `Sample text` (Korean: `예시 문구`) | `<p><span class="wf-sample">5</span> free seats left</p>` |

- The screen root is a vertical stack, 12px apart on a phone and 16px on a desktop: each top-level element is one block in it.
- Each part's height, padding, text size and grays are set by the device, after Figma's Simple Design System: on a phone a text field, a dropdown and a button are 40px tall with 16px text, on a desktop 32px with 14px text. A toggle is 40 by 24 on both, a plain checkbox or radio 16px.
- A text field of more than one line is `<textarea class="wf-input" rows="3"></textarea>`: `rows` sets its height.
- `wf-bar` makes a horizontal row; nest parts inside it. A `wf-button` placed directly in the stack spans the full width; inside a `wf-bar` or `wf-row` it fits its label.
- `wf-area` stands in for anything pictorial: write what it is inside it. A `wf-rough` holds a place: write what is there, in a few words.
- `wf-sample` goes on the element that holds the text, beside its other class, when all of it is made up (`class="wf-meta wf-sample"`), or on a `<span>` around the made-up part alone: `<h1 class="wf-title"><span class="wf-sample">(Book title)</span> reading club</h1>`. It takes the element's own gray where there is one.
- Directly in a flex container (`wf-bar`, `wf-row`, `wf-text`), words and a `<span>` beside them become separate items and the line splits: put them in one element (`<div class="wf-bar"><span>Total <span class="wf-sample">12,000</span> won</span>…</div>`). Never put `wf-sample` on the container itself: it would mark all it holds, buttons too.
- No `wf-sample` on a link, whose own underline it would replace, nor on a field, its value or an `option`, where the shading and the line may not show. None on settled words either: a label, a button's name, a `placeholder`, an outcome's `message`, what a `wf-area` or a `wf-rough` says. Wording still to be settled is an `unsure` on its part, not a sample.
- The `hidden` attribute hides an element until an outcome shows it.
- Plain `<strong>`, `<span>`, `<p>`, `<label>` and `<div>` are fine for text and grouping.
- A `style` attribute is for layout only: width, margins, `flex:1`, `gap`, `margin-top:auto` (pushes the element to the bottom of the screen). A part's own height, padding, text size, border and corners come from the runtime: never set them with `style`. Never for color.

## Rules

- `data-n` numbers go 1, 2, 3… in reading order: top to bottom, left to right.
- On a screen, every `data-n` in `html` or in markup built by `setup` has an entry in `items`, and every `items` key appears in the markup. Repeated elements (e.g. each row's button) share one number; the badge goes on the first. A screen with no items is a skeleton: its `html` has `wf-rough`, which never takes a `data-n`.
- Number what needs explaining: inputs, buttons, links, toggles, lists, messages, main blocks and areas. Not static decoration.
- Every user-visible message is an outcome `message`, written once. `setup` never hard-codes message text; it calls `screen.outcome("id")`. An element used as a `show` target starts `hidden` and empty, and has its own item (`kind: "message"`).
- On a detailed screen, outcomes cover what can happen for the item: the five cases (see A number is a row), empty, loading. Add `how` for every case the user can trigger on the page.
- Cases a user can cause get a `how`; cases they can't (server data, failures, limits, loading) get `states`, with a `how` that names the state to pick. A state shows as soon as the screen opens: `setup` puts its result (message, disabled button, empty list…) on the screen right away, not after a click. The one state that shows nothing is a state that only changes where a press goes (pressing Book while logged out opens the login screen, with no message): the screen has nothing of it to show, so its `how` names the state and the press. Never put spec-only controls (state pickers, debug toggles) inside `html`.
- `go` only to ids in the screen list, never to a unit with no screen.
- `html` is a template literal: no backticks and no `${` inside it.
- No colors, images, web fonts, external URLs, modules or libraries. The page must work offline by double-click.
- `device` is `phone`, `desktop` or `none`; `version` starts at 1; `updated` is today (`YYYY-MM-DD`).
- What many screens share is described once, on a `COMM-` screen (see Shared parts), and a screen has at most 8 numbered parts (see A screen that holds a lot).
- `device: "none"` only for the shared rules (`RULE-01`) and for work with no screen (`JOB-01`, …; see A unit with no screen). Such a unit has no `html`, `setup`, `states`, `url` or `seen`, no `show`, `how` or `go` on its outcomes, and at least one item, keyed 1, 2, 3… in reading order; no `go` names it.
- A number has its unit and its bound, and a time the event it counts from. In English:

  | Write | Means |
  | --- | --- |
  | at least N, at most N | N is in |
  | more than N, less than N | N is out |
  | up to N (a count) | at most N |
  | until 23:59 on June 3 | that day in |
  | until 23:59 the day before the meeting, until 24 hours before the start | a time with its event; never "a day before" alone |
  | within N, midnight, by (a date) | not used: write at most N, 0:00 or 23:59, or until 23:59 on that day |

  "Within N" doesn't say whether N is in; "midnight", whether it is 0:00 or 24:00 that day; "by" before a date, whether that day is in. In Korean:

  | Write | Means |
  | --- | --- |
  | N 이상, N 이하 | N is in |
  | N 초과, N 미만 | N is out |
  | N개까지, N번까지 (a count) | N 이하 |
  | 6월 3일까지 (a date) | until 23:59 that day, that day in |
  | 모임 전날 23:59까지, 시작 24시간 전까지 | a time with its event; never '하루 전' alone |
  | 이내 after a number, 자정 | not used: write 이하, or 0:00 or 23:59 |

- In Korean, a name and a state label are nouns (`검색`, `불러오는 중`). What describes (`purpose`, `goal`, `desc`, `default`, `rules`, `data`, `process`, `text`, `na`, `want`, `example`, a choice) ends in the plain '-다' or is a noun phrase (`50자까지 받는다`, `다음 모임 날짜가 가까운 책부터`). A condition (`when`, `pre`) ends in '-면' or '-ㄹ 때' (`맞는 책이 없을 때`, `검색어를 지우면`). A `how` is a short action (`'zzz' 입력`, `'불러오는 중' 상태 고르기`). A `message` and an `unsure` question speak to the user, in the polite '-요' (`찾는 책이 없어요`, `어떻게 할까요?`), unless `fermata/context.md` sets another tone.

## Checklist

After writing or changing screens, run `node <skill>/scripts/check.mjs fermata` and fix every error.

The check script covers:

- `index.html`: the runtime, `flows.js` right after it, `versions.js` after them and before the screens when there is one, one line per screen file (none missing, extra or twice), no `{{…}}` left
- the runtime: present, and the same version as the skill's
- `versions.js`: one `fermata.versions` call, versions that go up, each with a date, and a snapshot for each earlier one; what those held isn't checked, as today's code has moved on
- each screen: loads, one `fermata.screen` call, id matches the file, required fields, numbers match both ways, `kind` and `type` values, outcome ids (the screen's own and its parts' together), outcomes `setup` runs, `show` numbers, the screen's own `outcomes` and `na` as a part's, `states` labels, the `states` a part or an outcome names among them, `pre` and each part's `pre` and `process` a string or a list of them, `desc` a string, `example` a string or a list, `na` the five cases and `empty`, each with a reason; with no items, a `wf-rough` in its `html`; no `wf-rough` with a `data-n`; each `unsure` a question or `{ text, choices }` with two to four different choices; each `unbuilt` `true`, a text or a list of them
- each unit with no screen (`device: "none"`): the same, but no `html`, `setup`, `states`, `url` or `seen`, at least one item, no `show`, `how` or `go` on its outcomes, and no screen's `go` naming it; numbers, `setup`, message slots, markup and moves aren't checked, and it is never reported as unreachable or with no way on or back
- `flows.js`: structure, `status` values, each `goal` a non-empty string, every screen in a feature
- existing screens (with `source`): `source` and `from` files exist, from the folder that holds `fermata/`; each `from` is `path:line` with the line in the file; no note (`.md`, `.mdx`, `.markdown`, `.txt`) or spec file cited; every outcome has `from`, `want`, `unbuilt` or `unsure`, or its part a `want` or `unbuilt`; every item with `rules`, `default`, `data` or `process` has `from`, `want`, `unbuilt` or `unsure`; neither, on a screen with an `unbuilt` of its own; each `message` is in the code within 5 lines of one of its `from`s, word for word between its placeholders (the code read as the screen shows it: escapes, HTML entities, strings joined with `+`, inline tags such as `<b>` and `<br>`, and line breaks undone; text compared in Unicode NFC); `seen` a date, `route` a string, `url` starting with `/`, `want` and `unsure` not empty, the screen's own included
- warnings: an id that doesn't fit its unit (`RULE-` or `JOB-` on a screen, or any other but `S-NN` on a unit with no screen), entry pages that start at screens of one prefix, screens with `S-NN` ids beside ones with an entry page's prefix, a screen whose prefix is no entry page's (once two entry pages or more have prefixes, and no id is `S-NN`), a screen with more than 8 parts, shared chrome numbered on a screen that isn't a `COMM-` one, even the spec's only one (a part named after a sidebar, a top bar, a tab bar, a header or a footer; one on or in an `<aside>`; or one on or in a `<nav>` that moves, back moves aside, to a screen with another prefix), the same part (its name, kind and move, back moves aside) on two screens or more, unless each of them already has that part in the warning before, moves or `flows.js` ids to screens not written yet, features that don't start where their entry page starts (a feature that starts at a unit with no screen or at a `COMM-` screen isn't compared), screens not reachable by clicking or with no way on or back (a screen with `wf-rough` may move from its rough places, so it may go anywhere and is never reported so; nor is a `COMM-` screen, whose moves count from the start and, when it has any, as a way on from every screen), outcomes never run (a part's: setup needn't run the screen's own), message slots that don't start hidden, messages written in `setup`, images, external addresses, colors, screens with one state, a message found elsewhere in its file (`message is at line N now`), a message that is only part of a longer text in the code near its `from`, such as `saved` where the code says `Not saved` (`message is only part of what path:line says`, with the whole text), a move whose cited code goes to another screen's `route` instead of the target's, a move whose target's `route` a cited file writes out at another line (`it is at line N`), `seen` without `source`, `seen` on a skeleton (never compared with the app), `want` on a screen without `source`, a `want` and an `unbuilt` on one screen, part or outcome, a screen whose `version` is 2 or more above the one last kept in `versions.js` (version.mjs wasn't run before a change), a screen with the id of one taken out earlier, an `unsure` that asks the same question more than once in one place (an answer from the page names its question by its text); on a detailed feature's screens, a screen with a `pre` and neither an `exception` outcome of its own nor an `na.exception`, a part with no `desc`, a case of a part that processes something in neither its outcomes nor `na`, a list with no `data` or no empty case, a link with no `go` and no `text`, a field with no `rules`, numbers that skip
- when some moves can't be matched, a line counting the moves that match the cited code and those that can't: the app puts their addresses together, so the cited code doesn't write them out, and they need no fix
- when some screens have `wf-rough`, a line counting the skeletons and the screens written in part (one whose `wf-rough` only names another file counts as in part)
- a `detail:` line, a count and never a warning, when it finds any: the buttons, fields, dropdowns and toggles whose outcomes only move (a `go` with no `text` or `message`) and that have no `process`, the screens with items and no `pre`, and the texts the page shows a sentence a line that are longer than 120 characters, each line of a list counted on its own
- a last line counting existing screens, how many were checked in the app, `want`s and `unsure` questions, and any `unbuilt`s (with no existing screens, these alone)

Check yourself:

1. Messages and labels follow the tone and terms in `fermata/context.md`.
2. No spec-only controls in `html`, and every state visibly changes the screen, or only where a press goes.
3. On a detailed screen, a screen that needs something to be true has its `pre`, and what happens when it opens while that isn't true; each number reads as a row (see A number is a row); a move with no `text` is on a part that only moves.
4. If you can open a browser, open `fermata/index.html` and check that it shows no errors.

Without Node, go through both lists by hand.
