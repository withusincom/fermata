// How the spec page stands the spec to the device, read from its DOM in a browser at several window
// widths: beside it when there is room, in a panel over its right side that folds away and stays
// folded from screen to screen and on reopening, or under it on a narrow page; beside it or with
// the panel, down to the window's bottom with the device in the middle of the page's height; and
// the toolbar above the device, Spec | Live then the states on one row, and + at its right end. One browser for the whole
// file.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { httpServer, project, staticFiles } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
// Where something is in the window, or null.
const box = (selector) => `(() => {
  const el = document.querySelector(${q(selector)});
  if (!el || !el.getClientRects().length) return null;
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
})()`;
const middle = (r) => r.top + r.height / 2;
const INK = "rgb(27, 27, 27)"; // --fm-ink in fermata.css

// A spec of five units, one per row: [id, name, device, states, parts]. A screen with parts has as
// many tall numbered blocks and rows in its table; one with `source` and `url` has the app's
// address, which Live opens.
const RULE = "A rule long enough to take a line or two in the table, so the table runs past the window.";
const UNITS = [
  ["S-01", "Desk", "desktop", { ok: "Shown", loading: "Loading", failed: "Failed" }, 12],
  ["S-02", "Desk two", "desktop", null, 1],
  ["S-03", "Phone", "phone", Object.fromEntries(["Shown", "Loading the list", "Failed to load", "Nothing yet", "Signed out", "Too many to show", "Offline for now", "Kept for later"].map((label, i) => [`s${i}`, label])), 2],
  ["S-04", "Phone alone", "phone", { only: "Only" }, 1],
  ["S-05", "Nightly cleanup", "none", null, 1],
];

function spec() {
  const files = {};
  for (const [id, name, device, states, parts] of UNITS) {
    const numbers = Array.from({ length: parts }, (_, i) => i + 1);
    const def = {
      name, purpose: "A case for the tests.", device, version: 1, updated: "2026-12-09",
      ...(states ? { states } : {}),
      ...(device === "none" || id === "S-04" ? {} : { source: "app.js", url: `/${id}` }),
      ...(device === "none" ? {} : { html: numbers.map((n) => `<div class="wf-area" data-n="${n}">Part ${n}</div>`).join("") }),
      items: Object.fromEntries(numbers.map((n) => [n, { name: `Part ${n}`, kind: "area", rules: [RULE, RULE] }])),
    };
    files[`fermata/screens/${id}.js`] = `fermata.screen(${q(id)}, ${JSON.stringify(def, null, 2)});\n`;
  }
  files["fermata/flows.js"] = `fermata.flows(${q([{ name: "Cases", features: [{ name: "All", status: "flow", screens: UNITS.map((u) => u[0]) }] }])});\n`;
  const page = (meta) => [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    ...meta,
    "  <title>Layout screen spec</title>",
    '  <link rel="stylesheet" href="runtime/fermata.css">',
    "</head>",
    "<body>",
    '  <script src="runtime/fermata.js"></script>',
    '  <script src="flows.js"></script>',
    ...UNITS.map((u) => `  <script src="screens/${u[0]}.js"></script>`),
    "</body>",
    "</html>",
    "",
  ].join("\n");
  files["fermata/index.html"] = page([]);
  files["fermata/served.html"] = page(['  <meta name="fermata-events" content="/__events">']);
  return { files, page };
}

describe("the spec beside, over or under the device", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let app;
  let server;
  const { files, page } = spec();
  const url = (file, hash) => `${pathToFileURL(p.path(`fermata/${file}`)).href}${hash}`;
  // The page at a screen, in a window of the given width, once its badges are placed.
  const open = async (width, address) => {
    await tab.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await tab.goto(address);
    await settled();
  };
  const settled = () => tab.until(`(() => {
    const badges = [...document.querySelectorAll(".fm-badge")];
    return document.querySelector(".fm-spec") && (!document.querySelector(".fm-device") || (badges.length > 0 && badges.every((b) => b.hidden || b.style.left)));
  })()`);
  const layout = () => tab.eval(`["beside", "over", "under"].filter((name) => document.querySelector(".fm-page").classList.contains("is-" + name))`);
  const click = (selector) => tab.eval(`document.querySelector(${q(selector)}).click(), true`);
  // The folded panel's tab and the device, in one read: [tab, device]. The tab starts level with
  // the device, below the toolbar if there is one.
  const tabAndDevice = `[${box(".fm-fold")}, ${box(".fm-device")}]`;
  const level = ([fold, device], where) => assert.ok(Math.abs(fold.top - device.top) <= 1, `${where}: tab at ${fold.top}, device at ${device.top}`);

  before(async () => {
    p = project(null, files);
    // The app Live shows: a page at any address.
    app = await httpServer((req, res) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><title>App</title><p>The app</p>");
    });
    p.write("fermata/live.html", page([`  <meta name="fermata-app" content="${app.url}">`]));
    // The spec served, with an event that points at S-01's part 12, as serve.mjs --show --n does.
    const serveFiles = staticFiles(p.path("fermata"));
    server = await httpServer((req, res) => {
      if (req.url !== "/__events") return serveFiles(req, res);
      res.writeHead(200, { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" });
      res.write(`id: 1\ndata: ${q({ screen: "S-01", n: "12" })}\n\n`);
    });
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    await app?.close();
    await server?.close();
    p?.remove();
  });

  test("a desktop's spec stands beside its device in a wide window, clear of it", async () => {
    await open(1600, url("index.html", "#S-01"));
    assert.deepEqual(await layout(), ["beside"]);
    const device = await tab.eval(box(".fm-device"));
    const spec = await tab.eval(box(".fm-spec"));
    assert.equal(device.width, 1024);
    assert.ok(spec.left >= device.right + 40, `spec at ${spec.left}, device to ${device.right}`);
    assert.ok(spec.width >= 360, `spec ${spec.width} wide`);
    assert.ok(spec.right <= 1600 - 32, `spec to ${spec.right}`);
    assert.deepEqual(await tab.eval(`[getComputedStyle(document.querySelector(".fm-spec")).position, document.querySelector(".fm-fold").getClientRects().length]`), ["static", 0]);
  });

  test("in a laptop's window it is a panel at the window's right, over the device's right side, under the navigation", async () => {
    await open(1280, url("index.html", "#S-01"));
    await tab.eval("localStorage.clear(), true"); // nothing folded yet
    await open(1280, url("index.html", "#S-01"));
    assert.deepEqual(await layout(), ["over"]);
    const device = await tab.eval(box(".fm-device"));
    const side = await tab.eval(box(".fm-side"));
    const nav = await tab.eval(box(".fm-flows"));
    assert.equal(device.left, 32, "the device keeps to the left");
    assert.equal(device.width, 1024, "and keeps its width");
    assert.equal(side.right, 1280);
    assert.ok(side.left > device.left + 500 && side.left < device.right, `panel from ${side.left}, device ${device.left} to ${device.right}`);
    assert.ok(side.top >= nav.bottom - 0.5 && side.top <= device.top, `panel at ${side.top}, navigation to ${nav.bottom}, device at ${device.top}`);
    assert.equal(side.bottom, 900);
    // The spec scrolls in the panel; the panel stays in the window as the page scrolls.
    assert.ok(await tab.eval(`document.querySelector(".fm-spec").scrollHeight > document.querySelector(".fm-spec").clientHeight`));
    await tab.eval("scrollTo(0, 400), true");
    await tab.until(`document.querySelector(".fm-side").getBoundingClientRect().top === 0`);
    // The button that folds it sits on its left edge.
    const fold = await tab.eval(box(".fm-fold"));
    assert.ok(Math.abs(fold.left + fold.width / 2 - side.left) <= 1, `button at ${fold.left}, panel at ${side.left}`);
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-fold").getAttribute("aria-label"), document.querySelector(".fm-fold").getAttribute("aria-expanded"), document.querySelector(".fm-fold").textContent]`), ["Spec panel", "true", ""]);
    // Its border in ink, and its color, which the chevron takes; its corners rounded as the folded tab's.
    assert.deepEqual(await tab.eval(`(() => { const s = getComputedStyle(document.querySelector(".fm-fold")); return [s.borderTopColor, s.color, s.borderTopLeftRadius]; })()`), [INK, INK, "8px"]);
  });

  test("the panel folds away to its button at the window's edge, and stays folded on another screen and on reopening", async () => {
    await open(1280, url("index.html", "#S-01"));
    await click(".fm-fold");
    const folded = async () => {
      const shown = await tab.eval(`[
        document.querySelector(".fm-page").classList.contains("is-folded"),
        document.querySelector(".fm-fold").getAttribute("aria-expanded"),
        getComputedStyle(document.querySelector(".fm-spec")).visibility,
      ]`);
      const side = await tab.eval(`document.querySelector(".fm-side").getBoundingClientRect().left`);
      const fold = await tab.eval(box(".fm-fold"));
      return { shown, gone: side >= 1280, button: fold && fold.right <= 1280 && fold.left >= 1280 - 60 };
    };
    const isFolded = { shown: [true, "false", "hidden"], gone: true, button: true };
    assert.deepEqual(await folded(), isFolded);
    // The button is a tab in ink, long as a bookmark, on the window's edge.
    const fold = await tab.eval(box(".fm-fold"));
    assert.deepEqual([fold.right, fold.width, fold.height], [1280, 28, 96], `button ${fold.left}–${fold.right}, ${fold.width} × ${fold.height}`);
    assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-fold")).backgroundColor`), INK);
    level(await tab.eval(tabAndDevice), "under the toolbar");
    // The toolbar has the device's width again.
    assert.equal((await tab.eval(box(".fm-tools"))).width, 1024);

    await tab.eval(`location.hash = "#S-02", true`);
    await tab.until(`document.querySelector(".fm-id")?.textContent === "S-02"`);
    assert.deepEqual(await layout(), ["over"]);
    assert.deepEqual(await folded(), isFolded, "on another screen");
    assert.deepEqual(await tab.eval(`[...document.querySelector(".fm-tools").children].map((el) => el.className)`), ["fm-add"], "S-02's toolbar: + alone");
    level(await tab.eval(tabAndDevice), "under a toolbar of + alone");
    await open(1280, url("index.html", "#S-02"));
    assert.deepEqual(await folded(), isFolded, "on reopening");

    await click(".fm-fold");
    const unfolded = { shown: [false, "true", "visible"], gone: false, button: false };
    assert.deepEqual(await folded(), unfolded);
    await open(1280, url("index.html", "#S-02"));
    assert.deepEqual(await folded(), unfolded, "open on reopening");
  });

  test("the tab starts level with the device as soon as the panel folds, though the toolbar then takes fewer lines", async () => {
    // A phone with eight states in a small window: the toolbar, narrower beside the open panel,
    // takes more lines than when it is folded, four to three. The states are 100px wide on this
    // page, from its first layout on, so that how many lines they take doesn't hang on the font.
    p.write("fermata/fixed.html", page(["  <style>.fm-state { width: 100px; }</style>"]));
    await open(700, url("fixed.html", "#S-03"));
    await tab.eval("localStorage.clear(), true"); // nothing folded yet
    await open(700, url("fixed.html", "#S-03"));
    assert.deepEqual(await layout(), ["over"]);
    const unfolded = (await tab.eval(box(".fm-tools"))).height;
    // The click and the read in one go: no scroll or resize between them to place the panel again.
    const [rects, tools] = await tab.eval(`(() => {
      document.querySelector(".fm-fold").click();
      return [${tabAndDevice}, ${box(".fm-tools")}];
    })()`);
    assert.ok(tools.height < unfolded, `toolbar ${unfolded} high unfolded, ${tools.height} folded`);
    level(rects, "as it folds");
    await click(".fm-fold"); // unfolded again, for the tests after
  });

  test("on a narrow page the spec is under the device", async () => {
    await open(600, url("index.html", "#S-01"));
    assert.deepEqual(await layout(), ["under"]);
    const device = await tab.eval(box(".fm-device"));
    const spec = await tab.eval(box(".fm-spec"));
    assert.ok(spec.top >= device.bottom, `spec at ${spec.top}, device to ${device.bottom}`);
    assert.deepEqual(await tab.eval(`[getComputedStyle(document.querySelector(".fm-spec")).position, document.querySelector(".fm-fold").getClientRects().length]`), ["static", 0]);
  });

  test("a phone's spec is beside it in a laptop's window, a panel in a small one, and under it on a narrow page", async () => {
    for (const [width, want] of [[1280, "beside"], [800, "over"], [600, "under"]]) {
      await open(width, url("index.html", "#S-03"));
      assert.deepEqual(await layout(), [want], `${width} wide`);
      assert.equal((await tab.eval(box(".fm-device"))).width, 375);
    }
  });

  test("as the window changes its width, the spec moves with it", async () => {
    await open(1600, url("index.html", "#S-01"));
    for (const [width, want] of [[1280, "over"], [600, "under"], [1600, "beside"]]) {
      await tab.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await tab.until(`document.querySelector(".fm-page").classList.contains("is-${want}")`);
      assert.deepEqual(await layout(), [want], `${width} wide`);
    }
  });

  test("a unit with no screen has its spec alone, with no panel", async () => {
    await open(1280, url("index.html", "#S-05"));
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-page").className, document.querySelectorAll(".fm-side, .fm-fold").length, getComputedStyle(document.querySelector(".fm-spec")).position]`),
      ["fm-page is-none", 0, "static"]);
  });

  test("the toolbar holds Spec | Live, a rule, then the states, on one row, and + at its right end; Live shows the app's address there in place of the states and +", async () => {
    await open(1600, url("live.html", "#S-01"));
    const row = () => tab.eval(`(() => {
      const r = (el) => { const b = el.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, height: b.height }; };
      const shown = (el) => el.getClientRects().length > 0;
      return {
        tools: [...document.querySelector(".fm-tools").children].map((el) => el.className),
        width: document.querySelector(".fm-tools").getBoundingClientRect().width,
        rule: getComputedStyle(document.querySelector(".fm-states"), "::before").width,
        view: r(document.querySelector(".fm-switch")),
        states: [...document.querySelectorAll(".fm-state")].filter(shown).map(r),
        open: shown(document.querySelector(".fm-open")) ? r(document.querySelector(".fm-open")) : null,
        add: shown(document.querySelector(".fm-add")) ? r(document.querySelector(".fm-add")) : null,
        right: document.querySelector(".fm-tools").getBoundingClientRect().right,
      };
    })()`);
    const spec = await row();
    assert.deepEqual(spec.tools, ["fm-switch", "fm-states", "fm-open", "fm-add"]);
    assert.equal(spec.width, 1024, "as wide as the device");
    assert.ok(spec.add && spec.add.right === spec.right && Math.abs(middle(spec.add) - middle(spec.view)) <= 1, "+ at the row's right end, on its line");
    assert.equal(spec.rule, "1px");
    assert.equal(spec.states.length, 3);
    assert.equal(spec.open, null);
    for (const state of spec.states) {
      assert.ok(Math.abs(middle(state) - middle(spec.view)) <= 1, "on the switch's line");
      assert.ok(state.left > spec.view.right);
    }

    await click('.fm-view[data-view="live"]');
    await tab.until(`document.querySelector(".fm-stage").classList.contains("is-live")`);
    const live = await row();
    assert.deepEqual(live.states, []);
    assert.equal(live.add, null, "no + over the app");
    assert.ok(live.open && Math.abs(middle(live.open) - middle(live.view)) <= 1 && live.open.left > live.view.right, "↗ on the switch's line, after it");
    assert.equal(await tab.eval(`document.querySelector(".fm-live").src`), `${app.url}/S-01`);
    await click('.fm-view[data-view="spec"]');
    assert.equal((await row()).states.length, 3);

    // Opened as a file: the states, with no rule, and +; one state and no app: + alone.
    await open(1600, url("index.html", "#S-01"));
    assert.deepEqual(await tab.eval(`[[...document.querySelector(".fm-tools").children].map((el) => el.className), getComputedStyle(document.querySelector(".fm-states"), "::before").content]`), [["fm-states", "fm-add"], "none"]);
    await open(1600, url("index.html", "#S-04"));
    assert.deepEqual(await tab.eval(`[...document.querySelector(".fm-tools").children].map((el) => el.className)`), ["fm-add"]);
  });

  test("many states wrap onto more lines without widening the device", async () => {
    await open(1600, url("live.html", "#S-03"));
    const { tools, device, tops } = await tab.eval(`({
      tools: document.querySelector(".fm-tools").getBoundingClientRect().width,
      device: document.querySelector(".fm-device").getBoundingClientRect().width,
      tops: [...new Set([...document.querySelectorAll(".fm-state")].map((el) => Math.round(el.getBoundingClientRect().top)))],
    })`);
    assert.deepEqual([tools, device], [375, 375]);
    assert.ok(tops.length > 1, `${tops.length} line`);
  });

  // The page in a window of the given size, on a copy of the spec whose screens are short enough
  // to stand in the middle of what the navigation leaves of a laptop's window.
  const openShort = async (width, height, hash) => {
    p.write("fermata/short.html", page(["  <style>html .fm-screen, html .fm-device.is-desktop .fm-screen { min-height: 360px; }</style>"]));
    await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await tab.goto(url("short.html", hash));
    await settled();
  };
  // The page's box inside its padding, where the toolbar and the device stand.
  const inner = `(() => {
    const page = document.querySelector(".fm-page");
    const r = page.getBoundingClientRect();
    const s = getComputedStyle(page);
    return { top: r.top + parseFloat(s.paddingTop), bottom: r.bottom - parseFloat(s.paddingBottom), pageBottom: r.bottom };
  })()`;
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1, `${what}: ${a} and ${b}`);

  test("beside the device, the page reaches the window's bottom; the device stands in the middle of its height, and the spec takes all of it, its text in the middle while short", async () => {
    await openShort(1440, 900, "#S-04");
    assert.deepEqual(await layout(), ["beside"]);
    const area = await tab.eval(inner);
    const stage = await tab.eval(box(".fm-stage"));
    const spec = await tab.eval(box(".fm-spec"));
    near(area.pageBottom, 900, "the page's bottom and the window's");
    near(middle(stage), (area.top + area.bottom) / 2, "the device's middle and the page's");
    near(spec.top, area.top, "the spec's top");
    near(spec.bottom, area.bottom, "the spec's bottom");
    // Its text, shorter than the spec, as far from its top as from its bottom.
    const [first, last] = await tab.eval(`[${box(".fm-spec > :first-child")}, ${box(".fm-spec > :last-child")}]`);
    assert.ok(first.top > spec.top + 10, `text from ${first.top}, spec from ${spec.top}`);
    near(first.top - spec.top, spec.bottom - last.bottom, "the space above the text and below it");
  });

  test("with the panel, the toolbar and the device stand in the middle of the page's height, the panel's button level with the toolbar's top", async () => {
    await openShort(1280, 900, "#S-02");
    await tab.eval("localStorage.clear(), true"); // nothing folded
    await openShort(1280, 900, "#S-02");
    assert.deepEqual(await layout(), ["over"]);
    const area = await tab.eval(inner);
    const stage = await tab.eval(box(".fm-stage"));
    near(area.pageBottom, 900, "the page's bottom and the window's");
    near(middle(stage), (area.top + area.bottom) / 2, "the toolbar and the device's middle and the page's");
    near((await tab.eval(box(".fm-fold"))).top, stage.top - 1, "the button's top and the toolbar's");
  });

  test("in a window lower than the device, the device starts at the page's top, whole, and the page scrolls", async () => {
    for (const hash of ["#S-04", "#S-03"]) {
      await tab.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 640, deviceScaleFactor: 1, mobile: false });
      await tab.goto(url("index.html", hash));
      await settled();
      assert.deepEqual(await layout(), ["beside"]);
      const area = await tab.eval(inner);
      const stage = await tab.eval(box(".fm-stage"));
      near(stage.top, area.top, `${hash}: the toolbar's or the device's top and the page's`);
      assert.ok(area.pageBottom > 640 && stage.bottom <= area.bottom + 0.5, `${hash}: device to ${stage.bottom}, page to ${area.pageBottom}`);
    }
  });

  test("in the panel, the row of a part serve.mjs --show --n names is scrolled into view", async () => {
    await open(1280, `${server.url}/served.html#S-01`);
    await tab.until(`document.querySelector('.fm-table .fm-row[data-row="12"]')?.classList.contains("is-hot")`);
    assert.deepEqual(await layout(), ["over"]);
    const spec = await tab.eval(box(".fm-spec"));
    const row = await tab.eval(box('.fm-table .fm-row[data-row="12"]'));
    assert.ok(await tab.eval(`document.querySelector(".fm-spec").scrollTop > 0`));
    assert.ok(row.top >= spec.top && row.bottom <= spec.bottom, `row ${row.top}–${row.bottom} in ${spec.top}–${spec.bottom}`);
  });
});
