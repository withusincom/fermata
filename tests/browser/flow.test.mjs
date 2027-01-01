// Which screen leads to which, as the page draws it, read from its DOM in a browser: the cards before
// and after a screen, the same edges from both ends; the menus as tall on every screen, with the box
// +N opens; and the flow page (#/flow), every screen and the edges between them, from a file, from
// export.mjs --html's one file, and from serve.mjs as the spec's files change. One browser for the
// whole file.

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { REPO, freePort, project, script, scriptAsync, versionsProject } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const pageOf = (p) => pathToFileURL(p.path("fermata/index.html")).href;
const SEATS = pathToFileURL(join(REPO, "examples/seat-booking/fermata/index.html")).href;
const CLUB = pathToFileURL(join(REPO, "examples/book-club/index.html")).href;

// ---------- a spec with one of each kind of edge ----------

// A screen: { part's name: where it goes, or [where, where…] }, a button each, numbered in order.
const screen = (name, parts = {}, more = {}) => ({
  name, purpose: `${name}.`, device: "phone", version: 1, updated: "2027-01-01",
  html: Object.keys(parts).map((part, i) => `<button type="button" class="wf-button" data-n="${i + 1}">${part}</button>`).join("") || `<h1 class="wf-title">${name}</h1>`,
  items: Object.fromEntries(Object.entries(parts).map(([part, to], i) => [i + 1, {
    name: part, kind: "button", desc: "Goes on.",
    outcomes: [].concat(to).map((go, k) => ({ id: `way-${i + 1}-${k + 1}`, type: "success", when: `way ${k + 1}`, go })),
  }])),
  ...more,
});
const unit = (name) => ({ name, purpose: `${name}.`, device: "none", version: 1, updated: "2027-01-01", items: { 1: { name: "When it runs", desc: "At once." } } });
const SHOP = {
  // "Orders" is on four screens: a menu. "See the order" goes there too, from one.
  "HOME-01": screen("Home", { "Open the list": "LIST-01", Orders: "ORDER-01" }),
  "LIST-01": screen("List", { "A row": ["ITEM-01", "ITEM-01"], Filter: "LIST-02", Orders: "ORDER-01" }, { route: "/list" }),
  "LIST-02": screen("Filters", { Apply: "LIST-01", Orders: "ORDER-01" }, { route: "/list" }),
  "ITEM-01": screen("Item", { Pay: "PAY-01", Orders: "ORDER-01" }, { outcomes: [{ id: "gone", type: "exception", when: "the item is gone", go: "LIST-01" }] }),
  "PAY-01": screen("Payment", { "See the order": "ORDER-01" }),
  "JOB-01": unit("Send the receipt"),
  "ORDER-01": screen("Orders"),
  "HELP-01": screen("Help"),
  "HELP-02": screen("Write to us"),
  "ME-01": screen("Profile", {}, { route: "/me" }),
  "ME-02": screen("Profile, edited", {}, { route: "/me" }),
  "RULE-01": unit("Shared rules"),
};
const feature = (name, screens, status = "flow") => ({ name, status, screens });
const SHOP_FLOWS = [
  { name: "Shared", features: [feature("Rules", ["RULE-01"])] },
  { name: "Shop", features: [feature("Buy", ["HOME-01", "LIST-01", "LIST-02", "ITEM-01", "PAY-01", "JOB-01", "ORDER-01"])] },
  { name: "Help", features: [feature("Ask", ["HELP-01", "HELP-02"], "listed"), feature("Profile", ["ME-01", "ME-02"], "listed")] },
];
// Screens of up to all eight types of outcome, of which one or none moves, the others listed or of one
// address: every way a line can leave a card with tags, and come to one.
const TYPES = ["success", "failure", "error", "exception", "empty", "loading", "info", "back"];
const full = (name, count, ways = {}, more = {}) => ({
  ...screen(name, { "A part": TYPES.slice(0, count) }),
  items: { 1: { name: "A part", kind: "button", desc: "Goes on.", outcomes: TYPES.slice(0, count).map((type) => ({ id: type, type, when: `${type}.`, ...(ways[type] ? { go: ways[type] } : {}) })) } },
  ...more,
});
const FULL = {
  "A-01": full("Four, and the next listed", 4),
  "A-02": full("Five", 5, { error: "A-03" }),
  "A-03": full("Eight", 8, { exception: "A-01" }),
  "A-04": full("Eight, and the next listed", 8),
  "JOB-01": { ...full("A unit of four", 4), device: "none", html: undefined },
  "JOB-02": { ...full("A unit of two", 2), device: "none", html: undefined },
  "A-05": full("Three", 3, { success: "A-02" }),
  "B-01": full("Part one", 4, { success: "B-02", failure: "B-03" }, { route: "/b", outcomes: [{ id: "gone", type: "exception", when: "gone", go: "A-05" }, { id: "down", type: "error", when: "down", go: "A-05" }] }),
  "B-02": full("Part two", 4, { exception: "B-01" }, { route: "/b" }),
  "B-03": full("Part three", 5, { success: "A-05" }, { route: "/b" }),
};
const FULL_FLOWS = [
  { name: "One", features: [feature("All", ["A-01", "A-02", "A-03", "A-04", "JOB-01", "JOB-02", "A-05"], "listed")] },
  { name: "Two", features: [feature("Parts", ["B-01", "B-02", "B-03"])] },
];
// The files of a spec: index.html with flows.js, and tabs.html without.
function filesOf(screens, flows) {
  const files = { "fermata/flows.js": `fermata.flows(${JSON.stringify(flows, null, 2)});\n` };
  for (const [id, def] of Object.entries(screens)) files[`fermata/screens/${id}.js`] = `fermata.screen(${q(id)}, ${JSON.stringify(def, null, 2)});\n`;
  const html = (more) => ["<!doctype html>", '<html lang="en">', "<head>", '  <meta charset="utf-8">', "  <title>Shop screen spec</title>",
    '  <link rel="stylesheet" href="runtime/fermata.css">', "</head>", "<body>", '  <script src="runtime/fermata.js"></script>', ...more,
    ...Object.keys(screens).map((id) => `  <script src="screens/${id}.js"></script>`), "</body>", "</html>", ""].join("\n");
  return { ...files, "fermata/index.html": html(['  <script src="flows.js"></script>']), "fermata/tabs.html": html([]) };
}

describe("the flow between the screens in a browser", { skip: SKIP, timeout: 240000 }, () => {
  let browser;
  let tab;
  let shop;
  let desk;
  let versions;
  let eight;
  before(async () => {
    shop = project(null, filesOf(SHOP, SHOP_FLOWS));
    eight = project(null, filesOf(FULL, FULL_FLOWS));
    desk = project("desk");
    versions = versionsProject();
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    for (const p of [shop, desk, versions, eight]) p?.remove();
  });

  const size = (width, height) => tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  const count = (selector) => tab.eval(`document.querySelectorAll(${q(selector)}).length`);
  const texts = (selector) => tab.eval(`[...document.querySelectorAll(${q(selector)})].map((el) => el.textContent)`);
  const ids = (selector) => tab.eval(`[...document.querySelectorAll(${q(selector)})].map((el) => el.getAttribute("data-screen"))`);
  const boxes = (...selectors) => tab.eval(`${q(selectors)}.map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; })`);
  const box = async (selector) => (await boxes(selector))[0];
  const isOpen = (id) => tab.until(`document.querySelector(".fm-head .fm-id")?.textContent === ${q(id)} && document.querySelector('.fm-now[data-screen="${id}"]') && true`);
  const open = async (page, id) => { await tab.goto(`${page}#${id}`); await isOpen(id); };
  const show = async (id) => { await tab.eval(`location.hash = ${q(`#${id}`)}, true`); await isOpen(id); };
  const openFlow = async (page) => { await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 300 }); await tab.goto(`${page}#/flow`); await tab.until(`document.querySelector(".fm-flow-page")`); };
  // With the mouse and the keys, as the page tells those from a script's; two frames after it is
  // scrolled into view, as the page hears of the scroll in the next one, and closes what +N opened.
  const press = async (selector) => {
    const [x, y] = await tab.eval(`(async () => {
      const el = document.querySelector(${q(selector)});
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      const r = el.getBoundingClientRect();
      return [r.left + Math.min(r.width / 2, 20), r.top + r.height / 2];
    })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  };
  const escape = async () => { for (const type of ["keyDown", "keyUp"]) await tab.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 }); };
  const node = (id) => `.fm-fn[data-screen="${id}"]`;
  const edge = (from, to) => `.fm-fe[data-from="${from}"][data-to="${to}"]`;
  const tag = (id, type) => `.fm-fn-tag[data-screen="${id}"][data-type="${type}"]`;
  // The mouse moved onto the middle of something, or off all of it.
  const hover = async (selector) => {
    const [x, y] = selector ? await tab.eval(`(() => {
      const el = document.querySelector(${q(selector)});
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    })()`) : [4, 890];
    await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    await tab.until(selector ? `document.querySelector(".is-tracing") && document.querySelector(${q(selector)}).matches(".is-on")` : `!document.querySelector(".is-tracing")`);
  };
  // The lines that show, or the numbers on them, as "from → to", in order.
  const isSeen = "(el) => getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden'";
  const lines = () => tab.eval(`[...document.querySelectorAll(".fm-fe")].filter(${isSeen}).map((g) => g.getAttribute("data-from") + " → " + g.getAttribute("data-to")).sort()`);
  const numbers = () => tab.eval(`[...document.querySelectorAll(".fm-fe-cues")].filter(${isSeen}).map((el) => el.querySelector("a")).map((a) => a.getAttribute("data-screen") + " → " + a.getAttribute("data-to")).sort()`);
  // The cards of each side of the screen on the page: { before: [ids], after: [ids] }.
  const around = () => tab.eval(`(() => {
    const path = document.querySelector(".fm-path");
    const now = path.querySelector(".fm-now");
    const side = (isBefore) => [...path.querySelectorAll(".fm-card")].filter((card) => Boolean(card.compareDocumentPosition(now) & Node.DOCUMENT_POSITION_FOLLOWING) === isBefore).map((card) => card.getAttribute("data-screen"));
    return { before: side(true), after: side(false) };
  })()`);

  // ---------- the edges, from both their ends ----------

  // Every screen's cards, whichever feature is selected, and the lines of the flow page but a screen's
  // own outcomes': one set of edges.
  async function isSymmetric(what) {
    const lines = new Set(await tab.eval(`[...document.querySelectorAll(".fm-fe:not(.is-redirect)")].map((g) => g.getAttribute("data-from") + " → " + g.getAttribute("data-to"))`));
    const screens = (await ids("a.fm-fn"));
    assert.ok(screens.length >= 2 && lines.size >= 1, what);
    const [into, outOf] = [new Set(), new Set()];
    for (const id of screens) {
      await show(id);
      const { before: from, after: to } = await around();
      assert.deepEqual([new Set(from).size, new Set(to).size], [from.length, to.length], `${what}: ${id} has a screen twice on a side`);
      for (const other of from) into.add(`${other} → ${id}`);
      for (const other of to) outOf.add(`${id} → ${other}`);
      for (let i = 1; i < await count(".fm-feature"); i++) {
        if (!await tab.eval(`document.querySelector('.fm-feature[data-feature="${i}"]').click(), document.querySelector(".fm-head .fm-id").textContent === ${q(id)}`)) break;
        const again = await around();
        assert.deepEqual([again.before.sort(), again.after.sort()], [from.slice().sort(), to.slice().sort()], `${what}: ${id}, feature ${i}`);
      }
    }
    const written = (edges) => [...edges].filter((line) => line.split(" → ").every((id) => screens.includes(id))).sort();
    assert.deepEqual(written(into), written(outOf), `${what}: before one exactly when after the other`);
    assert.deepEqual([...outOf].sort(), [...lines].sort(), `${what}: the flow page's lines`);
  }

  test("a screen is before another exactly when that one is after it, in every spec, whichever feature is selected, and the flow page's lines are the same", async (t) => {
    t.diagnostic(`browser: ${browser.program}`);
    for (const [what, page] of [["book-club", CLUB], ["seat-booking", SEATS], ["desk", pageOf(desk)], ["shop", pageOf(shop)], ["versions", pageOf(versions)]]) {
      await openFlow(page);
      await isSymmetric(what);
    }
    await openFlow(pageOf(versions));
    await tab.eval(`document.querySelector(".fm-diff-btn").click(), true`);
    await tab.until(`!document.querySelector(${q(node("S-03"))})`);
    await isSymmetric("versions, the changes not shown");
  });

  test("a move to another feature's screen shows, and one back to an earlier screen", async () => {
    await open(SEATS, "MY-01");
    assert.deepEqual(await around(), { before: ["SEAT-01", "SEAT-03"], after: ["SEAT-01", "AUTH-01"] });
    await show("SEAT-01"); // its first feature has SEAT-02
    assert.deepEqual(await around(), { before: ["AUTH-01", "MY-01"], after: ["SEAT-02", "MY-01"] });
  });

  test("two screens one after the other in a list, joined by no move: a dashed line while the feature is only listed, and none where the list's moves say otherwise", async () => {
    await open(SEATS, "AUTH-01");
    const after = () => tab.eval(`[...document.querySelectorAll('.fm-now ~ .fm-col .fm-card')].map((card) => [card.getAttribute("data-screen"), card.classList.contains("is-unwired")])`);
    const dashed = () => tab.eval(`[...document.querySelector(".fm-now + .fm-path-arrow").querySelectorAll(".fm-path-lines > path")].filter((line) => getComputedStyle(line).strokeDasharray !== "none").length`);
    assert.deepEqual([await after(), await dashed()], [[["SEAT-01", false], ["AUTH-02", true]], 1]);
    // A whole screen's card keeps its border: dashed is for one not written yet.
    await open(pageOf(shop), "HELP-01");
    assert.deepEqual([await after(), await dashed()], [[["HELP-02", true]], 1]);
    assert.equal(await tab.eval(`getComputedStyle(document.querySelector('.fm-card[data-screen="HELP-02"]')).borderTopStyle`), "solid");
    // Two parts of one address are one screen: nothing between them.
    await show("ME-01");
    assert.deepEqual(await around(), { before: [], after: [] });
    // S-11 comes after S-04 in the list, and it is S-11 that leads to S-04.
    await open(pageOf(desk), "S-04");
    assert.ok(!(await around()).after.includes("S-11"));
    await show("S-11");
    assert.deepEqual(await around(), { before: ["S-02"], after: ["S-04"] });
  });

  test("a unit with no screen is between the screens beside it; a menu four screens share and a screen's own outcome are no edge; two ways to one screen are one card", async () => {
    await open(pageOf(shop), "PAY-01");
    assert.deepEqual(await around(), { before: ["ITEM-01"], after: ["JOB-01", "ORDER-01"] });
    await show("JOB-01");
    assert.deepEqual(await around(), { before: ["PAY-01"], after: ["ORDER-01"] });
    // "Orders" is a menu, and "See the order" is not.
    await show("ORDER-01");
    assert.deepEqual(await around(), { before: ["PAY-01", "JOB-01"], after: [] });
    await show("HOME-01");
    assert.deepEqual(await around(), { before: [], after: ["LIST-01"] });
    // Item leads to List only as it opens: in neither's cards.
    await show("ITEM-01");
    assert.deepEqual(await around(), { before: ["LIST-01"], after: ["PAY-01"] });
    await show("LIST-01");
    assert.deepEqual(await around(), { before: ["HOME-01", "LIST-02"], after: ["ITEM-01", "LIST-02"] });
  });

  test("a screen the version took out is beside those it was joined to, and no others", async () => {
    await open(pageOf(versions), "S-01");
    assert.deepEqual(await around(), { before: [], after: ["S-02", "S-04", "S-03"] });
    await show("S-02");
    assert.deepEqual(await around(), { before: ["S-01", "S-03"], after: [] });
    await show("S-04");
    assert.deepEqual(await around(), { before: ["S-01"], after: [] });
    await show("S-03");
    assert.deepEqual(await around(), { before: ["S-01"], after: ["S-02"] });
  });

  // ---------- the menus, as tall on every screen ----------

  test("one, two, three or more cards on a side: all in 84px, each side by side with its line, and the menus to the pixel as tall", async () => {
    await open(pageOf(desk), "S-11");
    const sides = () => tab.eval(`[...document.querySelectorAll(".fm-col")].map((col) => ({
      count: col.getAttribute("data-count"), all: col.querySelectorAll(".fm-card").length, height: col.getBoundingClientRect().height,
      rows: [...col.children].filter((el) => el.getClientRects().length).map((el) => el.getBoundingClientRect().height),
      inside: [...col.children].filter((el) => el.getClientRects().length).every((el) => el.getBoundingClientRect().top >= col.getBoundingClientRect().top - 0.5 && el.getBoundingClientRect().bottom <= col.getBoundingClientRect().bottom + 0.5),
      more: col.querySelector(".fm-more-btn")?.textContent || null, minis: [...col.querySelectorAll(".fm-thumb")].filter((el) => el.getClientRects().length).length,
    }))`);
    const ROWS = { 1: [84], 2: [39, 39], 3: [26, 26, 26], "4+": [26, 26, 26] };
    const tall = (await box(".fm-flows")).height;
    const met = new Set();
    for (const id of ["S-11", "S-03", "S-05", "S-04", "S-02", "S-10", "S-13"]) {
      await show(id);
      assert.deepEqual([(await box(".fm-flows")).height, (await box(".fm-now")).height], [tall, 84], id);
      for (const side of await sides()) {
        met.add(side.count);
        assert.deepEqual([side.height, side.rows, side.inside, side.minis], [84, ROWS[side.count], true, side.count === "1" ? 1 : 0], `${id}: ${q(side)}`);
        assert.deepEqual([side.count, side.more], side.all > 3 ? ["4+", `+${side.all - 2}`] : [String(side.all), null], id);
      }
    }
    assert.deepEqual([...met].sort(), ["1", "2", "3", "4+"]);
    // Printed, every card, and no button.
    await show("S-04");
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual(await tab.eval(`[".fm-path .fm-card", ".fm-more-btn"].map((s) => [...document.querySelectorAll(s)].filter((el) => el.getClientRects().length).length)`), [15, 0]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });

  test("a narrow or a low window: one card a side, and beside it how many more", async () => {
    try {
      for (const [width, height] of [[390, 844], [1280, 640]]) {
        await size(width, height);
        await open(pageOf(desk), "S-04");
        const shown = await tab.eval(`[...document.querySelectorAll(".fm-col")].map((col) => [...col.children].filter((el) => el.getClientRects().length).map((el) => el.getAttribute("data-screen") || el.textContent))`);
        assert.deepEqual(shown, [["S-02", "+11"], ["S-05", "+2"]], `${width}x${height}`);
        assert.ok((await box(".fm-path")).height < 60);
        await press('.fm-more-btn[data-side="after"]');
        assert.deepEqual(await ids(".fm-more-pop .fm-card"), ["S-05", "S-06", "S-10"]);
        const pop = await box(".fm-more-pop");
        assert.ok(pop.left >= 12 && pop.right <= width - 12 && pop.top >= 12 && pop.bottom <= height - 12, `${width}x${height}: ${q(pop)}`);
      }
      // The window made larger: the cards are drawn for it.
      await size(1280, 900);
      await tab.until(`!document.querySelector(".fm-more-pop") && document.querySelectorAll(".fm-more-btn").length === 1`);
    } finally {
      await size(1280, 900);
    }
  });

  test("+N opens every card of its side over the page, the menus as tall; Esc closes it, back on +N, a press elsewhere too, and a card in it goes to its screen", async () => {
    await open(pageOf(desk), "S-04");
    const MORE = '.fm-more-btn[data-side="before"]';
    const tall = (await box(".fm-flows")).height;
    const all = (await around()).before;
    const opened = () => tab.eval(`[document.querySelectorAll(".fm-more-pop").length, document.querySelector(${q(MORE)}).getAttribute("aria-expanded")]`);
    assert.deepEqual([await texts(MORE), await opened()], [["+10"], [0, "false"]]);
    await press(MORE);
    assert.deepEqual([await opened(), await ids(".fm-more-pop .fm-card"), (await box(".fm-flows")).height], [[1, "true"], all, tall]);
    assert.equal(await tab.eval(`document.getElementById(document.querySelector(${q(MORE)}).getAttribute("aria-controls")).className`), "fm-more-pop");
    const pop = await box(".fm-more-pop");
    assert.ok(pop.height <= 360 && pop.left >= 12 && pop.bottom <= 888, q(pop));
    // Each with its preview, its name and every part that goes there.
    assert.deepEqual(await tab.eval(`(() => { const card = document.querySelector('.fm-more-pop .fm-card[data-screen="S-11"]'); return [Boolean(card.querySelector(".fm-thumb").shadowRoot), card.querySelectorAll(".fm-cue-n").length > 0]; })()`), [true, true]);

    await escape();
    assert.deepEqual([await opened(), await tab.eval(`document.activeElement === document.querySelector(${q(MORE)})`), await tab.eval("location.hash")], [[0, "false"], true, "#S-04"]);
    await press(MORE);
    await press(MORE);
    assert.deepEqual(await opened(), [0, "false"], "pressed again");
    await press(MORE);
    await press(".fm-head h1");
    assert.deepEqual(await opened(), [0, "false"], "pressed elsewhere");
    await press(MORE);
    await size(1200, 900);
    await tab.until(`!document.querySelector(".fm-more-pop")`);
    await size(1280, 900);
    await press(MORE);
    await press('.fm-more-pop .fm-card[data-screen="S-13"]');
    await isOpen("S-13");
    assert.deepEqual([await count(".fm-more-pop"), await tab.eval("location.hash")], [0, "#S-13"]);
  });

  // ---------- the flow page ----------

  const current = () => tab.eval(`[...document.querySelectorAll(":is(.fm-entries, .fm-tabs, .fm-flows) [aria-current]")].filter((el) => el.getClientRects().length).map((el) => [el.className.split(" ")[0], el.textContent, el.getAttribute("aria-current")])`);

  test("Flow, after the spec's title, opens it: every screen, each to the right of those that lead to it, and the screen it was opened from marked", async () => {
    await open(SEATS, "SEAT-02");
    await press(".fm-flow-link");
    await tab.until(`document.querySelector(".fm-flow-page")`);
    assert.deepEqual([await tab.eval("location.hash"), await current()], ["#/flow", [["fm-flow-link", "흐름", "page"], ["fm-flow-all", "전체", "true"]]]);
    assert.deepEqual([(await ids(".fm-fn")).sort(), await ids(".fm-fn.is-last")], [["AUTH-01", "AUTH-02", "MY-01", "SEAT-01", "SEAT-02", "SEAT-03"], ["SEAT-02"]]);
    assert.deepEqual(await texts(".fm-flow-lane > h2"), ["로그인", "좌석", "내 예약"]);
    // Of the menus, the line at the top and, under it, the entry pages alone.
    assert.deepEqual(await tab.eval(`[".fm-entries", ".fm-entry-list", ".fm-features", ".fm-path"].map((s) => document.querySelector(s).getClientRects().length)`), [1, 1, 0, 0]);
    // SEAT-01 leads to MY-01 itself too: that one still stands after all the others.
    const path = await boxes(...["SEAT-01", "SEAT-02", "SEAT-03", "MY-01"].map(node));
    for (let i = 1; i < path.length; i++) assert.ok(path[i].left > path[i - 1].right, `${q(path[i - 1])} then ${q(path[i])}`);
    // The line back is as solid as the others, and only the one no move makes is dashed.
    const dash = (from, to) => tab.eval(`getComputedStyle(document.querySelector(${q(`${edge(from, to)} .fm-fe-line`)})).strokeDasharray`);
    assert.deepEqual([await dash("SEAT-01", "SEAT-02"), await dash("MY-01", "SEAT-01"), await count(`${edge("MY-01", "SEAT-01")}.is-back`)], ["none", "none", 1]);
    assert.notEqual(await dash("AUTH-01", "AUTH-02"), "none");
    // Its previews are the cards'.
    await tab.until(`document.querySelector(${q(`${node("SEAT-01")} .fm-thumb`)}).shadowRoot`);

    await press(node("SEAT-03"));
    await isOpen("SEAT-03");
    assert.deepEqual([await tab.eval("location.hash"), await count(".fm-flow-page, .fm-at-flow, .fm-flow-all")], ["#SEAT-03", 0]);
    await tab.eval("history.back(), true");
    await tab.until(`document.querySelector(".fm-flow-page")`);
    assert.deepEqual(await ids(".fm-fn.is-last"), ["SEAT-03"]);
    await press(".fm-doc");
    await tab.until(`document.querySelector(".fm-overview")`);
    assert.deepEqual([await current(), await count(".fm-flow-page, .fm-at-flow")], [[["fm-doc", "자리잡기 화면설계서", "page"]], 0]);
  });

  test("an entry page picked over it shows its screens alone, and those it leads to or from in others; All, every one", async () => {
    await openFlow(SEATS);
    await press('.fm-entry[data-entry="2"]');
    await tab.until(`!document.querySelector(${q(node("AUTH-02"))})`);
    assert.deepEqual([await tab.eval("location.hash"), (await current()).slice(1)], ["#/flow", [["fm-entry", "좌석", "true"]]]);
    assert.deepEqual([await ids(".fm-fn:not(.is-ext)"), await ids(".fm-fn.is-ext"), await count(".fm-flow-lane")], [["SEAT-01", "SEAT-02", "SEAT-03", "MY-01"], ["AUTH-01"], 0]);
    // Back to it from a screen, it is as it was left.
    await press(node("SEAT-02"));
    await isOpen("SEAT-02");
    await tab.eval("history.back(), true");
    await tab.until(`document.querySelector(".fm-flow-page")`);
    assert.deepEqual([(await current()).slice(1), await count(".fm-fn")], [[["fm-entry", "좌석", "true"]], 5]);
    await press(".fm-flow-all");
    await tab.until(`document.querySelector(${q(node("AUTH-02"))})`);
    assert.deepEqual([(await current()).slice(1), await count(".fm-fn")], [[["fm-flow-all", "전체", "true"]], 6]);
  });

  test("the units with no screen, the screens of one address, one not written and the shared rules, each in its place", async () => {
    await openFlow(pageOf(shop));
    assert.deepEqual((await ids(".fm-fn")).sort(), Object.keys(SHOP).filter((id) => id !== "RULE-01").sort());
    assert.deepEqual([await ids(".fm-fn.is-pill"), await count(`${node("JOB-01")} .fm-thumb`)], [["JOB-01"], 0]);
    assert.equal(await count(`${edge("HOME-01", "ORDER-01")}, ${edge("ME-01", "ME-02")}`), 0, "a menu, and two parts of one address");
    const [list, filters, frame] = await boxes(node("LIST-01"), node("LIST-02"), ".fm-flow-route");
    assert.ok(list.left === filters.left && list.bottom < filters.top, "one under the other");
    assert.ok(frame.left < list.left && frame.top < list.top && frame.right > filters.right && frame.bottom > filters.bottom, "in one frame");
    const all = await tab.eval(`[...document.querySelectorAll(".fm-fn")].map((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })`);
    all.forEach((a, i) => all.slice(i + 1).forEach((b) => assert.ok(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], "no card over another")));

    await openFlow(CLUB);
    assert.deepEqual(await tab.eval(`(() => { const el = document.querySelector(${q(node("CLUB-03"))}); return [el.localName, el.classList.contains("is-missing"), getComputedStyle(el).borderTopStyle]; })()`), ["span", true, "dashed"]);
  });

  test("without flows.js, every screen by its moves, those no move joins under them", async () => {
    await openFlow(pageOf(shop).replace("index.html", "tabs.html"));
    assert.deepEqual([await current(), await count(".fm-flow-all, .fm-flow-lane"), await count(".fm-fe.is-listed, .fm-fe.is-job")], [[["fm-flow-link", "Flow", "page"]], 0, 0]);
    const [home, list, item, pay, help] = await boxes(...["HOME-01", "LIST-01", "ITEM-01", "PAY-01", "HELP-01"].map(node));
    assert.ok(home.right < list.left && list.right < item.left && item.right < pay.left && help.top > home.bottom);
  });

  test("the screen pointed at or focused stands out with its edges, which say their when, the rest faint; what a screen does as it opens shows only then", async () => {
    await openFlow(pageOf(shop));
    const seen = (selector) => tab.eval(`[...document.querySelectorAll(${q(selector)})].filter((el) => getComputedStyle(el).display !== "none" && getComputedStyle(el).visibility !== "hidden").length`);
    const opens = `${edge("ITEM-01", "LIST-01")}.is-redirect`;
    assert.deepEqual([await seen(opens), await count(".is-tracing")], [0, 0]);
    await tab.eval(`document.querySelector(${q(node("ITEM-01"))}).focus(), true`);
    assert.deepEqual([await seen(opens), await count(".is-tracing")], [1, 1]);
    assert.deepEqual((await ids(".fm-fn.is-on")).sort(), ["ITEM-01", "LIST-01", "PAY-01"]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-fe-cues.is-on .fm-fe-when")].filter((el) => el.getClientRects().length).map((el) => el.textContent).sort()`), ["Pay", "the item is gone", "way 1", "way 2"]);
    assert.ok(Number(await tab.eval(`getComputedStyle(document.querySelector(${q(node("HOME-01"))})).transitionDuration.length`)) > 0);
    await tab.until(`Number(getComputedStyle(document.querySelector(${q(node("HOME-01"))})).opacity) < 0.5`);
    await tab.eval("document.activeElement.blur(), true");
    await tab.until(`!document.querySelector(".is-tracing")`);
    const { left, top } = await box(node("PAY-01"));
    await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: left + 20, y: top + 20 });
    await tab.until(`document.querySelector(".is-tracing")`);
    assert.deepEqual((await ids(".fm-fn.is-on")).sort(), ["ITEM-01", "JOB-01", "ORDER-01", "PAY-01"]);
    // What the lines say keeps off the card: pressed anywhere on it, it opens.
    const covered = (id) => tab.eval(`(() => {
      const r = document.querySelector(${q(node(id))}).getBoundingClientRect();
      return [...document.querySelectorAll(".fm-fe-cues.is-on")].map((el) => el.getBoundingClientRect()).filter((c) => c.width && c.left < r.right && c.right > r.left && c.top < r.bottom && c.bottom > r.top).length;
    })()`);
    assert.equal(await covered("PAY-01"), 0);
    await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 4, y: 890 });
    await tab.until(`!document.querySelector(".is-tracing")`);
  });

  test("the number on a line opens the screen it is on at that part, in a state that has the outcome", async () => {
    await openFlow(SEATS);
    const cue = '.fm-fe-cue[data-screen="SEAT-02"][data-to="SEAT-03"]';
    const n = await tab.eval(`document.querySelector(${q(cue)}).getAttribute("data-part")`);
    await tab.eval(`document.querySelector(${q(node("SEAT-02"))}).focus(), true`); // it shows only then
    await press(cue);
    await isOpen("SEAT-02");
    await tab.until(`document.querySelector(".fm-table .fm-row.is-hot")`);
    assert.deepEqual([await texts(".fm-table .fm-row.is-hot .fm-num"), await tab.eval(`document.querySelector(".fm-row.is-hot .fm-go-id, .fm-row.is-hot [href='#SEAT-03']") !== null`)], [[n], true]);
  });

  test("right beside each screen, a tag for each type of outcome it has, in one order, and none for a screen of another entry page or not written yet", async () => {
    await openFlow(SEATS);
    const tags = () => tab.eval(`Object.fromEntries([...document.querySelectorAll(".fm-fn-tags")].map((el) => [el.getAttribute("data-for"), [...el.children].map((a) => a.textContent)]))`);
    assert.deepEqual(await tags(), {
      "AUTH-01": ["성공", "실패"], "SEAT-01": ["성공", "빈 상태"], "SEAT-02": ["성공", "실패", "예외", "취소"],
      "SEAT-03": ["성공", "예외", "취소"], "MY-01": ["성공", "예외", "빈 상태"],
    });
    for (const id of Object.keys(await tags())) {
      const [card, its] = await boxes(node(id), `.fm-fn-tags[data-for="${id}"]`);
      assert.ok(its.left >= card.right && its.left - card.right <= 8, `${id}: ${q([card, its])}`);
      assert.ok(its.top >= card.top && its.bottom <= card.bottom, `${id}: ${q([card, its])}`);
    }
    // The look its type has in the spec, on a ground of its own.
    const look = (type) => tab.eval(`(({ backgroundColor, color, borderTopColor }) => [backgroundColor, color, borderTopColor])(getComputedStyle(document.querySelector(${q(tag("SEAT-02", type))})))`);
    const [ink, paper, muted] = ["rgb(27, 27, 27)", "rgb(255, 255, 255)", "rgb(107, 107, 107)"];
    assert.deepEqual([await look("success"), await look("failure"), await look("exception"), await look("back")], [[paper, ink, ink], [ink, paper, ink], [muted, paper, muted], [paper, muted, "rgb(212, 212, 212)"]]);
    await press('.fm-entry[data-entry="2"]');
    await tab.until(`document.querySelector(".fm-fn.is-ext")`);
    assert.deepEqual(Object.keys(await tags()).sort(), ["MY-01", "SEAT-01", "SEAT-02", "SEAT-03"]);
    await openFlow(CLUB);
    assert.equal(await count('.fm-fn-tags[data-for="CLUB-03"]'), 0);
  });

  test("with tags of any number: none over a card or another screen's, and no line under one; a line leaves its card, by the tag of its type, and comes to the edge of another", async () => {
    for (const [what, page] of [["seat-booking", SEATS], ["desk", pageOf(desk)], ["shop", pageOf(shop)], ["versions", pageOf(versions)], ["eight", pageOf(eight)], ["eight, no flows.js", pageOf(eight).replace("index.html", "tabs.html")]]) {
      await openFlow(page);
      const wrong = await tab.eval(`(() => {
        for (const g of document.querySelectorAll(".fm-fe")) g.classList.add("is-on"); // those that show only on asking too
        const map = document.querySelector(".fm-flow-map").getBoundingClientRect();
        const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left - map.left, top: r.top - map.top, right: r.right - map.left, bottom: r.bottom - map.top, id: el.getAttribute("data-screen") + " " + (el.getAttribute("data-type") || "card") }; };
        const [cards, tags] = [".fm-fn", ".fm-fn-tag"].map((s) => [...document.querySelectorAll(s)].map(rect));
        const meet = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        const found = [];
        tags.forEach((a, i) => { for (const b of cards.concat(tags.slice(i + 1))) if (meet(a, b)) found.push(a.id + " over " + b.id); });
        const width = document.querySelector(".fm-flow-map").offsetWidth;
        for (const a of tags) if (a.right > width) found.push(a.id + " past the end");
        for (const g of document.querySelectorAll(".fm-fe")) {
          const name = g.getAttribute("data-from") + " → " + g.getAttribute("data-to");
          const [line, head] = [".fm-fe-line", ".fm-fe-head"].map((s) => {
            const path = g.querySelector(s);
            const long = path.getTotalLength();
            return Array.from({ length: Math.ceil(long / 2) + 1 }, (_, i) => path.getPointAtLength(Math.min(i * 2, long)));
          });
          for (const a of tags) {
            const side = a.id.startsWith(g.getAttribute("data-from") + " ") ? 6 : 1; // it may start under the right side of its own, short of the letters
            if (line.concat(head).some(({ x, y }) => x > a.left + 1 && x < a.right - side && y > a.top + 1 && y < a.bottom - 1)) found.push(name + " under " + a.id);
          }
          const from = g.getAttribute("data-from") + " ";
          if (!cards.concat(tags).some((r) => r.id.startsWith(from) && line[0].y > r.top && line[0].y < r.bottom && Math.min(Math.abs(line[0].x - r.left), Math.abs(line[0].x - r.right)) <= 10)) found.push(name + " starts off its card and its tags");
          const to = cards.find(({ id }) => id === g.getAttribute("data-to") + " card");
          const end = line[line.length - 1];
          const off = Math.min(Math.abs(end.x - to.left), Math.abs(end.x - to.right), Math.abs(end.y - to.top), Math.abs(end.y - to.bottom));
          if (off > 1 || end.x < to.left - 1 || end.x > to.right + 1 || end.y < to.top - 1 || end.y > to.bottom + 1) found.push(name + " ends off its card");
        }
        return found;
      })()`);
      assert.deepEqual(wrong, [], what);
    }
    // From the tag of its type, where one of another is beside it: at its right edge, half way down it.
    const leaves = (from, to, type) => tab.eval(`(() => {
      const map = document.querySelector(".fm-flow-map").getBoundingClientRect();
      const r = document.querySelector(${q(tag(from, type))}).getBoundingClientRect();
      const path = document.querySelector(${q(`${edge(from, to)} .fm-fe-line`)});
      document.querySelector(${q(edge(from, to))}).classList.add("is-on");
      return Array.from({ length: 200 }, (_, i) => path.getPointAtLength(i)).some(({ x, y }) => Math.abs(x + map.left - r.right) <= 1 && Math.abs(y + map.top - (r.top + r.bottom) / 2) <= 1);
    })()`);
    await openFlow(SEATS);
    assert.deepEqual([await leaves("AUTH-01", "SEAT-01", "success"), await leaves("AUTH-01", "AUTH-02", "success"), await leaves("AUTH-01", "AUTH-02", "failure"), await leaves("SEAT-02", "SEAT-03", "success")], [true, false, false, true]);
    await openFlow(pageOf(eight));
    assert.deepEqual([await leaves("A-02", "A-03", "error"), await leaves("A-02", "A-03", "success"), await leaves("A-03", "A-01", "exception")], [true, false, true]);
    assert.deepEqual([await count(".fm-fn-tags.is-dense"), (await box(tag("A-03", "success"))).height, (await box(tag("A-01", "success"))).height], [4, 15, 18]);
  });

  test("a tag opens its screen at the first outcome of its type, in a state that has it; one of the screen's own, at the screen", async () => {
    await openFlow(SEATS);
    await press(tag("SEAT-02", "exception"));
    await isOpen("SEAT-02");
    await tab.until(`document.querySelector(".fm-table .fm-row.is-hot")`);
    assert.deepEqual([await texts(".fm-table .fm-row.is-hot .fm-num"), await tab.eval("location.hash"), await tab.eval(`document.querySelector(".fm-state.is-current").dataset.state`)], [["6"], "#SEAT-02/taken", "taken"]);
    assert.ok((await tab.eval(`[...document.querySelectorAll(".fm-row.is-hot .fm-oc")].filter((el) => el.getClientRects().length).map((el) => el.querySelector(".fm-tag").textContent)`)).includes("예외"));
    await tab.eval("history.back(), true");
    await tab.until(`document.querySelector(".fm-flow-page")`);
    await press(tag("MY-01", "exception"));
    await isOpen("MY-01");
    assert.equal(await count(".fm-row.is-hot"), 0);
  });

  test("at first, each screen's next steps alone, with no numbers; a screen pointed at, all its moves, and a tag, those of its type", async () => {
    await openFlow(SEATS);
    const next = ["AUTH-01 → AUTH-02", "AUTH-01 → SEAT-01", "SEAT-01 → SEAT-02", "SEAT-02 → SEAT-03", "SEAT-03 → MY-01"];
    assert.deepEqual([await lines(), await numbers(), await count(".fm-fe.is-more")], [next, [], 4]);

    await hover(tag("SEAT-02", "exception"));
    assert.deepEqual([await lines(), await numbers()], [next.concat("SEAT-02 → AUTH-01").sort(), ["SEAT-02 → AUTH-01"]]);
    assert.deepEqual([(await ids(".fm-fn.is-on")).sort(), await count(`${edge("SEAT-02", "AUTH-01")}.is-on`), await count(`${edge("SEAT-02", "SEAT-03")}.is-on`)], [["AUTH-01", "SEAT-02"], 1, 0]);
    const faint = (selector) => tab.until(`Number(getComputedStyle(document.querySelector(${q(selector)})).opacity) < 0.5`);
    await faint(tag("SEAT-02", "success"));
    await faint('.fm-fn-tags[data-for="SEAT-03"]');
    assert.deepEqual(await tab.eval(`[${q(tag("SEAT-02", "exception"))}, '.fm-fn-tags[data-for="SEAT-02"]', '.fm-fn-tags[data-for="AUTH-01"]'].map((s) => getComputedStyle(document.querySelector(s)).opacity)`), ["1", "1", "1"]);
    // One nothing moves by: its screen alone.
    await hover(tag("SEAT-02", "back"));
    assert.deepEqual([await ids(".fm-fn.is-on"), await count(".fm-fe.is-on"), await numbers()], [["SEAT-02"], 0, []]);

    await hover(node("SEAT-02"));
    assert.deepEqual([await numbers(), await count(".fm-fn-tags.is-typed")], [["SEAT-01 → SEAT-02", "SEAT-02 → AUTH-01", "SEAT-02 → SEAT-03"], 0]);
    // What they say keeps off the card, and off its tags.
    assert.equal(await tab.eval(`(() => {
      const own = [${q(node("SEAT-02"))}, '.fm-fn-tags[data-for="SEAT-02"]'].map((s) => document.querySelector(s).getBoundingClientRect());
      return [...document.querySelectorAll(".fm-fe-cues.is-on")].map((el) => el.getBoundingClientRect()).filter((c) => own.some((r) => c.left < r.right && c.right > r.left && c.top < r.bottom && c.bottom > r.top)).length;
    })()`), 0);
    await hover(null);
    assert.deepEqual([await lines(), await numbers()], [next, []]);

    // Two of the screen's own outcomes that move to one screen are one line, of both their types.
    await openFlow(pageOf(eight));
    for (const type of ["exception", "error"]) {
      await hover(tag("B-01", type));
      assert.equal(await count(`${edge("B-01", "A-05")}.is-on`), 1, type);
    }
  });

  test("with the keys: from a screen to the numbers on its lines, and then to its tags", async () => {
    await openFlow(SEATS);
    await tab.eval(`document.querySelector(${q(node("SEAT-02"))}).focus(), true`);
    const at = [];
    for (let i = 0; i < 7; i++) {
      for (const type of ["keyDown", "keyUp"]) await tab.send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
      at.push(await tab.eval(`(({ classList, dataset }) => [classList.contains("fm-fe-cue") ? "→ " + dataset.to : dataset.type || "card", dataset.screen].join(" "))(document.activeElement)`));
    }
    assert.deepEqual(at, ["→ SEAT-03 SEAT-02", "→ AUTH-01 SEAT-02", "success SEAT-02", "failure SEAT-02", "exception SEAT-02", "back SEAT-02", "card SEAT-03"]);
  });

  test("All lines shows every line with its numbers, and is so on Back from a screen; without flows.js too", async () => {
    for (const [page, id, all] of [[SEATS, "SEAT-02", 9], [pageOf(shop).replace("index.html", "tabs.html"), "ITEM-01", 6]]) {
      await openFlow(page);
      const pressed = () => tab.eval(`document.querySelector(".fm-flow-lines").getAttribute("aria-pressed")`);
      const few = (await lines()).length;
      assert.deepEqual([await count(".fm-flow-lines"), await pressed(), few < all, await numbers()], [1, "false", true, []], page);
      await press(".fm-flow-lines");
      assert.deepEqual([await pressed(), (await lines()).length, (await numbers()).length], ["true", all, await count(".fm-fe-cues:not(.is-tucked)")], page);
      assert.ok((await numbers()).length > few - 2, page);
      await press(node(id));
      await tab.until(`document.querySelector(".fm-head .fm-id")?.textContent === ${q(id)}`);
      assert.equal(await count(".fm-flow-lines"), 0);
      await tab.eval("history.back(), true");
      await tab.until(`document.querySelector(".fm-flow-page")`);
      await hover(null); // the mouse is where the screen was pressed
      assert.deepEqual([await pressed(), (await lines()).length], ["true", all], page);
      // What the page is drawn again for leaves it as it is, and pressed again it is as at first.
      if (page === SEATS) {
        await press('.fm-entry[data-entry="2"]');
        await tab.until(`document.querySelector(".fm-fn.is-ext")`);
        assert.deepEqual([await pressed(), await count(".fm-flow-page.is-all-lines")], ["true", 1]);
        const [row, button] = await boxes(".fm-entry-list", ".fm-flow-lines");
        assert.ok(button.right <= row.right && row.right - button.right < 16 && button.top > row.top && button.bottom < row.bottom, q([row, button]));
        await press(".fm-flow-all");
        await tab.until(`document.querySelector(${q(node("AUTH-02"))})`);
      }
      await press(".fm-flow-lines");
      await hover(null);
      assert.deepEqual([await pressed(), (await lines()).length, await numbers()], ["false", few, []], page);
    }
  });

  test("the window scrolls it, the line at the top staying, and Back is where it was", async () => {
    try {
      await size(900, 500);
      await openFlow(pageOf(desk));
      const room = await tab.eval(`(() => { const el = document.scrollingElement; return [el.scrollHeight > innerHeight + 200, el.scrollWidth > innerWidth + 200, getComputedStyle(document.body).overflowY]; })()`);
      assert.deepEqual(room, [true, true, "visible"]);
      await tab.eval("window.scrollTo(300, 250), true");
      await tab.until(`(history.state || {}).flow?.y === 250`);
      const [line, picks] = await boxes(".fm-entries", ".fm-flows");
      assert.deepEqual([line.left, line.top, line.width, picks.left, picks.width], [0, 0, 900, 0, 900]);
      await tab.eval(`location.hash = "#S-07", true`);
      await isOpen("S-07");
      await tab.eval("history.back(), true");
      await tab.until(`document.querySelector(".fm-flow-page")`);
      assert.deepEqual(await tab.eval("[scrollX, scrollY]"), [300, 250]);
      // From a link, at its top.
      await tab.eval(`location.hash = "#S-07", true`);
      await isOpen("S-07");
      await press(".fm-flow-link");
      await tab.until(`document.querySelector(".fm-flow-page")`);
      assert.deepEqual(await tab.eval("[scrollX, scrollY]"), [0, 0]);
    } finally {
      await size(1280, 900);
    }
  });

  test("with more screens than read at once, it opens with the selected entry page alone, and draws a preview as its card comes near", async () => {
    const id = (i) => `BIG-${String(i).padStart(2, "0")}`;
    const many = Object.fromEntries(Array.from({ length: 50 }, (_, i) => [id(i + 1), screen(`Screen ${i + 1}`, i < 49 ? { Next: id(i + 2) } : {})]));
    const p = project(null, filesOf({ ...many, "ONE-01": screen("One") }, [{ name: "Long", features: [feature("All", Object.keys(many))] }, { name: "Short", features: [feature("One", ["ONE-01"])] }]));
    try {
      await openFlow(pageOf(p));
      assert.deepEqual([(await current()).slice(1), await count(".fm-fn"), await count(node("ONE-01"))], [[["fm-entry", "Long", "true"]], 50, 0]);
      await tab.until(`document.querySelector(${q(`${node("BIG-01")} .fm-thumb`)}).shadowRoot`);
      const drawn = `[...document.querySelectorAll(".fm-fn .fm-thumb")].filter((el) => el.shadowRoot).length`;
      assert.ok(await tab.eval(drawn) < 12, "only those near");
      await tab.eval(`document.querySelector(${q(node("BIG-50"))}).scrollIntoView({ inline: "end" }), true`);
      await tab.until(`document.querySelector(${q(`${node("BIG-50")} .fm-thumb`)}).shadowRoot`);
      await press(".fm-flow-all");
      await tab.until(`document.querySelector(${q(node("ONE-01"))})`);
      assert.equal(await count(".fm-fn"), 51);
    } finally {
      p.remove();
    }
  });

  test("what the version changed is marked on it, the screen it took out with its edges in red; not with the changes not shown, nor in the version before", async () => {
    await openFlow(pageOf(versions));
    const marks = () => tab.eval(`Object.fromEntries([...document.querySelectorAll(".fm-fn")].map((el) => [el.getAttribute("data-screen"), [...el.classList].filter((name) => name.startsWith("is-ver-")).join()]))`);
    assert.deepEqual(await marks(), { "S-01": "is-ver-mod", "S-02": "", "S-04": "is-ver-add", "S-03": "is-ver-del" });
    assert.deepEqual([await texts(`${node("S-03")} del`), await texts(`${node("S-03")} .fm-tag`)], [["Compare plans"], ["삭제"]]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-fe.is-ver-del")].map((g) => [g.getAttribute("data-from"), g.getAttribute("data-to"), getComputedStyle(g).stroke])`),
      [["S-01", "S-03", "rgb(197, 34, 31)"], ["S-03", "S-02", "rgb(197, 34, 31)"]]);
    assert.ok((await texts(".fm-key-item")).includes("삭제"));
    await press(".fm-diff-btn");
    await tab.until(`!document.querySelector(${q(node("S-03"))})`);
    assert.deepEqual(await marks(), { "S-01": "", "S-02": "", "S-04": "" });
    await tab.eval(`(() => { const pick = document.querySelector(".fm-ver-pick"); pick.value = "1"; pick.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
    await tab.until(`document.querySelector(${q(node("S-03"))})`);
    assert.deepEqual([await marks(), await tab.eval("location.hash"), await count(".fm-fe.is-ver-del")], [{ "S-01": "", "S-02": "", "S-03": "" }, "#/flow", 0]);
  });

  test("the same in export.mjs --html's one file; and a look image is of a screen, never of it", async () => {
    const made = script("export.mjs", ["fermata", "--html"], shop.root);
    assert.equal(made.code, 0, made.out + made.err);
    const lines = `[...document.querySelectorAll(".fm-fe")].map((g) => [g.getAttribute("class"), g.getAttribute("data-from"), g.getAttribute("data-to"), g.querySelector("path").getAttribute("d")].join(" "))`;
    await openFlow(pageOf(shop));
    const want = await tab.eval(lines);
    await openFlow(pathToFileURL(shop.path("fermata/export/Shop screen spec.html")).href);
    assert.deepEqual(await tab.eval(lines), want);
    await press(node("PAY-01"));
    await isOpen("PAY-01");
    await tab.goto(`${pageOf(shop)}?look#/flow`);
    await tab.until(`document.querySelector(".fm-device")`);
    assert.equal(await count(".fm-flow-page, .fm-at-flow"), 0);
  });

  // ---------- as the spec's files change ----------

  test("served, it is drawn again as the files change, in place; a screen pressed on it turns Watch off, and with Watch on the page goes to the one that changed", async () => {
    const p = project(null, filesOf(SHOP, SHOP_FLOWS));
    let child;
    const run = scriptAsync("serve.mjs", ["fermata", "--port", String(await freePort())], { cwd: p.root, timeout: 120000, child: (started) => { child = started; } });
    try {
      const address = await new Promise((done, fail) => {
        let out = "";
        child.stdout.on("data", (text) => { out += text; const m = out.match(/^fermata serve: (http:\/\/\S+\/) serves/m); if (m) done(m[1]); });
        run.then((ended) => fail(new Error(`serve.mjs ended: ${ended.out}${ended.err}`)));
      });
      const write = (id, def) => p.write(`fermata/screens/${id}.js`, `fermata.screen(${q(id)}, ${JSON.stringify(def, null, 2)});\n`);
      const watches = () => tab.eval(`document.querySelector(".fm-watch-btn").getAttribute("aria-pressed") === "true"`);
      await openFlow(address);
      await tab.eval("window.opened = true");
      assert.equal(await watches(), true);

      // flows.js alone: the page stays here.
      p.write("fermata/flows.js", `fermata.flows(${JSON.stringify([...SHOP_FLOWS, { name: "Later", features: [feature("Gifts", ["GIFT-01"])] }])});\n`);
      await tab.until(`document.querySelector(${q(`${node("GIFT-01")}.is-missing`)})`);
      assert.deepEqual([await tab.eval("location.hash"), await watches()], ["#/flow", true]);

      await press(node("HOME-01"));
      await isOpen("HOME-01");
      assert.equal(await watches(), false, "gone to on the user's own");
      await press(".fm-flow-link");
      await tab.until(`document.querySelector(".fm-flow-page")`);
      // A wireframe alone: its preview says so. Then a move: its line.
      const preview = `document.querySelector(${q(`${node("HELP-02")} .fm-thumb`)})?.shadowRoot?.querySelector("h1")?.textContent`;
      await tab.until(`${preview} === "Write to us"`);
      write("HELP-02", { ...SHOP["HELP-02"], html: '<h1 class="wf-title">Call us</h1>' });
      await tab.until(`${preview} === "Call us"`);
      assert.equal(await count(edge("HELP-02", "HOME-01")), 0);
      write("HELP-02", screen("Write to us", { Close: "HOME-01" }));
      await tab.until(`document.querySelector(${q(edge("HELP-02", "HOME-01"))})`);
      assert.deepEqual([await tab.eval("location.hash"), await watches(), await tab.eval("window.opened")], ["#/flow", false, true]);

      await press(".fm-watch-btn"); // on, it goes to what changed last
      await isOpen("HELP-02");
      await tab.eval(`location.hash = "#/flow", true`);
      await tab.until(`document.querySelector(".fm-flow-page")`);
      if (!await watches()) await press(".fm-watch-btn");
      await tab.until(`document.querySelector(".fm-watch-btn").getAttribute("aria-pressed") === "true"`);
      if (!await count(".fm-flow-page")) assert.fail("Watch, with nothing new to show, left the flow page");
      write("PAY-01", screen("Payment", { "See the order": "ORDER-01", "Pay later": "HOME-01" }));
      await isOpen("PAY-01");
      assert.deepEqual([await tab.eval("window.opened"), await watches()], [true, true]);
      await sleep(50);
    } finally {
      child?.kill();
      await run;
      p.remove();
    }
  });
});
