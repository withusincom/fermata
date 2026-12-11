// A part whose row isn't whole yet, on the spec page in a browser and by check.mjs: on the screens
// of a detailed feature, the numbers the page draws as open dashed circles (on the screen and in
// the table) are those check.mjs warns about (a case left open, no desc, a list with no data or
// empty case, a link with no go or text, a field with no rules), part by part; on a flow's screen the page
// draws them too, where check.mjs says nothing; a unit with no screen has none, as check.mjs
// holds it to no row. A whole row's number is filled, in the page's color with a want. One browser.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const INK = "rgb(27, 27, 27)"; // --fm-ink in fermata.css
const WANT = "rgb(209, 61, 0)"; // --fm-want
const PAPER = "rgb(255, 255, 255)"; // --fm-paper

const NA = { failure: "Takes no input", back: "Done at once", error: "Asks no server", exception: "Nothing blocks it" };
// S-03's parts, each a case of a whole row or of one left open: [kind, the part's own fields].
const PARTS = [
  ["button", { desc: "Join", process: "Asks the server", outcomes: [{ id: "joined", type: "success", when: "pressed", message: "Joined" }], na: NA }],
  ["button", { desc: "Join", process: "Asks the server", outcomes: [{ id: "joined", type: "success", when: "pressed", message: "Joined" }], na: { failure: "Takes no input", exception: "Nothing blocks it" } }],
  ["button", { desc: "Go on", outcomes: [{ id: "on", type: "success", when: "pressed", go: "S-01" }] }],
  ["button", { outcomes: [{ id: "on", type: "success", when: "pressed", go: "S-01" }] }],
  ["list", { desc: "Pick a book", data: "Titles", na: { empty: "The shop always has books" } }],
  ["list", { desc: "Pick a book", data: "Titles" }],
  ["list", { desc: "Pick a book", outcomes: [{ id: "none", type: "empty", when: "with no books", message: "No books" }] }],
  ["link", { desc: "Read the help", outcomes: [{ id: "help", type: "success", when: "pressed", go: "S-01" }] }],
  ["link", { desc: "Read the help", outcomes: [{ id: "help", type: "success", when: "pressed" }] }],
  ["input", { desc: "Find a book", rules: ["Not required", "Up to 50 characters"] }],
  ["input", { desc: "Find a book" }],
  ["toggle", { desc: "Get a reminder", process: "Saves the choice", outcomes: [{ id: "on", type: "success", when: "turned on", text: "Reminders come" }], na: NA }],
  ["select", { desc: "Sort the books", outcomes: [{ id: "sorted", type: "success", when: "picked", text: "The list sorts" }] }],
  ["display", { desc: "See the date", want: "New" }],
  ["display", { want: "New" }],
  ["toggle", { desc: "Get a reminder", process: "Saves the choice", want: "New", outcomes: [{ id: "on", type: "success", when: "turned on", text: "Reminders come" }], na: NA }],
];
const WHOLE_ON_S03 = ["1", "3", "5", "8", "10", "12", "14", "16"];

function files() {
  const screen = (id, def) => `fermata.screen(${q(id)}, ${JSON.stringify({ purpose: "A case for the tests.", version: 1, updated: "2026-12-10", ...def }, null, 2)});\n`;
  const html = (count) => Array.from({ length: count }, (_, i) => `<button type="button" class="wf-button" data-n="${i + 1}">Part ${i + 1}</button>`).join("\n");
  // Each outcome's id made the screen's own by its part's number.
  const items = (parts) => Object.fromEntries(parts.map(([kind, fields], i) => [i + 1, {
    name: `Part ${i + 1}`, kind, ...fields,
    ...(fields.outcomes && { outcomes: fields.outcomes.map((o) => ({ ...o, id: `${o.id}-${i + 1}` })) }),
  }]));
  return {
    "fermata/index.html": [
      "<!doctype html>",
      '<html lang="en">',
      '<head><meta charset="utf-8"><title>Whole screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>',
      "<body>",
      '  <script src="runtime/fermata.js"></script>',
      '  <script src="flows.js"></script>',
      ...["S-01", "S-02", "S-03", "S-04"].map((id) => `  <script src="screens/${id}.js"></script>`),
      "</body>",
      "</html>",
      "",
    ].join("\n"),
    "fermata/flows.js": `fermata.flows([{ name: "Home", features: [
  { name: "Look around", goal: "See the books", status: "flow", screens: ["S-01", "S-02"] },
  { name: "Join a club", goal: "Join a book's club", status: "detailed", screens: ["S-01", "S-03", "S-04"] },
] }]);
`,
    // In both features: held to its rows, as the detailed one holds it.
    "fermata/screens/S-01.js": screen("S-01", {
      name: "Books", device: "phone", html: html(2),
      items: items([
        ["button", { desc: "Go to the club", outcomes: [{ id: "club", type: "success", when: "pressed", go: "S-03" }] }],
        ["button", { outcomes: [{ id: "look", type: "success", when: "pressed", go: "S-02" }] }],
      ]),
    }),
    // A flow's screen only: no warning, and still a dashed circle for a row not whole.
    "fermata/screens/S-02.js": screen("S-02", {
      name: "Shelf", device: "phone", html: html(2),
      items: items([
        ["display", { desc: "See the shelf" }],
        ["link", { outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-01" }] }],
      ]),
    }),
    "fermata/screens/S-03.js": screen("S-03", { name: "Club", device: "desktop", html: html(PARTS.length), items: items(PARTS) }),
    // A unit with no screen in the detailed feature: held to no row.
    "fermata/screens/S-04.js": screen("S-04", {
      name: "Reminder mail", device: "none",
      items: items([["message", {}], ["list", { desc: "The books" }]]),
    }),
  };
}

describe("a part whose row isn't whole, on the page and by check.mjs", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let warned; // screen id → the numbers check.mjs warns about, a row each
  const open = async (hash) => {
    await tab.goto(`${pathToFileURL(p.path("fermata/index.html")).href}${hash}`);
    await tab.until(`(() => {
      if (document.querySelector(".fm-head .fm-id")?.textContent !== ${q(hash.slice(1))}) return false;
      const badges = [...document.querySelectorAll(".fm-badge")];
      return !document.querySelector(".fm-device") || (badges.length > 0 && badges.every((b) => b.hidden || b.style.left));
    })()`);
  };
  // The numbers drawn as open dashed circles: in the table, and on the screen.
  const dashed = () => tab.eval(`(() => {
    const dashed = (el) => getComputedStyle(el).borderTopStyle === "dashed";
    return {
      table: [...document.querySelectorAll(".fm-table .fm-num")].filter(dashed).map((el) => el.textContent),
      badges: [...document.querySelectorAll(".fm-badge")].filter((el) => !el.hidden && dashed(el)).map((el) => el.textContent),
    };
  })()`);

  before(async () => {
    p = project(null, files());
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    warned = {};
    for (const line of run.warnings) {
      const m = line.match(/^WARN +(S-\d+) +item (\d+) (?:has no desc|has no outcome or na for|is a list with no|is a link with no go|is a field with no rules)/);
      if (m) (warned[m[1]] ||= new Set()).add(m[2]);
    }
    warned = Object.fromEntries(Object.entries(warned).map(([id, set]) => [id, [...set].sort((a, b) => a - b)]));
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1600, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("check.mjs warns about the rows left open on the detailed feature's screens, part by part", () => {
    const left = PARTS.map((_, i) => String(i + 1)).filter((n) => !WHOLE_ON_S03.includes(n));
    assert.deepEqual(warned, { "S-01": ["2"], "S-03": left });
  });

  test("on the detailed feature's screens, the page draws as open dashed circles the numbers check.mjs warns about, and no others", async () => {
    for (const id of ["S-01", "S-03"]) {
      await open(`#${id}`);
      const got = await dashed();
      assert.deepEqual(got.table, warned[id], `${id}: the table`);
      assert.deepEqual(got.badges.sort((a, b) => a - b), warned[id], `${id}: the screen`);
    }
  });

  test("on a flow's screen, check.mjs says nothing, and the page still draws a row not whole as an open dashed circle", async () => {
    assert.equal(warned["S-02"], undefined);
    await open("#S-02");
    assert.deepEqual(await dashed(), { table: ["2"], badges: ["2"] });
  });

  test("a unit with no screen: no warning and no open circle", async () => {
    assert.equal(warned["S-04"], undefined);
    await open("#S-04");
    assert.deepEqual(await dashed(), { table: [], badges: [] });
  });

  test("a whole row's number is filled, in the page's color with a want; one not whole is open, in ink or in the page's color", async () => {
    await open("#S-03");
    const look = await tab.eval(`[1, 2, 14, 15, 16].map((n) => [[...document.querySelectorAll(".fm-badge")].find((b) => b.textContent === String(n)), document.querySelector('.fm-table .fm-row[data-row="' + n + '"] .fm-num')]
      .map((el) => { const s = getComputedStyle(el); return [s.borderTopStyle, s.borderTopColor, s.backgroundColor, s.color].join(" "); }))`);
    const filled = (color) => `none ${PAPER} ${color} ${PAPER}`;
    const dashedIn = (color) => `dashed ${color} ${PAPER} ${color}`;
    assert.deepEqual(look, [
      [filled(INK), filled(INK)], // whole
      [dashedIn(INK), dashedIn(INK)], // two cases open
      [filled(WANT), filled(WANT)], // whole, with a want
      [dashedIn(WANT), dashedIn(WANT)], // no desc, with a want
      [filled(WANT), filled(WANT)], // whole, processing, with a want
    ]);
  });

  test("look mode draws no open circle", async () => {
    await tab.goto(`${pathToFileURL(p.path("fermata/index.html")).href}?look#S-03`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.equal(await tab.eval(`document.querySelectorAll(".is-rough").length`), 0);
  });
});
