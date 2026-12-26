// A question to answer before building (`unsure` with risky: true), on the spec page in a browser:
// while one has no answer, the number of its part, or the id of its screen (head and tab), has a
// "!" on it where any other question has a "?"; answered, the mark falls back to "?" for the
// questions left, and goes with none left; an answer taken back brings it again. First in the
// spec, the same numbers and id again, with the same marks, each pressed to go to its question. The
// export's picture draws the same marks; look mode none. One browser.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { SKILL, project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const REFUND = { text: "Refund a cancelled booking?", choices: ["No refund (Recommended)", "Refund it all"], risky: true };
const NOTE = { text: "Say why it was cancelled?", choices: ["No (Recommended)", "Yes"] };
const SLOW = { text: "How long does it wait?", choices: ["Ten seconds (Recommended)", "A minute"], risky: true };
const END = { text: "Is it the last?", choices: ["Yes (Recommended)", "No"] };
const WHO = { text: "Who sees the bookings of others?", choices: ["Only staff (Recommended)", "Everyone"], risky: true };

function files() {
  const screen = (id, def) => `fermata.screen(${q(id)}, ${JSON.stringify({ purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-10", ...def }, null, 2)});\n`;
  return {
    "fermata/index.html": [
      "<!doctype html>",
      '<html lang="en">',
      '<head><meta charset="utf-8"><title>Risky screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>',
      "<body>",
      '  <script src="runtime/fermata.js"></script>',
      '  <script src="screens/S-01.js"></script>',
      '  <script src="screens/S-02.js"></script>',
      '  <script src="screens/S-03.js"></script>',
      "</body>",
      "</html>",
      "",
    ].join("\n"),
    "fermata/screens/S-01.js": screen("S-01", {
      name: "Bookings", unsure: WHO,
      html: '<button type="button" class="wf-button" data-n="1">Cancel</button><button type="button" class="wf-button" data-n="2">Help</button>',
      items: {
        1: { name: "Cancel", kind: "button", desc: "Cancel a booking", unsure: [REFUND, NOTE] },
        2: { name: "Help", kind: "button", desc: "Read the help", unsure: "Where does help go?" },
      },
    }),
    "fermata/screens/S-02.js": screen("S-02", { name: "Other", html: '<p class="wf-text" data-n="1">Other</p>', items: { 1: { name: "Text", kind: "display", desc: "Reads" } } }),
    // Long: a question of its own under many lines, one on part 2, and two on part 12, its own and,
    // over it, one of an outcome.
    "fermata/screens/S-03.js": screen("S-03", {
      name: "Long", unsure: "Is it for staff too?", pre: Array.from({ length: 12 }, (_, i) => `Line ${i + 1} of what must be true`), na: { exception: "It always is" },
      html: Array.from({ length: 12 }, (_, i) => `<div class="wf-area" data-n="${i + 1}">Part ${i + 1}</div>`).join(""),
      items: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, {
        name: `Part ${i + 1}`, kind: "area", desc: "A part of the page", rules: ["One rule of it", "Another rule of it", "A third rule of it"],
        ...(i === 1 ? { unsure: "Is it shown to all?" } : {}),
        ...(i === 11 ? { unsure: END, outcomes: [{ id: "slow", type: "loading", when: "it takes over a second", text: "It waits", unsure: SLOW }] } : {}),
      }])),
    }),
  };
}

describe("a question to answer before building", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  const open = async (query = "") => {
    await tab.goto(`${page}${query}#S-01`);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badge")];
      return badges.length === 2 && badges.every((b) => b.hidden || b.style.left);
    })()`);
  };
  // The mark on each place: "!", "?" or null, as its ::before draws it, and whether its classes say so.
  const marks = () => tab.eval(`(() => {
    const mark = (el) => {
      const c = getComputedStyle(el, "::before").content;
      const shown = c === '"!"' ? "!" : c === '"?"' ? "?" : null;
      const said = el.classList.contains("is-risky") ? "!" : el.classList.contains("is-open") ? "?" : null;
      return shown === said ? shown : "classes " + said + ", drawn " + shown;
    };
    const badge = (n) => mark([...document.querySelectorAll(".fm-badge")].find((b) => b.textContent === n));
    const num = (n) => mark(document.querySelector('.fm-row[data-row="' + n + '"] .fm-num'));
    return {
      part1: [badge("1"), num("1")],
      part2: [badge("2"), num("2")],
      screen: [mark(document.querySelector(".fm-head .fm-id")), mark(document.querySelector('.fm-tabs [data-screen="S-01"] .fm-tab-id'))],
    };
  })()`);
  // Presses a question's choice: the question by its text, the choice by its place.
  const choose = (text, i) => tab.eval(`[...document.querySelector(${q(`.fm-choices[aria-label=${q(text)}]`)}).querySelectorAll(".fm-choice")][${i}].click(), true`);

  before(async () => {
    p = project(null, files());
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
    await tab.goto(page);
    await tab.eval("localStorage.clear(), true");
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("check.mjs takes risky: true", () => {
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.errors, []);
  });

  test("an unanswered risky question: a \"!\"; others only: a \"?\"; the same small circle, white on ink", async () => {
    await open();
    assert.deepEqual(await marks(), { part1: ["!", "!"], part2: ["?", "?"], screen: ["!", "!"] });
    const look = (selector) => tab.eval(`(() => { const s = getComputedStyle(document.querySelector(${q(selector)}), "::before"); return [s.width, s.height, s.borderTopLeftRadius, s.backgroundColor, s.color]; })()`);
    assert.deepEqual(await look(".fm-badge.is-risky"), await look(".fm-badge.is-open:not(.is-risky)"));
  });

  test("the risky one answered, a \"?\" for the other; both, none; an answer taken back, the \"!\" again; the screen's own the same", async () => {
    await open();
    await choose(REFUND.text, 0);
    assert.deepEqual((await marks()).part1, ["?", "?"], "the risky one answered");
    await choose(NOTE.text, 1);
    assert.deepEqual((await marks()).part1, [null, null], "both answered");
    await choose(REFUND.text, 0); // pressed again: the answer goes
    assert.deepEqual((await marks()).part1, ["!", "!"], "the risky one's answer taken back");
    await choose(WHO.text, 0);
    assert.deepEqual((await marks()).screen, [null, null], "the screen's own answered");
    await open();
    assert.deepEqual(await marks(), { part1: ["!", "!"], part2: ["?", "?"], screen: [null, null] }, "kept after a reload");
  });

  // First in the spec: what is there, in order, and each place's mark as marks() reads one.
  const bar = () => tab.eval(`(() => {
    const el = document.querySelector(".fm-unsure-bar");
    return el && [...el.children].map((kid) => {
      const c = getComputedStyle(kid, "::before").content;
      const said = kid.classList.contains("is-risky") ? '"!"' : kid.classList.contains("is-open") ? '"?"' : "none";
      return [kid.textContent, c === said ? c.replace(/"|none/g, "") : "classes " + said + ", drawn " + c];
    });
  })()`);

  test("first in the spec, the id of a screen with a question of its own and the numbers of the parts with one, each with its mark, which goes as they are answered; on a screen with no question, nothing", async () => {
    await tab.eval("localStorage.clear(), true");
    await open();
    assert.deepEqual(await bar(), [["To confirm", ""], ["S-01", "!"], ["1", "!"], ["2", "?"]]);
    assert.deepEqual(await tab.eval(`[...document.querySelector(".fm-spec").children].map((el) => el.className)`), ["fm-island-grip", "fm-unsure-bar", "fm-own", "fm-table"]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-unsure-go")].map((el) => [el.localName, el.getAttribute("aria-label")])`), [["button", "S-01 Bookings"], ["button", "1 Cancel"], ["button", "2 Help"]]);
    await choose(REFUND.text, 0);
    assert.deepEqual(await bar(), [["To confirm", ""], ["S-01", "!"], ["1", "?"], ["2", "?"]]);
    await choose(NOTE.text, 1);
    await choose(WHO.text, 0);
    assert.deepEqual(await bar(), [["To confirm", ""], ["S-01", ""], ["1", ""], ["2", "?"]], "answered, they stay, with no mark");
    await open();
    assert.deepEqual(await bar(), [["To confirm", ""], ["S-01", ""], ["1", ""], ["2", "?"]], "kept after a reload");
    await choose(WHO.text, 0);
    assert.deepEqual((await bar())[1], ["S-01", "!"], "the answer taken back");
    await tab.eval(`location.hash = "#S-02"`);
    await tab.until(`document.querySelector(".fm-head .fm-id").textContent === "S-02"`);
    assert.equal(await bar(), null);
    // Printed, not there.
    await open();
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-unsure-bar")).display`), "none");
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });

  for (const [width, layout] of [[1280, "beside"], [600, "under"]]) test(`a place pressed there brings its first question with no answer into view, clear of what stays at the spec's top, and its part on the wireframe, and opens no talk box: the spec ${layout} the device`, async () => {
    const press = async (selector) => {
      const at = await tab.eval(`(() => { const r = document.querySelector(${q(selector)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, ...at, button: "left", clickCount: 1 });
    };
    // Whether a question's box shows whole in the spec's pane, under a row's first line.
    const shows = (block, text) => `(() => {
      const pane = document.querySelector(".fm-spec").getBoundingClientRect();
      const block = document.querySelector(${q(block)});
      const head = block.matches(".fm-row") ? block.firstElementChild : document.querySelector(".fm-island-grip");
      const box = [...block.querySelectorAll(".fm-note.is-unsure")].find((el) => el.textContent.includes(${q(text)})).getBoundingClientRect();
      return box.top >= Math.max(pane.top, head.getBoundingClientRect().bottom) && box.bottom <= Math.min(pane.bottom, innerHeight);
    })()`;
    const badgeShows = (n) => `(() => {
      const pane = document.querySelector(".fm-stage").getBoundingClientRect();
      const r = [...document.querySelectorAll(".fm-badge")].find((b) => b.textContent === ${q(n)}).getBoundingClientRect();
      return r.top >= pane.top && r.bottom <= Math.min(pane.bottom, innerHeight);
    })()`;
    // The spec back at its top, once it has stood still for ten frames: one still on its way
    // somewhere is reckoned to be there already.
    const toTop = () => tab.eval(`new Promise((done) => {
      const spec = document.querySelector(".fm-spec");
      let [last, still] = [-1, 0];
      const tick = () => {
        still = spec.scrollTop === last ? still + 1 : 0;
        last = spec.scrollTop;
        if (still < 10) { requestAnimationFrame(tick); return; }
        spec.scrollTo({ top: 0, behavior: "instant" });
        requestAnimationFrame(() => requestAnimationFrame(() => done(true)));
      };
      tick();
    })`);
    const LAST = '.fm-row[data-row="12"]';
    const go = (n) => `.fm-unsure-go[data-unsure-part="${n}"]`;
    await tab.send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: false });
    try {
      await tab.goto(`${page}#S-03`);
      await tab.eval("localStorage.clear(), true");
      await tab.goto(`${page}#S-03`);
      await tab.until(`document.querySelectorAll(".fm-badge").length === 12 && document.querySelector(".fm-page").classList.contains("is-${layout}")`);
      assert.deepEqual(await bar(), [["To confirm", ""], ["S-03", "?"], ["2", "?"], ["12", "!"]]);
      assert.deepEqual([await tab.eval(shows(LAST, SLOW.text)), await tab.eval(badgeShows("12"))], [false, false]);
      await press(go(12));
      await tab.until(`${shows(LAST, SLOW.text)} && ${badgeShows("12")}`);
      assert.deepEqual(await tab.eval(`[[...document.querySelectorAll(".fm-row.is-hot")].map((row) => row.getAttribute("data-row")), [...document.querySelectorAll(".fm-badge.is-hot")].map((b) => b.textContent), document.querySelectorAll(".fm-ask, .is-picked").length]`), [["12"], ["12"], 0]);

      // Answered there, the place goes to its other question; both answered, to the first again.
      await choose(SLOW.text, 0);
      assert.deepEqual((await bar())[3], ["12", "?"]);
      await toTop();
      await press(go(12));
      await tab.until(shows(LAST, END.text));
      await choose(END.text, 0);
      assert.deepEqual((await bar())[3], ["12", ""]);
      await toTop();
      await press(go(12));
      await tab.until(shows(LAST, SLOW.text));

      // Another part picked, its talk box open: let go, and the box closed, so the question can be answered.
      await toTop();
      await tab.eval(`document.querySelector('.fm-row[data-row="1"] .fm-num').click(), true`);
      await tab.until(`document.querySelector(".fm-ask")`);
      await tab.eval(`document.querySelector(${q(go(2))}).click(), true`);
      await tab.until(`${shows('.fm-row[data-row="2"]', "Is it shown to all?")} && ${badgeShows("2")}`);
      assert.equal(await tab.eval(`document.querySelectorAll(".fm-ask, .is-picked").length`), 0);

      // The screen's own question, under the lines of its pre.
      await toTop();
      await press(".fm-unsure-go.is-screen");
      await tab.until(shows(".fm-own", "Is it for staff too?"));
      assert.equal(await tab.eval(`document.querySelectorAll(".fm-ask").length`), 0);
      // Folded, the spec under the device is its first line alone.
      if (layout === "under") {
        await tab.eval(`document.querySelector(".fm-island-grip").click(), true`);
        assert.deepEqual(await tab.eval(`[document.querySelector(".fm-unsure-bar").getClientRects().length, document.querySelector(".fm-spec").getBoundingClientRect().height <= 56]`), [0, true]);
      }
    } finally {
      await tab.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    }
  });

  test("the export's picture draws a \"!\" for a risky question and a \"?\" for another; look mode neither", async () => {
    await tab.eval("localStorage.clear(), true");
    await open();
    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const got = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ svg: true, margin: 24, title: "S-01" });\n})()`);
    const number = (n) => got.svg.match(new RegExp(`<g id="number-${n}">([\\s\\S]*?)</g>`))[1];
    assert.match(number(1), /fill="#ffffff">!<\/text>/);
    assert.match(number(2), /fill="#ffffff">\?<\/text>/);
    await open("?look");
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.equal(await tab.eval(`document.querySelectorAll(".is-open, .is-risky, .fm-unsure-bar").length`), 0);
  });
});
