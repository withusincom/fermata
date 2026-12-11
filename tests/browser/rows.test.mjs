// The description table on the spec page in a browser, in Korean and in English: a part a block,
// its number, name and kind (a quiet tag) on its first line, and what describes it
// under them from where its name starts to the block's edge, so no column stands empty under a
// number or a name; no header row. As the
// spec scrolls, a block's first line stays at the top of where it scrolls (beside the device, in
// the panel, or the window under the screens' tabs) while the block shows, and the next block's
// takes over; printed, it stays where it falls. One browser.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const RULE = "A rule long enough to take a line or two in the table, so that each part's block is tall.";
const LINE = "rgb(212, 212, 212)"; // --fm-line in fermata.css

// S-01: a phone of eight tall parts; S-02, another screen, so the screens' tabs show (no flows.js).
function files() {
  const parts = (count) => Object.fromEntries(Array.from({ length: count }, (_, i) => [i + 1, {
    name: `Part ${i + 1}`, kind: "button", desc: "Does a thing", rules: [RULE, RULE, RULE, RULE, RULE],
    outcomes: [{ id: `done-${i + 1}`, type: "success", when: "pressed", text: "It is done" }],
    na: { failure: "Takes no input", back: "Done at once", error: "Asks no server", exception: "Nothing blocks it" },
  }]));
  const screen = (id, name, count) => `fermata.screen(${q(id)}, ${JSON.stringify({
    name, purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-10",
    html: Array.from({ length: count }, (_, i) => `<button type="button" class="wf-button" data-n="${i + 1}">Part ${i + 1}</button>`).join(""),
    items: parts(count),
  }, null, 2)});\n`;
  const page = (lang) => [
    "<!doctype html>",
    `<html lang="${lang}">`,
    '<head><meta charset="utf-8"><title>Rows screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>',
    "<body>",
    '  <script src="runtime/fermata.js"></script>',
    '  <script src="screens/S-01.js"></script>',
    '  <script src="screens/S-02.js"></script>',
    "</body>",
    "</html>",
    "",
  ].join("\n");
  return {
    "fermata/index.html": page("ko"),
    "fermata/en.html": page("en"),
    "fermata/screens/S-01.js": screen("S-01", "Rows", 8),
    "fermata/screens/S-02.js": screen("S-02", "Other", 1),
  };
}

describe("the description table, a part a block", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  const open = async (width, file = "index.html", hash = "#S-01") => {
    await tab.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await tab.goto(`${pathToFileURL(p.path(`fermata/${file}`)).href}${hash}`);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badge")];
      return document.querySelector(".fm-table") && badges.length > 0 && badges.every((b) => b.hidden || b.style.left);
    })()`);
  };
  const layout = () => tab.eval(`["beside", "over", "under"].filter((name) => document.querySelector(".fm-page").classList.contains("is-" + name))`);
  // Each block's first line, where it is now: [its number, its top].
  const heads = `[...document.querySelectorAll(".fm-row")].map((row) => [row.getAttribute("data-row"), row.querySelector(".fm-row-head").getBoundingClientRect().top])`;
  // Scrolls where the spec scrolls (the spec, or the window) so that block n's top is `into` px
  // above the top of where it shows (top); returns that top.
  const scrollInto = (n, into, windowScrolls) => tab.eval(`(() => {
    const row = document.querySelector('.fm-row[data-row="${n}"]');
    const spec = document.querySelector(".fm-spec");
    const tabs = document.querySelector(".fm-tabs");
    const top = ${windowScrolls} ? tabs.getBoundingClientRect().bottom : spec.getBoundingClientRect().top;
    const by = row.getBoundingClientRect().top - top + ${into};
    if (${windowScrolls}) window.scrollBy(0, by); else spec.scrollTop += by;
    return ${windowScrolls} ? tabs.getBoundingClientRect().bottom : spec.getBoundingClientRect().top;
  })()`);
  // Whose first line is at `top`, and whether it covers what it stands over (the text under the
  // middle of its line is its own).
  const stuck = (top) => tab.eval(`(() => {
    const at = ${heads}.filter(([, t]) => Math.abs(t - ${top}) <= 0.5).map(([n]) => n);
    const row = document.querySelector('.fm-row[data-row="' + at[0] + '"]');
    const head = row && row.querySelector(".fm-row-head").getBoundingClientRect();
    const hit = head && document.elementFromPoint(head.left + head.width / 2, head.top + head.height / 2);
    return [at, Boolean(hit && hit.closest(".fm-row-head") === row.querySelector(".fm-row-head"))];
  })()`);

  // The first lines with a rule under them, each [its number, its shadow]; and whether every other
  // first line has none. Waits a frame or more for the page to mark them after a scroll.
  const ruled = (want) => tab.until(`(() => {
    const heads = [...document.querySelectorAll(".fm-row-head")];
    const on = heads.filter((h) => getComputedStyle(h).boxShadow !== "none");
    const got = on.map((h) => h.closest(".fm-row").getAttribute("data-row"));
    return JSON.stringify(got) === ${q(JSON.stringify(want))} && on.every((h) => getComputedStyle(h).boxShadow === "${LINE} 0px 1px 0px 0px") && got;
  })()`, 3000);

  before(async () => {
    p = project(null, files());
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  for (const [file, lang] of [["index.html", "Korean"], ["en.html", "English"]]) {
    test(`in ${lang}: a part's number, name and kind as a tag on its first line, what describes it under them from its name to the block's edge, and no header row`, async () => {
      await open(1280, file);
      const rows = await tab.eval(`[...document.querySelectorAll(".fm-table > .fm-row")].map((row) => {
        const box = (el) => el.getBoundingClientRect();
        const head = row.querySelector(":scope > .fm-row-head");
        const num = box(head.querySelector(".fm-num"));
        const name = box(head.querySelector(".fm-item strong"));
        const desc = box(row.querySelector(":scope > .fm-desc"));
        const fields = box(row.querySelector(".fm-desc > .fm-fields"));
        const pad = parseFloat(getComputedStyle(row).paddingLeft);
        return {
          head: [...head.querySelectorAll(".fm-num, .fm-item > strong, .fm-kind, button")].map((el) => el.className.split(" ")[0]),
          oneLine: Math.abs(num.top + num.height / 2 - (name.top + name.height / 2)) <= 2,
          descUnder: desc.top >= num.bottom,
          // What describes it starts where its name does and ends at the block's edge.
          fromName: Math.abs(desc.left - name.left) <= 0.5 && Math.abs(fields.left - name.left) <= 0.5,
          toEdge: Math.abs(desc.right - (box(row).right - pad)) <= 0.5,
        };
      })`);
      assert.equal(rows.length, 8);
      for (const row of rows) {
        assert.deepEqual(row, { head: ["fm-num", "", "fm-kind"], oneLine: true, descUnder: true, fromName: true, toEdge: true });
      }
      // Its kind a tag: a thin gray rule, square corners and a light fill, as no outcome's tag.
      const look = (selector) => `(() => { const s = getComputedStyle(document.querySelector(${q(selector)})); return [s.borderTopWidth, s.borderTopStyle, s.borderTopColor, s.borderTopLeftRadius, s.backgroundColor, s.color, s.fontSize]; })()`;
      assert.deepEqual(await tab.eval(look(".fm-row .fm-kind")), ["1px", "solid", LINE, "3px", "rgb(244, 244, 244)", "rgb(115, 115, 115)", "11px"]);
      assert.equal(await tab.eval(`document.querySelector(".fm-row .fm-kind").textContent`), lang === "Korean" ? "버튼" : "Button");
      const tag = await tab.eval(look(".fm-oc .fm-tag"));
      assert.notDeepEqual(tag.slice(2, 5), [LINE, "3px", "rgb(244, 244, 244)"], "an outcome's tag looks otherwise");
      assert.equal(await tab.eval(`document.querySelectorAll(".fm-spec table, .fm-spec th, .fm-spec td, .fm-spec col").length`), 0);
    });
  }

  test("beside the device: scrolled into a block, its first line stays at the spec's top, over what scrolls under it; past it, the next block's takes over", async () => {
    await open(1280);
    assert.deepEqual(await layout(), ["beside"]);
    // Where it stands in its block, a first line has no rule under it; stuck at the top, it has.
    assert.deepEqual(await ruled([]), []);
    const top = await scrollInto(2, 150, false);
    assert.deepEqual(await stuck(top), [["2"], true]);
    assert.deepEqual(await ruled(["2"]), ["2"]);
    const row2 = await tab.eval(`document.querySelector('.fm-row[data-row="2"]').getBoundingClientRect().top`);
    assert.ok(row2 < top - 100, `block 2 at ${row2}, scrolled up past ${top}`);
    await scrollInto(3, 60, false);
    assert.deepEqual(await stuck(top), [["3"], true]);
    assert.deepEqual(await ruled(["3"]), ["3"]);
    await tab.eval(`document.querySelector(".fm-spec").scrollTop = 0, true`);
    assert.deepEqual(await ruled([]), [], "scrolled back: none");
    await scrollInto(3, 60, false);
    // The screen's own head scrolls away: only a part's first line stays.
    assert.ok(await tab.eval(`document.querySelector(".fm-head").getBoundingClientRect().bottom < ${top}`));
  });

  test("in the panel: the first line stays at the panel's top", async () => {
    await open(760);
    assert.deepEqual(await layout(), ["over"]);
    const top = await scrollInto(2, 150, false);
    assert.deepEqual(await stuck(top), [["2"], true]);
    await scrollInto(4, 40, false);
    assert.deepEqual(await stuck(top), [["4"], true]);
  });

  test("under the device: the window scrolls, and the first line stays under the screens' tabs", async () => {
    await open(600);
    assert.deepEqual(await layout(), ["under"]);
    assert.deepEqual(await ruled([]), []);
    const top = await scrollInto(3, 150, true);
    assert.ok(top > 30, `the tabs end at ${top}`);
    assert.deepEqual(await stuck(top), [["3"], true]);
    assert.deepEqual(await ruled(["3"]), ["3"]);
    await scrollInto(4, 40, true);
    assert.deepEqual(await stuck(top), [["4"], true]);
  });

  test("a badge pressed brings its block into the spec with its first line clear", async () => {
    await open(1280);
    const at = await tab.eval(`(() => { const r = [...document.querySelectorAll(".fm-badge")].find((b) => b.textContent === "4").getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
    await tab.until(`document.querySelector('.fm-row[data-row="4"]').classList.contains("is-picked")`);
    // Once the spec has scrolled (smoothly): the block's first line in it, and nothing over it.
    await tab.until(`(() => {
      const spec = document.querySelector(".fm-spec").getBoundingClientRect();
      const el = document.querySelector('.fm-row[data-row="4"] .fm-row-head');
      const head = el.getBoundingClientRect();
      const hit = document.elementFromPoint(head.left + head.width / 2, head.top + head.height / 2);
      return head.top >= spec.top - 0.5 && head.bottom <= spec.bottom && Boolean(hit && hit.closest(".fm-row-head") === el);
    })()`);
  });

  test("printed and in look mode, no first line stays, nor has a rule under it", async () => {
    await open(1280);
    await scrollInto(2, 150, false);
    assert.deepEqual(await ruled(["2"]), ["2"]);
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual(await tab.eval(`[...new Set([...document.querySelectorAll(".fm-row-head")].map((el) => getComputedStyle(el).position + " " + getComputedStyle(el).boxShadow))]`), ["static none"]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
    await tab.goto(`${pathToFileURL(p.path("fermata/index.html")).href}?look#S-01`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-spec")).display`), "none");
  });
});
