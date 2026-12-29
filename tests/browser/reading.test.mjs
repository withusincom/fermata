// Reading a long desktop spec (../fixtures/desk: a screen of 28 parts and 12 ways in, and a form
// taller than a laptop's window) on the spec page in a browser, at a laptop's windows, a large
// screen's and a phone's: the window doesn't scroll, the device and the spec do, each in its pane,
// and the two never meet, the spec 440px wide or more beside the device; every badge on a wireframe
// shown smaller takes its press, which picks its row; a device taller than its pane shows its top
// first, goes along as the spec is read, and picking any row brings its badge into view with the
// row; the talk box covers neither; the ways in
// past five wait behind a line that shows them where they are; every value of a screen starts on
// one line, and a part's texts on four at most. The part being read is tinted on the wireframe. The
// user's wish for less motion is kept. One browser for the whole file.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { project, SKILL } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const SIZES = [[1280, 800], [1440, 900], [1920, 1080], [390, 844]];

describe("reading a long desktop spec", { skip: SKIP, timeout: 300000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  // The page at a screen in a window of the given size, once its badges are placed, the user
  // asking for less motion unless `motion`.
  const open = async (width, height, hash, { motion = false, file = page } = {}) => {
    await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await tab.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: motion ? "no-preference" : "reduce" }] });
    await tab.goto(`${file}${hash}`);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badges .fm-badge")];
      return document.querySelector(".fm-spec") && badges.length > 0 && badges.every((b) => b.hidden || b.style.left);
    })()`);
  };
  const key = async (name, code, keyCode) => {
    const text = name === "Enter" ? { text: "\r", unmodifiedText: "\r" } : {};
    await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, windowsVirtualKeyCode: keyCode, ...text });
    await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, windowsVirtualKeyCode: keyCode });
  };
  // Once the page has drawn what a scroll or a press changed.
  const frames = () => tab.eval(`new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))`);
  const click = async ({ x, y }) => {
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  };
  // What shows of the device's pane, under its toolbar, and of the spec's, under its grip and over
  // the talk box, and badge n's and row n's boxes; whether nothing covers the badge's middle, and
  // whether the row is picked.
  const where = (n) => tab.eval(`(() => {
    const at = (selector) => document.querySelector(selector).getBoundingClientRect();
    const spec = at(".fm-spec");
    const from = Math.max(spec.top, at(".fm-island-grip").bottom);
    const ask = document.querySelector(".fm-ask");
    const a = ask ? ask.getBoundingClientRect() : null;
    const el = [...document.querySelectorAll(".fm-badges .fm-badge")].find((b) => b.textContent === ${q(String(n))});
    const b = el && !el.hidden ? el.getBoundingClientRect() : null;
    const row = document.querySelector('.fm-table .fm-row[data-row="${n}"]');
    const head = row.querySelector(".fm-row-head").getBoundingClientRect();
    const meets = (r) => Boolean(a) && a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top;
    return {
      badge: b && { top: b.top, bottom: b.bottom, x: b.left + b.width / 2, y: b.top + b.height / 2, width: b.width,
        shows: b.top >= at(".fm-stage-head").bottom && b.bottom <= at(".fm-stage").bottom, hit: document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === el, covered: meets(b) },
      row: { shows: head.top >= from - 0.5 && head.bottom <= Math.min(a ? a.top : innerHeight, spec.bottom) + 0.5, covered: meets(head), picked: row.classList.contains("is-picked") },
    };
  })()`);

  before(async () => {
    p = project("desk");
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 800 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("the fixture is what these tests need: a screen of 25 parts or more and 10 ways in or more, one taller than 800px, with planned changes and questions", async () => {
    await open(1920, 1080, "#S-04");
    const s04 = await tab.eval(`[document.querySelectorAll(".fm-table > .fm-row").length, document.querySelectorAll(".fm-ways > .fm-way").length]`);
    assert.ok(s04[0] >= 25 && s04[1] >= 10, `S-04: ${s04[0]} parts, ${s04[1]} ways in`);
    await open(1920, 1080, "#S-15");
    assert.ok(await tab.eval(`document.querySelector(".fm-device").getBoundingClientRect().height > 1080`));
    const run = p.check();
    assert.deepEqual(run.errors, []);
  });

  for (const [width, height] of SIZES) {
    test(`at ${width}×${height}: the window doesn't scroll, only the device's pane and the spec's; the two never meet, and beside the device the spec is 440 to 760px wide`, async () => {
      for (const hash of ["#S-04", "#S-15", "#S-01"]) {
        await open(width, height, hash);
        for (const y of [0, 900, 2400]) {
          await tab.eval(`document.querySelector(".fm-spec").scrollTop = ${y}, document.querySelector(".fm-stage").scrollTop = ${y}, true`);
          const got = await tab.eval(`(() => {
            const inner = [...document.querySelectorAll("body *")].filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1 && el.getClientRects().length);
            const a = document.querySelector(".fm-stage").getBoundingClientRect();
            const b = document.querySelector(".fm-spec").getBoundingClientRect();
            const meet = Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0;
            return { inner: inner.map((el) => el.className), window: document.documentElement.scrollHeight - innerHeight, meet, beside: document.querySelector(".fm-page").classList.contains("is-beside"), spec: b.width, fits: b.left >= 0 && b.right <= innerWidth };
          })()`);
          assert.deepEqual([got.inner.filter((name) => !["fm-stage", "fm-spec"].includes(name)), got.inner.includes("fm-spec"), got.window], [[], true, 0], `${hash} scrolled to ${y}`);
          assert.equal(got.meet, false, `${hash} scrolled to ${y}: the device and the spec meet`);
          assert.equal(got.fits, true, `${hash}: the spec runs past the window`);
          if (got.beside) assert.ok(got.spec >= 440 && got.spec <= 760, `${hash}: the spec ${got.spec} wide`);
          else assert.equal(width, 390, `${hash}: under the device at ${width}`);
        }
      }
    });
  }

  for (const [width, height] of [[1280, 800], [1440, 900]]) {
    test(`at ${width}×${height}, on the wireframe shown smaller, nothing covers any badge, at least 16px across with an 11px number, and a press on it picks its row and brings the row into view, the badge still in view and clear of the talk box`, async () => {
      await open(width, height, "#S-04");
      assert.ok(await tab.eval(`parseFloat(document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom")) < 1`));
      const numbers = await tab.eval(`[...document.querySelectorAll(".fm-badges .fm-badge")].filter((b) => !b.hidden).map((b) => b.textContent)`);
      assert.equal(numbers.length, 27);
      const sizes = await tab.eval(`[...document.querySelectorAll(".fm-badges .fm-badge")].filter((b) => !b.hidden).map((b) => {
        const zoom = parseFloat(document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom"));
        return [b.getBoundingClientRect().width, parseFloat(getComputedStyle(b).fontSize) * zoom];
      })`);
      for (const [across, text] of sizes) assert.ok(across >= 16 && text >= 11 - 0.01, `a badge ${across}px across, its number ${text}px`);
      for (const n of numbers) {
        await tab.eval(`[...document.querySelectorAll(".fm-badges .fm-badge")].find((b) => b.textContent === ${q(n)}).scrollIntoView({ block: "nearest" }), true`);
        const before = await where(n);
        assert.ok(before.badge.shows && before.badge.hit, `badge ${n} before: ${q(before.badge)}`);
        await click(before.badge);
        await tab.until(`document.querySelector('.fm-row[data-row="${n}"]').classList.contains("is-picked")`);
        const after = await where(n);
        assert.deepEqual([after.row.shows, after.row.covered, after.badge.shows, after.badge.hit, after.badge.covered], [true, false, true, true, false], `badge ${n} pressed: ${q(after)}`);
        await key("Escape", "Escape", 27);
        await tab.until(`!document.querySelector(".fm-ask")`);
        await frames(); // the spec may take back the box's room, and the device goes with it
      }
    });
  }

  for (const [width, height] of [[1280, 800], [1440, 900], [1920, 1080]]) {
    test(`at ${width}×${height}, a device taller than its pane shows its top first, and picking any row from the keyboard brings its badge into view with the row, clear of the talk box; so does reading on`, async () => {
      await open(width, height, "#S-15");
      const first = await tab.eval(`(() => {
        const stage = document.querySelector(".fm-stage");
        return { top: document.querySelector(".fm-device").getBoundingClientRect().top, tools: document.querySelector(".fm-stage-head").getBoundingClientRect().bottom, tall: stage.scrollHeight > stage.clientHeight };
      })()`);
      assert.ok(first.tall, "taller than its pane");
      assert.ok(first.top >= first.tools && first.top < height / 2, `its top at ${first.top}`);
      const rows = await tab.eval(`[...document.querySelectorAll(".fm-table > .fm-row")].map((row) => row.getAttribute("data-row"))`);
      for (const n of rows) {
        // Tab to the row's number, as the keyboard reaches it, and press Enter.
        await tab.eval(`document.querySelector('.fm-row[data-row="${n}"] .fm-num').focus(), true`);
        await key("Enter", "Enter", 13);
        await tab.until(`document.querySelector('.fm-row[data-row="${n}"]').classList.contains("is-picked") && document.querySelector(".fm-ask")`);
        await frames();
        const got = await where(n);
        assert.deepEqual([got.row.shows, got.row.covered, got.badge.shows, got.badge.hit, got.badge.covered], [true, false, true, true, false], `row ${n}: ${q(got)}`);
        await key("Escape", "Escape", 27);
        await tab.until(`!document.querySelector(".fm-ask")`);
        await frames(); // the spec may take back the box's room, and the device goes with it
      }
      // Read down the spec to its end, the last part's badge comes into view; back at its start,
      // the device's top.
      await tab.eval(`document.querySelector(".fm-spec").scrollTop = 1e5, true`);
      await frames();
      const last = await where(rows.at(-1));
      assert.deepEqual([last.badge.shows, last.badge.hit], [true, true], `read to the end: ${q(last)}`);
      await tab.eval(`document.querySelector(".fm-spec").scrollTop = 0, true`);
      await frames();
      assert.equal(await tab.eval(`document.querySelector(".fm-stage").scrollTop`), 0);
    });
  }

  test("with motion allowed, the stage goes along smoothly; asked for less, at once", async () => {
    // As the spec is read to its end, how the stage is told to scroll and where to, and where it is,
    // frame by frame. Told smoothly, it goes at once all the same where the system has animations
    // off, as Windows Server does: so what it is told is checked, and what frames there are between.
    const steps = () => tab.eval(`new Promise((done) => {
      const stage = document.querySelector(".fm-stage");
      const { scrollTo } = stage;
      const told = [];
      const seen = [];
      stage.scrollTo = (to) => { told.push([to.behavior, Math.round(to.top)]); scrollTo.call(stage, to); };
      const end = performance.now() + 1500;
      const tick = () => {
        const at = Math.round(stage.scrollTop);
        if (at !== seen.at(-1)) seen.push(at);
        if (performance.now() < end) requestAnimationFrame(tick);
        else done({ told, seen });
      };
      document.querySelector(".fm-spec").scrollTop = 1e5;
      tick();
    })`);
    await open(1280, 800, "#S-15", { motion: true });
    const smooth = await steps();
    await open(1280, 800, "#S-15");
    const atOnce = await steps();
    const to = atOnce.seen.at(-1);
    assert.deepEqual([smooth.told, atOnce.told], [[["smooth", to]], [["instant", to]]]);
    assert.deepEqual(atOnce.seen, [0, to], "at once");
    assert.deepEqual([smooth.seen[0], smooth.seen.at(-1)], [0, to], "smoothly, to the same place");
    assert.ok(smooth.seen.every((at, i) => i === 0 || at > smooth.seen[i - 1]), `smoothly, never back: ${q(smooth.seen)}`);
  });

  test("on a phone's window, picking a row from the table, or its badge, leaves it clear of the talk box, and its badge in view above the spec", async () => {
    await open(390, 844, "#S-04");
    for (const n of ["4", "16", "24"]) {
      await tab.eval(`(() => { const el = document.querySelector('.fm-row[data-row="${n}"] .fm-num'); el.scrollIntoView({ block: "end" }); document.querySelector(".fm-spec").scrollBy(0, 40); return true; })()`);
      const at = await tab.eval(`(() => { const r = document.querySelector('.fm-row[data-row="${n}"] .fm-num').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      await click(at);
      await tab.until(`document.querySelector('.fm-row[data-row="${n}"]').classList.contains("is-picked") && document.querySelector(".fm-ask")`);
      await frames();
      const from = await where(n);
      assert.deepEqual([from.row.shows, from.row.covered, from.badge.shows, from.badge.hit], [true, false, true, true], `row ${n} pressed: ${q(from)}`);
      // A badge pressed instead: its row to the middle, over the talk box.
      await key("Escape", "Escape", 27);
      await tab.until(`!document.querySelector(".fm-ask")`);
      await tab.eval(`document.querySelector(".fm-spec").scrollTop = 0, true`);
      await frames(); // the device goes with it
      const badge = await tab.eval(`(() => { const b = [...document.querySelectorAll(".fm-badges .fm-badge")].find((e) => e.textContent === ${q(n)}); b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
      await click(badge);
      await tab.until(`document.querySelector('.fm-row[data-row="${n}"]').classList.contains("is-picked") && document.querySelector(".fm-ask")`);
      await frames();
      const got = await where(n);
      assert.deepEqual([got.row.shows, got.row.covered, got.badge.shows, got.badge.hit], [true, false, true, true], `badge ${n} pressed: ${q(got)}`);
      await key("Escape", "Escape", 27);
      await tab.until(`!document.querySelector(".fm-ask")`);
    }
  });

  test("ways in past five wait behind one line that says how many more, in both languages; pressed, they show where they are, the focus on the first of them; no line is cut short", async () => {
    await open(1440, 900, "#S-04");
    const ways = () => tab.eval(`(() => {
      const dd = document.querySelector(".fm-ways");
      const more = dd.querySelector(".fm-more");
      return {
        shown: [...dd.querySelectorAll(".fm-way")].filter((el) => el.getClientRects().length).map((el) => el.querySelector("a").textContent),
        more: more && more.getClientRects().length ? [more.localName, more.textContent, more.getAttribute("aria-expanded")] : null,
        cut: [...dd.querySelectorAll(".fm-way")].filter((el) => el.getClientRects().length && (el.scrollWidth > el.clientWidth + 1 || getComputedStyle(el).textOverflow !== "clip" || getComputedStyle(el).whiteSpace === "nowrap")).length,
      };
    })()`);
    assert.deepEqual(await ways(), { shown: ["S-02", "S-03", "S-05", "S-06", "S-07"], more: ["button", "7 more screens", "false"], cut: 0 });
    await tab.eval(`document.querySelector(".fm-more").focus(), true`);
    await key("Enter", "Enter", 13);
    await tab.until(`document.querySelector(".fm-ways").classList.contains("is-open")`);
    const open_ = await ways();
    assert.deepEqual([open_.shown.length, open_.more, open_.cut], [12, null, 0]);
    assert.equal(await tab.eval(`document.activeElement.textContent`), "S-08", "the focus on the first shown");
    // In a window too narrow for a line, it wraps.
    await open(390, 844, "#S-04");
    assert.equal((await ways()).cut, 0);
    assert.ok(await tab.eval(`[...document.querySelectorAll(".fm-ways > .fm-way")].some((el) => el.getClientRects().length > 0 && el.getBoundingClientRect().height > 30)`), "a line wraps");
    // Printed, all of them and no line to press.
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual([(await ways()).shown.length, (await ways()).more], [12, null]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
    // In Korean.
    p.write("fermata/ko.html", p.read("fermata/index.html").replace('<html lang="en">', '<html lang="ko">'));
    await open(1440, 900, "#S-04", { file: pathToFileURL(p.path("fermata/ko.html")).href });
    assert.deepEqual((await ways()).more, ["button", "외 7개 화면", "false"]);
  });

  test("every field's text on a screen starts on one line, its own block's and each part's; in a part, its texts start on four lines at most: names and tags, values, and the boxes' and chips' edges with them", async () => {
    for (const [width, height] of [[1440, 900], [1280, 800], [1920, 1080]]) {
      await open(width, height, "#S-04");
      const got = await tab.eval(`(() => {
        const values = new Set([...document.querySelectorAll(".fm-spec .fm-fields > dd")].map((dd) => Math.round(dd.getBoundingClientRect().left)));
        // Where each line of text starts in a part's description: the leftmost of its texts' boxes
        // on that line, a text counted from the edge of the box it sits in when that has a ground
        // or a rule of its own (a tag, a chip, a choice, a want's or a question's box).
        const starts = (desc) => {
          const items = [];
          const range = document.createRange();
          const walker = document.createTreeWalker(desc, NodeFilter.SHOW_TEXT);
          while (walker.nextNode()) {
            const node = walker.currentNode;
            if (!node.textContent.trim() || !node.parentElement.getClientRects().length) continue;
            const boxed = node.parentElement.closest(".fm-tag, .fm-msg, .fm-choice, .fm-num, .fm-cue-n, .fm-ref");
            range.selectNodeContents(node);
            for (const r of range.getClientRects()) {
              if (r.width > 0) items.push({ left: boxed ? boxed.getBoundingClientRect().left : r.left, middle: r.top + r.height / 2 });
            }
          }
          const lines = [];
          for (const item of items.sort((a, b) => a.middle - b.middle)) {
            const line = lines.find((l) => Math.abs(l.middle - item.middle) <= 5);
            if (line) line.left = Math.min(line.left, item.left);
            else lines.push({ ...item });
          }
          return new Set(lines.map((l) => Math.round(l.left)));
        };
        const rows = [...document.querySelectorAll(".fm-table > .fm-row")].map((row) => [row.getAttribute("data-row"), starts(row.querySelector(":scope > .fm-desc"))]);
        return { values: values.size, most: Math.max(...rows.map(([, l]) => l.size)), rows: rows.filter(([, l]) => l.size > 4).map(([n, l]) => [n, [...l]]) };
      })()`);
      assert.equal(got.values, 1, `${width}: every value of the screen on one line`);
      assert.ok(got.most <= 4, `${width}: parts starting texts on more than four lines: ${q(got.rows)}`);
    }
  });

  test("on the wireframe shown smaller, + tints the element under the pointer where it is, and a part picked from its row has a box round each of its elements, as far out as at its own size", async () => {
    for (const [width, height] of [[1280, 800], [1440, 900]]) {
      await open(width, height, "#S-04");
      const zoom = await tab.eval(`parseFloat(document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom"))`);
      assert.ok(zoom < 1, `at ${zoom}`);
      await tab.eval(`document.querySelector(".fm-add").click(), true`);
      const label = await tab.eval(`(() => { const e = [...document.querySelectorAll(".fm-screen .wf-meta")].find((x) => x.textContent === "Member"); const r = e.getBoundingClientRect(); return { x: r.left + 4, y: r.top + r.height / 2, r: [r.left, r.top, r.width, r.height] }; })()`);
      await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: label.x, y: label.y });
      const tint = await tab.until(`(() => { const t = document.querySelector(".fm-hover"); if (!t || t.hidden) return null; const r = t.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; })()`);
      tint.forEach((v, i) => assert.ok(Math.abs(v - label.r[i]) <= 0.6, `${width}: the tint ${q(tint)}, the element ${q(label.r)}`));
      await tab.eval(`document.querySelector(".fm-add").click(), true`);
      await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
      // Part 23, a row of the waiting list, twice: a box 7px out of each, its 2px rule outside that.
      await tab.eval(`document.querySelector('.fm-row[data-row="23"] .fm-num').click(), true`);
      await tab.until(`document.querySelectorAll(".fm-picks .fm-pick").length === 2`);
      const boxes = await tab.eval(`(() => {
        const r = (el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
        return { parts: [...document.querySelectorAll('.fm-screen [data-n="23"]')].map(r), picks: [...document.querySelectorAll(".fm-picks .fm-pick")].map(r) };
      })()`);
      // The rule's width, 2px at the wireframe's size, is drawn on whole pixels: 1px shown smaller,
      // so the box's far sides are up to 1.3px in.
      const out = 9 * zoom;
      boxes.parts.forEach(([l, t, rr, b], i) => {
        const [pl, pt, pr, pb] = boxes.picks[i];
        assert.ok([l - out - pl, t - out - pt, pr - rr - out, pb - b - out].every((d) => Math.abs(d) <= 1.5), `${width}: part ${q(boxes.parts[i])}, its box ${q(boxes.picks[i])}`);
      });
      await key("Escape", "Escape", 27);
      await tab.until(`!document.querySelector(".fm-ask")`);
    }
  });

  // The part being read: the rows and the badges marked, and how far each box of the tint is out of
  // its element, in the wireframe's own pixels (2 on each side), the elements that show counted.
  const reading = () => tab.eval(`(() => {
    const r = (el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
    const shows = (el) => el.getClientRects().length > 0;
    const rows = [...document.querySelectorAll(".fm-row.is-reading")].map((el) => el.getAttribute("data-row"));
    const zoom = parseFloat(getComputedStyle(document.querySelector(".fm-badges")).zoom) || 1;
    const parts = rows.length ? [...document.querySelectorAll('.fm-screen [data-n="' + rows[0] + '"]')].filter(shows).map(r) : [];
    const tints = [...document.querySelectorAll(".fm-badges > .fm-reads:first-child > .fm-read")].filter(shows).map(r);
    return {
      rows, badges: [...document.querySelectorAll(".fm-badge.is-reading")].filter(shows).map((el) => el.textContent), parts: parts.length, tints: tints.length,
      out: tints.flatMap((t, i) => parts[i] ? t.map((v, side) => Math.abs(v - parts[i][side]) / zoom) : [-1]),
    };
  })()`);
  const reads = async (n, what) => {
    await frames();
    const got = await reading();
    assert.deepEqual([got.rows, got.badges], n === null ? [[], []] : [[String(n)], [String(n)]], what);
    assert.equal(got.tints, n === null ? 0 : got.parts, what);
    assert.ok(n === null || got.parts > 0, what);
    assert.ok(got.out.every((d) => Math.abs(d - 2) <= 0.5), `${what}: ${q(got.out)}`);
  };
  // The spec scrolled so that row n is the one at the reading line, a third of the way down; not for
  // a row near the spec's end, where the line is further down.
  const readTo = (n) => tab.eval(`(() => {
    const spec = document.querySelector(".fm-spec");
    const box = spec.getBoundingClientRect();
    const row = document.querySelector('.fm-table > .fm-row[data-row="${n}"]').getBoundingClientRect();
    spec.scrollTop += row.top + 10 - (box.top + box.height / 3);
    return true;
  })()`);
  const move = (at) => tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at });
  const middle = (selector) => tab.eval(`(() => { const r = document.querySelector(${q(selector)}).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  const rowAt = (n) => middle(`.fm-table > .fm-row[data-row="${n}"] > .fm-row-head`);

  test("the part being read is tinted on the wireframe: none at the spec's top, the one at the reading line as it scrolls, the one whose row the pointer or the keyboard is on", async () => {
    for (const [width, height] of [[1280, 800], [1920, 1080]]) {
      const at = (what) => `${width}: ${what}`;
      await move({ x: 1, y: 1 });
      await open(width, height, "#S-04");
      await reads(null, at("at the top"));
      await move(await middle(".fm-own .fm-id"));
      await reads(null, at("on the screen's own block"));

      await readTo(12);
      await reads(12, at("scrolled to 12"));
      await readTo(8);
      await reads(8, at("scrolled to 8"));

      // A row under the pointer, over the one at the reading line, until the pointer goes or the spec scrolls.
      await move(await rowAt(9));
      await reads(9, at("the pointer on 9"));
      await move({ x: 1, y: 1 });
      await reads(8, at("the pointer gone"));
      await tab.eval(`document.querySelector('.fm-row[data-row="23"]').scrollIntoView({ block: "center" }), true`);
      await frames();
      await move(await rowAt(23));
      await reads(23, at("the pointer on 23"));
      assert.equal((await reading()).tints, 2, at("a tint on each of a list's rows"));
      await readTo(8);
      await reads(8, at("scrolled under the pointer"));

      // The keyboard on a row's number.
      await key("Shift", "ShiftLeft", 16);
      await tab.eval(`document.querySelector('.fm-row[data-row="9"] .fm-num').focus({ preventScroll: true }), true`);
      await reads(9, at("the keyboard on 9"));
      await tab.eval(`document.activeElement.blur(), true`);
      await reads(8, at("the keyboard gone"));

      await tab.eval(`document.querySelector(".fm-spec").scrollTop = 0, true`);
      await reads(null, at("at the top again"));
    }
  });

  test("a part picked keeps its box and its ring over the tint, which another row under the pointer takes; a folded spec, or another screen, has none", async () => {
    await move({ x: 1, y: 1 });
    await open(1440, 900, "#S-04");
    await tab.eval(`document.querySelector('.fm-row[data-row="23"] .fm-num').click(), true`);
    await tab.until(`document.querySelectorAll(".fm-picks .fm-pick").length === 2`);
    await reads(23, "picked");
    assert.deepEqual(await tab.eval(`[...document.querySelector(".fm-badges").children].map((el) => el.className).filter((name) => /^fm-(reads|outlines|picks)$/.test(name))`), ["fm-reads", "fm-outlines", "fm-picks"]);
    assert.match(await tab.eval(`getComputedStyle(document.querySelector(".fm-badge.is-picked")).boxShadow`), /rgb\(27, 27, 27\) 0px 0px 0px 4px/);
    await tab.eval(`document.querySelector('.fm-row[data-row="22"]').scrollIntoView({ block: "center" }), true`);
    await frames();
    await move(await rowAt(22));
    await reads(22, "another row under the pointer");
    assert.equal(await tab.eval(`document.querySelectorAll(".fm-picks .fm-pick").length`), 2);
    await tab.eval(`location.hash = "#S-03", true`);
    await tab.until(`document.querySelector(".fm-head .fm-id").textContent.includes("S-03") && [...document.querySelectorAll(".fm-badge")].some((b) => b.style.left)`);
    await reads(null, "another screen");

    await move({ x: 1, y: 1 });
    await open(390, 844, "#S-04");
    await readTo(12);
    await reads(12, "the spec under the device");
    await tab.eval(`document.querySelector(".fm-island-grip").click(), true`);
    await reads(null, "folded");
    await tab.eval(`document.querySelector(".fm-island-grip").click(), true`);
  });

  test("a press goes through the tint to the wireframe, and it is neither printed, exported nor in look mode", async () => {
    await move({ x: 1, y: 1 });
    await open(1440, 900, "#S-04");
    await readTo(4);
    await reads(4, "scrolled to 4");
    const tint = await middle(".fm-read");
    assert.equal(await tab.eval(`document.elementFromPoint(${tint.x}, ${tint.y}).matches('button[data-n="4"]')`), true, "the button is under the pointer, not the tint");
    await click(tint);
    await tab.until(`document.querySelector(".fm-toast")?.textContent.includes("Renewed until 2026-12-30")`);
    await reads(4, "still, the pointer on the wireframe");

    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.equal(await tab.eval(`[...document.querySelectorAll(".fm-reads, .fm-read")].filter((el) => el.getClientRects().length).length`), 0);
      // Marked here: laid out for paper the spec's pane doesn't scroll, and the page may have let the row go.
      assert.deepEqual(await tab.eval(`(() => { const row = document.querySelector('.fm-row[data-row="4"]'); row.classList.add("is-reading"); const s = getComputedStyle(row); return [s.boxShadow, s.backgroundColor]; })()`), ["none", "rgba(0, 0, 0, 0)"]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }

    await readTo(4); // the print layout moved it
    await reads(4, "before the export");
    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const got = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true, svg: true, margin: 24 });\n})()`);
    assert.ok(got.device && got.table && got.svg);
    assert.ok(!/fm-read\b|fm-reads|is-reading|250, ?196, ?0/.test(`${got.device}${got.head}${got.table}${got.svg}`));

    await tab.goto(`${page}?look#S-04`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    await move(await middle('.fm-screen [data-n="4"]'));
    await tab.eval(`window.scrollTo(0, 400), document.querySelector('.fm-row[data-row="5"] .fm-num').focus(), true`);
    await frames();
    assert.equal(await tab.eval(`document.querySelectorAll(".fm-reads, .fm-read, .is-reading").length`), 0);
  });

  test("an outcome's tag and when stay in the page's accessibility tree, as do the version and how the screen was checked", async () => {
    await open(1440, 900, "#S-04");
    await tab.send("Accessibility.enable");
    try {
      const { nodes } = await tab.send("Accessibility.getFullAXTree");
      const names = new Set(nodes.filter((n) => n.role && n.role.value === "StaticText").map((n) => n.name && n.name.value));
      for (const text of ["Exception", "the loan number doesn't exist", "Success", "the server doesn't answer", "v3 · 2026-12-16", "New screen"]) {
        assert.ok(names.has(text), `${text} isn't in the tree`);
      }
    } finally {
      await tab.send("Accessibility.disable");
    }
  });
});

// Korean words outside the table too, in the screen's own block and on the overview: their style
// keeps a word whole on its line, and a token too long for its line (a path, an address) breaks
// rather than runs past the column; where the browser draws Hangul with a font, no word is split
// over two lines.
describe("Korean words in a narrow spec", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  const LONG = "경로는 docs/wireframes/src/start-project.json 이고 주소는 https://example.com/plans/edit/another-plan-line/with/a/long/path?view=all 이다.";
  const files = () => {
    const out = {};
    const screen = (id, def) => { out[`fermata/screens/${id}.js`] = `fermata.screen(${q(id)}, ${JSON.stringify(def, null, 2)});\n`; };
    screen("S-01", {
      name: "다른 계획서 줄 고치기", purpose: `계획서를 고치러 가기 전에 다른 계획서 줄을 살펴본다. ${LONG}`, pre: "다른 계획서 줄이 열려 있다",
      device: "desktop", version: 1, updated: "2026-12-19", want: `고치러 가기 단추를 계획서 줄마다 둔다. ${LONG}`,
      unsure: "다른 계획서 줄을 고치러 가기 전에 저장할까요?",
      html: '<p class="wf-text" data-n="1">계획서</p>', items: { 1: { name: "계획서 제목", kind: "display", desc: "다른 계획서 줄의 제목을 본다" } },
    });
    // Ways in of every length, so that some lines wrap where a word is.
    const words = ["다른계획서줄", "고치러가기", "계획서목록에서", "단추를누르면", "새로운계획서", "지난계획서줄들"];
    for (let i = 2; i <= 8; i++) {
      screen(`S-0${i}`, {
        name: `${words.slice(0, i - 1).join(" ")} 목록`, purpose: `${words.slice(i - 2).join(" ")} 고르러 가기 전에 다른 계획서 줄을 본다.`,
        device: "desktop", version: 1, updated: "2026-12-19",
        html: '<button type="button" class="wf-link" data-n="1">고치러 가기</button>',
        items: { 1: { name: `${words.slice(i % 3).join(" ")} 단추 ${i}`, kind: "link", outcomes: [{ id: "go", type: "success", when: "누르면", go: "S-01" }] } },
      });
    }
    const ids = ["S-01", "S-02", "S-03", "S-04", "S-05", "S-06", "S-07", "S-08"];
    out["fermata/index.html"] = [
      "<!doctype html>", '<html lang="ko">', '<head><meta charset="utf-8"><title>다른 계획서 화면설계서</title><link rel="stylesheet" href="runtime/fermata.css"></head>', "<body>",
      '  <script src="runtime/fermata.js"></script>', ...ids.map((id) => `  <script src="screens/${id}.js"></script>`), "</body>", "</html>", "",
    ].join("\n");
    return out;
  };
  // In the box (container): how its words may break (word-break, overflow-wrap); the words split
  // over two lines (split: their boxes on lines apart, tops more than half a line apart), and the
  // words whose boxes merely stand at different heights on one line (uneven: as glyphs from
  // different fonts can), for the diagnostic; and the texts that run past the box.
  const read = (container) => tab.eval(`(() => {
    const box = document.querySelector(${q(container)});
    const edge = box.getBoundingClientRect().right;
    const split = [];
    const uneven = [];
    let past = 0;
    const range = document.createRange();
    const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (!node.parentElement.getClientRects().length || getComputedStyle(node.parentElement).display === "none") continue;
      const half = (parseFloat(getComputedStyle(node.parentElement).lineHeight) || 20) / 2;
      for (const m of node.textContent.matchAll(/\\S+/g)) {
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        const rects = [...range.getClientRects()].filter((r) => r.width > 0);
        if (rects.some((r) => r.right > edge + 0.5)) past += 1;
        if (/[/:.]/.test(m[0])) continue; // a path or an address may break anywhere
        const tops = rects.map((r) => r.top);
        if (Math.max(...tops) - Math.min(...tops) > half) split.push(m[0]);
        else if (new Set(tops.map(Math.round)).size > 1) uneven.push(m[0] + "@" + tops.map(Math.round).join("/"));
      }
    }
    const style = getComputedStyle(box);
    return { breaks: [style.wordBreak, style.overflowWrap], split, uneven, past, wide: box.scrollWidth <= box.clientWidth + 1 };
  })()`);
  // Whether the page's font draws Hangul: two syllables drawn on a canvas in it differ. With no
  // font for them, a browser draws the same empty box for both, and where lines break says nothing.
  const hangul = () => tab.eval(`(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const g = canvas.getContext("2d");
    g.font = "40px " + getComputedStyle(document.body).fontFamily;
    const draw = (text) => { g.clearRect(0, 0, 64, 64); g.fillText(text, 8, 48); return g.getImageData(0, 0, 64, 64).data.join(""); };
    return draw("가") !== draw("힣");
  })()`);
  // The fonts the browser drew a node's text with (the first one the selector finds), for the
  // diagnostic.
  const fontsOf = async (selector) => {
    await tab.send("DOM.enable");
    await tab.send("CSS.enable");
    try {
      const { root } = await tab.send("DOM.getDocument", { depth: 0 });
      const { nodeId } = await tab.send("DOM.querySelector", { nodeId: root.nodeId, selector });
      const { fonts } = await tab.send("CSS.getPlatformFontsForNode", { nodeId });
      return fonts.map((f) => `${f.familyName}${f.postScriptName ? ` (${f.postScriptName})` : ""} ×${f.glyphCount}`).join(", ") || "none";
    } catch (err) {
      return `unknown: ${err.message}`;
    } finally {
      await tab.send("CSS.disable").catch(() => {});
      await tab.send("DOM.disable").catch(() => {});
    }
  };
  // The checks on one box: Korean kept whole by its style, and nothing past its edge, everywhere;
  // no word split over two lines where the browser draws Hangul with a font. A line for the log
  // when a word splits or stands uneven, or when no font draws Hangul: what the browser drew it with.
  const check = async (t, where, container, sample) => {
    const got = await read(container);
    assert.deepEqual(got.breaks, ["keep-all", "anywhere"], where);
    assert.deepEqual([got.past, got.wide], [0, true], `${where}: a text runs past the column`);
    const drawn = await hangul();
    if (!drawn || got.split.length || got.uneven.length) {
      t.diagnostic(`${where}: Hangul ${drawn ? "drawn with a font" : "drawn with no font (the same box for 가 and 힣)"}; `
        + `fonts for ${sample}: ${await fontsOf(sample)}; split: ${got.split.join(" ") || "none"}; uneven on a line: ${got.uneven.join(" ") || "none"}`);
    }
    if (drawn) assert.deepEqual(got.split, [], `${where}: words split over two lines`);
    else t.diagnostic(`${where}: no font draws Hangul here, so where its lines break is not checked`);
  };

  before(async () => {
    p = project(null, files());
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1440, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  for (const [width, height] of [[1280, 800], [1440, 900]]) {
    test(`at ${width}×${height}: in the screen's own block, words stay whole and long tokens break inside the column; the same on the overview`, async (t) => {
      await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await tab.goto(`${page}#S-01`);
      await tab.until(`document.querySelector(".fm-own") && [...document.querySelectorAll(".fm-badge")].every((b) => b.hidden || b.style.left)`);
      await tab.eval(`document.querySelector(".fm-more")?.click(), true`);
      assert.ok(await tab.eval(`document.querySelector(".fm-spec").getBoundingClientRect().width < 520`));
      await check(t, `${width}, the screen's own block`, ".fm-own", ".fm-own .fm-way");
      await tab.goto(`${page}#/`);
      await tab.until(`document.querySelector(".fm-overview")`);
      await check(t, `${width}, the overview`, ".fm-overview", ".fm-overview .fm-ov-table tbody tr:nth-child(2) .fm-ov-name");
    });
  }

  test("on the overview, long names wrap and leave what each screen does 12em or more, and neither the table nor the lists run past the page's column, down to a 900px window", async () => {
    for (const [width, height] of [[1440, 900], [1280, 800], [1024, 768], [900, 800]]) {
      await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await tab.goto(`${page}#/`);
      await tab.until(`document.querySelector(".fm-overview .fm-ov-table")`);
      const got = await tab.eval(`(() => {
        const ov = document.querySelector(".fm-overview");
        const style = getComputedStyle(ov);
        const right = ov.getBoundingClientRect().right - parseFloat(style.paddingRight);
        const inner = (el) => { const s = getComputedStyle(el); return el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); };
        const em = (el) => parseFloat(getComputedStyle(el).fontSize);
        const what = [...document.querySelectorAll(".fm-ov-table tbody td.fm-ov-what")].map((td) => inner(td) / em(td));
        const texts = [...document.querySelectorAll(".fm-ov-item > :last-child")].map((el) => el.getBoundingClientRect().width / em(el));
        // A line's ground reaches 8px past the column on hover, by design: what is on it doesn't.
        const past = [...ov.querySelectorAll(".fm-ov-table, .fm-ov-item *")].filter((el) => el.getBoundingClientRect().right > right + 0.5).length;
        return { what: Math.min(...what), texts: Math.min(...texts), past };
      })()`);
      assert.ok(got.what >= 12 - 0.01, `${width}: what each screen does gets ${got.what.toFixed(1)}em`);
      assert.ok(got.texts >= 12 - 0.01, `${width}: a planned change's or a question's text gets ${got.texts.toFixed(1)}em`);
      assert.equal(got.past, 0, `${width}: runs past the page's column`);
    }
  });
});
