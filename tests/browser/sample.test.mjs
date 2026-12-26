// A sample value (wf-sample) on the spec page in a browser: a dotted line under it, and no dashed
// border; a gray of its own, but a part's own color with that part's class on the same element
// (secondary text, the main button, a disabled one) or inside that part, and on the main button its
// line in the text's color. With the pointer on one, those setup draws included, the device's
// tooltip says in the page's language that it is a sample, and nowhere else: not on a plain element
// or a badge, nor once the pointer has left or setup has drawn what is under it again; while a
// number is being added it does too, in look mode it never does, and nothing on the screen itself
// changes for it. One browser for the whole file.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
// The wireframe's own grays (--wf-* in fermata.css).
const INK = "rgb(30, 30, 30)"; // --wf-ink
const SAMPLE = "rgb(85, 85, 85)"; // --wf-sample
const MUTED = "rgb(117, 117, 117)"; // --wf-muted
const HINT = "rgb(179, 179, 179)"; // --wf-hint
const ON_PRIMARY = "rgb(245, 245, 245)"; // --wf-on-primary

// The ways a sample value is written, each with the color of its text and of its line.
const CASES = [
  ["alone", '<p class="wf-sample">Demian</p>', SAMPLE, MUTED],
  ["as a whole title", '<h1 class="wf-title wf-sample">Demian</h1>', SAMPLE, MUTED],
  ["in a title", '<h1 class="wf-title"><span class="wf-sample">(Book title)</span> reading club</h1>', SAMPLE, MUTED],
  // On the same element as a part's class, or as disabled: that one's color.
  ["on wf-meta", '<p class="wf-meta wf-sample">Hermann Hesse</p>', MUTED, MUTED],
  ["on the main button", '<button type="button" class="wf-button is-primary wf-sample">12,000 won</button>', ON_PRIMARY, ON_PRIMARY],
  ["on a disabled button", '<button type="button" class="wf-button wf-sample" disabled>12,000 won</button>', HINT, MUTED],
  // Inside a part: its color.
  ["in wf-meta", '<p class="wf-meta">Meets on <span class="wf-sample">Nov 4</span></p>', MUTED, MUTED],
  ["in wf-empty", '<p class="wf-empty">No review by <span class="wf-sample">Jamie</span></p>', MUTED, MUTED],
  ["in wf-area", '<div class="wf-area">Map of <span class="wf-sample">Seoul</span></div>', MUTED, MUTED],
  ["in wf-rough", '<div class="wf-rough">Clubs of <span class="wf-sample">Jamie</span></div>', MUTED, MUTED],
  ["in the main button", '<button type="button" class="wf-button is-primary">Pay <span class="wf-sample">12,000</span> won</button>', ON_PRIMARY, ON_PRIMARY],
  ["in a disabled button", '<button type="button" class="wf-button" disabled>Pay <span class="wf-sample">12,000</span> won</button>', HINT, MUTED],
  ["in the main button, disabled", '<button type="button" class="wf-button is-primary" disabled>Pay <span class="wf-sample">12,000</span> won</button>', HINT, HINT],
];

// S-02, for the pointer: rows setup draws, each a sample value, and draws again once one is pressed,
// with nothing made up in them; a sample value with a tooltip of its own.
const LIST = `
  html: ${q([
    '<h1 class="wf-title"><span class="wf-sample">(Book title)</span> reading club</h1>',
    '<p class="wf-meta">Every week</p>',
    '<p data-n="1" class="wf-sample">Meets on <b>Nov 4</b></p>',
    '<ul data-n="2" class="wf-list"></ul>',
    '<p class="wf-text"><span class="wf-sample" title="Jamie Park">Jamie</span></p>',
  ].join("\n"))},
  setup(screen) {
    const draw = (cls) => {
      screen.el(2).innerHTML = ["Demian", "1984"].map((title) => \`<li class="wf-row"><strong class="\${cls}">\${title}</strong></li>\`).join("");
    };
    screen.on(2, "click", () => draw("is-plain"));
    draw("wf-sample");
  },`;

function files() {
  const screen = (id, name, body) => `fermata.screen(${q(id)}, {
  name: ${q(name)}, purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-26",${body}
});\n`;
  const index = (lang) => [
    "<!doctype html>",
    `<html lang="${lang}">`,
    '<head><meta charset="utf-8"><title>Sample screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>',
    "<body>",
    '  <script src="runtime/fermata.js"></script>',
    '  <script src="screens/S-01.js"></script>',
    '  <script src="screens/S-02.js"></script>',
    "</body>",
    "</html>",
    "",
  ].join("\n");
  return {
    "fermata/index.html": index("en"),
    "fermata/ko.html": index("ko"),
    "fermata/zh.html": index("zh"),
    "fermata/screens/S-01.js": screen("S-01", "Colors", `
  html: ${q(CASES.map(([, html]) => `<div data-case>${html}</div>`).join("\n"))},`),
    "fermata/screens/S-02.js": screen("S-02", "Pointer", `${LIST}
  items: { 1: { name: "Next meeting", kind: "display" }, 2: { name: "Books", kind: "list" } },`),
  };
}

describe("a sample value on the spec page in a browser", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;

  const address = (name) => pathToFileURL(p.path("fermata", name)).href;
  const mouse = (type, at, more) => tab.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, ...more });
  const frames = () => tab.eval("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))");
  // S-02 at an address, once its badges are placed, with the pointer in the window's corner.
  const open = async (url) => {
    await mouse("mouseMoved", { x: 1, y: 1 });
    await tab.goto(url);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badges .fm-badge")];
      return document.querySelectorAll(".fm-screen .wf-row").length === 2 && badges.length === 2 && badges.every((b) => b.hidden || b.style.left);
    })()`);
    await frames();
  };
  // The pointer moved onto an element's own words, with nothing over them. Returns where.
  const moveTo = async (selector) => {
    const { on, ...to } = await tab.eval(`(() => {
      const el = document.querySelector(${q(selector)});
      el.scrollIntoView({ block: "nearest" });
      const range = document.createRange();
      range.selectNodeContents([...el.childNodes].find((node) => node.nodeType === 3 && node.data.trim()));
      const r = range.getBoundingClientRect();
      const [x, y] = [r.left + r.width / 2, r.top + r.height / 2];
      return { x, y, on: document.elementFromPoint(x, y) === el };
    })()`);
    assert.ok(on, `${selector} is at ${q(to)}`);
    await mouse("mouseMoved", to);
    await frames();
    return to;
  };
  // The device's tooltip, null with none.
  const tooltip = () => tab.eval(`document.querySelector(".fm-device").getAttribute("title")`);
  const screenHtml = () => tab.eval(`document.querySelector(".fm-screen").outerHTML`);

  before(async () => {
    p = project(null, files());
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("a dotted line under it, 1px and 3px down; its own gray alone and in a title, and a part's own color on that part or inside it", async (t) => {
    t.diagnostic(`browser: ${browser.program}`);
    await tab.goto(`${address("index.html")}#S-01`);
    await tab.until(`document.querySelectorAll(".fm-screen [data-case]").length === ${CASES.length}`);
    const got = await tab.eval(`[...document.querySelectorAll(".fm-screen [data-case]")].map((box) => {
      const s = getComputedStyle(box.querySelector(".wf-sample"));
      return [s.color, s.textDecorationColor, s.textDecorationLine, s.textDecorationStyle, s.textDecorationThickness, s.textUnderlineOffset];
    })`);
    CASES.forEach(([what, , color, line], i) => {
      assert.deepEqual(got[i], [color, line, "underline", "dotted", "1px", "3px"], what);
    });
    // The words beside it keep theirs.
    const title = await tab.eval(`(() => { const s = getComputedStyle(document.querySelector(".fm-screen .wf-title:has(.wf-sample)")); return [s.color, s.textDecorationLine]; })()`);
    assert.deepEqual(title, [INK, "none"]);
    // Dashed is a rough place's alone, a sample inside it or not.
    const dashed = await tab.eval(`[...document.querySelectorAll(".fm-screen, .fm-screen *")]
      .filter((el) => ["Top", "Right", "Bottom", "Left"].some((side) => getComputedStyle(el)["border" + side + "Style"] === "dashed")).map((el) => el.className)`);
    assert.deepEqual(dashed, ["wf-rough"]);
  });

  for (const [lang, name, says] of [["en", "index.html", "Sample text"], ["ko", "ko.html", "예시 문구"], ["zh", "zh.html", "示例文本"]]) {
    test(`with the pointer on one, the device's tooltip says "${says}" (${lang}); on a plain element, a badge or out of the device, it has none; the screen itself doesn't change`, async () => {
      await open(`${address(name)}#S-02`);
      const html = await screenHtml();
      assert.equal(await tooltip(), null, "before the pointer is on it");
      const samples = [
        ".fm-screen .wf-title .wf-sample", // part of a title
        '.fm-screen [data-n="1"]', // a whole element
        '.fm-screen [data-n="1"] b', // an element inside one
        ".fm-screen .wf-row strong", // one setup drew
        ".fm-screen .wf-sample[title]", // one with a tooltip of its own, the nearer one, which the browser shows
      ];
      const others = [".fm-screen .wf-meta", ".fm-screen .wf-title", ".fm-badges .fm-badge"];
      for (const [i, selector] of samples.entries()) {
        await moveTo(selector);
        assert.equal(await tooltip(), says, selector);
        assert.equal(await screenHtml(), html, `${selector}: the screen`);
        const other = others[i % others.length];
        await moveTo(other);
        assert.equal(await tooltip(), null, `from ${selector} to ${other}`);
      }
      // Straight out of the device.
      await moveTo(samples[0]);
      assert.equal(await tooltip(), says);
      await mouse("mouseMoved", { x: 1, y: 1 });
      await frames();
      assert.equal(await tooltip(), null, "the pointer left the device");
      assert.equal(await screenHtml(), html);
    });
  }

  test("once setup has drawn what is under the pointer again, the tooltip goes with the pointer's next move, on the spot or elsewhere", async () => {
    for (const elsewhere of [null, ".fm-screen .wf-meta", ".fm-badges .fm-badge"]) {
      await open(`${address("index.html")}#S-02`);
      const to = await moveTo(".fm-screen .wf-row strong");
      assert.equal(await tooltip(), "Sample text");
      for (const type of ["mousePressed", "mouseReleased"]) await mouse(type, to, { button: "left", clickCount: 1 });
      await tab.until(`document.querySelectorAll(".fm-screen .wf-row .is-plain").length === 2`);
      if (elsewhere) await moveTo(elsewhere);
      else await mouse("mouseMoved", { x: to.x + 1, y: to.y });
      await frames();
      assert.equal(await tooltip(), null, elsewhere || "on the spot");
      assert.equal(await tab.eval(`document.querySelectorAll(".fm-screen[title], .fm-screen .wf-row [title]").length`), 0);
    }
  });

  test("while a number is being added, when the screen hears nothing, the tooltip still follows the pointer", async () => {
    await open(`${address("index.html")}#S-02`);
    await tab.eval(`document.querySelector(".fm-add").click(), true`);
    await tab.until(`document.querySelector(".fm-stage.is-adding")`);
    await moveTo(".fm-screen .wf-row strong");
    assert.equal(await tooltip(), "Sample text");
    await moveTo(".fm-screen .wf-meta");
    assert.equal(await tooltip(), null);
  });

  test("none in look mode", async () => {
    await mouse("mouseMoved", { x: 1, y: 1 });
    await tab.goto(`${address("index.html")}?look#S-02`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    // Where the pointer is, heard by the page itself: the move gets there.
    await tab.eval(`(() => { window.over = []; document.addEventListener("pointerover", (event) => over.push(event.target.className), true); return true; })()`);
    await moveTo(".fm-screen .wf-row strong");
    assert.ok((await tab.eval("over")).includes("wf-sample"));
    assert.equal(await tooltip(), null);
  });
});
