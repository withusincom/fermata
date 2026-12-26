// The state picked, in a browser: the wireframe, its badges and boxes and the spec show only what the
// screen has in it, by the `states` a part or an outcome names, a `data-state` on an element, the
// outcomes setup runs, their ids and their `how`; a state with nothing of its own shows what the
// default one does; a part a press brings up comes with its row. The colors' key goes by what shows,
// and the numbers of the parts to confirm, and the overview's lines, open a state that has them.
// Printed, in look mode and in what export.mjs takes, all of it.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { REPO, SKILL, project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = (value) => JSON.stringify(value);
const EXPORT_PAGE = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");

// S-01: what each state has is told by `states`, `data-state`, a `how`, an id and what setup runs. Its
// own outcome that moves on, though a state is for it, shows in the default one. S-02: a value that
// changes and nothing else. S-03: parts named in `states`, and the questions there. S-04: no states.
const SCREENS = {
  "S-01": {
    name: "Seats", purpose: "Pick a seat.", device: "phone",
    states: { ok: "Free", full: "Full", closed: "Closed for today", late: "Closed", busy: "Loading" },
    outcomes: [{ id: "out", type: "exception", when: "opened logged out", text: "Another screen opens", go: "S-04", how: "Pick Closed for today" }],
    html: `
      <h1 class="wf-title" data-n="1">Seats</h1>
      <p class="wf-meta" id="any">Any day</p>
      <p class="wf-meta" id="shut" data-state="closed late">Come back tomorrow</p>
      <button type="button" class="wf-button" data-n="2">Book</button>
      <p class="wf-empty" data-n="3" hidden></p>
      <p class="wf-empty" data-n="4" hidden></p>
      <button type="button" class="wf-link" data-n="5" hidden>Notify me</button>
      <button type="button" class="wf-button" data-n="6">More</button>
      <div class="wf-area" data-n="7" hidden>Map</div>`,
    items: {
      1: { name: "Title", kind: "display" },
      2: {
        name: "Book", kind: "button", want: "Asks first",
        outcomes: [
          { id: "booked", type: "success", when: "pressed", message: "Booked" },
          { id: "full", type: "exception", when: "no seat is left", message: "Full", show: 3 },
          { id: "shut", type: "exception", when: "it is closed", message: "Closed", show: 3, how: "Pick the state Closed, then look" },
          { id: "wait", type: "loading", when: "while it asks", message: "Asking", show: 3, unbuilt: "It says nothing today" },
          { id: "none", type: "empty", when: "nothing matches", message: "None", show: 4, how: "Press More" },
        ],
      },
      3: { name: "Notice", kind: "message" },
      4: { name: "No match", kind: "message" },
      5: { name: "Notify me", kind: "link" },
      6: { name: "More", kind: "button", outcomes: [{ id: "more", type: "success", when: "pressed", text: "The map opens" }] },
      7: { name: "Map", kind: "area" },
    },
    setup: `
    if (screen.state === "full") { screen.outcome("full"); screen.el(5).hidden = false; }
    if (screen.state === "late") screen.outcome("shut");
    if (screen.state === "busy") screen.outcome("wait");
    screen.on(2, "click", () => screen.outcome("booked"));
    screen.on(6, "click", () => { screen.el(7).hidden = !screen.el(7).hidden; });`,
  },
  "S-02": {
    name: "Plan", purpose: "One plan.", device: "phone",
    states: { ok: "On", off: "Off" },
    html: '<h1 class="wf-title" data-n="1">On</h1><button type="button" class="wf-button" data-n="2">Turn off</button><p class="wf-empty" data-n="3" hidden></p>',
    items: {
      1: { name: "Title", kind: "display" },
      2: { name: "Turn off", kind: "button", outcomes: [{ id: "turned", type: "success", when: "pressed", message: "Off", show: 3 }] },
      3: { name: "Notice", kind: "message" },
    },
    setup: `
    if (screen.state === "off") screen.el(1).textContent = "Off";
    screen.on(2, "click", () => screen.outcome("turned"));`,
  },
  "S-03": {
    name: "Bookings", purpose: "What is booked.", device: "phone",
    states: { some: "Some", empty: "None", failed: "Not loaded" },
    html: `
      <ul class="wf-list" data-n="1"><li class="wf-row">Seat 3 <button type="button" class="wf-button" data-n="2">Cancel</button></li></ul>
      <p class="wf-empty" data-n="3">No bookings</p>
      <button type="button" class="wf-button" data-n="4">Find a seat</button>
      <p class="wf-meta" data-n="5">Up to 3 a day</p>`,
    items: {
      1: { name: "List", kind: "list", states: "some" },
      2: { name: "Cancel", kind: "button", states: ["some"], outcomes: [{ id: "cancel", type: "success", when: "pressed", text: "It goes" }] },
      3: { name: "Nothing yet", kind: "message", states: ["empty"], unsure: "Should it say how to book?" },
      4: {
        name: "Find a seat", kind: "button", states: ["empty", "failed"],
        outcomes: [
          { id: "find", type: "success", when: "pressed", text: "The seats open" },
          { id: "again", type: "error", when: "it can't load", states: "failed", text: "It loads again", unsure: "How many times?" },
        ],
      },
      5: { name: "Limit", kind: "display" },
    },
    setup: "",
  },
  "S-04": {
    name: "Log in", purpose: "Log in.", device: "phone",
    html: '<h1 class="wf-title" data-n="1">Log in</h1><p class="wf-empty" data-n="2" hidden></p>',
    items: { 1: { name: "Title", kind: "display" }, 2: { name: "Notice", kind: "message" } },
    setup: "",
  },
};

function spec() {
  const files = {};
  for (const [id, { setup, ...def }] of Object.entries(SCREENS)) {
    files[`fermata/screens/${id}.js`] = `fermata.screen(${q(id)}, Object.assign(${JSON.stringify({ ...def, version: 1, updated: "2026-12-26" }, null, 2)}, { setup(screen) {${setup}\n} }));\n`;
  }
  files["fermata/flows.js"] = `fermata.flows(${q([{ name: "Home", features: [{ name: "Book", status: "flow", screens: Object.keys(SCREENS) }] }])});\n`;
  files["fermata/index.html"] = [
    "<!doctype html>", '<html lang="en">',
    '<head><meta charset="utf-8"><title>States screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>',
    "<body>", '  <script src="runtime/fermata.js"></script>', '  <script src="flows.js"></script>',
    ...Object.keys(SCREENS).map((id) => `  <script src="screens/${id}.js"></script>`),
    "</body>", "</html>", "",
  ].join("\n");
  return files;
}

describe("the state picked, in a browser", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  const placed = () => tab.until(`(() => {
    const badges = [...document.querySelectorAll(".fm-badge")];
    return badges.length > 0 && badges.every((b) => b.hidden || b.style.left);
  })()`);
  const open = async (hash, query = "", at = page) => { await tab.goto(`${at}${query}${hash}`); await placed(); };
  const click = (selector) => tab.eval(`document.querySelector(${q(selector)}).click(), true`);
  const pickState = async (key) => { await click(`.fm-state[data-state="${key}"]`); await placed(); };
  const frames = () => tab.eval("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))))");
  // What shows: the parts in the table and the outcomes in each, the screen's own outcomes, the
  // badges, and the numbers of the wireframe's elements.
  const SHOWS = `(() => {
    const on = (el) => el.getClientRects().length > 0;
    const says = (box) => [...box.querySelectorAll(".fm-oc")].filter(on).map((li) => li.querySelector(".fm-when").textContent);
    const rows = {};
    for (const row of document.querySelectorAll(".fm-table > .fm-row")) if (on(row)) rows[row.dataset.row] = says(row);
    return {
      rows, own: says(document.querySelector(".fm-own")),
      badges: [...document.querySelectorAll(".fm-badges .fm-badge")].filter(on).map((b) => b.textContent).sort(),
      drawn: [...new Set([...document.querySelectorAll(".fm-screen [data-n]")].filter(on).map((el) => el.dataset.n))].sort(),
    };
  })()`;
  const shows = () => tab.eval(SHOWS);
  const key = () => tab.eval(`[...document.querySelectorAll(".fm-key-item")].map((el) => el.textContent)`);

  before(async () => {
    p = project(null, spec());
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("the default state has the parts that show or can be made to happen in it, and none of another state's outcomes or messages", async () => {
    await open("#S-01");
    assert.deepEqual(await shows(), {
      rows: { 1: [], 2: ["pressed", "while it asks", "nothing matches"], 3: [], 4: [], 6: ["pressed"] },
      own: ["opened logged out"], badges: ["1", "2", "6"], drawn: ["1", "2", "6"],
    }, "the loading one, in a state only by setup running it, is known there once that state is drawn");
  });

  test("another state has only its own: the outcomes by their id, their how or setup running them, their parts, where they say it, and what shows only in it", async () => {
    await open("#S-01");
    await pickState("full");
    assert.deepEqual(await shows(), { rows: { 2: ["no seat is left"], 3: [], 5: [] }, own: [], badges: ["2", "3", "5"], drawn: ["1", "2", "3", "5", "6"] });
    // "Closed" isn't "Closed for today": the longest label a how says.
    await pickState("late");
    assert.deepEqual(await shows(), { rows: { 2: ["it is closed"], 3: [] }, own: [], badges: ["2", "3"], drawn: ["1", "2", "3", "6"] });
    await pickState("busy");
    assert.deepEqual(await shows(), { rows: { 2: ["while it asks"], 3: [] }, own: [], badges: ["2", "3"], drawn: ["1", "2", "3", "6"] });
    await pickState("closed");
    assert.deepEqual(await shows(), { rows: {}, own: ["opened logged out"], badges: [], drawn: ["1", "2", "6"] });
    assert.equal(await tab.eval(`document.querySelector(".fm-table").getClientRects().length`), 0, "no empty table");
    await pickState("ok");
    assert.deepEqual(Object.keys((await shows()).rows), ["1", "2", "3", "4", "6"]);
  });

  test("no rule or space over the first part and the first outcome that show, and one over each other", async () => {
    const rules = () => tab.eval(`(() => {
      const on = (el) => el.getClientRects().length > 0;
      const top = (el) => { const s = getComputedStyle(el); return [s.borderTopWidth, s.paddingTop, s.marginTop].map(parseFloat); };
      return { rows: [...document.querySelectorAll(".fm-row")].filter(on).map((el) => top(el)[0]), first: [...document.querySelectorAll('.fm-row[data-row="2"] .fm-oc')].filter(on).map(top) };
    })()`);
    await open("#S-01/full");
    assert.deepEqual(await rules(), { rows: [0, 1, 1], first: [[0, 0, 0]] });
    await pickState("ok");
    const { rows, first } = await rules();
    assert.deepEqual(rows, [0, 1, 1, 1, 1]);
    assert.deepEqual([first[0], first.slice(1).every(([line]) => line === 1)], [[0, 0, 0], true]);
  });

  test("a state with nothing of its own is the default one drawn otherwise: the same parts and outcomes", async () => {
    await open("#S-02");
    const first = await shows();
    assert.deepEqual(first.rows, { 1: [], 2: ["pressed"], 3: [] });
    await pickState("off");
    assert.equal(await tab.eval(`document.querySelector('.fm-screen [data-n="1"]').textContent`), "Off");
    assert.deepEqual(await shows(), first);
  });

  test("an element with data-state is on the wireframe in those states alone; so are a part's, by the states it names, with its row", async () => {
    const shut = () => tab.eval(`["any", "shut"].map((id) => document.getElementById(id).getClientRects().length > 0)`);
    await open("#S-01");
    assert.deepEqual(await shut(), [true, false]);
    for (const [state, on] of [["full", false], ["late", true], ["closed", true], ["ok", false]]) {
      await pickState(state);
      assert.deepEqual(await shut(), [true, on], state);
    }
    await open("#S-03");
    assert.deepEqual(await shows(), { rows: { 1: [], 2: ["pressed"], 5: [] }, own: [], badges: ["1", "2", "5"], drawn: ["1", "2", "5"] });
    await pickState("empty");
    assert.deepEqual(await shows(), { rows: { 3: [], 4: ["pressed"] }, own: [], badges: ["3", "4"], drawn: ["3", "4", "5"] }, "an outcome that names none is in its part's");
    await pickState("failed");
    assert.deepEqual(await shows(), { rows: { 4: ["pressed", "it can't load"] }, own: [], badges: ["4"], drawn: ["4", "5"] });
    // In look mode too: it is the wireframe of that state.
    await open("#S-03/empty", "?look");
    assert.deepEqual((await shows()).drawn, ["3", "4", "5"]);
  });

  test("a screen's card shows its wireframe in the default state", async () => {
    await open("#S-04"); // S-03 is before it
    const hidden = await tab.eval(`(() => {
      const card = [...document.querySelectorAll(".fm-card")].find((el) => el.textContent.includes("S-03"));
      return [...card.querySelector(".fm-thumb").shadowRoot.querySelectorAll("[data-n]")].map((el) => [el.dataset.n, el.hidden]);
    })()`);
    assert.deepEqual(hidden, [["1", false], ["2", false], ["3", true], ["4", true], ["5", false]]);
  });

  test("a part a press brings up on the wireframe comes with its row and badge, and goes with it", async () => {
    await open("#S-01");
    await click('.fm-screen [data-n="6"]');
    await tab.until(`document.querySelector('.fm-row[data-row="7"]').getClientRects().length > 0`);
    assert.deepEqual((await shows()).badges, ["1", "2", "6", "7"]);
    await click('.fm-screen [data-n="6"]');
    await tab.until(`document.querySelector('.fm-row[data-row="7"]').getClientRects().length === 0`);
    assert.deepEqual((await shows()).badges, ["1", "2", "6"]);
  });

  test("the box around a part with a want goes with its badge, and the colors' key says only what shows", async () => {
    await open("#S-01");
    const boxes = () => tab.eval(`[...document.querySelectorAll(".fm-outlines > *")].filter((el) => el.getClientRects().length > 0).length`);
    assert.deepEqual([await boxes(), await key()], [1, ["Confirmed · Unbuilt", "Planned"]]);
    await pickState("full");
    assert.deepEqual([await boxes(), await key()], [1, ["Planned"]], "the unbuilt one is on an outcome of another state");
    await pickState("closed");
    assert.deepEqual([await boxes(), await key()], [0, ["Planned"]], "the screen's card has its dot");
  });

  test("printed, all of the spec and every badge, in any state", async () => {
    await open("#S-01/full");
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      const { rows, own, badges } = await shows();
      assert.deepEqual([Object.keys(rows), rows[2].length, own.length, badges], [["1", "2", "3", "4", "5", "6", "7"], 5, 1, ["1", "2", "3", "5", "6"]]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
    assert.deepEqual(Object.keys((await shows()).rows), ["2", "3", "5"]);
  });

  test("look mode numbers all that shows; so does an SVG, and the PDF's copy has all of the spec, with none of the page's own marks", async () => {
    await open("#S-01/full", "?look");
    assert.deepEqual((await shows()).badges, ["1", "2", "3", "5", "6"]);
    await open("#S-01/full");
    const got = await tab.eval(`(() => {\n${EXPORT_PAGE}\nreturn fermataExport({ svg: true, html: true, styles: false, margin: 24, title: "Seats" });\n})()`);
    assert.deepEqual([...got.svg.matchAll(/id="number-(\w+)"/g)].map((m) => m[1]).sort(), ["1", "2", "3", "5", "6"]);
    assert.equal((got.table.match(/data-row="/g) || []).length, 7);
    for (const html of [got.device, got.head, got.table]) assert.doesNotMatch(html, /is-state-off|is-unfolded|fm-unsure-bar|fm-del-more|fm-key/);
  });

  test("a number to confirm opens a state that has its question, the address with it, and brings it into view; one that shows stays", async () => {
    await open("#S-03");
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-unsure-go")].map((el) => el.textContent)`), ["3", "4"], "all of the screen's, whichever state");
    const question = (text) => tab.until(`(() => {
      const box = [...document.querySelectorAll(".fm-note.is-unsure")].find((el) => el.textContent.includes(${q(text)}));
      const r = box.getBoundingClientRect();
      const s = document.querySelector(".fm-spec").getBoundingClientRect();
      return r.height > 0 && r.top >= s.top && r.bottom <= s.bottom;
    })()`);
    await click('.fm-unsure-go[data-unsure-part="3"]');
    await question("Should it say how to book?");
    assert.deepEqual(await tab.eval(`[location.hash, document.querySelector(".fm-state.is-current").dataset.state, document.querySelector('.fm-row[data-row="3"]').classList.contains("is-hot")]`), ["#S-03/empty", "empty", true]);
    // Its outcome names a state of its own, though its part is in this one too.
    await click('.fm-unsure-go[data-unsure-part="4"]');
    await question("How many times?");
    assert.equal(await tab.eval("location.hash"), "#S-03/failed");
    await click('.fm-unsure-go[data-unsure-part="4"]');
    await question("How many times?");
    assert.equal(await tab.eval("location.hash"), "#S-03/failed");
    await click('.fm-unsure-go[data-unsure-part="3"]');
    await question("Should it say how to book?");
    assert.equal(await tab.eval("location.hash"), "#S-03/empty");
  });

  test("a line of the overview opens its screen in the state that has what it is about", async () => {
    for (const [text, hash] of [["Should it say how to book?", "#S-03/empty"], ["How many times?", "#S-03/failed"], ["Asks first", "#S-01"]]) {
      await tab.goto(`${page}#/`);
      await tab.until(`document.querySelector(".fm-overview")`);
      await tab.eval(`[...document.querySelectorAll("a.fm-ov-item")].find((el) => el.textContent.includes(${q(text)})).click(), true`);
      await placed();
      assert.equal(await tab.eval("location.hash"), hash);
      await tab.until(`[...document.querySelectorAll(".fm-note")].some((el) => el.textContent.includes(${q(text)}) && el.getClientRects().length > 0)`);
    }
  });

  test("a part picked stays picked over a state that doesn't have it, with no badge or box there, and the spec starts at its top", async () => {
    await open("#S-01");
    await click('.fm-row[data-row="6"] .fm-num');
    await frames();
    await tab.eval(`document.querySelector(".fm-spec").scrollTo({ top: 1e5, behavior: "instant" }), true`);
    await frames();
    await pickState("full");
    await frames();
    const marks = () => tab.eval(`({
      picks: [...document.querySelectorAll(".fm-picks > *")].filter((el) => el.getClientRects().length > 0).length,
      badge: [...document.querySelectorAll(".fm-badges .fm-badge.is-picked")].filter((el) => el.getClientRects().length > 0).map((el) => el.textContent),
      row: [...document.querySelectorAll(".fm-row.is-picked")].map((el) => [el.dataset.row, el.getClientRects().length > 0]),
      top: document.querySelector(".fm-spec").scrollTop,
    })`);
    assert.deepEqual(await marks(), { picks: 0, badge: [], row: [["6", false]], top: 0 });
    await pickState("ok");
    await frames();
    const back = await marks();
    assert.deepEqual([back.picks, back.badge, back.row], [1, ["6"], [["6", true]]]);
  });

  test("the examples: a failed join leaves the Join button and its case; a limit, the button and its message", async () => {
    for (const [example, hash, badges, rows] of [
      ["book-club", "#CLUB-01", ["1", "2", "4"], { 1: 4, 2: 0, 3: 0, 4: 2 }],
      ["book-club", "#CLUB-01/join-error", ["4"], { 4: 1 }],
      ["book-club", "#CLUB-01/loading", ["3"], { 2: 1, 3: 0 }],
      ["book-club-en", "#CLUB-01/join-error", ["4"], { 4: 1 }],
      ["book-club-en", "#CLUB-01/failed", ["3"], { 2: 1, 3: 0 }],
      ["seat-booking/fermata", "#SEAT-03", ["1", "2", "4", "5"], { 1: 0, 2: 0, 4: 1, 5: 1 }],
      ["seat-booking/fermata", "#SEAT-03/limit", ["3", "5"], { 3: 0, 5: 1 }],
      ["seat-booking/fermata", "#MY-01", ["1", "2", "4"], { 1: 1, 2: 0, 4: 1 }],
      ["seat-booking/fermata", "#MY-01/empty", ["3"], { 2: 1, 3: 0 }],
      ["seat-booking-en/fermata", "#SEAT-02", ["2", "3", "5", "6"], { 2: 0, 3: 0, 5: 1, 6: 1 }],
      ["seat-booking-en/fermata", "#SEAT-02/closed", ["4", "6"], { 4: 0, 6: 1 }],
    ]) {
      await open(hash, "", pathToFileURL(join(REPO, "examples", example, "index.html")).href);
      const got = await shows();
      assert.deepEqual([got.badges, Object.fromEntries(Object.entries(got.rows).map(([n, list]) => [n, list.length]))], [badges, rows], `${example}${hash}`);
    }
  });
});
