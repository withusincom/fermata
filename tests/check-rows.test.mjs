// check.mjs and a numbered part as a row of a functional spec: a part's own `desc`, `pre`, `na` and
// `example`, an error each when it is of the wrong form, and none missing an example; and, on the screens of a feature flows.js marks
// "detailed" only, a warning for what a row leaves out: a case of a part that processes something
// in neither its outcomes nor `na`, no `desc`, a list with no data or empty case, a link with no
// go or text, a field with no rules, numbers that skip. The same spec under a feature at "flow" gets none.
// The screen's own block as a row: its own `outcomes` and `na`, checked as a part's, and a `pre`
// with neither an exception outcome nor an na.exception, warned about on a detailed feature's
// screens only.

import assert from "node:assert/strict";
import { test } from "node:test";
import { withProject } from "./helpers.mjs";

const S01 = "fermata/screens/S-01.js";
const S02 = "fermata/screens/S-02.js";
const FLOWS = "fermata/flows.js";

// A spec whose every part is a whole row: no findings at all.
const FILES = {
  "fermata/index.html": `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Rows</title><link rel="stylesheet" href="runtime/fermata.css"></head>
<body>
  <script src="runtime/fermata.js"></script>
  <script src="flows.js"></script>
  <script src="screens/S-01.js"></script>
  <script src="screens/S-02.js"></script>
</body>
</html>
`,
  [FLOWS]: `fermata.flows([
  { name: "Home", features: [{ name: "Join a club", goal: "Join the club reading a book", status: "detailed", screens: ["S-01", "S-02"] }] },
]);
`,
  [S01]: `fermata.screen("S-01", {
  name: "Books",
  purpose: "Find a book and join its club.",
  version: 1,
  updated: "2026-12-10",
  states: { ok: "Normal", none: "No books", failed: "Couldn't join" },
  html: \`
    <input class="wf-input" data-n="1" placeholder="Search">
    <ul class="wf-list" data-n="2"><li class="wf-row">Demian</li></ul>
    <p class="wf-empty" data-n="3" hidden></p>
    <button type="button" class="wf-button" data-n="4">Join</button>
    <button type="button" class="wf-link" data-n="5">Help</button>
    <button type="button" class="wf-button" data-n="6">Next</button>
  \`,
  items: {
    1: {
      name: "Search", kind: "input", desc: "Find a book by title",
      rules: ["Not required", "Up to 50 characters"],
      process: "Looks in the titles loaded",
      outcomes: [{ id: "found", type: "success", when: "typing", text: "Only the books that match stay", how: "Type 'Dem'" }],
      na: { failure: "Any text is taken", back: "Nothing to give up", error: "Asks the server nothing", exception: "Nothing blocks it" },
    },
    2: {
      name: "Books", kind: "list", desc: "Pick a book", data: "Each row: the title",
      outcomes: [{ id: "no-books", type: "empty", when: "with no books", message: "No books yet", show: 3, how: "Pick No books" }],
    },
    3: { name: "Message", kind: "message", desc: "Says what the list can't show", pre: "With no books, or when joining fails" },
    4: {
      name: "Join", kind: "button", desc: "Join the book's club", process: "Asks the server to join",
      outcomes: [
        { id: "joined", type: "success", when: "pressed", message: "You joined", go: "S-02", how: "Press Join" },
        { id: "failed", type: "error", when: "the server fails", message: "Couldn't join", show: 3, how: "Pick Couldn't join, then press Join" },
        { id: "already", type: "exception", when: "a member already", message: "You're in it already", how: "Press Join twice" },
      ],
      na: { failure: "Takes no input", back: "Joins at once" },
    },
    5: { name: "Help", kind: "link", desc: "Read how clubs work", outcomes: [{ id: "help", type: "success", when: "pressed", go: "S-02" }] },
    6: { name: "Next", kind: "button", desc: "Go on", outcomes: [{ id: "next", type: "success", when: "pressed", go: "S-02" }] },
  },
  setup(screen) {
    if (screen.state === "none") screen.outcome("no-books");
    screen.on(1, "input", () => screen.outcome("found"));
    screen.on(4, "click", () => screen.outcome(screen.state === "failed" ? "failed" : "joined"));
    screen.on(4, "dblclick", () => screen.outcome("already"));
    screen.on(5, "click", () => screen.outcome("help"));
    screen.on(6, "click", () => screen.outcome("next"));
  },
});
`,
  [S02]: `fermata.screen("S-02", {
  name: "Club",
  purpose: "The club joined.",
  version: 1,
  updated: "2026-12-10",
  html: \`
    <button type="button" class="wf-link" data-n="1">Back</button>
    <div class="wf-area" data-n="2">Next meeting</div>
  \`,
  items: {
    1: { name: "Back", kind: "link", desc: "Go back to the books", outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-01" }] },
    2: { name: "Meeting", kind: "area", desc: "See the next meeting" },
  },
  setup(screen) {
    screen.on(1, "click", () => screen.outcome("back"));
  },
});
`,
};

// The spec with edits, checked as it is (a detailed feature) and with the feature at "flow".
function both(edits) {
  return withProject(null, (p) => {
    for (const [path, from, to] of edits) p.edit(path, from, to);
    const detailed = p.check();
    p.edit(FLOWS, 'status: "detailed"', 'status: "flow"');
    return { detailed, flow: p.check() };
  }, FILES);
}

test("a spec whose every part is a whole row: no findings, detailed or not", () => {
  const { detailed, flow } = both([]);
  assert.equal(detailed.code, 0, detailed.out);
  assert.deepEqual(detailed.findings, [], detailed.out);
  assert.deepEqual(flow.findings, [], flow.out);
});

test("a part's desc, pre, na or example of the wrong form: an error each, saying what it takes, detailed or not", () => {
  const { detailed, flow } = both([
    [S01, 'desc: "Find a book by title",', 'desc: ["Find a book by title"],'],
    [S01, 'desc: "Pick a book",', 'desc: " ",'],
    [S01, 'pre: "With no books, or when joining fails"', 'pre: []'],
    [S01, 'na: { failure: "Takes no input", back: "Joins at once" }', 'na: { failure: "", back: "Joins at once", cancel: "No cancel" }'],
    [S01, 'desc: "Read how clubs work",', 'desc: "Read how clubs work", na: "none",'],
    [S01, 'desc: "Go on",', 'desc: "Go on", example: [],'],
  ]);
  const errors = [
    "ERROR  S-01  item 1: desc must be a non-empty string: what the user does with it, in one line",
    "ERROR  S-01  item 2: desc must be a non-empty string: what the user does with it, in one line",
    "ERROR  S-01  item 3: pre must be a non-empty string, or a list of them",
    "ERROR  S-01  item 4: na.failure must say why it can't happen here",
    'ERROR  S-01  item 4: na "cancel" isn\'t one of success, failure, back, error, exception, empty',
    'ERROR  S-01  item 5: na must be an object of case: why it can\'t happen here, e.g. { failure: "takes no input" }',
    "ERROR  S-01  item 6: example must be a non-empty string, or a list of them",
  ];
  assert.equal(detailed.code, 1, detailed.out);
  assert.deepEqual(detailed.errors, errors);
  assert.deepEqual(flow.errors, errors);
  // A part's pre and example take a list too.
  const list = both([
    [S01, 'pre: "With no books, or when joining fails"', 'pre: ["With no books", "When joining fails"]'],
    [S01, 'desc: "Join the book\'s club",', 'desc: "Join the book\'s club", example: ["Ann joins Demian\'s club.", "Bob, a member, is told so."],'],
  ]);
  assert.deepEqual(list.detailed.findings, [], list.detailed.out);
});

test("a part that processes something with a case in neither its outcomes nor na: a warning naming the cases, on a detailed feature's screens only", () => {
  // The join button with no na: failure and back are left open.
  const open = both([[S01, '      na: { failure: "Takes no input", back: "Joins at once" },\n', ""]]);
  assert.deepEqual(open.detailed.warnings, [
    "WARN   S-01  item 4 has no outcome or na for failure, back: add an outcome for each case that can happen, or say in na why it can't",
  ]);
  assert.deepEqual(open.flow.warnings, []);

  // A field with a process and one outcome: the four others; and a toggle with only a process.
  const field = both([
    [S01, '      na: { failure: "Any text is taken", back: "Nothing to give up", error: "Asks the server nothing", exception: "Nothing blocks it" },\n', ""],
  ]);
  assert.deepEqual(field.detailed.warnings, [
    "WARN   S-01  item 1 has no outcome or na for failure, back, error, exception: add an outcome for each case that can happen, or say in na why it can't",
  ]);
  const toggle = both([
    [S02, '<div class="wf-area" data-n="2">Next meeting</div>', '<div class="wf-area" data-n="2">Next meeting</div>\n    <input type="checkbox" class="wf-toggle" data-n="3">'],
    [S02, '    2: { name: "Meeting", kind: "area", desc: "See the next meeting" },\n', '    2: { name: "Meeting", kind: "area", desc: "See the next meeting" },\n    3: { name: "Reminders", kind: "toggle", desc: "Get a reminder", process: "Saves the choice" },\n'],
  ]);
  assert.deepEqual(toggle.detailed.warnings, [
    "WARN   S-02  item 3 has no outcome or na for success, failure, back, error, exception: add an outcome for each case that can happen, or say in na why it can't",
  ]);
  assert.deepEqual(toggle.flow.warnings, []);
});

test("a part whose outcomes only move, back or a go with no message, slot or text, processes nothing: no warning for its cases", () => {
  // Next (a go alone) and Back (type back, even with a text) only move; Next with a text does more.
  const moves = both([[S02, 'go: "S-01" }] },', 'go: "S-01", text: "The list shows as it was" }] },']]);
  assert.deepEqual(moves.detailed.findings, [], moves.detailed.out);
  const more = both([[S01, 'outcomes: [{ id: "next", type: "success", when: "pressed", go: "S-02" }] },', 'outcomes: [{ id: "next", type: "success", when: "pressed", go: "S-02", text: "Saves the search first" }] },']]);
  assert.deepEqual(more.detailed.warnings, [
    "WARN   S-01  item 6 has no outcome or na for failure, back, error, exception: add an outcome for each case that can happen, or say in na why it can't",
  ]);
});

test("a part with no desc: a warning, on a detailed feature's screens only", () => {
  const { detailed, flow } = both([[S01, 'name: "Message", kind: "message", desc: "Says what the list can\'t show", ', 'name: "Message", kind: "message", ']]);
  assert.deepEqual(detailed.warnings, ["WARN   S-01  item 3 has no desc: say in one line what the user does with it"]);
  assert.deepEqual(flow.warnings, []);
});

test("a list with no data, or with no empty outcome and no na.empty: a warning saying what to add, on a detailed feature's screens only", () => {
  const empty = '      outcomes: [{ id: "no-books", type: "empty", when: "with no books", message: "No books yet", show: 3, how: "Pick No books" }],\n';
  const noData = both([[S01, 'desc: "Pick a book", data: "Each row: the title",', 'desc: "Pick a book",']]);
  assert.deepEqual(noData.detailed.warnings, ["WARN   S-01  item 2 is a list with no data: say what it shows, in what order"]);
  assert.deepEqual(noData.flow.warnings, []);
  const noEmpty = both([[S01, empty, ""], [S01, '    if (screen.state === "none") screen.outcome("no-books");\n', ""], [S01, ', none: "No books"', ""]]);
  assert.deepEqual(noEmpty.detailed.warnings, ["WARN   S-01  item 2 is a list with no empty outcome or na.empty: say what shows when it has nothing in it"]);
  const neither = both([[S01, 'desc: "Pick a book", data: "Each row: the title",', 'desc: "Pick a book",'], [S01, empty, ""], [S01, '    if (screen.state === "none") screen.outcome("no-books");\n', ""], [S01, ', none: "No books"', ""]]);
  assert.deepEqual(neither.detailed.warnings, [
    "WARN   S-01  item 2 is a list with no data and no empty outcome or na.empty: say what it shows, in what order, and what shows when it has nothing in it",
  ]);
  // An na.empty, saying why it can't be empty, settles it.
  const na = both([[S01, empty, '      na: { empty: "The shop always lists its books" },\n'], [S01, '    if (screen.state === "none") screen.outcome("no-books");\n', ""], [S01, ', none: "No books"', ""]]);
  assert.deepEqual(na.detailed.findings, [], na.detailed.out);
});

test("a link with neither a go nor a text, and a field with no rules: a warning each, on a detailed feature's screens only", () => {
  const { detailed, flow } = both([
    [S01, 'outcomes: [{ id: "help", type: "success", when: "pressed", go: "S-02" }] },', 'outcomes: [{ id: "help", type: "success", when: "pressed" }] },'],
    [S01, '      rules: ["Not required", "Up to 50 characters"],\n', ""],
  ]);
  assert.deepEqual(detailed.warnings, [
    "WARN   S-01  item 1 is a field with no rules: say whether it is required, its format and its length limit",
    "WARN   S-01  item 5 is a link with no go or text: add an outcome that goes to the screen it opens or, when that screen isn't in the spec or is outside the app, one whose text says where it goes",
  ]);
  assert.deepEqual(flow.warnings, []);
  // A link whose text says where it goes, with no go (a screen not in the spec, or outside the app), is whole.
  const text = both([[S01, 'outcomes: [{ id: "help", type: "success", when: "pressed", go: "S-02" }] },', 'outcomes: [{ id: "help", type: "success", when: "pressed", text: "The help page opens in a new window" }] },']]);
  assert.deepEqual(text.detailed.findings, [], text.detailed.out);
});

test("numbers that skip: a warning naming the numbers left out, on a detailed feature's screens only", () => {
  const { detailed, flow } = both([
    [S02, 'class="wf-area" data-n="2"', 'class="wf-area" data-n="4"'],
    [S02, '    2: { name: "Meeting"', '    4: { name: "Meeting"'],
  ]);
  assert.deepEqual(detailed.warnings, ["WARN   S-02  numbers skip 2, 3: number the parts 1, 2, 3… with none left out"]);
  assert.deepEqual(flow.warnings, []);
});

test("a screen in two features is held to its rows when either is detailed; one in none of them isn't", () => {
  const edit = [S01, 'name: "Message", kind: "message", desc: "Says what the list can\'t show", ', 'name: "Message", kind: "message", '];
  withProject(null, (p) => {
    p.edit(...edit);
    p.edit(FLOWS, 'status: "detailed", screens: ["S-01", "S-02"] }] },', 'status: "flow", screens: ["S-01", "S-02"] }, { name: "Search", goal: "Find a book", status: "detailed", screens: ["S-01"] }] },');
    assert.deepEqual(p.check().warnings, ["WARN   S-01  item 3 has no desc: say in one line what the user does with it"]);
    p.edit(FLOWS, 'status: "detailed", screens: ["S-01"]', 'status: "listed", screens: ["S-01"]');
    assert.deepEqual(p.check().warnings, []);
  }, FILES);
});

const S02_HEAD = '  purpose: "The club joined.",\n';
const ENTRY = '{ id: "not-member", type: "exception", when: "opened by someone not in the club", text: "The books open instead", go: "S-01" }';

test("a screen's own outcomes and na, written right: no findings, detailed or not, and setup needn't run them", () => {
  const { detailed, flow } = both([[S02, S02_HEAD, `${S02_HEAD}  pre: ["A member of the club"],\n  outcomes: [${ENTRY}],\n  na: { error: "Asks the server nothing as it opens" },\n`]]);
  assert.equal(detailed.code, 0, detailed.out);
  assert.deepEqual(detailed.findings, [], detailed.out);
  assert.deepEqual(flow.findings, [], flow.out);
});

test("a screen's own outcomes and na of the wrong form: an error each, as a part's; its ids apart from its parts'", () => {
  const { detailed, flow } = both([[S02, S02_HEAD, `${S02_HEAD}  outcomes: [
    { type: "exception", when: "opened by someone else" },
    { id: "back", type: "exception", when: "opened twice", text: "Nothing more" },
    { id: "odd", type: "crash", when: "opened", text: "?" },
    { id: "slot", type: "info", when: "opened", message: "Hello", show: 9 },
    "nothing",
  ],
  na: { exception: "", later: "Never" },
`]]);
  const errors = [
    "ERROR  S-02  the screen: na.exception must say why it can't happen here",
    'ERROR  S-02  the screen: na "later" isn\'t one of success, failure, back, error, exception, empty',
    "ERROR  S-02  the screen: an outcome has no id",
    'ERROR  S-02  outcome "odd": type "crash" isn\'t one of success, failure, error, exception, loading, empty, other, back, info',
    'ERROR  S-02  outcome "slot": show 9 isn\'t an item',
    "ERROR  S-02  the screen: an outcome must be an object",
    'ERROR  S-02  outcome "back" is used more than once',
  ];
  assert.deepEqual(detailed.errors, errors);
  assert.deepEqual(flow.errors, errors);
  const list = both([[S02, S02_HEAD, `${S02_HEAD}  outcomes: { id: "x" },\n  na: "none",\n`]]);
  assert.deepEqual(list.detailed.errors, [
    'ERROR  S-02  the screen: na must be an object of case: why it can\'t happen here, e.g. { failure: "takes no input" }',
    "ERROR  S-02  the screen: outcomes must be a list",
  ]);
});

test("a screen's own move goes where a part's may: a warning to a screen not written yet, an error to a unit with no screen", () => {
  withProject(null, (p) => {
    p.edit(S02, S02_HEAD, `${S02_HEAD}  outcomes: [${ENTRY.replace('go: "S-01"', 'go: "S-09"')}],\n`);
    assert.deepEqual(p.check().warnings, ['WARN   S-02  outcome "not-member" goes to S-09, which isn\'t written yet']);
    p.write("fermata/screens/S-03.js", `fermata.screen("S-03", {
  name: "Shared rules", purpose: "What many parts do alike.", device: "none", version: 1, updated: "2026-12-10",
  outcomes: [{ id: "late", type: "exception", when: "opened late", text: "Nothing", go: "S-01", how: "Wait", show: 1 }],
  items: { 1: { name: "Dates", desc: "Dates read alike", rules: "Like Wed, Nov 4" } },
});
`);
    p.edit("fermata/index.html", '  <script src="screens/S-02.js"></script>\n', '  <script src="screens/S-02.js"></script>\n  <script src="screens/S-03.js"></script>\n');
    p.edit(FLOWS, 'fermata.flows([\n', 'fermata.flows([\n  { name: "Shared", features: [{ name: "Shared rules", goal: "Alike everywhere", status: "detailed", screens: ["S-03"] }] },\n');
    p.edit(S02, 'go: "S-09"', 'go: "S-03"');
    assert.deepEqual(p.check().errors, [
      'ERROR  S-02  outcome "not-member" goes to S-03, which has no screen: nothing moves to a unit with no screen',
      'ERROR  S-03  outcome "late" has show, but device "none" has no screen to show it on: remove show',
      'ERROR  S-03  outcome "late" has how, but device "none" has no screen to try it on: remove how',
      'ERROR  S-03  outcome "late" has go, but device "none" moves nowhere: remove go',
    ]);
  }, FILES);
});

test("a screen with a pre and neither an outcome of its own of type exception nor an na.exception: a warning, on a detailed feature's screens only", () => {
  const warning = "WARN   S-02  has pre, but no outcome of its own or na for exception: say what happens when it opens while its pre isn't true (an outcome of type exception), or in na why that can't happen";
  for (const pre of ['"A member of the club"', '["A member of the club", "The club meets"]']) {
    const open = both([[S02, S02_HEAD, `${S02_HEAD}  pre: ${pre},\n`]]);
    assert.deepEqual(open.detailed.warnings, [warning], pre);
    assert.deepEqual(open.flow.warnings, [], pre);
  }
  // An outcome of another type leaves the case open; an exception, or an na.exception, closes it.
  const other = both([[S02, S02_HEAD, `${S02_HEAD}  pre: "A member of the club",\n  outcomes: [${ENTRY.replace('"exception"', '"info"')}],\n`]]);
  assert.deepEqual(other.detailed.warnings, [warning]);
  const na = both([[S02, S02_HEAD, `${S02_HEAD}  pre: "A member of the club",\n  na: { exception: "Only Join opens it, for a member" },\n`]]);
  assert.deepEqual(na.detailed.findings, [], na.detailed.out);
  // No pre: nothing to say about it.
  assert.deepEqual(both([]).detailed.findings, []);
});

test("on an existing screen, the screen's own outcome needs from, want or unsure, and its message and move are checked against the code", () => {
  withProject("spec", (p) => {
    const S = "fermata/screens/S-02.js";
    p.edit(S, '  route: "#/saved",\n', '  route: "#/saved",\n  pre: "Signed in",\n  outcomes: [{ id: "signed-out", type: "exception", when: "opened signed out", message: "Please sign in", go: "S-01" }],\n');
    assert.deepEqual(p.check().errors, ['ERROR  S-02  outcome "signed-out" has no from, want or unsure: say where the code does it, mark it as planned (want), or ask']);
    p.edit(S, 'message: "Please sign in", go: "S-01" }', 'message: "Please sign in", go: "S-01", from: "app/saved.js:10" }');
    assert.match(p.check().errors.join("\n"), /outcome "signed-out": message not found in app\/saved\.js: "Please sign in"/);
    p.edit(S, 'from: "app/saved.js:10" }', 'want: "New: today it opens signed out too" }');
    const run = p.check();
    assert.deepEqual(run.errors, [], run.out);
    assert.match(run.lines.at(-1), /planned changes 3/);
  });
});

