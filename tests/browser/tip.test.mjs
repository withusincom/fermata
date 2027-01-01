// The card of a badge under the pointer, on the spec page in a browser: its part's row as the page
// has it, the user's changes included, to read only, and none of it where the page looks for its
// rows; 8px clear of its badge, on the side the window has room for, and all of it in the window; at
// its own size beside a desktop's wireframe shown smaller, and with the spec folded under the device;
// cut at its tallest, fading out. It goes as the pointer leaves the badge, with a press (which
// picks the part as ever), a scroll, Esc, + and whatever draws the page again, and never comes for a
// finger, for the part picked or by itself. Boxes are compared with each other, not with numbers
// that depend on the system's fonts. One browser for the whole file.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { SKILL, project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const WANT = "rgb(209, 61, 0)"; // --fm-want in fermata.css
const PAPER = "rgb(255, 255, 255)"; // --fm-paper
const LONG = "A rule long enough to take two or three lines in the card, so that a part with many of them is taller than a card gets.";

// S-01, a phone, a box for each part, the same height but 5's, one row high, so its badge is on its
// right (the others' is at their top left), and 9, a number with no row; S-02, a desktop, its 1 as
// S-01's 5. With no flows.js: the screens' tabs stay at the window's top.
const ROW = ' style="min-height: 0; padding: 16px"';
const PARTS = {
  // Whole, with a planned change and a question to answer before building.
  1: {
    name: "Plan name", kind: "input", desc: "Names the plan", rules: ["Up to 20 characters", "Not required"],
    want: "Shown beside the date too (src/plans.js:12)",
    outcomes: [
      { id: "kept", type: "success", when: "typed", text: "The name is kept", from: "src/plans.js:20" },
      { id: "long", type: "failure", when: "past 20 characters", message: "Too long", how: "Type 21 characters" },
    ],
    na: { back: "Nothing to cancel", error: "Kept on the phone", exception: "No other case" },
    unsure: { text: "Keep the name of a plan deleted?", choices: ["Keep it (Recommended)", "Clear it"], risky: true },
    example: "Monthly",
    from: "src/plans.js:10",
  },
  // Not whole, with a question.
  2: { name: "Save", kind: "button", unsure: "Save a draft too?" },
  // Whole, with neither.
  3: { name: "Help", kind: "link", desc: "Read the help", outcomes: [{ id: "help", type: "success", when: "pressed", go: "S-02" }] },
  // Not whole, with a planned change.
  4: { name: "Old plans", kind: "display", want: "Shown under the new ones" },
  // Taller than a card gets.
  5: { name: "Plans", kind: "list", desc: "Pick a plan", rules: Array(12).fill(LONG), data: "The plans made, newest first", na: { empty: "There is always one" } },
};
const NUMBERS = Object.keys(PARTS);

function files() {
  const screen = (id, def) => `fermata.screen(${q(id)}, ${JSON.stringify({ purpose: "A case for the tests.", version: 1, updated: "2026-12-23", ...def }, null, 2)});\n`;
  return {
    "fermata/index.html": [
      "<!doctype html>",
      '<html lang="en">',
      '<head><meta charset="utf-8"><title>Card screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>',
      "<body>",
      '  <script src="runtime/fermata.js"></script>',
      '  <script src="screens/S-01.js"></script>',
      '  <script src="screens/S-02.js"></script>',
      "</body>",
      "</html>",
      "",
    ].join("\n"),
    "fermata/screens/S-01.js": screen("S-01", {
      name: "Plans", device: "phone", states: { ok: "Default", none: "No plans" },
      html: `${NUMBERS.map((n) => `<div class="wf-area" data-n="${n}"${n === "5" ? ROW : ""}>Part ${n}</div>`).join("")}<p class="wf-meta">Two plans at most</p><p class="wf-meta" data-n="9">Updated today</p>`,
      items: PARTS,
    }),
    "fermata/screens/S-02.js": screen("S-02", {
      name: "Desk", device: "desktop",
      html: `<div class="wf-area" data-n="1"${ROW}>Wide</div><div class="wf-area" data-n="2" style="width: 300px">Narrow</div>`,
      items: { 1: PARTS[1], 2: PARTS[3] },
    }),
  };
}

describe("the card of a badge under the pointer", { skip: SKIP, timeout: 300000 }, () => {
  let p;
  let browser;
  let tab;
  let page;

  const size = (width, height) => tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  const mouse = (type, at, more) => tab.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, ...more });
  const away = () => mouse("mouseMoved", { x: 1, y: 1 });
  // Once the page has drawn what changed.
  const frames = () => tab.eval("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))))");
  const placed = (id) => tab.until(`(() => {
    const badges = [...document.querySelectorAll(".fm-badges .fm-badge")];
    return document.querySelector(".fm-head .fm-id")?.textContent === ${q(id)} && badges.length > 0 && badges.every((b) => b.hidden || b.style.left);
  })()`);
  // The page at a screen in a window of the given size, once its badges are placed, the pointer in
  // the window's corner and the user asking for less motion, so every scroll is done at once.
  const open = async (width, height, hash = "#S-01") => {
    await size(width, height);
    await tab.send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await away();
    await tab.goto(`${page}${hash}`);
    await placed(hash.slice(1));
    await frames();
  };
  // Badge n, by its number: a number to add has one too.
  const BADGE = (n) => `[...document.querySelectorAll(".fm-badges .fm-badge")].find((b) => b.textContent === ${q(String(n))})`;
  // Where the middle of badge n is; toBadge: with its pane scrolled to have it in the middle, or as
  // near as that goes.
  const badgeAt = (n) => tab.eval(`(() => { const r = ${BADGE(n)}.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const toBadge = async (n) => {
    await tab.eval(`${BADGE(n)}.scrollIntoView({ block: "center", inline: "nearest" }), true`);
    await frames();
    return badgeAt(n);
  };
  // What the page gets as a pointer moves on badge n. The mouse itself stays where it is, so the
  // browser sends nothing by itself as the badge moves away.
  const MOVE = (n, type = "mouse") => `${BADGE(n)}.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: ${q(type)} }))`;
  const shows = (n) => tab.until(`document.querySelector(".fm-tip > .fm-tip-head > .fm-tip-num")?.textContent === ${q(String(n))}`, 3000);
  const cards = () => tab.eval(`document.querySelectorAll(".fm-tip").length`);
  const gone = (why) => tab.until(`!document.querySelector(".fm-tip")`, 3000).catch(() => assert.fail(`the card still shows: ${why}`));
  // The pointer moved onto badge n from the window's corner, until its card shows. Returns where.
  const hover = async (n, { find = toBadge, ...more } = {}) => {
    await away();
    const at = await find(n);
    await mouse("mouseMoved", at, more);
    await shows(n);
    return at;
  };
  // The same, for a badge that shows none.
  const hoverNone = async (n, why) => {
    await away();
    const at = await toBadge(n);
    await mouse("mouseMoved", at);
    await mouse("mouseMoved", { x: at.x + 1, y: at.y });
    await frames();
    assert.equal(await cards(), 0, why);
    return at;
  };
  const key = async (name, code, text) => {
    for (const type of ["keyDown", "keyUp"]) {
      await tab.send("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: code, ...(text && type === "keyDown" ? { text } : {}) });
    }
  };
  const click = (selector) => tab.eval(`document.querySelector(${q(selector)}).click(), true`);
  // A text of the table changed in place, as a person would: over what it has, ended with Enter.
  const typeInto = async (selector, text) => {
    await tab.eval(`(() => { document.querySelector(${q(selector)}).focus(); document.execCommand("selectAll"); return true; })()`);
    await tab.send("Input.insertText", { text });
    await key("Enter", 13, "\r");
  };

  // Which side of its badge the card is on, checked to be 8px clear of it there, in the window,
  // 12px from its edges and under the line at its top, with the badge itself under the pointer.
  const sideOf = async (n, what) => {
    const got = await tab.eval(`(() => {
      const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, height: r.height }; };
      const badge = ${BADGE(n)};
      const b = box(badge);
      const hit = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2);
      const root = document.documentElement;
      return { card: box(document.querySelector(".fm-tip")), badge: b, hit: hit === badge, menus: box(document.querySelector(".fm-tabs")).bottom, width: root.clientWidth, height: root.clientHeight };
    })()`);
    const { card, badge } = got;
    const says = `${what}, badge ${n}: ${q(got)}`;
    const gaps = { right: card.left - badge.right, left: badge.left - card.right, below: card.top - badge.bottom, above: badge.top - card.bottom };
    const side = Object.keys(gaps).find((name) => Math.abs(gaps[name] - 8) <= 0.5);
    assert.ok(side, `8px clear of its badge: ${says}`);
    assert.ok(card.left >= 11.5 && card.right <= got.width - 11.5, `in the window, across: ${says}`);
    assert.ok(card.top >= Math.max(12, got.menus) - 0.5 && card.bottom <= got.height - 11.5, `in the window, down: ${says}`);
    assert.ok(got.hit, `the badge is under the pointer: ${says}`);
    return side;
  };

  // The card's names and tags start on one line, in a column --fm-dt wide, and the texts beside
  // them on another, 16px on. A narrow window (452px in fermata.css) has an outcome's under its tag.
  const aligned = async (what) => {
    const [column, names, texts] = await tab.eval(`(() => {
      const card = document.querySelector(".fm-tip");
      const lefts = (selector) => [...new Set([...card.querySelectorAll(selector)].map((el) => Math.round(el.getBoundingClientRect().left)))];
      return [
        parseFloat(card.style.getPropertyValue("--fm-dt")),
        lefts(".fm-fields > dt, .fm-oc-top > .fm-tag, .fm-desc > .fm-note > .fm-tag"),
        lefts(".fm-fields > dd, .fm-desc > .fm-note > .fm-note-text" + (innerWidth > 452 ? ", .fm-oc-say" : "")),
      ];
    })()`);
    const says = `${what}: the names from ${names}, the texts from ${texts}, ${column} wide`;
    assert.deepEqual([names.length, texts.length], [1, 1], says);
    assert.ok(Math.abs(texts[0] - names[0] - column - 16) <= 1, says);
  };

  before(async () => {
    p = project(null, files());
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 800 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("it shows the part's row: its number with the row's marks, its name and kind, its fields, planned change, outcomes, question and example, and no other word", async () => {
    await open(1280, 800);
    const at = await hover(1);
    assert.equal(await sideOf(1, "beside the device"), "right");
    const got = await tab.eval(`(() => {
      const card = document.querySelector(".fm-tip");
      const text = (el) => el.textContent;
      const all = (selector, take = text) => [...card.querySelectorAll(selector)].map(take);
      const row = document.querySelector('.fm-row[data-row="1"]').cloneNode(true);
      for (const el of row.querySelectorAll(".fm-choices")) el.remove();
      return {
        head: all(".fm-tip-num, .fm-item > strong, .fm-kind"),
        fields: all(".fm-fields:not(.fm-example) > *"),
        want: all(".fm-note.is-want > *"),
        outcomes: all(".fm-oc", (li) => [...li.querySelectorAll(".fm-tag, .fm-when, .fm-text, .fm-msg, .fm-how")].map(text)),
        question: all(".fm-note.is-unsure > *"),
        example: all(".fm-example > *"),
        same: card.textContent === row.textContent,
        on: card.parentElement === document.body,
        pointer: getComputedStyle(card).pointerEvents,
        zIndex: getComputedStyle(card).zIndex,
      };
    })()`);
    assert.deepEqual(got, {
      head: ["1", "Plan name", "Input"],
      fields: ["What it does", "Names the plan", "Rules", "Up to 20 charactersNot required"],
      want: ["Planned", "Shown beside the date too"],
      outcomes: [["Success", "typed", "The name is kept"], ["Failure", "past 20 characters", "Too long", "TestType 21 characters"]],
      question: ["To confirm", "Keep the name of a plan deleted?"],
      example: ["Example", "Monthly"],
      same: true, on: true, pointer: "none", zIndex: "28",
    });
    await aligned("beside the device");

    // Its number level with the badge's.
    const level = await tab.eval(`(() => { const r = document.querySelector(".fm-tip-num").getBoundingClientRect(); return r.top + r.height / 2; })()`);
    assert.ok(Math.abs(level - at.y) <= 1, `the number at ${level}, the badge at ${at.y}`);
    // Its number drawn as the row's, for every mark a number has.
    const marks = { 1: ["is-open", "is-risky", "is-want"], 2: ["is-open", "is-rough"], 3: [], 4: ["is-rough", "is-want"], 5: [] };
    for (const n of NUMBERS) {
      await hover(n);
      const [card, row, drawn] = await tab.eval(`(() => {
        const both = [document.querySelector(".fm-tip-num"), document.querySelector('.fm-row[data-row="${n}"] .fm-num')];
        const look = (el) => {
          const [s, mark] = [getComputedStyle(el), getComputedStyle(el, "::before")];
          return [s.width, s.height, s.borderRadius, s.borderStyle, s.borderColor, s.backgroundColor, s.color, s.font, mark.content, mark.backgroundColor, mark.top, mark.right];
        };
        return [...both.map((el) => [...el.classList].slice(1).sort()), JSON.stringify(look(both[0])) === JSON.stringify(look(both[1]))];
      })()`);
      assert.deepEqual([card, row, drawn], [marks[n], marks[n], true], `number ${n}`);
    }
    // A number with no row has no card.
    await hoverNone(9, "a number with no row");
  });

  test("it is to read only, and nothing in it is found as the page's own rows, numbers and texts are; gone, it leaves nothing", async () => {
    await open(1280, 800);
    const count = () => tab.eval(`document.querySelectorAll(".fm-badge, .fm-num, .fm-row, .fm-row-head, .fm-id, .fm-edit, .fm-undo, .fm-choices, .fm-reply, .fm-choice, button, [contenteditable], [tabindex], [title], [role]").length`);
    const before = await count();
    await hover(1);
    assert.equal(await count(), before);
    // Of its elements' attributes, the classes alone.
    assert.deepEqual(await tab.eval(`[...new Set([...document.querySelectorAll(".fm-tip *")].flatMap((el) => el.getAttributeNames()))]`), ["class"]);
    assert.equal(await tab.eval(`document.querySelector(".fm-tip").getAttribute("aria-hidden")`), "true", "the row says it to screen readers");
    await away();
    await gone("the pointer left the badge");
    assert.equal(await tab.eval(`document.body.innerHTML.includes("fm-tip")`), false);
  });

  test("it has the user's changes as the page shows them: a text changed, dashed, without its undo, and the question's mark until it is answered", async () => {
    await open(1280, 800);
    await typeInto('.fm-row[data-row="1"] .fm-item .fm-edit', "Plan title");
    await typeInto('.fm-row[data-row="1"] .fm-fields .fm-edit', "Names it. Not twice.");
    await tab.eval(`document.querySelector('.fm-row[data-row="1"] .fm-choice').click(), true`);
    try {
      assert.equal(await tab.eval(`document.querySelectorAll('.fm-row[data-row="1"] .fm-undo').length`), 2);
      await hover(1);
      const got = await tab.eval(`(() => {
        const noted = [...document.querySelectorAll(".fm-tip .is-noted")];
        const s = getComputedStyle(noted[0]);
        return {
          name: document.querySelector(".fm-tip .fm-item > strong").textContent,
          lines: [...document.querySelectorAll(".fm-tip dd")][0].querySelectorAll(".fm-line").length,
          noted: noted.map((el) => el.textContent),
          line: [s.textDecorationLine, s.textDecorationStyle, s.textDecorationColor],
          undo: document.querySelectorAll(".fm-tip .fm-undo").length,
          number: document.querySelector(".fm-tip-num").className,
          question: document.querySelector(".fm-tip .fm-note.is-unsure").textContent,
        };
      })()`);
      assert.deepEqual(got, {
        name: "Plan title", lines: 2, noted: ["Plan title", "Names it. Not twice."], line: ["underline", "dashed", WANT], undo: 0,
        number: "fm-tip-num is-want", question: "To confirmKeep the name of a plan deleted?",
      });
    } finally {
      await tab.eval("localStorage.clear(), true");
    }
  });

  test("it is on the right of its badge, else on the left; in a narrow window under it, else over it; 8px clear and all of it in the window, whichever the window and the part", async () => {
    // The right, up to the window's bottom, which holds it above.
    await open(1280, 800);
    const { y } = await hover(5, { find: badgeAt });
    assert.ok(y > 800 - 12 - 320 + 40, `badge 5 is low in the window, at ${y}`);
    assert.equal(await sideOf(5, "by the window's bottom"), "right");
    const [level, bottom] = await tab.eval(`(() => { const r = document.querySelector(".fm-tip-num").getBoundingClientRect(); return [r.top + r.height / 2, document.querySelector(".fm-tip").getBoundingClientRect().bottom]; })()`);
    assert.ok(Math.abs(bottom - 788) <= 0.5 && level < y - 1, `the card to ${bottom}, its number at ${level}, the badge at ${y}`);
    // Under the toolbar, which stays at the stage's top, by a badge scrolled up to it.
    await open(1280, 640);
    await tab.eval(`document.querySelector(".fm-stage").scrollTop += ${BADGE(2)}.getBoundingClientRect().top - document.querySelector(".fm-stage-head").getBoundingClientRect().bottom - 1, true`);
    await frames();
    await hover(2, { find: badgeAt });
    assert.equal(await sideOf(2, "by the toolbar"), "right");
    const [top, bar, by] = await tab.eval(`[".fm-tip", ".fm-stage-head", ".fm-tip-num"].map((selector) => document.querySelector(selector).getBoundingClientRect()).map((r, i) => (i === 1 ? r.bottom : r.top))`);
    assert.ok(Math.abs(top - bar) <= 0.5 && by > bar, `the card from ${top}, the toolbar to ${bar}`);
    // No room on the right of a phone in the middle of the window, nor of a desktop at its own size.
    await open(700, 900);
    await hover(5);
    assert.equal(await sideOf(5, "700 wide"), "left");
    await open(1280, 900, "#S-02");
    await click(".fm-zoom");
    await frames();
    await hover(1);
    assert.equal(await sideOf(1, "a desktop at its own size"), "left");
    // A phone's own width, 390 by 844: under the badge; over it, near the window's bottom, the
    // spec folded out of the way. Part 5's card is as wide as one gets, in any font.
    await open(390, 844);
    await hover(5);
    assert.equal(await sideOf(5, "390 wide"), "below");
    await click(".fm-island-grip");
    await tab.eval(`document.querySelector(".fm-stage").scrollTop = 0, true`);
    await frames();
    const low = await hover(5, { find: badgeAt });
    assert.ok(low.y > 844 - 12 - 320, `badge 5 is low in the window, at ${low.y}`);
    assert.equal(await sideOf(5, "390 wide, low in the window"), "above");
    // Every part's, in windows of every kind: one that scrolls the page itself the last.
    for (const [width, height] of [[1280, 800], [1000, 640], [700, 900], [390, 844], [390, 500], [360, 420]]) {
      await open(width, height);
      for (const n of NUMBERS) {
        await hover(n);
        await sideOf(n, `${width} by ${height}`);
      }
    }
    // One with the room for it neither under its badge nor over it is lower, and never on it.
    await open(390, 500);
    await click(".fm-island-grip");
    await frames();
    await hover(5);
    await sideOf(5, "390 by 500, folded");
    const height = await tab.eval(`document.querySelector(".fm-tip").getBoundingClientRect().height`);
    assert.ok(height > 60 && height < 249, `the card ${height} tall`);
    assert.equal(await tab.eval(`document.querySelector(".fm-tip").classList.contains("is-clipped")`), true);
  });

  test("beside a desktop's wireframe shown smaller, it is at its own size, out of the pane that scrolls the wireframe", async () => {
    await open(1280, 800, "#S-02");
    assert.ok(Number(await tab.eval(`document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom")`)) < 0.9, "the wireframe is shown smaller");
    await hover(1);
    assert.equal(await sideOf(1, "a desktop shown smaller"), "right");
    const got = await tab.eval(`(() => {
      const card = document.querySelector(".fm-tip");
      const wide = (el) => el.getBoundingClientRect().width;
      const font = (selector) => getComputedStyle(document.querySelector(selector)).fontSize;
      return {
        zoom: getComputedStyle(card).zoom,
        scale: wide(card) / card.offsetWidth,
        numbers: [wide(card.querySelector(".fm-tip-num")), wide(document.querySelector('.fm-row[data-row="1"] .fm-num')), wide(${BADGE(1)})],
        fonts: [font(".fm-tip dd") === font(".fm-row dd"), font(".fm-tip strong") === font(".fm-row strong")],
        out: card.getBoundingClientRect().right > document.querySelector(".fm-stage").getBoundingClientRect().right,
      };
    })()`);
    assert.equal(got.zoom, "1");
    assert.ok(Math.abs(got.scale - 1) < 0.01, `the card at ${got.scale} of its size`);
    const [card, row, badge] = got.numbers;
    assert.ok(card === 22 && row === 22 && badge < 20, `its number ${card} across, the row's ${row}, the badge ${badge}`);
    assert.deepEqual([got.fonts, got.out], [[true, true], true]);
  });

  test("with the spec folded under the device, it shows with its names and texts in two columns, and the spec stays folded; so it does on a screen opened folded", async () => {
    for (const [width, height] of [[600, 900], [390, 844]]) {
      const what = `${width} by ${height}`;
      await open(width, height, "#S-02");
      await click(".fm-island-grip");
      await frames();
      const folded = () => tab.eval(`[document.querySelector(".fm-page").classList.contains("is-under"), document.querySelector(".fm-spec").classList.contains("is-folded"), document.querySelectorAll(".fm-table .fm-row").length > 0 && !document.querySelector(".fm-table").getClientRects().length]`);
      assert.deepEqual(await folded(), [true, true, true], what);
      await hover(1);
      await sideOf(1, what);
      await aligned(what);
      assert.deepEqual(await folded(), [true, true, true], `${what}, hovered`);
      // Folded, the next screen's names have not been measured.
      await tab.eval(`location.hash = "#S-01"`);
      await placed("S-01");
      await frames();
      assert.deepEqual([await folded(), await tab.eval(`document.querySelector(".fm-spec").style.getPropertyValue("--fm-dt")`)], [[true, true, true], ""], `${what}, opened folded`);
      await hover(1);
      await sideOf(1, `${what}, opened folded`);
      await aligned(`${what}, opened folded`);
      assert.deepEqual(await folded(), [true, true, true], `${what}, opened folded, hovered`);
    }
  });

  test("a part's taller than it gets is cut there, fades out on paper at its bottom, and doesn't scroll; one that fits doesn't fade", async () => {
    const look = () => tab.eval(`(() => {
      const card = document.querySelector(".fm-tip");
      const [s, fade] = [getComputedStyle(card), getComputedStyle(card, "::after")];
      return { height: card.getBoundingClientRect().height, clipped: card.classList.contains("is-clipped"), more: card.scrollHeight > card.clientHeight + 1, overflow: [s.overflowX, s.overflowY], fade: fade.content === "none" ? null : [fade.height, fade.backgroundImage.startsWith("linear-gradient(") && fade.backgroundImage.includes("${PAPER}")] };
    })()`);
    // 320px at most, or half of a low window.
    for (const [height, most] of [[800, 320], [500, 250]]) {
      await open(1280, height);
      await hover(5);
      const got = await look();
      assert.ok(Math.abs(got.height - most) <= 0.5, `${got.height} tall in a window ${height} high`);
      assert.deepEqual({ ...got, height: 0 }, { height: 0, clipped: true, more: true, overflow: ["hidden", "hidden"], fade: ["28px", true] });
      await sideOf(5, `1280 by ${height}`);
      await hover(3);
      const short = await look();
      assert.ok(short.height < most, `${short.height} tall`);
      assert.deepEqual({ ...short, height: 0 }, { height: 0, clipped: false, more: false, overflow: ["hidden", "hidden"], fade: null });
    }
  });

  test("the badge pressed, it goes at once, and the press picks the part, brings its row into view and opens the talk box as ever; it stays away from the part picked, and shows for another", async () => {
    await open(1280, 640);
    const at = await hover(3);
    await mouse("mousePressed", at, { button: "left", clickCount: 1 });
    assert.equal(await cards(), 0, "as the button goes down");
    await mouse("mouseReleased", at, { button: "left", clickCount: 1 });
    await tab.until(`document.querySelector(".fm-ask")`);
    await frames();
    const pressed = await tab.eval(`(() => {
      const spec = document.querySelector(".fm-spec");
      const head = document.querySelector('.fm-row[data-row="3"] .fm-row-head').getBoundingClientRect();
      return {
        picked: [...document.querySelectorAll(".fm-row.is-picked")].map((row) => row.getAttribute("data-row")),
        box: document.querySelector(".fm-ask-head .fm-num").textContent,
        inView: spec.scrollTop > 0 && head.top >= spec.getBoundingClientRect().top && head.bottom <= document.querySelector(".fm-ask").getBoundingClientRect().top,
        cards: document.querySelectorAll(".fm-tip").length,
      };
    })()`);
    assert.deepEqual(pressed, { picked: ["3"], box: "3", inView: true, cards: 0 });
    // Let go, with Esc or a press, the pointer still on it: none until the pointer comes onto it anew.
    const stays = async (x, why) => {
      await mouse("mouseMoved", { x, y: at.y });
      await frames();
      assert.equal(await cards(), 0, why);
    };
    await key("Escape", 27);
    await tab.until(`!document.querySelector(".fm-ask")`);
    await stays(at.x + 1, "let go with Esc");
    for (const [there, why] of [[true, "picked with a press"], [false, "let go with a press"]]) {
      for (const type of ["mousePressed", "mouseReleased"]) await mouse(type, at, { button: "left", clickCount: 1 });
      await tab.until(`Boolean(document.querySelector(".fm-ask")) === ${there}`);
      await stays(at.x + 2, why);
    }
    // Its number pressed in the table, from the keyboard, picks it too: no card for it, the pointer
    // coming onto it anew or not, and one for another part, with the talk box still open.
    await hover(3);
    await tab.eval(`document.querySelector('.fm-row[data-row="3"] .fm-num').focus({ preventScroll: true }), true`);
    await key("Enter", 13, "\r");
    assert.deepEqual(await tab.eval(`[document.querySelectorAll(".fm-tip").length, document.querySelector(".fm-row.is-picked")?.getAttribute("data-row")]`), [0, "3"]);
    await hoverNone(3, "the part picked");
    await hover(1);
    await sideOf(1, "another part's");
    assert.equal(await tab.eval(`document.querySelector(".fm-ask-head .fm-num").textContent`), "3");
  });

  test("a row on its way into view leaves the card of the next badge the pointer goes to", async () => {
    await open(1280, 640);
    // The spec read to its end, and the stage, which went along, at its top.
    await tab.eval(`(() => { const spec = document.querySelector(".fm-spec"); spec.scrollTop = spec.scrollHeight; return true; })()`);
    await frames();
    await tab.eval(`document.querySelector(".fm-stage").scrollTop = 0, true`);
    await frames();
    await tab.send("Emulation.setEmulatedMedia", { media: "", features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
    // Badge 1 pressed and the pointer on badge 2, all before the page hears that the spec scrolls up
    // to row 1. Where the spec was is read first: with the system's animations off, as on Windows
    // Server, the press has it there at once.
    const from = await tab.eval(`(() => {
      const from = document.querySelector(".fm-spec").scrollTop;
      ${BADGE(1)}.click();
      ${MOVE(2)};
      window.card = document.querySelector(".fm-tip");
      return from;
    })()`);
    assert.equal(await tab.eval("card.querySelector('.fm-tip-num').textContent"), "2");
    // Until the row is there, and the spec has stood still for ten frames.
    await tab.until(`document.querySelector(".fm-spec").scrollTop < ${from - 200}`);
    await tab.eval(`new Promise((done) => {
      const spec = document.querySelector(".fm-spec");
      let last = null;
      let still = 0;
      const tick = () => { still = spec.scrollTop === last ? still + 1 : 0; last = spec.scrollTop; if (still < 10) requestAnimationFrame(tick); else done(true); };
      tick();
    })`);
    assert.equal(await tab.eval("card.isConnected"), true, "the card still shows");
    await sideOf(2, "after the scroll");
  });

  test("it goes as the pointer leaves, with Esc, a scroll of either pane and the window's new size; with Esc, until the pointer comes onto the badge again", async () => {
    await open(1280, 640);
    await hover(3);
    await away();
    await gone("the pointer left the badge");
    // Out of the window, with no move on the page after it.
    await hover(3);
    await tab.eval(`${BADGE(3)}.dispatchEvent(new PointerEvent("pointerout", { bubbles: true })), true`);
    assert.equal(await cards(), 0, "the pointer left the window");

    const at = await hover(3);
    await key("Escape", 27);
    assert.equal(await cards(), 0, "Esc");
    await mouse("mouseMoved", { x: at.x + 2, y: at.y });
    await frames();
    assert.equal(await cards(), 0, "a move on the badge after Esc");
    await hover(3);
    // Esc lets the part picked go too, as ever.
    const other = await badgeAt(1);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await mouse(type, other, { button: type === "mouseMoved" ? "none" : "left", clickCount: 1 });
    await tab.until(`document.querySelector(".fm-ask")`);
    await hover(3);
    await key("Escape", 27);
    assert.deepEqual(await tab.eval(`[document.querySelectorAll(".fm-tip").length, document.querySelectorAll(".fm-ask, .fm-row.is-picked").length]`), [0, 0]);

    // As the page hears of it, not once the badge has moved from under the pointer.
    for (const pane of [".fm-stage", ".fm-spec"]) {
      await hover(3);
      const left = await tab.eval(`new Promise((done) => {
        const el = document.querySelector(${q(pane)});
        el.addEventListener("scroll", () => done(document.querySelectorAll(".fm-tip").length), { once: true });
        el.scrollTop += el.scrollTop > 20 ? -20 : 20;
      })`);
      assert.equal(left, 0, `${pane} scrolled`);
    }
    await hover(3);
    assert.equal(await tab.eval(`window.dispatchEvent(new Event("resize")), document.querySelectorAll(".fm-tip").length`), 0, "the window's size changed");
  });

  test("a badge that comes under a pointer at rest, as a pane scrolls or the page loads, shows no card until the pointer moves", async () => {
    await open(1280, 640);
    // Badge 2 to where badge 1 was, under the pointer.
    const at = await hover(1);
    const down = await tab.eval(`(() => { const [a, b] = [${BADGE(1)}, ${BADGE(2)}].map((el) => el.getBoundingClientRect()); document.querySelector(".fm-stage").scrollTop += b.top - a.top; return b.top - a.top; })()`);
    await gone("the stage scrolled");
    assert.equal(await tab.eval(`document.elementFromPoint(${at.x}, ${at.y}) === ${BADGE(2)}`), true, `badge 2 is there, ${down} further up`);
    await tab.eval("new Promise((done) => setTimeout(() => done(true), 400))");
    assert.equal(await cards(), 0, "scrolled");
    await mouse("mouseMoved", { x: at.x + 1, y: at.y });
    await shows(2);
    // The page loaded again, at its top.
    const first = await hover(1);
    await tab.goto(`${page}#S-01`);
    await placed("S-01");
    await tab.eval("new Promise((done) => setTimeout(() => done(true), 400))");
    assert.equal(await cards(), 0, `loaded, the pointer at ${q(first)}`);
  });

  test("it goes as another screen, state or the overview opens, as the spec is drawn again, and as its badge moves or goes; a change on the screen that leaves its badge leaves it", async () => {
    const cases = {
      "another screen": `location.hash = "#S-02", true`,
      "another state": `location.hash = "#S-01/none", true`,
      "the overview": `location.hash = "#/", true`,
      "the spec drawn again": `window.dispatchEvent(new StorageEvent("storage", { key: null })), true`,
      "its badge moves": `document.querySelector('.fm-screen [data-n="1"]').style.height = "150px", true`,
      "its badge goes": `document.querySelector('.fm-screen [data-n="2"]').hidden = true, true`,
    };
    for (const [what, change] of Object.entries(cases)) {
      await open(1280, 800);
      await tab.eval(MOVE(2));
      await shows(2);
      await tab.eval(change);
      await gone(what);
    }
    await open(1280, 800);
    await tab.eval(MOVE(2));
    await shows(2);
    await tab.eval(`document.querySelector(".fm-screen .wf-meta").textContent = "One plan at most", true`);
    await frames();
    assert.equal(await cards(), 1);
    await sideOf(2, "after a change elsewhere");
  });

  test("none while a number is being added, nor for a number to add", async () => {
    await open(1280, 800);
    await hover(3);
    await click(".fm-add");
    assert.equal(await cards(), 0, "+ turned on");
    await hoverNone(3, "+ on");
    // A number to add, written for: it stays on its element with + off.
    await tab.eval(`document.querySelector(".fm-screen .wf-meta").click(), true`);
    await tab.until(`document.querySelector(".fm-ask")`);
    await tab.eval(`(() => { document.querySelector(".fm-ask-field").value = "Says how many"; document.querySelector(".fm-ask-close").click(); return true; })()`);
    await click(".fm-add");
    await tab.until(`document.querySelector(".fm-badge.is-new")`);
    await hoverNone(await tab.eval(`document.querySelector(".fm-badge.is-new").textContent`), "a number to add");
    await hover(3);
  });

  test("a mouse and a pen show it; a finger doesn't, nor a mouse that drags", async () => {
    await open(1280, 800);
    // Every card that comes, and what pointed at a badge.
    await tab.eval(`(() => {
      window.came = 0;
      window.by = [];
      new MutationObserver((list) => { for (const m of list) for (const el of m.addedNodes) if (el.matches?.(".fm-tip")) came += 1; }).observe(document.body, { childList: true });
      for (const type of ["pointerdown", "pointermove"]) document.addEventListener(type, (event) => { if (event.target.closest(".fm-badge")) by.push(event.pointerType); }, true);
      return true;
    })()`);
    const seen = async () => { await frames(); return tab.eval(`(() => { const got = [came, [...new Set(by)]]; came = 0; by = []; return got; })()`); };
    const at = await hover(3);
    assert.deepEqual(await seen(), [1, ["mouse"]]);
    await hover(3, { pointerType: "pen" });
    assert.deepEqual(await seen(), [1, ["pen"]]);
    await away();
    await mouse("mouseMoved", at, { button: "left", buttons: 1 });
    assert.deepEqual(await seen(), [0, ["mouse"]], "its button down");
    await away();
    await tab.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    try {
      for (const [type, touchPoints] of [["touchStart", [at]], ["touchMove", [{ x: at.x + 2, y: at.y }]], ["touchEnd", []]]) {
        await tab.send("Input.dispatchTouchEvent", { type, touchPoints });
      }
      assert.deepEqual(await seen(), [0, ["touch"]]);
      // A finger the page is told of over a badge, not down.
      await tab.eval(MOVE(1, "touch"));
      assert.deepEqual(await seen(), [0, ["touch"]]);
    } finally {
      await tab.send("Emulation.setTouchEmulationEnabled", { enabled: false });
    }
  });

  test("none in look mode; printed or exported while it shows, none of it", async () => {
    await size(1280, 800);
    await away();
    await tab.goto(`${page}?look#S-01`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    await hoverNone(1, "look mode");

    await open(1280, 800);
    await hover(1);
    // One more in the device, for the rules themselves: the card is out of what is exported, and on
    // paper, where its badge is elsewhere, it may be gone by itself.
    await tab.eval(`document.querySelector(".fm-device").append(Object.assign(document.createElement("div"), { className: "fm-tip" })), true`);
    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const got = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true, svg: true, margin: 24 });\n})()`);
    assert.equal(await cards(), 2, "they show");
    assert.ok(got.table.includes("Plan name") && !/fm-tip/.test(`${got.device}${got.head}${got.table}${got.svg}`));
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual(await tab.eval(`[...new Set([...document.querySelectorAll(".fm-tip")].map((el) => getComputedStyle(el).display))]`), ["none"]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });
});
