// What isn't written exactly, whole or settled yet, on the spec page in a browser (../fixtures/rough):
// a wf-rough box gray and dashed, the only dashed part of a wireframe; a part whose row isn't whole
// numbered in a dashed open circle (in the page's color with a want), one with an unsure of its own
// with a "?" on its number, with no box of its own, and none of it in look mode; a skeleton's card
// and tab dashed, with no table, its id opening the talk box for it; state buttons and +, which are
// settled, not dashed. One browser.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const WANT = "rgb(209, 61, 0)"; // --fm-want in fermata.css
const MUTED = "rgb(115, 115, 115)"; // --fm-muted
const LINE = "rgb(212, 212, 212)"; // --fm-line
const SOFT = "rgb(233, 233, 233)"; // --fm-soft
// The wireframe's own grays (--wf-* in fermata.css, after Figma's Simple Design System).
const WF_MUTED = "rgb(117, 117, 117)"; // --wf-muted
const WF_LINE = "rgb(217, 217, 217)"; // --wf-line
const WF_FILL = "rgb(245, 245, 245)"; // --wf-fill

// Where something is on the page: [left, top, width, height].
const BOX = "((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })";
const shown = (selector) => `[...document.querySelectorAll(${JSON.stringify(selector)})].filter((el) => el.getClientRects().length > 0)`;
// Each side's border style, once when all four are the same.
const BORDER = "((el) => { const s = getComputedStyle(el); return [...new Set([s.borderTopStyle, s.borderRightStyle, s.borderBottomStyle, s.borderLeftStyle])].join(' '); })";

describe("rough places on the spec page in a browser", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  // A fresh load at a screen, once its badges and boxes are placed (a skeleton has none).
  const open = async (hash, query = "", url = page) => {
    await tab.goto(`${url}${query}${hash}`);
    await tab.until(`(() => {
      const id = ${JSON.stringify(hash.slice(1).split("/")[0])};
      if (document.querySelector(".fm-id")?.textContent !== id) return false;
      const placed = [...document.querySelectorAll(".fm-badge, .fm-outline")];
      return document.querySelectorAll(".fm-screen [data-n]").length === 0 || (placed.length > 0 && placed.every((b) => b.hidden || b.style.left));
    })()`);
  };
  const click = (selector) => tab.eval(`document.querySelector(${JSON.stringify(selector)}).click(), true`);

  before(async () => {
    p = project("rough");
    // The same spec without flows.js: one tab per screen.
    p.write("fermata/tabs.html", p.read("fermata/index.html").replace('  <script src="flows.js"></script>\n', ""));
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("a wf-rough is a gray dashed box with a few words and no badge", async (t) => {
    t.diagnostic(`browser: ${browser.program}`);
    await open("#S-01");
    const rough = await tab.eval(`[...document.querySelectorAll(".fm-screen .wf-rough")].map((el) => [el.textContent, ${BORDER}(el), getComputedStyle(el).borderTopColor, getComputedStyle(el).color])`);
    assert.deepEqual(rough, [
      ["위쪽 메뉴: 홈, 테마, 설정", "dashed", WF_MUTED, WF_MUTED],
      ["테마 표: 수집처 켜고 끄기, 걸음마다 나온 수", "dashed", WF_MUTED, WF_MUTED],
    ]);
    assert.deepEqual(await tab.eval(`${shown(".fm-badges .fm-badge")}.map((b) => b.textContent)`), ["1", "2"], "part 3 is hidden");
  });

  test("wf-empty and wf-area are parts of the screen: not dashed, and told apart", async () => {
    await open("#S-04/empty");
    await tab.until(`${shown('.fm-screen [data-n="3"]')}.length === 1`);
    const empty = await tab.eval(`(() => { const el = document.querySelector(".fm-screen .wf-empty"); const s = getComputedStyle(el); return [el.textContent, ${BORDER}(el), s.borderTopColor, s.backgroundColor]; })()`);
    assert.deepEqual(empty, ["결과가 없어요", "solid", WF_LINE, "rgba(0, 0, 0, 0)"]);
    await open("#S-04");
    const area = await tab.eval(`(() => { const el = document.querySelector(".fm-screen .wf-area"); const s = getComputedStyle(el); return [${BORDER}(el), s.borderTopColor, s.backgroundColor]; })()`);
    assert.deepEqual(area, ["solid", "rgba(0, 0, 0, 0)", WF_FILL]);
  });

  test("on every screen, only a wf-rough is dashed", async () => {
    const dashed = [];
    for (const hash of ["#S-01", "#S-02", "#S-03", "#S-04", "#S-04/empty"]) {
      await open(hash);
      dashed.push(...await tab.eval(`[...document.querySelectorAll(".fm-screen *")].filter((el) => ${BORDER}(el).includes("dashed")).map((el) => el.className)`));
    }
    assert.deepEqual([...new Set(dashed)], ["wf-rough"]);
  });

  test("the empty and loading tags have a gray ground, not a dashed border; To confirm's stays dashed", async () => {
    await open("#S-01");
    const tags = await tab.eval(`(() => {
      const loading = document.createElement("span");
      loading.className = "fm-tag is-loading";
      document.querySelector(".fm-spec").append(loading);
      return [".fm-tag.is-empty", ".fm-tag.is-loading", ".fm-tag.is-unsure"].map((selector) => {
        const el = document.querySelector(selector);
        return [selector, ${BORDER}(el), getComputedStyle(el).backgroundColor];
      });
    })()`);
    assert.deepEqual(tags, [
      [".fm-tag.is-empty", "solid", SOFT],
      [".fm-tag.is-loading", "solid", SOFT],
      [".fm-tag.is-unsure", "dashed", "rgba(0, 0, 0, 0)"],
    ]);
  });

  test("state buttons and + are settled controls: ruled, not dashed", async () => {
    await open("#S-04");
    const INK = "rgb(27, 27, 27)"; // --fm-ink
    const buttons = await tab.eval(`[...document.querySelectorAll(".fm-state"), document.querySelector(".fm-add")].map((el) => [
      el.className, ${BORDER}(el), getComputedStyle(el).borderTopColor,
    ])`);
    assert.deepEqual(buttons, [
      ["fm-state is-current", "solid", INK],
      ["fm-state", "solid", LINE],
      ["fm-add", "solid", LINE],
    ]);
  });

  test("a part whose row isn't whole has its badge and its table number as a dashed open circle, in the want color with a want; a question with no answer puts a \"?\" on it; a whole row's number is filled; no box of its own: only a want's, solid", async () => {
    // Part 3, a message, is whole once it says what it does; 1 and 2 have no desc.
    p.edit("fermata/screens/S-01.js", '3: { name: "안내 문구", kind: "message" },', '3: { name: "안내 문구", kind: "message", desc: "찾은 결과가 없을 때 알린다" },');
    try {
      await open("#S-01");
      const INK = "rgb(27, 27, 27)"; // --fm-ink
      const PAPER = "rgb(255, 255, 255)"; // --fm-paper
      const { part, boxes, numbers } = await tab.eval(`({
        part: ${BOX}(${shown('.fm-screen [data-n="2"]')}[0]),
        boxes: [...document.querySelectorAll(".fm-badges .fm-outlines .fm-outline")].map((el) => [el.className, ${BORDER}(el), getComputedStyle(el).borderTopColor, ${BOX}(el)]),
        numbers: [...document.querySelectorAll(".fm-badge, .fm-table .fm-num")].map((el) => {
          const s = getComputedStyle(el);
          const mark = getComputedStyle(el, "::before");
          return [el.className, el.textContent, s.borderTopStyle, s.borderTopColor, s.backgroundColor, s.color,
            mark.content === "none" ? null : [mark.content, mark.position, mark.top, mark.right, mark.backgroundColor, mark.color]];
        }),
      })`);
      assert.deepEqual(boxes.map((box) => box.slice(0, 3)), [["fm-outline", "solid", WANT]]);
      const want = [part[0] - 5, part[1] - 5, part[2] + 10, part[3] + 10];
      boxes[0][3].forEach((value, k) => assert.ok(Math.abs(value - want[k]) <= 0.5, `box ${boxes[0][3]} around ${part}`));
      const ask = ['"?"', "absolute", "-6px", "-6px", INK, PAPER];
      assert.deepEqual(numbers, [
        ["fm-badge is-rough is-open", "1", "dashed", INK, PAPER, INK, ask],
        ["fm-badge is-want is-rough is-open", "2", "dashed", WANT, PAPER, WANT, ask],
        ["fm-badge", "3", "none", PAPER, INK, PAPER, null],
        ["fm-num is-rough is-open", "1", "dashed", INK, PAPER, INK, ask],
        ["fm-num is-want is-rough is-open", "2", "dashed", WANT, PAPER, WANT, ask],
        ["fm-num", "3", "none", PAPER, INK, PAPER, null],
      ]);
    } finally {
      p.edit("fermata/screens/S-01.js", '3: { name: "안내 문구", kind: "message", desc: "찾은 결과가 없을 때 알린다" },', '3: { name: "안내 문구", kind: "message" },');
    }
  });

  test("look mode draws no box, no open circle and no \"?\", for a row not whole, an unsure or a want; the rough places stay, as part of the wireframe", async () => {
    await open("#S-01", "?look");
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.deepEqual(await tab.eval(`[
      document.querySelectorAll(".fm-outlines, .fm-outline, .is-open, .fm-badge.is-rough, .fm-num.is-rough").length,
      ${shown(".fm-screen .wf-rough")}.map(${BORDER}),
    ]`), [0, ["dashed", "dashed"]]);
  });

  test("a skeleton's card and its box as the current screen are dashed, with its name", async () => {
    await open("#S-01");
    const card = (selector) => `(() => { const el = document.querySelector(${JSON.stringify(selector)}); return [el.querySelector(".fm-card-head").textContent, el.classList.contains("is-rough"), ${BORDER}(el)]; })()`;
    assert.deepEqual(await tab.eval(card(".fm-path .fm-card")), ["S-04 결과", false, "solid"], "a screen written whole");
    assert.deepEqual(await tab.eval(card(".fm-now")), ["S-01 홈", false, "solid"], "a screen written in part");
    await click('.fm-feature[data-feature="1"]');
    await tab.until(`document.querySelector(".fm-path .fm-card .fm-card-id")?.textContent === "S-02"`);
    assert.deepEqual(await tab.eval(card(".fm-path .fm-card")), ["S-02 테마", true, "dashed"]);
    await open("#S-02");
    assert.deepEqual(await tab.eval(card(".fm-now")), ["S-02 테마", true, "dashed"]);
  });

  test("without flows.js, a skeleton's tab has a dashed outline", async () => {
    await open("#S-01", "", pathToFileURL(p.path("fermata/tabs.html")).href);
    const tabs = await tab.until(`document.querySelectorAll(".fm-tabs .fm-tab").length === 4 && [...document.querySelectorAll(".fm-tabs .fm-tab")].map((a) => [
      a.getAttribute("data-screen"), a.classList.contains("is-rough"), getComputedStyle(a).outlineStyle,
    ])`);
    assert.deepEqual(tabs, [["S-01", false, "none"], ["S-02", true, "dashed"], ["S-03", true, "dashed"], ["S-04", false, "none"]]);
  });

  test("a skeleton shows no table, no badges and no state buttons, and its id opens the talk box for the screen", async () => {
    await open("#S-02");
    assert.deepEqual(await tab.eval(`[
      document.querySelectorAll(".fm-table, .fm-badge, .fm-states").length,
      ${shown(".fm-screen .wf-rough")}.length,
    ]`), [0, 2]);
    await click(".fm-head .fm-id");
    await tab.until(`document.activeElement?.closest(".fm-ask")`);
    await tab.eval(`navigator.clipboard.writeText = (text) => { window.copied = text; return Promise.resolve(); }, true`);
    await tab.send("Input.insertText", { text: "이 화면도 자세히 써 주세요" });
    await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13, text: "\r", unmodifiedText: "\r" });
    await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
    // Opened as a file: copied as a note on the screen.
    assert.equal(await tab.until("window.copied"), "fermata notes: 1 from the page (fermata/)\n1  S-02, memo: 이 화면도 자세히 써 주세요");
  });
});
