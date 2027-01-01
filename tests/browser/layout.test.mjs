// How the spec page stands the spec to the device, read from its DOM in a browser at several window
// widths: beside it when there is room, a desktop's wireframe shown smaller to leave the spec its
// room, or under it on a narrow page or for a desktop that can't fit; beside it, the menus, the
// toolbar and the device stay where they are as the spec scrolls in its pane (panes.test.mjs has
// more on the panes), the spec's title first on the line at the window's top and the current screen
// last, at its right end; the toolbar above the device, Spec | App then the states on one row, and +
// at its right end; and the badge of a large region at its top-left corner. One browser for the
// whole file.

import assert from "node:assert/strict";
import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { REPO, SKILL, copyTree, httpServer, project, removeDir, staticFiles, tempDir } from "../helpers.mjs";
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

// A spec of five units, one per row: [id, name, device, states, parts]. A screen with parts has as
// many tall numbered blocks and rows in its table, the first of a phone's with an outcome; one with `source` and `url` has the app's
// address, which App opens.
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
      items: Object.fromEntries(numbers.map((n) => [n, {
        name: `Part ${n}`, kind: "area", rules: [RULE, RULE],
        ...(id === "S-03" && n === 1 ? { outcomes: [{ id: "opened", type: "success", when: "When it is pressed", text: "It opens" }] } : {}),
      }])),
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

// On a page of its own: a desktop's screen in two columns, in the narrow one a card with a numbered
// button on its right, then a line with a numbered link in it, and a button as wide as the screen;
// then a list in each column, the left one's first row with a numbered button at its right end, and
// the right one's top a little under that button's middle.
const COLUMNS = `fermata.screen("S-06", ${q({
  name: "Accounts", purpose: "A case for the tests.", device: "desktop", version: 1, updated: "2027-01-01",
  html: [
    '<div style="display: grid; grid-template-columns: 400px 1fr; gap: 24px">',
    '<section class="wf-empty" data-n="1" style="height: 186px"><div class="wf-bar"><h2 class="wf-title">AI accounts</h2><button type="button" class="wf-button" data-n="2">Add</button></div></section>',
    '<section class="wf-empty">Usage</section>',
    "</div>",
    '<div class="wf-bar" data-n="3" style="padding: 16px"><span>Two accounts</span><a class="wf-link" data-n="4">All</a></div>',
    '<button type="button" class="wf-button" data-n="5" style="width: 100%">Open a folder</button>',
    '<div style="display: grid; grid-template-columns: 400px 1fr; gap: 16px; margin-top: 32px">',
    '<ul class="wf-list" data-n="6"><li class="wf-row"><span class="wf-text">Claude</span><button type="button" class="wf-button" data-n="7">Connect</button></li><li class="wf-row">Codex</li></ul>',
    '<div><button type="button" class="wf-button" style="width: 100%; margin-bottom: 8px">Open</button><ul class="wf-list" data-n="8"><li class="wf-row"><span class="wf-text"><span>Recent folder</span><span class="wf-meta">~/work/recent</span></span></li><li class="wf-row">Another folder</li></ul></div>',
    "</div>",
  ].join(""),
  items: Object.fromEntries(["Accounts", "Add", "Count", "All", "Open", "Services", "Connect", "Folders"].map((name, i) => [i + 1, { name, kind: "area" }])),
})});\n`;

describe("the spec beside or under the device", { skip: SKIP, timeout: 120000 }, () => {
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
  const layout = () => tab.eval(`["beside", "under"].filter((name) => document.querySelector(".fm-page").classList.contains("is-" + name))`);
  const click = (selector) => tab.eval(`document.querySelector(${q(selector)}).click(), true`);

  before(async () => {
    p = project(null, files);
    p.write("fermata/screens/S-06.js", COLUMNS);
    p.write("fermata/columns.html", page([]).replace(/^.*<script src="(?!runtime).*\n/gm, "").replace("</body>", '  <script src="screens/S-06.js"></script>\n</body>'));
    // The app that App shows: a page at any address.
    app = await httpServer((req, res) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><title>App</title><p>The app</p>");
    });
    p.write("fermata/live.html", page([`  <meta name="fermata-app" content="${app.url}">`]));
    for (const lang of ["ko", "zh"]) p.write(`fermata/live-${lang}.html`, p.read("fermata/live.html").replace('lang="en"', `lang="${lang}"`));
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

  test("a desktop's spec stands beside its device in a wide window, clear of it, 760px wide at most", async () => {
    await open(1920, url("index.html", "#S-01"));
    assert.deepEqual(await layout(), ["beside"]);
    const device = await tab.eval(box(".fm-device"));
    const spec = await tab.eval(box(".fm-spec"));
    assert.equal(device.width, 1024);
    assert.ok(spec.left >= device.right + 40, `spec at ${spec.left}, device to ${device.right}`);
    assert.ok(spec.width >= 440 && spec.width <= 760, `spec ${spec.width} wide`);
    assert.ok(spec.right <= 1920 - 32, `spec to ${spec.right}`);
    assert.deepEqual(await tab.eval(`[getComputedStyle(document.querySelector(".fm-spec")).position, document.querySelectorAll(".fm-side, .fm-fold").length, document.querySelector(".fm-zoom").hidden]`), ["static", 0, true]);
  });

  test("in a laptop's window a desktop's wireframe is shown smaller beside the spec, which keeps 440px or more, clear of it, with a button to expand it", async () => {
    for (const [width, height] of [[1280, 800], [1440, 900]]) {
      await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await tab.goto(url("index.html", "#S-01"));
      await settled();
      assert.deepEqual(await layout(), ["beside"], `${width} wide`);
      const device = await tab.eval(box(".fm-device"));
      const spec = await tab.eval(box(".fm-spec"));
      const zoom = await tab.eval(`parseFloat(document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom"))`);
      assert.ok(zoom >= 0.6 && zoom < 1, `at ${zoom}`);
      assert.equal(device.left, 32, "the device keeps to the left");
      assert.ok(Math.abs(device.width - (1021 * zoom + 3)) <= 1, `the device ${device.width} wide at ${zoom}`);
      assert.ok(spec.left >= device.right + 40, `spec at ${spec.left}, device to ${device.right}`);
      assert.ok(spec.width >= Math.max(440, width * 0.34) - 0.5, `spec ${spec.width} wide in ${width}`);
      assert.deepEqual(await tab.eval(`[document.querySelector(".fm-zoom").hidden, document.querySelector(".fm-zoom").textContent, document.querySelector(".fm-zoom").getAttribute("aria-pressed")]`), [false, "Expand", "false"]);
      // The wireframe is laid out at its own width, only shown smaller.
      assert.equal(await tab.eval(`document.querySelector(".fm-screen").offsetWidth`), 1021);
    }
  });

  test("a desktop's wireframe that can't fit beside the spec at 60% of its size or more is at its own size above the spec, with no button", async () => {
    await open(1000, url("index.html", "#S-01"));
    assert.deepEqual(await layout(), ["under"]);
    const stage = await tab.eval(box(".fm-stage"));
    const spec = await tab.eval(box(".fm-spec"));
    assert.ok(spec.top >= stage.bottom, `spec at ${spec.top}, the device's pane to ${stage.bottom}`);
    assert.deepEqual([spec.left, spec.width], [12, 1000 - 24], "as wide as the window lets it, the device being wider");
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom"), document.querySelector(".fm-zoom").hidden]`), ["1", true]);
  });

  test("on a narrow page the spec is under the device", async () => {
    await open(600, url("index.html", "#S-01"));
    assert.deepEqual(await layout(), ["under"]);
    const stage = await tab.eval(box(".fm-stage"));
    const spec = await tab.eval(box(".fm-spec"));
    assert.ok(spec.top >= stage.bottom, `spec at ${spec.top}, the device's pane to ${stage.bottom}`);
    assert.deepEqual(await tab.eval(`[getComputedStyle(document.querySelector(".fm-spec")).position, document.querySelectorAll(".fm-side, .fm-fold").length]`), ["static", 0]);
  });

  test("a phone's spec is beside it while it gets 360px or more, as in the homepage's frame, and under it in a small window or on a narrow page", async () => {
    for (const [width, want] of [[1280, "beside"], [908, "beside"], [800, "under"], [600, "under"]]) {
      await open(width, url("index.html", "#S-03"));
      assert.deepEqual(await layout(), [want], `${width} wide`);
      assert.equal((await tab.eval(box(".fm-device"))).width, 375);
      if (want === "beside") assert.ok((await tab.eval(box(".fm-spec"))).width >= 360, `${width} wide`);
    }
  });

  test("under the device, the spec is as wide as it, their sides in line, or, where the window is narrower, as wide as that lets it, 12px clear of each side; in a low window too", async () => {
    // [width, height, screen, whether the spec is as wide as the device]
    for (const [width, height, hash, same] of [
      [1440, 900, "#S-01", true], [1000, 900, "#S-01", false], [600, 900, "#S-01", false],
      [800, 900, "#S-03", true], [600, 900, "#S-03", true], [390, 900, "#S-03", false], [375, 900, "#S-03", false], [360, 900, "#S-03", false],
      [800, 460, "#S-03", true], [600, 460, "#S-03", true],
    ]) {
      const what = `${width}×${height}, ${hash}`;
      await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      await tab.goto(url("index.html", hash));
      await settled();
      // A desktop's in a wide window: at its own size, asked for.
      if ((await layout())[0] === "beside") {
        await tab.eval(`document.querySelector(".fm-zoom").click(), true`);
        await settled();
      }
      assert.deepEqual(await layout(), ["under"], what);
      const device = await tab.eval(box(".fm-device"));
      const spec = await tab.eval(box(".fm-spec"));
      const frame = hash === "#S-01" ? 1024 : 375;
      if (same) assert.deepEqual([spec.left, spec.right, spec.width], [device.left, device.right, frame], what);
      else assert.deepEqual([spec.left, spec.width], [12, width - 24], what);
    }
  });

  test("under a phone, an outcome's texts are under its tag, from where it starts, in a wider window too; beside it, in the column after the tags", async () => {
    for (const [width, under] of [[800, true], [600, true], [375, true], [1280, false]]) {
      await open(width, url("index.html", "#S-03"));
      const [tag, say] = await tab.eval(`[...document.querySelectorAll(".fm-oc .fm-tag, .fm-oc .fm-oc-say")].slice(0, 2).map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; })`);
      if (under) assert.ok(say.left === tag.left && say.top >= tag.bottom, `${width}: ${JSON.stringify([tag, say])}`);
      else assert.ok(say.left >= tag.right, `${width}: ${JSON.stringify([tag, say])}`);
    }
  });

  test("the book-club example in the homepage's frame, 908px wide: the phone and its spec side by side in the first view, clear of each other, the two scrolling and not the window", async () => {
    const root = tempDir();
    try {
      copyTree(join(REPO, "examples", "book-club-en"), root);
      for (const name of ["fermata.js", "fermata.css"]) copyFileSync(join(SKILL, "assets/runtime", name), join(root, "runtime", name));
      await tab.send("Emulation.setDeviceMetricsOverride", { width: 908, height: 900, deviceScaleFactor: 1, mobile: false });
      await tab.goto(pathToFileURL(join(root, "index.html")).href);
      await settled();
      assert.deepEqual(await layout(), ["beside"]);
      const got = await tab.eval(`(() => {
        const a = document.querySelector(".fm-stage").getBoundingClientRect();
        const b = document.querySelector(".fm-spec").getBoundingClientRect();
        return {
          spec: b.width, clear: a.right <= b.left, first: a.top < innerHeight && b.top < innerHeight,
          inner: [...document.querySelectorAll("body *")].filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1).map((el) => el.className),
          window: document.documentElement.scrollHeight - innerHeight,
        };
      })()`);
      assert.ok(got.spec >= 360, `the spec ${got.spec} wide`);
      assert.deepEqual([got.clear, got.first, got.inner, got.window], [true, true, ["fm-stage", "fm-spec"], 0]);
    } finally {
      removeDir(root);
    }
  });

  test("as the window changes its width, the spec moves with it", async () => {
    await open(1920, url("index.html", "#S-01"));
    for (const [width, want, zoom] of [[1280, "beside", "0.71"], [600, "under", "1"], [1920, "beside", "1"]]) {
      await tab.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
      await tab.until(`document.querySelector(".fm-page").classList.contains("is-${want}") && document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom") === "${zoom}"`);
      assert.deepEqual(await layout(), [want], `${width} wide`);
    }
  });

  test("a unit with no screen has its spec alone, 760px wide at most", async () => {
    await open(1280, url("index.html", "#S-05"));
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-page").className, document.querySelectorAll(".fm-side, .fm-fold, .fm-stage").length, getComputedStyle(document.querySelector(".fm-spec")).position]`),
      ["fm-page is-none", 0, "static"]);
    assert.equal((await tab.eval(box(".fm-spec"))).width, 760);
  });

  test("the toolbar holds Spec | App, a rule, then the states, on one row, and + at its right end; App shows the app's address there in place of the states and +", async () => {
    await open(1920, url("live.html", "#S-01"));
    const views = () => tab.eval(`[...document.querySelectorAll(".fm-view")].map((el) => el.textContent)`);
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
    assert.deepEqual(await views(), ["Spec", "App"]);
    // The button that shows the wireframe at its own size before +, hidden while it is.
    assert.deepEqual(spec.tools, ["fm-switch", "fm-states", "fm-open", "fm-zoom", "fm-add"]);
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

    // The same two in the spec's language.
    for (const [lang, want] of [["ko", ["설계서", "실제 앱"]], ["zh", ["设计稿", "实际应用"]]]) {
      await open(1920, url(`live-${lang}.html`, "#S-01"));
      assert.deepEqual(await views(), want);
    }

    // Opened as a file: the states, with no rule, and +; one state and no app: + alone.
    await open(1920, url("index.html", "#S-01"));
    assert.deepEqual(await tab.eval(`[[...document.querySelector(".fm-tools").children].map((el) => el.className), getComputedStyle(document.querySelector(".fm-states"), "::before").content]`), [["fm-states", "fm-zoom", "fm-add"], "none"]);
    await open(1920, url("index.html", "#S-04"));
    assert.deepEqual(await tab.eval(`[...document.querySelector(".fm-tools").children].map((el) => el.className)`), ["fm-add"]);
  });

  test("many states wrap onto more lines without widening the device", async () => {
    await open(1920, url("live.html", "#S-03"));
    const { tools, device, tops } = await tab.eval(`({
      tools: document.querySelector(".fm-tools").getBoundingClientRect().width,
      device: document.querySelector(".fm-device").getBoundingClientRect().width,
      tops: [...new Set([...document.querySelectorAll(".fm-state")].map((el) => Math.round(el.getBoundingClientRect().top)))],
    })`);
    assert.deepEqual([tools, device], [375, 375]);
    assert.ok(tops.length > 1, `${tops.length} line`);
  });

  // The page's box inside its padding, where the toolbar and the device stand.
  const inner = `(() => {
    const page = document.querySelector(".fm-page");
    const r = page.getBoundingClientRect();
    const s = getComputedStyle(page);
    return { top: r.top + parseFloat(s.paddingTop), bottom: r.bottom - parseFloat(s.paddingBottom), pageBottom: r.bottom };
  })()`;
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1, `${what}: ${a} and ${b}`);

  test("beside the device, the toolbar with the device and the spec start at the page's top; as the spec scrolls, the menus, the toolbar and the device stay where they are", async () => {
    for (const [width, hash] of [[1440, "#S-04"], [1280, "#S-01"]]) {
      await open(width, url("index.html", hash));
      assert.deepEqual(await layout(), ["beside"]);
      const area = await tab.eval(inner);
      const stage = await tab.eval(box(".fm-stage"));
      const spec = await tab.eval(box(".fm-spec"));
      near(stage.top, area.top, `${hash}: the toolbar's top and the page's`);
      near(spec.top, area.top, `${hash}: the spec's top and the page's`);
      if (await tab.eval(`document.querySelector(".fm-spec").scrollHeight < document.querySelector(".fm-spec").clientHeight + 300`)) continue;
      const tops = `[".fm-entries", ".fm-flows", ".fm-tools", ".fm-device"].map((s) => document.querySelector(s).getBoundingClientRect().top)`;
      const before = await tab.eval(tops);
      await tab.eval(`document.querySelector(".fm-spec").scrollTop = 300, true`);
      await tab.until(`document.querySelector(".fm-head").getBoundingClientRect().bottom < ${area.top}`);
      assert.deepEqual(await tab.eval(tops), before, hash);
    }
  });

  test("in a window lower than the device, the device starts at the page's top, its top in view, and all of it scrolls into view in its pane, the page as low as the window", async () => {
    for (const hash of ["#S-04", "#S-03"]) {
      await tab.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 640, deviceScaleFactor: 1, mobile: false });
      await tab.goto(url("index.html", hash));
      await settled();
      assert.deepEqual(await layout(), ["beside"]);
      const area = await tab.eval(inner);
      const stage = await tab.eval(box(".fm-stage"));
      near(stage.top, area.top, `${hash}: the toolbar's or the device's top and the page's`);
      assert.ok(stage.top < 640, `${hash}: from ${stage.top}`);
      assert.ok(area.pageBottom <= 640 && stage.bottom <= area.bottom + 0.5, `${hash}: the pane to ${stage.bottom}, page to ${area.pageBottom}`);
      const device = await tab.eval(box(".fm-device"));
      assert.ok(device.top < 640 && device.bottom > 640, `${hash}: device from ${device.top} to ${device.bottom}`);
      await tab.eval(`document.querySelector(".fm-stage").scrollTop = 1e5, true`);
      const end = (await tab.eval(box(".fm-device"))).bottom;
      assert.ok(end <= stage.bottom, `${hash}: scrolled to its end, device to ${end}, the pane to ${stage.bottom}`);
    }
  });

  test("beside a smaller wireframe, the row of a part serve.mjs --show --n names is scrolled into view, and its badge shows", async () => {
    await open(1280, `${server.url}/served.html#S-01`);
    await tab.until(`document.querySelector('.fm-table .fm-row[data-row="12"]')?.classList.contains("is-hot")`);
    assert.deepEqual(await layout(), ["beside"]);
    await tab.until(`(() => {
      const line = document.querySelector(".fm-entries").getBoundingClientRect().bottom;
      const row = document.querySelector('.fm-table .fm-row[data-row="12"] .fm-row-head').getBoundingClientRect();
      const badge = [...document.querySelectorAll(".fm-badges .fm-badge")].find((b) => b.textContent === "12").getBoundingClientRect();
      return document.querySelector(".fm-spec").scrollTop > 0 && row.top >= line && row.bottom <= innerHeight && badge.top >= line && badge.bottom <= innerHeight;
    })()`);
  });

  test("a large region has its badge at its top-left corner, in a narrow column too, and one with a numbered part in it, however low; the part has its own beside it, and a button as wide as the screen at its top right; of a list in each column both have theirs at that corner, a button at the left one's right end its own on its left, and none covers a text", async () => {
    for (const width of [1440, 1920]) {
      await open(width, url("columns.html", "#S-06"));
      // Each badge's middle from its part's top-left corner, and the part's size, in the wireframe's own pixels; and the texts it covers.
      const at = await tab.eval(`(() => {
        const texts = [];
        const range = document.createRange();
        const walker = document.createTreeWalker(document.querySelector(".fm-screen"), NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          range.selectNodeContents(walker.currentNode);
          for (const r of range.getClientRects()) texts.push({ r, text: walker.currentNode.textContent });
        }
        const zoom = parseFloat(document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom"));
        return Object.fromEntries([...document.querySelectorAll(".fm-badges .fm-badge")].map((badge) => {
          const b = badge.getBoundingClientRect();
          const r = document.querySelector('.fm-screen [data-n="' + badge.textContent + '"]').getBoundingClientRect();
          return [badge.textContent, { x: (b.left + b.width / 2 - r.left) / zoom, y: (b.top + b.height / 2 - r.top) / zoom, width: r.width / zoom, height: r.height / zoom,
            covers: texts.filter(({ r: t }) => Math.min(b.right, t.right) - Math.max(b.left, t.left) > 0.5 && Math.min(b.bottom, t.bottom) - Math.max(b.top, t.top) > 0.5).map(({ text }) => text) }];
        }));
      })()`);
      const is = (n, x, y, where) => assert.ok(Math.abs(at[n].x - x) <= 1 && Math.abs(at[n].y - y) <= 1, `${width} wide, badge ${n} ${where}: ${q(at[n])}`);
      assert.ok(at[1].width < 1021 * 0.45 && at[1].height > 72 && at[3].height < 72 && at[5].height < 72, q(at));
      is(1, 0, 0, "at the card's top-left corner");
      is(3, 0, 0, "at the line's");
      for (const n of [2, 4]) assert.ok((at[n].x > at[n].width || at[n].x < 0) && Math.abs(at[n].y - at[n].height / 2) <= 1, `${width} wide, badge ${n} beside its part: ${q(at[n])}`);
      is(5, at[5].width, 0, "at the button's top-right corner");
      is(6, 0, 0, "at the left list's top-left corner");
      is(8, 0, 0, "at the right list's");
      assert.ok(at[7].x < 0 && Math.abs(at[7].y - at[7].height / 2) <= 1, `${width} wide, badge 7 on its button's left: ${q(at[7])}`);
      for (const n of Object.keys(at)) assert.deepEqual(at[n].covers, [], `${width} wide, badge ${n} covers no text`);
      // In the page in the numbers' order, whichever was placed first.
      assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-badges .fm-badge")].map((b) => b.textContent)`), ["1", "2", "3", "4", "5", "6", "7", "8"]);
    }
  });

  test("on the line at the window's top: the spec's title first, a link to the overview; once the screen's head has scrolled out of view, the screen's id and name at its right end", async () => {
    await open(1440, url("index.html", "#S-01"));
    const line = () => tab.eval(`(() => {
      const bar = document.querySelector(".fm-entries");
      const here = bar.querySelector(".fm-here");
      return {
        first: [bar.firstElementChild.localName, bar.firstElementChild.textContent, bar.firstElementChild.getAttribute("href")],
        here: [getComputedStyle(here).visibility, here.textContent, here.getAttribute("aria-hidden")],
        right: Math.round(bar.getBoundingClientRect().right - parseFloat(getComputedStyle(bar).paddingRight) - here.getBoundingClientRect().right),
        height: bar.getBoundingClientRect().height,
      };
    })()`);
    const top = await line();
    assert.deepEqual([top.first, top.here[0], top.right], [["a", "Layout screen spec", "#/"], "hidden", 0]);
    await tab.eval(`(() => {
      const spec = document.querySelector(".fm-spec");
      spec.scrollTop = document.querySelector(".fm-head").getBoundingClientRect().bottom - spec.getBoundingClientRect().top + 1;
      return true;
    })()`);
    await tab.until(`getComputedStyle(document.querySelector(".fm-here")).visibility === "visible"`);
    assert.deepEqual((await line()).here, ["visible", "S-01Desk", "true"]);
    // The line's rule runs on under it: its ground draws the rule again.
    assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-entries > .fm-here")).boxShadow`), await tab.eval(`getComputedStyle(document.querySelector(".fm-entries")).boxShadow`));
    assert.equal((await line()).height, top.height, "as tall as before");
    await tab.eval(`document.querySelector(".fm-spec").scrollTop = 0, true`);
    await tab.until(`getComputedStyle(document.querySelector(".fm-here")).visibility === "hidden"`);
    // Printed: neither.
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-doc, .fm-flow-link, .fm-here, .fm-zoom")].map((el) => getComputedStyle(el).display)`), ["none", "none", "none", "none"]);
      // Nor the line itself; the entry pages under it are.
      assert.deepEqual(await tab.eval(`[".fm-entries", ".fm-entry"].map((s) => document.querySelector(s).getClientRects().length)`), [0, 1]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });
});
