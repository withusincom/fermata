// The spec page as the runtime draws it, read from its DOM in a browser: numbered badges, states
// and their address, outcomes, the flow cards and tabs, and what isn't in the app yet in the
// page's one color, which look mode and a walk never show. One browser for the whole file.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const WANT = "rgb(209, 61, 0)"; // --fm-want in fermata.css
const INK = "rgb(27, 27, 27)"; // --fm-ink

// Where something is on the page: [left, top, width, height].
const BOX = "((el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })";
const shown = (selector) => `[...document.querySelectorAll(${JSON.stringify(selector)})].filter((el) => el.getClientRects().length > 0)`;

describe("the spec page in a browser", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  // A fresh load of the page at a screen; resolves once its badges are placed (all at once, after
  // the first frame), or at once for a unit with no screen.
  const open = async (hash, query = "") => {
    await tab.goto(`${page}${query}${hash}`);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badge")];
      return document.querySelector(".fm-spec") && (!document.querySelector(".fm-device") || (badges.length > 0 && badges.every((b) => b.hidden || b.style.left)));
    })()`);
  };
  const click = (selector) => tab.eval(`document.querySelector(${JSON.stringify(selector)}).click(), true`);

  before(async () => {
    p = project("spec");
    // The same spec without flows.js: one tab per screen instead of the flow cards.
    p.write("fermata/tabs.html", p.read("fermata/index.html").replace('  <script src="flows.js"></script>\n', ""));
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("every part on the screen gets its numbered badge, beside or on it", async (t) => {
    t.diagnostic(`browser: ${browser.program}`);
    await open("#S-01");
    const badges = await tab.until(`(() => {
      const list = [...document.querySelectorAll(".fm-badges .fm-badge")];
      if (list.length < 5 || list.some((b) => !b.style.left)) return null;
      return list.map((b) => {
        const el = ${shown(".fm-screen [data-n]")}.find((e) => e.getAttribute("data-n") === b.textContent);
        const r = el.getBoundingClientRect();
        const c = b.getBoundingClientRect();
        const x = c.left + c.width / 2;
        const y = c.top + c.height / 2;
        return { n: b.textContent, hidden: b.hidden, off: Math.round(Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))) };
      });
    })()`);
    assert.deepEqual(badges.map((b) => b.n).sort(), ["1", "2", "3", "4", "5"]);
    for (const b of badges) {
      assert.equal(b.hidden, false, `badge ${b.n}`);
      assert.ok(b.off <= 30, `badge ${b.n} is ${b.off}px from its part`);
    }
  });

  test("a part with a want, on itself or an outcome, has its badge and its table number in the want color", async () => {
    await open("#S-01");
    // The fixture's parts have no desc, so each row is open: its number a dashed circle, in the
    // want's color with one (a whole row's filled number: browser/whole.test.mjs).
    const parts = await tab.eval(`[...document.querySelectorAll(".fm-badges .fm-badge")].map((b) => {
      const num = document.querySelector('.fm-table .fm-row[data-row="' + b.textContent + '"] .fm-num');
      const look = (el) => [el.classList.contains("is-want"), getComputedStyle(el).borderTopColor, getComputedStyle(el).color];
      return [b.textContent, ...look(b), ...look(num)];
    }).sort()`);
    assert.deepEqual(parts, [
      ["1", false, INK, INK, false, INK, INK],
      ["2", false, INK, INK, false, INK, INK],
      ["3", true, WANT, WANT, true, WANT, WANT], // a want of its own
      ["4", true, WANT, WANT, true, WANT, WANT], // a want on its outcome only
      ["5", false, INK, INK, false, INK, INK],
    ]);
  });

  test("a part with a want of its own has a box 5px outside each of its visible elements, and no other part has one", async () => {
    await open("#S-01");
    const { rows, boxes, all, color } = await tab.eval(`({
      rows: ${shown('.fm-screen [data-n="3"]')}.map(${BOX}),
      boxes: [...document.querySelectorAll(".fm-badges .fm-outlines .fm-outline")].map(${BOX}),
      all: document.querySelectorAll(".fm-outline").length,
      color: getComputedStyle(document.querySelector(".fm-outline")).borderTopColor,
    })`);
    assert.equal(rows.length, 2, "the third row is hidden");
    assert.equal(boxes.length, 2);
    assert.equal(all, 2, "part 4's want is on an outcome only: no box");
    assert.equal(color, WANT);
    rows.forEach(([left, top, width, height], i) => {
      const box = boxes[i];
      const want = [left - 5, top - 5, width + 10, height + 10];
      box.forEach((value, k) => assert.ok(Math.abs(value - want[k]) <= 0.5, `row ${i + 1}: box ${box} around ${rows[i]}`));
    });
  });

  test("a want reads 변경 예정 on a tag in the want color", async () => {
    await open("#S-01");
    const tags = await tab.eval(`[...document.querySelectorAll(".fm-tag.is-want")].map((tag) => [tag.textContent, getComputedStyle(tag).backgroundColor, getComputedStyle(tag).color])`);
    assert.deepEqual(tags, [["변경 예정", WANT, "rgb(255, 255, 255)"], ["변경 예정", WANT, "rgb(255, 255, 255)"]]);
  });

  test("a screen with a want, a new screen and a new unit are marked on the current screen and their cards", async () => {
    const cards = `(() => {
      const now = document.querySelector(".fm-now");
      return {
        now: [now.querySelector(".fm-card-id").textContent, now.classList.contains("is-want"), now.getAttribute("title"), getComputedStyle(now.querySelector(".fm-card-id"), "::after").backgroundColor],
        cards: [...document.querySelectorAll(".fm-path .fm-card")].map((c) => [c.querySelector(".fm-card-id").textContent, c.className, c.getAttribute("title"), c.querySelector(".fm-cue") && c.querySelector(".fm-cue").textContent]),
      };
    })()`;
    await open("#S-01");
    assert.deepEqual(await tab.eval(cards), {
      now: ["S-01", true, "변경 예정", WANT],
      // Before it and after it, every screen a move joins it to, the selected feature's first.
      cards: [["S-04", "fm-card", null, "2 Plans"], ["S-02", "fm-card", null, "2 Next"], ["S-03", "fm-card is-want is-compact-over", "새 화면", "4 Compare"]],
    });
    await click('.fm-feature[data-feature="1"]');
    await tab.until(`document.querySelector('.fm-path .fm-card[data-screen="S-03"]:not(.is-compact-over)')`);
    assert.deepEqual((await tab.eval(cards)).cards, [["S-04", "fm-card", null, "2 Plans"], ["S-03", "fm-card is-want", "새 화면", "4 Compare"], ["S-02", "fm-card is-compact-over", null, "2 Next"]]);
    await tab.eval(`location.hash = "#S-03"`);
    await tab.until(`document.querySelector(".fm-id")?.textContent === "S-03"`);
    assert.deepEqual(await tab.eval(cards), {
      now: ["S-03", true, "새 화면", WANT],
      cards: [["S-01", "fm-card is-want", "변경 예정", "4 Compare"], ["S-05", "fm-card is-none is-want", "새로 추가", null]],
    });
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-origin .fm-seen")].map((el) => [el.className, el.textContent, getComputedStyle(el).color])`),
      [["fm-seen is-want", "새 화면", WANT]]);
  });

  test("without flows.js, one tab per screen, marked the same way", async () => {
    await tab.goto(`${pathToFileURL(p.path("fermata/tabs.html")).href}#S-01`);
    const tabs = await tab.until(`document.querySelectorAll(".fm-tabs .fm-tab").length === 5 && [...document.querySelectorAll(".fm-tabs .fm-tab")].map((a) => [
      a.getAttribute("data-screen"), a.classList.contains("is-want"), a.getAttribute("title"), a.getAttribute("aria-current"),
      getComputedStyle(a.querySelector(".fm-tab-id"), "::after").backgroundColor,
    ])`);
    const none = "rgba(0, 0, 0, 0)";
    assert.deepEqual(tabs, [
      ["S-01", true, "변경 예정", "page", WANT],
      ["S-02", false, null, null, none],
      ["S-03", true, "새 화면", null, WANT],
      ["S-04", false, null, null, none],
      ["S-05", true, "새로 추가", null, WANT],
    ]);
    assert.equal(await tab.eval(`document.querySelector(".fm-flows")`), null);
  });

  test("the entry pages and features are buttons, and an entry page opens its first screen", async () => {
    await open("#S-01");
    const row = (selector) => `[...document.querySelectorAll(${JSON.stringify(selector)})].map((b) => [b.textContent, b.getAttribute("aria-current")])`;
    assert.deepEqual(await tab.eval(row(".fm-entry")), [["Start", "true"], ["Desk", null]]);
    assert.deepEqual(await tab.eval(row(".fm-feature")), [["Save a plan", "true"], ["Compare plans", null]]);
    await click('.fm-entry[data-entry="1"]');
    await tab.until(`document.querySelector(".fm-id")?.textContent === "S-04" && location.hash === "#S-04"`);
    assert.deepEqual(await tab.eval(row(".fm-feature")), [["Watch the plans", "true"]]);
  });

  test("state buttons switch the state, and the address carries it (#S-02/failed)", async () => {
    await open("#S-02");
    const states = `[...document.querySelectorAll(".fm-state")].map((b) => [b.getAttribute("data-state"), b.textContent, b.classList.contains("is-current")])`;
    assert.deepEqual(await tab.eval(states), [
      ["ok", "Saved", true], ["same", "Saved again", false], ["failed", "Not saved", false], ["failedSame", "Not saved again", false],
    ]);
    await click('.fm-state[data-state="failed"]');
    await tab.until(`location.hash === "#S-02/failed" && document.querySelector('.fm-screen [data-n="1"]').textContent === "Not saved"`);
    // Its setup ran the outcome that shows the message in part 3.
    assert.deepEqual(await tab.eval(`${shown('.fm-screen [data-n="3"]')}.map((el) => el.textContent)`), ["Couldn't save"]);

    const current = () => tab.eval(`[location.hash, document.querySelector(".fm-state.is-current").getAttribute("data-state")]`);
    await open("#S-02/same");
    assert.deepEqual(await current(), ["#S-02/same", "same"]);
    await open("#S-02/ok");
    assert.deepEqual(await current(), ["#S-02", "ok"], "the default state spelled out is tidied away");
    await open("#S-02/nothing");
    assert.deepEqual(await current(), ["#S-02", "ok"], "an unknown state opens the default one");
  });

  test("an outcome shows its message as a toast, filled in from the values it was run with", async () => {
    await open("#S-02");
    await click('.fm-screen [data-n="2"]');
    assert.equal(await tab.until(`document.querySelector(".fm-toast.is-on")?.textContent`), "Saved Ann");
  });

  test("an outcome that goes to another screen opens it, and Back returns", async () => {
    await open("#S-01");
    await click('.fm-screen [data-n="2"]');
    await tab.until(`location.hash === "#S-02" && document.querySelector(".fm-id").textContent === "S-02"`);
    await tab.eval("history.back(), true");
    await tab.until(`location.hash === "#S-01" && document.querySelector(".fm-id").textContent === "S-01"`);
  });

  test("a unit with no screen shows its spec alone: no device, badges or states", async () => {
    await open("#S-05");
    assert.deepEqual(await tab.eval(`[
      document.querySelector(".fm-page").className,
      document.querySelectorAll(".fm-device, .fm-badge, .fm-states").length,
      document.querySelector(".fm-origin .fm-seen").textContent,
    ]`), ["fm-page is-none", 0, "새로 추가"]);
  });

  test("look mode (?look) shows the device only, with no want color and no boxes", async () => {
    await open("#S-01", "?look");
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    const look = await tab.eval(`({
      look: document.documentElement.classList.contains("fm-look"),
      device: document.querySelectorAll(".fm-device .is-want").length,
      boxes: document.querySelectorAll(".fm-outlines, .fm-outline").length,
      badges: ${shown(".fm-badge")}.length,
      shown: ${shown(".is-want")}.map((el) => el.className),
      spec: ${shown(".fm-spec, .fm-flows, .fm-tabs, .fm-states")}.length,
    })`);
    assert.deepEqual(look, { look: true, device: 0, boxes: 0, badges: 5, shown: [], spec: 0 });
  });

  test("a walk (?look&press=) hides the badges, and reports where its presses led", async () => {
    await tab.goto(`${page}?look&press=#S-01`);
    const still = await tab.until(`document.documentElement.getAttribute("data-fm-walk")`);
    assert.deepEqual(JSON.parse(still), { at: "S-01", steps: [] });
    assert.deepEqual(await tab.eval(`[
      document.documentElement.classList.contains("fm-walk"),
      getComputedStyle(document.querySelector(".fm-badges")).display,
      ${shown(".fm-badge")}.length,
    ]`), [true, "none", 0]);

    await tab.goto(`${page}?look&press=1%3DAnn,2#S-01`);
    const walked = await tab.until(`document.documentElement.getAttribute("data-fm-walk")`);
    assert.deepEqual(JSON.parse(walked), {
      at: "S-02",
      steps: [{ press: "1=Ann", from: "S-01", to: "S-01" }, { press: "2", from: "S-01", to: "S-02" }],
    });
  });
});
