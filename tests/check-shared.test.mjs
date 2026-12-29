// check.mjs and what isn't described over and over: COMM-01, COMM-02…, the parts many screens share
// (a sidebar, a top bar) on a screen of their own under the entry page Shared, which nothing need
// move to and whose moves count from the start and on every screen; a warning when any other screen,
// the only one of its spec too, numbers such a part, by its name, its <aside> or its <nav>; one when
// two screens or more describe the same part, with the same move; and one on a screen with more than
// 8 parts. And the `states` a part or an outcome names: keys of its screen's, an error otherwise.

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
const SAME = "the same part, with the same move, on 2 screens or more. Describe it once, on COMM-01 under the entry page Shared, and draw it on the others with no number (see Shared parts in references/format.md)";

test("the same part with the same move on two screens or more, S-NN ones too: one warning for all such parts", () => {
  clean(menus(["CLUB-01"]));
  const two = menus(["CLUB-01", "SEAT-01"]);
  assert.equal(two.code, 0, two.out);
  assert.deepEqual(two.findings, [`WARN   screens  "Home menu" on 2 (CLUB-01, SEAT-01): ${SAME}`], two.out);
  const four = menus(["CLUB-01", "CLUB-02", "MY-01", "SEAT-01"]);
  assert.deepEqual(four.findings, [`WARN   screens  "Home menu" on 4 (CLUB-01, CLUB-02, MY-01, SEAT-01): ${SAME}`], four.out);
  clean(menus(["S-01"], undefined, "S-02"));
  const old = menus(["S-01", "S-02"], undefined, "S-03");
  assert.deepEqual(old.findings, [`WARN   screens  "Home menu" on 2 (S-01, S-02): ${SAME}`], old.out);
  // Two such parts, one with a move more: still one warning.
  const both = check({
    "HOME-01": screen("HOME-01", ["A-01", "B-01", "C-01", "D-01"].map((id) => move(`To ${id}`, id))),
    ...Object.fromEntries(["A-01", "B-01", "C-01", "D-01"].map((id) => [id, screen(id, [
      { name: "Places", kind: "area", outcomes: [{ id: "side-home", type: "success", when: "Home", go: "HOME-01" }, { id: "side-a", type: "other", when: "A", go: id === "A-01" ? "B-01" : "A-01" }] },
      move("Logo", "HOME-01"),
    ])])),
  }, { Home: [["Look around", ["HOME-01", "A-01", "B-01", "C-01", "D-01"]]] });
  assert.deepEqual(both.findings, [`WARN   screens  "Places" on 4 (A-01, B-01, C-01, D-01); "Logo" on 4 (A-01, B-01, C-01, D-01): ${SAME}`], both.out);
});

test("no such warning on back moves, nor on parts of another name, kind or target", () => {
  const ids = ["CLUB-01", "MY-01"];
  clean(menus([...ids, "SEAT-01"], () => ({ name: "Back", kind: "link", outcomes: [{ id: "back", type: "back", when: "pressed", go: "HOME-01" }] })));
  clean(menus(ids, (id) => move(id === "MY-01" ? "Start" : "Home menu", "HOME-01")));
  clean(menus(ids, (id) => move("Home menu", "HOME-01", id === "MY-01" ? { kind: "button" } : {})));
  clean(menus(ids, (id) => move("Home menu", id === "MY-01" ? "CLUB-01" : "HOME-01")));
});

// The warning on shared chrome numbered on a screen: its parts, as the check lists them.
const chrome = (id, parts) => `WARN   ${id}  numbers shared chrome: ${parts}. Describe it once, on COMM-01 under the entry page Shared, even when this is the only screen, and draw it here with no number (see Shared parts in references/format.md)`;
const button = (n) => `<button type="button" class="wf-button" data-n="${n}">${n}</button>`;
// A spec of one screen, its parts' markup as given.
const only = (id, parts, html) => check({ [id]: screen(id, parts, html === undefined ? {} : { html }) }, { Home: [["Look around", [id]]] });

test("a part named as a sidebar, a top bar, a tab bar, a header or a footer: a warning, even on a spec's only screen; none on COMM-01", () => {
  const names = [
    "Sidebar", "side bar", "Side navigation", "Global sidebar", "Top bar", "Main nav bar", "Tab bar", "Bottom tab bar", "Bottom tabs", "HEADER", "Footer", "GNB",
    "사이드바", "사이드 메뉴", "공통 사이드바", "상단 바", "상단 메뉴", "탭 바", "하단 탭", "하단 탭바", "헤더", "푸터", "내비게이션 바", " Sidebar ",
  ];
  for (const name of names) {
    const run = only("HOME-01", [words("Title"), words(name)]);
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, [chrome("HOME-01", `2 ${q(name.trim())}`)], run.out);
  }
  assert.deepEqual(only("S-01", [words("Sidebar")]).findings, [chrome("S-01", '1 "Sidebar"')]);
  clean(check({ ...HOME, "COMM-01": screen("COMM-01", [move("Home", "HOME-01"), ...names.slice(0, 5).map(words)]) }, PAGES(["Sidebar", ["COMM-01"]])));
  // The whole name: a part that only has the word in its name is one of the screen's own.
  for (const name of ["Header image", "Sidebar toggle", "Tabs", "Top books", "Footer note", "Main", "탭", "상단 배너", "하단 버튼", "사이드바 접기 버튼"]) clean(only("HOME-01", [words(name)]), name);
});

test("a number on or in an <aside>: a warning, drawn by setup too; an <aside> with no number in it, or on COMM-01, none", () => {
  const title = `<h1 class="wf-title">Home</h1>`;
  const parts = [words("Title"), words("Clubs"), words("Me")];
  const inside = only("HOME-01", parts, `${button(1)}<aside class="wf-list">${button(2)}<p>${button(3)}</p></aside>`);
  assert.equal(inside.code, 0, inside.out);
  assert.deepEqual(inside.findings, [chrome("HOME-01", '2 "Clubs" (in an <aside>), 3 "Me" (in an <aside>)')], inside.out);
  assert.deepEqual(only("HOME-01", [words("Clubs"), words("Title")], `<aside data-n="1">Clubs</aside>${button(2)}`).findings, [chrome("HOME-01", '1 "Clubs" (in an <aside>)')]);
  // A part is listed once, by its name when that says it.
  assert.deepEqual(only("HOME-01", [words("Sidebar")], `<aside data-n="1">Clubs</aside>`).findings, [chrome("HOME-01", '1 "Sidebar"')]);
  const drawn = check({
    "HOME-01": screen("HOME-01", parts, { html: `${button(1)}<div></div>` })
      .replace("setup(screen) {", `setup(screen) { screen.els(1)[0].nextElementSibling.innerHTML = \`<aside>${button(2)}</aside>${button(3)}\`;`),
  }, { Home: [["Look around", ["HOME-01"]]] });
  assert.deepEqual(drawn.findings, [chrome("HOME-01", '2 "Clubs" (in an <aside>)')], drawn.out);

  for (const aside of [
    `<aside>Clubs</aside>`, `<aside><button type="button" class="wf-link">Clubs</button></aside>`,
    `<aside><div class="wf-rough">Sidebar (COMM-01)</div></aside>`, `<div class="wf-rough">Sidebar (COMM-01)</div>`,
  ]) {
    clean(only("HOME-01", [words("Title")], `${aside}${title}${button(1)}`), aside);
    clean(only("HOME-01", [words("Title")], `${button(1)}${aside}`), aside);
  }
  // Between two of them is in neither.
  clean(only("HOME-01", [words("Title")], `<aside>Clubs</aside>${button(1)}<aside>Me</aside>`));
  clean(check({ ...HOME, "COMM-01": screen("COMM-01", [move("Home", "HOME-01")], { html: `<aside>${button(1)}</aside>` }) }, PAGES(["Sidebar", ["COMM-01"]])));
});

test("a number on or in a <nav> that moves to another entry page's screens: a warning; tabs within one, back moves, or no number, none", () => {
  // HOME-01 with a <nav>, and the screens it goes to, each with a way back.
  const nav = (parts, html, ids, home = "HOME-01") => check({
    [home]: screen(home, parts, { html }),
    ...Object.fromEntries(ids.map((id) => [id, screen(id, [{ name: "Back", kind: "link", outcomes: [{ id: "back", type: "back", when: "pressed", go: home }] }])])),
  }, { Home: [["Look around", [home, ...ids]]] });
  const inNav = `<nav>${button(1)}${button(2)}</nav>`;

  const away = nav([move("Books", "HOME-02"), move("Clubs", "CLUB-01")], inNav, ["HOME-02", "CLUB-01"]);
  assert.equal(away.code, 0, away.out);
  assert.deepEqual(away.findings, [chrome("HOME-01", '2 "Clubs" (in a <nav>, goes to CLUB-01)')], away.out);
  const on = nav([move("Menu", "CLUB-01")], `<nav data-n="1">Menu</nav>`, ["CLUB-01"]);
  assert.deepEqual(on.findings, [chrome("HOME-01", '1 "Menu" (in a <nav>, goes to CLUB-01)')], on.out);
  // The screen it goes to needn't be written yet.
  const alone = only("HOME-01", [move("Clubs", "CLUB-01")], `<nav>${button(1)}</nav>`);
  assert.deepEqual(alone.findings, [chrome("HOME-01", '1 "Clubs" (in a <nav>, goes to CLUB-01)'), 'WARN   HOME-01  outcome "to-club-01" goes to CLUB-01, which isn\'t written yet'], alone.out);

  clean(nav([move("Books", "HOME-02"), move("Authors", "HOME-03")], inNav, ["HOME-02", "HOME-03"]), "tabs of one page");
  clean(nav([move("Books", "S-02"), move("Clubs", "S-03")], inNav, ["S-02", "S-03"], "S-01"), "S-NN ids don't say the entry page");
  clean(nav([move("Books", "HOME-02"), words("Now")], inNav, ["HOME-02"]), "a part that moves nowhere");
  clean(nav([move("Clubs", "CLUB-01")], `<nav>Home, Clubs</nav>${button(1)}`, ["CLUB-01"]), "beside a <nav> with no number");
  clean(check({
    "HOME-01": screen("HOME-01", [move("Clubs", "CLUB-01")]),
    "CLUB-01": screen("CLUB-01", [{ name: "Home", kind: "link", outcomes: [{ id: "back", type: "back", when: "pressed", go: "HOME-01" }] }], { html: `<nav>${button(1)}</nav>` }),
  }, { Home: [["Look around", ["HOME-01", "CLUB-01"]]] }), "a back move");
});

test("shared chrome on several screens: a warning on each, and none again for a part all of them have it for", () => {
  const home = (ids) => screen("HOME-01", ids.map((id) => move(`To ${id}`, id)));
  const flow = (...ids) => ({ Home: [["Look around", ids]] });
  const bars = check({
    "HOME-01": home(["CLUB-01", "MY-01"]),
    ...Object.fromEntries(["CLUB-01", "MY-01"].map((id) => [id, screen(id, [move("Sidebar", "HOME-01"), move("Logo", "HOME-01", { outcomes: [{ id: "logo", type: "success", when: "pressed", go: "HOME-01" }] })])])),
  }, flow("HOME-01", "CLUB-01", "MY-01"));
  assert.deepEqual(bars.findings, [
    chrome("CLUB-01", '1 "Sidebar"'), chrome("MY-01", '1 "Sidebar"'), `WARN   screens  "Logo" on 2 (CLUB-01, MY-01): ${SAME}`,
  ], bars.out);
  // The menu on CLUB-02 stays in its entry page, so only the warning on them all says it is there too.
  const menu = check({
    "HOME-01": home(["CLUB-02", "MY-01"]),
    ...Object.fromEntries(["CLUB-01", "CLUB-02", "MY-01"].map((id) => [id, id === "CLUB-01"
      ? screen(id, [{ name: "Back", kind: "link", outcomes: [{ id: "back", type: "back", when: "pressed", go: "HOME-01" }] }])
      : screen(id, [move("Clubs", "CLUB-01")], { html: `<nav>${button(1)}</nav>` })])),
  }, flow("HOME-01", "CLUB-02", "MY-01", "CLUB-01"));
  assert.deepEqual(menu.findings, [chrome("MY-01", '1 "Clubs" (in a <nav>, goes to CLUB-01)'), `WARN   screens  "Clubs" on 2 (CLUB-02, MY-01): ${SAME}`], menu.out);
});

test("a screen with more than 8 parts: a warning to split it; 8, or a unit with no screen, none", () => {
  const parts = (n) => Array.from({ length: n }, (_, i) => words(`Part ${i + 1}`));
  const run = (n, id = "HOME-01") => check({ [id]: screen(id, parts(n)) }, { Home: [["Look around", [id]]] });
  clean(run(8));
  const text = (id, n) => `WARN   ${id}  has ${n} parts, more than 8: split it by feature or area into screens of their own, each numbering only its own parts, and describe what many screens share once, on COMM-01 (see A screen that holds a lot in references/format.md)`;
  assert.deepEqual(run(9).findings, [text("HOME-01", 9)]);
  assert.deepEqual(run(20, "S-01").findings, [text("S-01", 20)]);
  assert.equal(run(9).code, 0);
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
