// The spec page's panes, read from its DOM in a browser (../fixtures/desk, and a unit with no
// screen): in a window 480px high or more the page is as tall as the window, its menus always whole
// at the top, and the spec and the device each scroll in a pane of their own, the device going along
// as the spec is read. Under the device the spec is an island at the window's bottom, clear of its
// sides and never over the wireframe, all of which scrolls into view above it; its grip, with no
// words on it, folds it to its first line, and a badge pressed, or serve.mjs --show, unfolds it.
// Where the spec was read outlasts another state, a window of another width, a fold, a reload and
// Back, and the keys that scroll a page scroll it. In a lower window, on the overview, in look mode
// and printed, all is as tall as what it holds, with no grip, nor is one in the export. One browser
// for the whole file.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { SKILL, httpServer, project, staticFiles } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const MENUS = [".fm-entries", ".fm-flows"];
// A unit with no screen, S-16, longer than the window, in a feature of its own.
const NIGHTLY = {
  name: "Nightly", purpose: "Closes the day.", device: "none", version: 1, updated: "2026-12-16",
  items: Object.fromEntries(Array.from({ length: 14 }, (_, i) => [i + 1, { name: `Step ${i + 1}`, desc: "Does a step", rules: ["Every day at 00:00", "Once a day at most"] }])),
};

describe("the spec page's panes", { skip: SKIP, timeout: 300000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  let server;
  const pages = new Set(); // the open pages' event streams, for show()

  // The page at a screen in a window of the given size, once its badges are placed, the user
  // asking for less motion, so every scroll is done at once.
  const open = async (width, height, hash, file = page) => {
    await size(width, height);
    await tab.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await tab.goto(`${file}${hash}`);
    await placed();
  };
  const size = (width, height) => tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
  const placed = () => tab.until(`(() => {
    const badges = [...document.querySelectorAll(".fm-badges .fm-badge")];
    return document.querySelector(".fm-spec") && (!document.querySelector(".fm-device") || (badges.length > 0 && badges.every((b) => b.hidden || b.style.left)));
  })()`);
  // Once the page has drawn what a scroll or a press changed.
  const frames = () => tab.eval(`new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))))`);
  // Where something is in the window, or null.
  const box = (selector) => tab.eval(`(() => {
    const el = document.querySelector(${q(selector)});
    if (!el || !el.getClientRects().length) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  })()`);
  const boxes = (...selectors) => Promise.all(selectors.map(box));
  // A pane scrolled to `top` (1e5: its end), the stage sideways to its end too.
  const scroll = async (selector, top) => {
    await tab.eval(`(() => { const el = document.querySelector(${q(selector)}); el.scrollTop = ${top}; if (${top} === 1e5) el.scrollLeft = 1e5; return true; })()`);
    await frames();
  };
  const press = async (selector) => { await tab.eval(`document.querySelector(${q(selector)}).click(), true`); await frames(); };
  // Badge n pressed with the mouse, in the middle of where it shows.
  const pressBadge = async (n) => {
    const at = await badge(n);
    assert.ok(at.shows, `badge ${n} is out of view: ${q(at)}`);
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
    await frames();
  };
  // Badge n: whether it shows whole in the device's pane, under its toolbar, nothing over its middle.
  const badge = (n) => tab.eval(`(() => {
    const el = [...document.querySelectorAll(".fm-badges .fm-badge")].find((b) => b.textContent === ${q(String(n))});
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const at = (selector) => document.querySelector(selector).getBoundingClientRect();
    return { x, y, shows: r.top >= at(".fm-stage-head").bottom - 0.5 && r.bottom <= at(".fm-stage").bottom + 0.5 && document.elementFromPoint(x, y) === el };
  })()`);
  // Row n: whether its first line shows in the spec's pane, under the grip and over the talk box.
  const rowShows = (n) => tab.eval(`(() => {
    const at = (selector) => document.querySelector(selector).getBoundingClientRect();
    const r = at('.fm-row[data-row="${n}"] .fm-row-head');
    const spec = at(".fm-spec");
    const ask = document.querySelector(".fm-ask") ? at(".fm-ask").top : innerHeight;
    return r.top >= Math.max(spec.top, at(".fm-island-grip").bottom) - 0.5 && r.bottom <= Math.min(spec.bottom, ask) + 0.5;
  })()`);
  // The number of the part at the top of what shows of the spec, "own" for the screen's own block.
  const reading = () => tab.eval(`(() => {
    const top = Math.max((document.querySelector(".fm-page.is-none") || document.querySelector(".fm-spec")).getBoundingClientRect().top, document.querySelector(".fm-island-grip")?.getBoundingClientRect().bottom || 0);
    return [...document.querySelectorAll(".fm-own, .fm-table > .fm-row")].find((el) => el.getBoundingClientRect().bottom > top + 1).getAttribute("data-row") || "own";
  })()`);
  // The numbers of the parts that show on the wireframe, in the table's order.
  const parts = () => tab.eval(`[...document.querySelectorAll(".fm-table > .fm-row")].map((row) => row.getAttribute("data-row")).filter((n) => [...document.querySelectorAll(".fm-badges .fm-badge")].some((b) => b.textContent === n && !b.hidden))`);
  const layout = () => tab.eval(`["beside", "under", "none"].find((name) => document.querySelector(".fm-page").classList.contains("is-" + name))`);
  const top = (selector) => tab.eval(`document.querySelector(${q(selector)}).scrollTop`);
  // The page is as tall as the window, which doesn't scroll, and the menus are whole at its top.
  const bounded = async (what) => {
    const got = await tab.eval(`(() => {
      const menus = ${q(MENUS)}.map((s) => document.querySelector(s).getBoundingClientRect());
      const page = document.querySelector(".fm-page").getBoundingClientRect();
      const root = document.documentElement;
      return {
        window: [scrollX, scrollY, root.scrollHeight - innerHeight, Math.max(0, root.scrollWidth - innerWidth)],
        menus: [Math.round(menus[0].top), menus[1].top - menus[0].bottom < 1 && menus[1].height > 40, menus[1].bottom <= page.top + 0.5],
        page: page.height > 100 && page.bottom <= innerHeight + 0.5,
      };
    })()`);
    assert.deepEqual(got, { window: [0, 0, 0, 0], menus: [0, true, true], page: true }, what);
  };
  // serve.mjs --show: each open page is told of a screen and a part.
  const show = (screen, n) => { for (const res of pages) res.write(`data: ${q({ screen, n })}\n\n`); };

  before(async () => {
    p = project("desk", { "fermata/screens/S-16.js": `fermata.screen("S-16", ${q(NIGHTLY)});\n` });
    p.edit("fermata/index.html", '<script src="screens/S-15.js"></script>', '<script src="screens/S-15.js"></script>\n  <script src="screens/S-16.js"></script>');
    p.edit("fermata/flows.js", 'screens: ["S-12", "S-13"] },', 'screens: ["S-12", "S-13"] },\n      { name: "Night", goal: "Close the day", status: "flow", screens: ["S-16"] },');
    p.write("fermata/served.html", p.read("fermata/index.html").replace("<title>", '<meta name="fermata-events" content="/__events">\n  <title>'));
    page = pathToFileURL(p.path("fermata/index.html")).href;
    const serveFiles = staticFiles(p.path("fermata"));
    server = await httpServer((req, res) => {
      if (req.url !== "/__events") return serveFiles(req, res);
      res.writeHead(200, { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" });
      res.write(": hello\n\n");
      pages.add(res);
      res.on("close", () => pages.delete(res));
    });
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 800 });
  });
  after(async () => {
    await browser?.close();
    await server?.close();
    p?.remove();
  });

  // ---------- beside the device ----------

  for (const [width, height] of [[1280, 800], [1440, 900], [1280, 640], [1280, 480]]) {
    test(`at ${width}×${height}, the spec scrolled to its end: the menus whole at the top, the page in the window, the screen's id and name on the line at the top, and the device gone along to the last part`, async () => {
      for (const hash of ["#S-15", "#S-04"]) {
        await open(width, height, hash);
        assert.equal(await layout(), "beside");
        await bounded(`${hash} opened`);
        const menus = await boxes(...MENUS);
        assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-here")).visibility`), "hidden");
        assert.ok(await tab.eval(`document.querySelector(".fm-stage").scrollHeight > document.querySelector(".fm-stage").clientHeight`), `${hash}: the device is taller than its pane`);
        const last = (await parts()).at(-1);
        assert.equal((await badge(last)).shows, false, `${hash}: badge ${last} starts out of view`);
        await scroll(".fm-spec", 1e5);
        await bounded(`${hash} at its end`);
        assert.deepEqual(await boxes(...MENUS), menus, "the menus didn't move");
        await tab.until(`getComputedStyle(document.querySelector(".fm-here")).visibility === "visible"`);
        assert.ok((await tab.eval(`document.querySelector(".fm-here").textContent`)).startsWith(hash.slice(1)));
        const [spec, row] = await boxes(".fm-spec", ".fm-table > .fm-row:last-child");
        assert.ok(row.bottom <= spec.bottom, `${hash}: the last row to ${row.bottom}, the spec to ${spec.bottom}`);
        assert.ok((await badge(last)).shows, `${hash}: badge ${last} in view`);
        // The device's end too, scrolled on.
        await scroll(".fm-stage", 1e5);
        const [stage, device] = await boxes(".fm-stage", ".fm-device");
        assert.ok(device.bottom <= stage.bottom, `${hash}: the device to ${device.bottom}, its pane to ${stage.bottom}`);
      }
    });
  }

  test("as the spec is read down and back up, the badge of the part read stays in view", async () => {
    await open(1280, 640, "#S-15");
    const numbers = await parts();
    let read = 0;
    for (const n of [...numbers, ...numbers.toReversed()]) {
      // Its row's top just over a third of the way down the pane, unless the spec ends before that.
      const there = await tab.eval(`(() => {
        const spec = document.querySelector(".fm-spec");
        const row = document.querySelector('.fm-row[data-row="${n}"]');
        const at = () => row.getBoundingClientRect().top - spec.getBoundingClientRect().top - spec.clientHeight * 0.32;
        spec.scrollTop += at();
        return Math.abs(at()) < 1;
      })()`);
      if (!there) continue;
      await frames();
      assert.ok((await badge(n)).shows, `part ${n} is read, its badge out of view`);
      read += 1;
    }
    assert.ok(read >= 8, `${read} parts read`);
  });

  test("the wheel scrolls the pane it is over, and no other: over the device, the spec stays where it is, and at the device's end too", async () => {
    await open(1280, 640, "#S-15");
    await scroll(".fm-spec", 200);
    const [stage, spec] = await boxes(".fm-stage", ".fm-spec");
    const wheel = (r) => tab.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: r.left + r.width / 2, y: r.top + r.height / 2, deltaX: 0, deltaY: 120 });
    await wheel(stage);
    await tab.until(`document.querySelector(".fm-stage").scrollTop > 60`);
    assert.equal(await top(".fm-spec"), 200);
    await scroll(".fm-stage", 1e5);
    const end = await top(".fm-stage");
    await wheel(stage);
    await tab.eval(`new Promise((done) => setTimeout(done, 300))`);
    assert.ok(Math.abs(await top(".fm-stage") - end) <= 1);
    assert.equal(await top(".fm-spec"), 200);
    await wheel(spec);
    await tab.until(`document.querySelector(".fm-spec").scrollTop > 260`);
    await bounded("after the wheel");
  });

  test("the toolbar stays over the device as it scrolls, on a ground nothing shows through; a scrollbar's room takes nothing from the device, nor makes it scroll sideways", async () => {
    await open(1280, 640, "#S-15");
    const before = await box(".fm-tools");
    const device = await box(".fm-device");
    await scroll(".fm-stage", 200);
    assert.deepEqual(await box(".fm-tools"), before);
    const [stage, head] = await boxes(".fm-stage", ".fm-stage-head");
    assert.ok(Math.abs(head.top - stage.top) <= 0.5 && head.left <= device.left && head.right >= device.right, `the toolbar's ground ${q(head)}`);
    assert.match(await tab.eval(`getComputedStyle(document.querySelector(".fm-stage-head")).backgroundColor`), /^rgb\(/);
    // On the toolbar's ground, in a gap between its buttons: nothing of the device over it.
    assert.equal(await tab.eval(`document.elementFromPoint(${(head.left + head.right) / 2}, ${head.bottom - 3}).closest(".fm-stage-head") !== null`), true);
    // Room for a scrollbar, as one that takes room has: 11px on macOS, 10px on Linux and Windows.
    for (const [width, height, hash] of [[1280, 640, "#S-15"], [1920, 900, "#S-04"]]) {
      await open(width, height, hash);
      const was = await tab.eval(`[document.querySelector(".fm-device").getBoundingClientRect().width, document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom")]`);
      await tab.eval(`document.head.append(Object.assign(document.createElement("style"), { textContent: ".fm-page .fm-stage { scrollbar-gutter: stable; scrollbar-width: auto; }" })), dispatchEvent(new Event("resize")), true`);
      await frames();
      const got = await tab.eval(`(() => { const s = document.querySelector(".fm-stage"); return { room: s.offsetWidth - s.clientWidth, past: s.scrollWidth - s.clientWidth }; })()`);
      assert.ok(got.room > 0 && got.past <= 0, `${width}: ${q(got)}`);
      assert.deepEqual(await tab.eval(`[document.querySelector(".fm-device").getBoundingClientRect().width, document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom")]`), was);
      if (width === 1920) assert.equal(was[1], "1", "at its own size in export.mjs's window");
    }
  });

  test("the cards before and after a screen stand on one row, so the menus are as tall on every screen of a feature", async () => {
    await open(1280, 800, "#S-04");
    assert.ok(await tab.eval(`document.querySelector(".fm-col").children.length >= 2`), "two screens lead to S-04");
    const tall = (await box(".fm-flows")).height;
    for (const hash of ["#S-02", "#S-03", "#S-11"]) {
      await open(1280, 800, hash);
      assert.equal((await box(".fm-flows")).height, tall, hash);
    }
    // In a narrow window too, where the row scrolls sideways, the current screen's card in view.
    await open(390, 844, "#S-04");
    const [path, now] = await boxes(".fm-path", ".fm-now");
    assert.ok(await tab.eval(`document.querySelector(".fm-path").scrollWidth > document.querySelector(".fm-path").clientWidth`));
    assert.ok(now.left >= path.left && now.right <= path.right && path.height < 60, `${q(now)} in ${q(path)}`);
  });

  // ---------- under the device: the island ----------

  // The spec's island: its corners, its shadow and its ground, clear of the window's sides and
  // bottom, as wide as the device or as the window lets it, and at most 360px tall; and nothing of the device's pane under it, which
  // shows all of the device above it, scrolled to its end.
  const islandHolds = async (what) => {
    await bounded(what);
    const look = await tab.eval(`(() => { const s = getComputedStyle(document.querySelector(".fm-spec")); return [s.borderRadius, s.borderTopWidth, s.boxShadow !== "none", s.backgroundColor, s.position]; })()`);
    assert.deepEqual(look, ["16px", "1px", true, "rgb(255, 255, 255)", "static"], what);
    const [width, height] = await tab.eval("[innerWidth, innerHeight]");
    const [spec, stage] = await boxes(".fm-spec", ".fm-stage");
    assert.ok(spec.left >= 8 && spec.right <= width - 8 && spec.bottom <= height - 8, `${what}: the island ${q(spec)}`);
    const { width: wide } = await box(".fm-device");
    assert.ok(Math.abs(spec.left - (width - spec.right)) <= 1 && Math.abs(spec.width - Math.min(wide, width - 24)) <= 0.5 && spec.height <= Math.min(360, height * 0.38) + 1, `${what}: the island ${q(spec)}`);
    assert.ok(stage.bottom <= spec.top, `${what}: the device's pane to ${stage.bottom}, the island from ${spec.top}`);
    assert.ok(stage.height >= 120, `${what}: the device's pane ${stage.height} tall`);
    await scroll(".fm-stage", 1e5);
    const [device, after] = await boxes(".fm-device", ".fm-spec");
    assert.ok(device.bottom <= after.top && device.bottom <= stage.bottom && device.right <= width, `${what}: scrolled to its end, the device to ${q([device.right, device.bottom])}, the island from ${after.top}`);
    await tab.eval(`document.querySelector(".fm-stage").scrollTo(0, 0), true`);
    await frames();
  };

  for (const [width, height] of [[600, 900], [390, 844], [375, 667], [800, 900], [360, 480]]) {
    test(`at ${width}×${height}, the spec is an island at the window's bottom, over none of the device, all of which scrolls into view above it; its last row, and a badge's, come into view in it`, async () => {
      for (const hash of ["#S-04", "#S-15", "#S-01"]) {
        await open(width, height, hash);
        assert.equal(await layout(), "under");
        await islandHolds(`${width} wide, ${hash}`);
        const last = (await parts()).at(-1);
        await scroll(".fm-spec", 1e5);
        await bounded(`${hash} at its end`);
        const [spec, row] = await boxes(".fm-spec", ".fm-table > .fm-row:last-child");
        assert.ok(row.bottom <= spec.bottom, `${hash}: the last row to ${row.bottom}, the island to ${spec.bottom}`);
        assert.ok((await badge(last)).shows, `${hash}: the device gone along to part ${last}`);
        await scroll(".fm-spec", 0);
        // Each badge in turn, brought into view in its pane and pressed: its row in view in the
        // island, clear of the talk box, and the badge still in view.
        for (const n of (await parts()).filter((_, i) => i % 5 === 0)) {
          await tab.eval(`[...document.querySelectorAll(".fm-badges .fm-badge")].find((e) => e.textContent === ${q(n)}).scrollIntoView({ block: "center", inline: "center" }), true`);
          await frames();
          await pressBadge(n);
          assert.deepEqual([await rowShows(n), (await badge(n)).shows], [true, true], `${hash}: badge ${n} pressed`);
          const [ask, island] = await boxes(".fm-ask", ".fm-spec");
          assert.ok(ask.top >= island.top, `${hash}: the talk box from ${ask.top}, over the wireframe`);
          await press(".fm-ask-close");
        }
      }
    });
  }

  test("a desktop's wireframe at its own size, asked for in a wide window, has the spec in the island under it, the menus and the button where they were; and back", async () => {
    await open(1440, 900, "#S-04");
    const [menus, button] = [await boxes(...MENUS), await box(".fm-zoom")];
    await press(".fm-zoom");
    assert.equal(await layout(), "under");
    assert.equal((await box(".fm-device")).width, 1024);
    await islandHolds("at its own size");
    assert.deepEqual(await boxes(...MENUS), menus);
    assert.equal((await box(".fm-zoom")).top, button.top);
    await press(".fm-zoom");
    assert.equal(await layout(), "beside");
    assert.deepEqual([await boxes(...MENUS), await box(".fm-zoom")], [menus, button]);
  });

  test("the island's grip has no words, only a name for screen readers in the page's language; pressed, it folds the spec to its first line and gives the device its room, and back, where it was read", async () => {
    for (const [lang, name] of [["en", "Fold or unfold the spec"], ["ko", "설명 접고 펴기"], ["zh", "折叠或展开说明栏"]]) {
      p.write(`fermata/${lang}.html`, p.read("fermata/index.html").replace('<html lang="en">', `<html lang="${lang}">`));
      await open(600, 900, "#S-04", pathToFileURL(p.path(`fermata/${lang}.html`)).href);
      const grip = () => tab.eval(`(() => {
        const el = document.querySelector(".fm-island-grip");
        const pill = getComputedStyle(el, "::before");
        return { tag: el.localName, text: el.innerText + el.textContent + el.title, name: el.getAttribute("aria-label"), open: el.getAttribute("aria-expanded"), pill: [pill.width, pill.height, pill.content] };
      })()`);
      assert.deepEqual(await grip(), { tag: "button", text: "", name, open: "true", pill: ["36px", "4px", '""'] });
      const [at, spec] = await boxes(".fm-island-grip", ".fm-spec");
      assert.ok(at.height >= 24 && at.width >= 44 && Math.abs(at.top - spec.top) <= 1, `the grip ${q(at)}`);
    }
    await open(600, 900, "#S-04");
    await scroll(".fm-spec", 1500);
    const [read, was] = [await reading(), await boxes(".fm-spec", ".fm-stage")];
    assert.notEqual(read, "own");
    const grip = await box(".fm-island-grip");
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x: grip.left + grip.width / 2, y: grip.top + 12, button: "left", clickCount: 1 });
    await frames();
    const [folded, stage, id, name] = await boxes(".fm-spec", ".fm-stage", ".fm-head .fm-id", ".fm-head h1");
    assert.ok(folded.height >= 44 && folded.height <= 56, `folded, ${folded.height} tall`);
    assert.ok(id.top >= folded.top && Math.max(id.bottom, name.bottom) <= folded.bottom - 4, "its first line shows, clear of its edge");
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-island-grip").getAttribute("aria-expanded"), document.querySelector(".fm-table").getClientRects().length]`), ["false", 0]);
    assert.ok(stage.height > was[1].height + 200 && stage.bottom <= folded.top, `the device's pane ${stage.height} tall, ${was[1].height} before`);
    // From the keyboard, back: as tall as before, at the part it was read at, its columns as wide.
    const columns = await tab.eval(`document.querySelector(".fm-spec").style.getPropertyValue("--fm-dt")`);
    await tab.eval(`document.querySelector(".fm-island-grip").focus(), true`);
    for (const type of ["keyDown", "keyUp"]) await tab.send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, ...(type === "keyDown" ? { text: "\r" } : {}) });
    await frames();
    assert.deepEqual([await boxes(".fm-spec", ".fm-stage"), await reading()], [was, read]);
    assert.ok(parseFloat(columns) > 40);
    assert.equal(await tab.eval(`document.querySelector(".fm-spec").style.getPropertyValue("--fm-dt")`), columns);
    assert.equal(await tab.eval(`document.activeElement.className`), "fm-island-grip", "the focus stays on it");
  });

  test("folded, it stays folded from screen to screen; a badge pressed unfolds it, that part's row in view; with the talk box open it folds clear of it", async () => {
    await open(600, 900, "#S-04");
    await press(".fm-island-grip");
    await tab.eval(`location.hash = "#S-05", true`);
    await tab.until(`document.querySelector(".fm-id").textContent === "S-05"`);
    await placed();
    assert.ok((await box(".fm-spec")).height <= 56);
    await tab.eval(`location.hash = "#S-04", true`);
    await tab.until(`document.querySelector(".fm-id").textContent === "S-04"`);
    await placed();
    assert.ok((await box(".fm-spec")).height <= 56);
    await pressBadge(21);
    assert.deepEqual([await tab.eval(`document.querySelector(".fm-island-grip").getAttribute("aria-expanded")`), await rowShows(21), (await badge(21)).shows], ["true", true, true]);
    await islandHolds("unfolded by a badge");
    await press(".fm-island-grip");
    const [folded, ask, stage] = await boxes(".fm-spec", ".fm-ask", ".fm-stage");
    assert.ok(folded.height <= 56 && folded.bottom <= ask.top && stage.bottom <= folded.top, `folded ${q(folded)}, the talk box from ${ask.top}`);
    assert.ok((await badge(21)).shows);
  });

  test("folded, serve.mjs --show --n unfolds it, the part it names in view in both", async () => {
    await open(600, 900, "#S-04", `${server.url}/served.html`);
    await press(".fm-island-grip");
    assert.ok((await box(".fm-spec")).height <= 56);
    show("S-04", "24");
    await tab.until(`document.querySelector('.fm-row[data-row="24"]').classList.contains("is-hot")`);
    await frames();
    assert.deepEqual([await tab.eval(`document.querySelector(".fm-island-grip").getAttribute("aria-expanded")`), await rowShows(24), (await badge(24)).shows], ["true", true, true]);
  });

  // ---------- where the spec is read ----------

  test("where the spec is read stays: over another state, whose device shows from its top, over the window's width and back, and over a reload and Back; another screen starts at its top", async () => {
    const at = async () => [await layout(), await reading()];
    await open(1440, 900, "#S-04");
    await scroll(".fm-spec", 2200);
    const n = await reading();
    assert.notEqual(n, "own");
    await scroll(".fm-stage", 40);
    await press('.fm-state[aria-current="false"], .fm-state:not([aria-current])');
    await tab.until(`location.hash.startsWith("#S-04/")`);
    await placed();
    await frames();
    assert.deepEqual([await at(), await top(".fm-stage")], [["beside", n], 0]);

    await size(600, 900);
    await tab.until(`document.querySelector(".fm-page").classList.contains("is-under")`);
    await frames();
    assert.deepEqual(await at(), ["under", n]);
    await size(1440, 900);
    await tab.until(`document.querySelector(".fm-page").classList.contains("is-beside")`);
    await frames();
    assert.deepEqual(await at(), ["beside", n]);

    // Kept with the page in the browser's history once it stops scrolling.
    await tab.until(`history.state && history.state.read && history.state.read.n === ${q(n)}`);
    await tab.eval("window.old = true, location.reload(), true");
    await tab.until(`!window.old && document.readyState === "complete"`);
    await placed();
    await frames();
    assert.deepEqual(await at(), ["beside", n], "reloaded");

    await tab.eval(`location.hash = "#S-05", true`);
    await tab.until(`document.querySelector(".fm-id").textContent === "S-05"`);
    await placed();
    assert.deepEqual([await top(".fm-spec"), await top(".fm-stage")], [0, 0]);
    await tab.eval("history.back(), true");
    await tab.until(`document.querySelector(".fm-id").textContent === "S-04"`);
    await placed();
    await frames();
    assert.deepEqual(await at(), ["beside", n], "back");
  });

  test("with nothing in focus, or only the pane the last key scrolled, the keys that scroll a page scroll the spec; folded, the device", async () => {
    const key = async (name, code) => {
      for (const type of ["keyDown", "keyUp"]) await tab.send("Input.dispatchKeyEvent", { type, key: name, code: name === " " ? "Space" : name, windowsVirtualKeyCode: code, nativeVirtualKeyCode: code, ...(name === " " && type === "keyDown" ? { text: " " } : {}) });
    };
    // Once a key has scrolled a pane (el) there and that scroll is over, a few frames at one place:
    // the browser scrolls smoothly for a key, less motion asked for or not, and a key pressed
    // before it is done can be lost.
    const scrolled = async (selector, there) => {
      await tab.until(`((el) => ${there})(document.querySelector(${q(selector)}))`);
      await tab.eval(`new Promise((done) => {
        const el = document.querySelector(${q(selector)});
        let at = el.scrollTop;
        let still = 0;
        const tick = () => {
          still = el.scrollTop === at ? still + 1 : 0;
          at = el.scrollTop;
          if (still < 6) requestAnimationFrame(tick);
          else done(true);
        };
        requestAnimationFrame(tick);
      })`);
    };
    await open(1280, 800, "#S-04");
    assert.equal(await tab.eval("document.activeElement === document.body"), true);
    await key("PageDown", 34);
    await scrolled(".fm-spec", "el.scrollTop > 300");
    await key("End", 35);
    await scrolled(".fm-spec", "el.scrollTop >= el.scrollHeight - el.clientHeight - 1");
    await key("Home", 36);
    await scrolled(".fm-spec", "el.scrollTop === 0");
    assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-spec")).outlineStyle`), "none");
    await open(600, 900, "#S-15");
    await press(".fm-island-grip");
    await key(" ", 32);
    await scrolled(".fm-stage", "el.scrollTop > 100");
    assert.equal(await top(".fm-spec"), 0);
    // Unfolded, then folded again, with no reload: the focus stays on the pane last scrolled.
    await press(".fm-island-grip");
    await key("PageDown", 34);
    await scrolled(".fm-spec", "el.scrollTop > 100");
    await press(".fm-island-grip");
    await scroll(".fm-stage", 0);
    await key("PageDown", 34);
    await scrolled(".fm-stage", "el.scrollTop > 100");
    assert.equal(await top(".fm-spec"), 0);
  });

  // ---------- a unit with no screen, a low window, the overview, look mode, print and the export ----------

  test("a unit with no screen scrolls in the page, under the menus, a part's first line at its top, with no grip; its keys, reload and the line at the top as a screen's", async () => {
    await open(1280, 800, "#S-16");
    assert.deepEqual([await layout(), await box(".fm-island-grip")], ["none", null]);
    await bounded("opened");
    const menus = await boxes(...MENUS);
    await scroll(".fm-page", 700);
    await bounded("scrolled");
    assert.deepEqual(await boxes(...MENUS), menus);
    const [main, n] = [await box(".fm-page"), await reading()];
    assert.notEqual(n, "own");
    assert.ok(Math.abs((await box(`.fm-row[data-row="${n}"] .fm-row-head`)).top - main.top) <= 1, `the first line of ${n} at the page's top`);
    await tab.until(`getComputedStyle(document.querySelector(".fm-here")).visibility === "visible"`);
    await tab.until(`history.state && history.state.read && history.state.read.n === ${q(n)}`);
    await tab.eval("window.old = true, location.reload(), true");
    await tab.until(`!window.old && document.readyState === "complete"`);
    await placed();
    await frames();
    assert.equal(await reading(), n);
    await scroll(".fm-page", 1e5);
    const row = await box(`.fm-row[data-row="14"]`);
    assert.ok(row.bottom <= main.bottom, `the last row to ${row.bottom}, the page to ${main.bottom}`);
  });

  test("in a window lower than 480px the window scrolls the page, the device and the spec as tall as what they hold, beside or under each other, with no grip", async () => {
    for (const [width, want] of [[1280, "beside"], [600, "under"], [390, "under"]]) {
      await open(width, 479, "#S-04");
      assert.equal(await layout(), want);
      const got = await tab.eval(`(() => {
        const tall = (s) => { const el = document.querySelector(s); return [getComputedStyle(el).overflowY, el.scrollHeight <= el.clientHeight + 1]; };
        return { stage: tall(".fm-stage"), spec: tall(".fm-spec"), window: document.documentElement.scrollHeight > innerHeight + 500, grip: document.querySelector(".fm-island-grip").getClientRects().length, radius: getComputedStyle(document.querySelector(".fm-spec")).borderRadius };
      })()`);
      assert.deepEqual(got, { stage: ["visible", true], spec: ["visible", true], window: true, grip: 0, radius: "0px" }, `${width} wide`);
      const [stage, spec] = await boxes(".fm-stage", ".fm-spec");
      assert.ok(want === "beside" ? stage.right <= spec.left : stage.bottom <= spec.top, `${width}: ${q([stage, spec])}`);
      // A part's first line stays under the line at the window's top, which says the screen.
      await tab.eval(`scrollBy(0, document.querySelector('.fm-row[data-row="4"]').getBoundingClientRect().top + 60), true`);
      await tab.until(`getComputedStyle(document.querySelector(".fm-here")).visibility === "visible"`);
      const [line, head] = await boxes(".fm-entries", '.fm-row[data-row="4"] .fm-row-head');
      assert.ok(Math.abs(line.top) <= 0.5 && Math.abs(head.top - line.bottom) <= 0.5, `${width}: ${q([line, head])}`);
      // A badge pressed brings its row into view, over the talk box, as ever.
      await tab.eval(`(() => { const b = [...document.querySelectorAll(".fm-badges .fm-badge")].find((e) => e.textContent === "20"); b.scrollIntoView({ block: "center" }); b.click(); return true; })()`);
      await tab.until(`(() => {
        const r = document.querySelector('.fm-row[data-row="20"] .fm-row-head').getBoundingClientRect();
        return r.top >= document.querySelector(".fm-entries").getBoundingClientRect().bottom - 0.5 && r.bottom <= document.querySelector(".fm-ask").getBoundingClientRect().top + 0.5;
      })()`);
    }
    // Folded, then in a lower window: all of the spec again.
    await open(600, 900, "#S-04");
    await press(".fm-island-grip");
    await size(600, 479);
    await tab.until(`document.querySelector(".fm-spec").getBoundingClientRect().height > 1000`);
  });

  test("the overview and look mode are as tall as what they hold, the window scrolling them; printed too, a folded spec whole; the export has no grip, and is the same from a folded page", async () => {
    await open(1280, 800, "#S-04");
    await tab.eval(`location.hash = "#/", true`);
    await tab.until(`document.querySelector(".fm-overview")`);
    assert.deepEqual(await tab.eval(`[getComputedStyle(document.body).overflowY, document.documentElement.scrollHeight > innerHeight + 200, getComputedStyle(document.querySelector(".fm-overview")).overflowY]`), ["visible", true, "visible"]);
    await tab.eval("scrollTo(0, 400), true");
    assert.equal(await tab.eval("scrollY"), 400);

    await tab.goto(`${page}?look#S-15`);
    const tall = await tab.until(`Number(document.documentElement.getAttribute("data-fm-height"))`);
    assert.ok(tall > 900, `look mode's page is ${tall} tall`);
    assert.deepEqual(await tab.eval(`[document.querySelectorAll(".fm-island-grip").length, getComputedStyle(document.querySelector(".fm-stage")).overflowY, document.documentElement.scrollHeight >= ${tall}]`), [0, "visible", true]);

    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const exported = () => tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true });\n})()`);
    await open(600, 900, "#S-04");
    const whole = await exported();
    await press(".fm-island-grip");
    assert.deepEqual(await exported(), whole, "the same from a folded page");
    assert.ok(!/fm-island-grip|is-folded/.test(`${whole.device}${whole.head}${whole.table}`));
    assert.ok(/data-row="26"/.test(whole.table));

    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      const got = await tab.eval(`(() => {
        const style = (s) => getComputedStyle(document.querySelector(s));
        const rows = [...document.querySelectorAll(".fm-table > .fm-row")];
        return {
          overflow: ["body", ".fm-page", ".fm-stage", ".fm-spec"].map((s) => style(s).overflowY), grip: document.querySelector(".fm-island-grip").getClientRects().length,
          rows: rows.every((row) => row.getBoundingClientRect().height > 20), look: [style(".fm-spec").borderRadius, style(".fm-spec").boxShadow],
          tall: document.documentElement.scrollHeight >= rows.at(-1).getBoundingClientRect().bottom + scrollY - 1,
        };
      })()`);
      assert.deepEqual(got, { overflow: ["visible", "visible", "visible", "visible"], grip: 0, rows: true, look: ["0px", "none"], tall: true });
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });
});
