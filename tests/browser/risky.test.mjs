// A question to answer before building (`unsure` with risky: true), on the spec page in a browser:
// while one has no answer, the number of its part, or the id of its screen (head and tab), has a
// "!" on it where any other question has a "?"; answered, the mark falls back to "?" for the
// questions left, and goes with none left; an answer taken back brings it again. The export's
// picture draws the same marks; look mode none. One browser.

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
    assert.equal(await tab.eval(`document.querySelectorAll(".is-open, .is-risky").length`), 0);
  });
});
