// check.mjs and what isn't described over and over: COMM-01, COMM-02…, the parts many screens share
// (a sidebar, a top bar) on a screen of their own under the entry page Shared, which nothing need
// move to and whose moves count from the start and on every screen; a warning when screens named by
// area describe the same part, with the same move, on four of them or more, and on a screen with more
// than 12 parts. And the `states` a part or an outcome names: keys of its screen's, an error otherwise.

import assert from "node:assert/strict";
import { test } from "node:test";
import { withProject } from "./helpers.mjs";

const q = (value) => JSON.stringify(value);
const FLOWS = "fermata/flows.js";

// A button's row with a move, in one line.
const move = (name, go, more) => ({ name, kind: "link", outcomes: [{ id: `to-${go}`.toLowerCase(), type: "success", when: "pressed", go }], ...more });
// A screen: its parts by number ([1, 2, 3…]), each an element of its markup, every outcome run by setup.
function screen(id, parts, more = {}) {
  const items = Object.fromEntries(parts.map((part, i) => [i + 1, part]));
  const ids = parts.flatMap((part) => (part.outcomes || []).map((o) => o.id));
  const def = {
    name: id, purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-26",
    html: parts.map((_, i) => `<button type="button" class="wf-button" data-n="${i + 1}">${i + 1}</button>`).join(""),
    items, ...more,
  };
  return `fermata.screen(${q(id)}, Object.assign(${JSON.stringify(def, null, 2)}, { setup(screen) { ${ids.map((oid) => `screen.on(1, "click", () => screen.outcome(${q(oid)}));`).join(" ")} } }));\n`;
}
const words = (name) => ({ name, kind: "display" });

// A spec of these screens ({ id: its file's text }), in features by entry page: { page: [[feature, ids]…] }.
function spec(screens, pages) {
  const files = Object.fromEntries(Object.entries(screens).map(([id, text]) => [`fermata/screens/${id}.js`, text]));
  if (pages) {
    files[FLOWS] = `fermata.flows(${JSON.stringify(Object.entries(pages).map(([name, features]) => ({
      name, features: features.map(([feature, ids]) => ({ name: feature, goal: "It works", status: "flow", screens: ids })),
    })), null, 2)});\n`;
  }
  files["fermata/index.html"] = [
    "<!doctype html>", '<html lang="en">',
    '<head><meta charset="utf-8"><title>Shared parts</title><link rel="stylesheet" href="runtime/fermata.css"></head>',
    "<body>", '  <script src="runtime/fermata.js"></script>', ...(pages ? ['  <script src="flows.js"></script>'] : []),
    ...Object.keys(screens).map((id) => `  <script src="screens/${id}.js"></script>`),
    "</body>", "</html>", "",
  ].join("\n");
  return files;
}
const check = (screens, pages) => withProject(null, (p) => p.check(), spec(screens, pages));
const clean = (run, what) => { assert.equal(run.code, 0, run.out + run.err); assert.deepEqual(run.findings, [], what || run.out); };

// Two areas with no moves of their own, and what they share.
const HOME = { "HOME-01": screen("HOME-01", [words("Title")]), "CLUB-01": screen("CLUB-01", [words("Title")]) };
const PAGES = (...shared) => ({ Shared: shared, Home: [["Look around", ["HOME-01"]]], Clubs: [["See the clubs", ["CLUB-01"]]] });

test("COMM-01 and COMM-02 on screens under Shared: no findings, though their features start apart, nothing moves to them and one moves nowhere", () => {
  const screens = {
    ...HOME,
    "COMM-01": screen("COMM-01", [move("Home", "HOME-01"), move("Clubs", "CLUB-01")], { device: "desktop" }),
    "COMM-02": screen("COMM-02", [words("Logo")]),
    "RULE-01": `fermata.screen("RULE-01", ${q({ name: "Shared rules", purpose: "Alike everywhere.", device: "none", version: 1, updated: "2026-12-26", items: { 1: { name: "Dates", desc: "Read alike" } } })});\n`,
  };
  clean(check(screens, PAGES(["Shared rules", ["RULE-01"]], ["Sidebar", ["COMM-01"]], ["Top bar", ["COMM-02"]])));
  clean(check(screens, { "공통": [["사이드바", ["COMM-01"]], ["상단 바", ["COMM-02"]], ["공통 규칙", ["RULE-01"]]], Home: [["Look around", ["HOME-01"]], ["See the clubs", ["HOME-01", "CLUB-01"]]] }));
});

test("a shared part's moves reach the screens it goes to, with flows.js or without", () => {
  // CLUB-02 is reached from the sidebar alone.
  const screens = {
    "COMM-01": screen("COMM-01", [move("Home", "HOME-01"), move("Clubs", "CLUB-02")]),
    ...HOME, "CLUB-02": screen("CLUB-02", [words("Title")]),
  };
  const pages = { Shared: [["Sidebar", ["COMM-01"]]], Home: [["Look around", ["HOME-01"]]], Clubs: [["See the clubs", ["CLUB-01", "CLUB-02"]]] };
  clean(check(screens, pages));
  const without = check(screens);
  assert.deepEqual(without.findings, ["WARN   CLUB-01  can't be reached by clicking from the first screen"], without.out);
});

test("with a shared part that moves nowhere, or none, a screen with no move has no way on or back", () => {
  const none = ["CLUB-01", "HOME-01"].map((id) => `WARN   ${id}  has no way on or back (no go to another written screen)`);
  assert.deepEqual(check(HOME, PAGES()).findings, none);
  const still = check({ ...HOME, "COMM-01": screen("COMM-01", [words("Logo")]) }, PAGES(["Top bar", ["COMM-01"]]));
  assert.deepEqual(still.findings, none, still.out);
});

test("a shared part in no feature is an error, as any screen; COMM-01 on a unit with no screen, a warning", () => {
  const screens = { ...HOME, "COMM-01": screen("COMM-01", [move("Home", "HOME-01")]) };
  const run = check(screens, PAGES());
  assert.deepEqual(run.findings, ["ERROR  flows.js  COMM-01 isn't in any feature"], run.out);
  const none = check({
    "HOME-01": screen("HOME-01", [move("Clubs", "CLUB-01")]), "CLUB-01": screen("CLUB-01", [move("Home", "HOME-01")]),
    "COMM-01": `fermata.screen("COMM-01", ${q({ name: "Sidebar", purpose: "On every screen.", device: "none", version: 1, updated: "2026-12-26", items: { 1: { name: "Home" } } })});\n`,
  }, PAGES(["Sidebar", ["COMM-01"]]));
  assert.deepEqual(none.findings, ["WARN   COMM-01  a unit with no screen should be named RULE-01 (the app's shared rules) or JOB-NN (work with no screen)"], none.out);
});

test("a feature that starts elsewhere than its entry page still gets a warning, one of the shared parts aside", () => {
  const screens = { "HOME-01": screen("HOME-01", [move("Clubs", "CLUB-01")]), "CLUB-01": screen("CLUB-01", [move("Home", "HOME-01")]), "COMM-01": screen("COMM-01", [move("Home", "HOME-01")]) };
  const run = check(screens, { Home: [["Menu", ["COMM-01"]], ["Look around", ["HOME-01"]], ["Join", ["CLUB-01"]]] });
  assert.deepEqual(run.findings, ['WARN   flows.js  feature "Join" starts at CLUB-01, not at HOME-01 where entry page "Home" starts'], run.out);
});

// Screens AREA-01… that each have a menu, by the id each is given, and the one it goes to (home).
function menus(ids, part, home = "HOME-01") {
  const screens = { [home]: screen(home, ids.map((id) => move(`To ${id}`, id))) };
  for (const id of ids) screens[id] = screen(id, [part ? part(id) : move("Home menu", home)]);
  return check(screens, { Home: [["Look around", [home, ...ids]]] });
}
const SAME = "the same part, with the same move, on 4 screens or more. Describe it once, on COMM-01 under the entry page Shared, and draw it on the others with no number (see Shared parts in references/format.md)";

test("the same part with the same move on four screens or more: one warning for all such parts", () => {
  clean(menus(["CLUB-01", "CLUB-02", "SEAT-01"]));
  const four = menus(["CLUB-01", "CLUB-02", "MY-01", "SEAT-01"]);
  assert.equal(four.code, 0, four.out);
  assert.deepEqual(four.findings, [`WARN   screens  "Home menu" on 4 (CLUB-01, CLUB-02, MY-01, SEAT-01): ${SAME}`], four.out);
  // Two such parts, one with a move more: still one warning.
  const both = check({
    "HOME-01": screen("HOME-01", ["A-01", "B-01", "C-01", "D-01"].map((id) => move(`To ${id}`, id))),
    ...Object.fromEntries(["A-01", "B-01", "C-01", "D-01"].map((id) => [id, screen(id, [
      { name: "Sidebar", kind: "area", outcomes: [{ id: "side-home", type: "success", when: "Home", go: "HOME-01" }, { id: "side-a", type: "other", when: "A", go: id === "A-01" ? "B-01" : "A-01" }] },
      move("Logo", "HOME-01"),
    ])])),
  }, { Home: [["Look around", ["HOME-01", "A-01", "B-01", "C-01", "D-01"]]] });
  assert.deepEqual(both.findings, [`WARN   screens  "Sidebar" on 4 (A-01, B-01, C-01, D-01); "Logo" on 4 (A-01, B-01, C-01, D-01): ${SAME}`], both.out);
});

test("no such warning on back moves, on parts of another name, kind or target, nor in a spec whose ids are S-NN", () => {
  const ids = ["CLUB-01", "CLUB-02", "MY-01", "SEAT-01"];
  clean(menus(ids, () => ({ name: "Back", kind: "link", outcomes: [{ id: "back", type: "back", when: "pressed", go: "HOME-01" }] })));
  clean(menus(ids, (id) => move(id === "MY-01" ? "Start" : "Home menu", "HOME-01")));
  clean(menus(ids, (id) => move("Home menu", "HOME-01", id === "MY-01" ? { kind: "button" } : {})));
  clean(menus(ids, (id) => move("Home menu", id === "MY-01" ? "CLUB-01" : "HOME-01")));
  clean(menus(["S-01", "S-02", "S-03", "S-04", "S-05"], undefined, "S-06"));
});

test("a screen with more than 12 parts: a warning to split it; 12, or a unit with no screen, none", () => {
  const parts = (n) => Array.from({ length: n }, (_, i) => words(`Part ${i + 1}`));
  const run = (n, id = "HOME-01") => check({ [id]: screen(id, parts(n)) }, { Home: [["Look around", [id]]] });
  clean(run(12));
  const text = (id, n) => `WARN   ${id}  has ${n} parts, more than 12: split it by feature or area into screens of their own, each numbering only its own parts, and describe what many screens share once, on COMM-01 (see A screen that holds a lot in references/format.md)`;
  assert.deepEqual(run(13).findings, [text("HOME-01", 13)]);
  assert.deepEqual(run(20, "S-01").findings, [text("S-01", 20)]);
  assert.equal(run(13).code, 0);
  clean(check({
    ...{ "HOME-01": screen("HOME-01", parts(1)) },
    "RULE-01": `fermata.screen("RULE-01", ${q({ name: "Shared rules", purpose: "Alike.", device: "none", version: 1, updated: "2026-12-26", items: Object.fromEntries(parts(15).map((part, i) => [i + 1, { name: part.name }])) })});\n`,
  }, { Shared: [["Shared rules", ["RULE-01"]]], Home: [["Look around", ["HOME-01"]]] }));
});

test("the states a part or an outcome names are keys of its screen's, one or a list", () => {
  const states = { ok: "Shown", empty: "None", failed: "Not loaded" };
  const run = (item, own = states, more = {}) => check({ "HOME-01": screen("HOME-01", [{ name: "Notice", kind: "message", ...item }], { ...(own ? { states: own } : {}), ...more }) }, { Home: [["Look around", ["HOME-01"]]] });
  const outcome = (value) => ({ outcomes: [{ id: "none", type: "empty", when: "with none", text: "It says so", states: value }] });
  for (const value of ["empty", ["empty"], ["empty", "failed"]]) {
    clean(run({ states: value }), `a part's ${q(value)}`);
    clean(run(outcome(value)), `an outcome's ${q(value)}`);
  }
  clean(run({}, states, outcome("failed")), "the screen's own outcome");
  const errors = (got) => { assert.equal(got.code, 1, got.out); return got.errors; };
  assert.deepEqual(errors(run({ states: "gone" })), [`ERROR  HOME-01  item 1: state "gone" isn't one of the screen's states (ok, empty, failed)`]);
  assert.deepEqual(errors(run(outcome(["empty", "None"]))), [`ERROR  HOME-01  outcome "none": state "None" isn't one of the screen's states (ok, empty, failed)`]);
  assert.deepEqual(errors(run({ states: "ok" }, null)), [`ERROR  HOME-01  item 1: state "ok" isn't one of the screen's states: it has none`]);
  for (const value of [[], "", { ok: true }, ["ok", 3]]) {
    assert.deepEqual(errors(run({ states: value })), ["ERROR  HOME-01  item 1: states must be a key of the screen's states, or a list of them"], q(value));
  }
});

test("a unit with no screen has no states, on a part or an outcome either", () => {
  const run = check({
    "HOME-01": screen("HOME-01", [words("Title")]),
    "JOB-01": `fermata.screen("JOB-01", ${q({ name: "Nightly", purpose: "Runs at night.", device: "none", version: 1, updated: "2026-12-26", items: { 1: { name: "When", states: "ok", outcomes: [{ id: "ran", when: "it runs", text: "It is done", states: "ok" }] } } })});\n`,
  }, { Home: [["Look around", ["HOME-01", "JOB-01"]]] });
  assert.deepEqual(run.findings, [
    'ERROR  JOB-01  item 1 has states, but device "none" has no screen to show them: remove states',
    'ERROR  JOB-01  outcome "ran" has states, but device "none" has no screen to show them: remove states',
  ], run.out);
});
