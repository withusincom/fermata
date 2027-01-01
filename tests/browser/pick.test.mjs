// A part picked on the spec page, read from its DOM in a browser: beside the device the spec
// scrolls in a pane of its own, and the toolbar and the device stay in view;
// pressing a badge or a number in the table picks its part, which shows a box in ink and rings,
// and brings its row, or the part, into view; the same number again, Esc or another screen lets it
// go, another state keeps it. A desktop's wireframe shown smaller has a button that expands it to
// its own size above the spec, and collapses it again. Presses are the mouse's, so what the badges'
// layer lets through counts. One browser for the whole file.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { httpServer, project, staticFiles } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const INK = "rgb(27, 27, 27)"; // --fm-ink in fermata.css
const RULE = "A rule long enough to take two or three lines in the table, so that the table runs well past the device.";
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

// Where something is in the window, or null.
const box = (selector) => `(() => {
  const el = [...document.querySelectorAll(${q(selector)})].find((e) => e.getClientRects().length > 0);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
})()`;
const badge = (n) => `.fm-badges .fm-badge[data-test="${n}"]`;
const row = (n) => `.fm-table .fm-row[data-row="${n}"]`;

// S-01: a desktop screen of fourteen short parts, whose table runs far past it; its Long state
// makes part 14 tall and hides part 4. S-02: a phone of six tall parts. S-03: another screen. No
// flows.js: the screens' tabs stay at the window's top.
function spec() {
  const items = (numbers, rules) => Object.fromEntries(numbers.map((n) => [n, { name: `Part ${n}`, kind: "display", rules }]));
  const screen = (id, def, setup = "") => `fermata.screen(${q(id)}, Object.assign(${JSON.stringify(def, null, 2)}, {${setup}}));\n`;
  const page = (meta) => [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    ...meta,
    "  <title>Pick screen spec</title>",
    '  <link rel="stylesheet" href="runtime/fermata.css">',
    "</head>",
    "<body>",
    '  <script src="runtime/fermata.js"></script>',
    ...["S-01", "S-02", "S-03"].map((id) => `  <script src="screens/${id}.js"></script>`),
    "</body>",
    "</html>",
    "",
  ].join("\n");
  return {
    "fermata/screens/S-01.js": screen("S-01", {
      name: "Desk", purpose: "A case for the tests.", device: "desktop", version: 1, updated: "2026-12-09",
      states: { short: "Short", long: "Long" },
      html: range(1, 14).map((n) => `<p class="wf-meta" data-n="${n}">Part ${n}</p>`).join(""),
      items: items(range(1, 14), [RULE, RULE, RULE, RULE, RULE, RULE]),
    }, `
  setup(screen) {
    if (screen.state !== "long") return;
    screen.el(14).style.height = "1400px";
    screen.el(4).hidden = true;
  },`),
    "fermata/screens/S-02.js": screen("S-02", {
      name: "Phone", purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-09",
      html: range(1, 6).map((n) => `<div class="wf-area" data-n="${n}">Part ${n}</div>`).join(""),
      items: items(range(1, 6), [RULE, RULE, RULE]),
    }),
    "fermata/screens/S-03.js": screen("S-03", {
      name: "Other", purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-09",
      html: '<h1 class="wf-title" data-n="1">Other</h1>',
      items: items([1], [RULE]),
    }),
    "fermata/index.html": page([]),
    "fermata/served.html": page(['  <meta name="fermata-events" content="/__events">']),
  };
}

describe("a part picked on the spec page", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let server;
  const url = (hash, file = "index.html") => `${pathToFileURL(p.path(`fermata/${file}`)).href}${hash}`;
  // The page at a screen, in a window of the given width, once its badges are placed; each badge
  // marked with its number, for the selectors above.
  const open = async (width, address) => {
    await tab.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: false });
    await tab.goto(address);
    await placed();
  };
  const placed = () => tab.until(`(() => {
    const badges = [...document.querySelectorAll(".fm-badge")];
    if (!document.querySelector(".fm-spec") || !badges.length || badges.some((b) => !b.hidden && !b.style.left)) return false;
    for (const b of badges) b.setAttribute("data-test", b.textContent);
    return true;
  })()`);
  const layout = () => tab.eval(`["beside", "under"].filter((name) => document.querySelector(".fm-page").classList.contains("is-" + name))`);
  // A press of the mouse in the middle of what the selector finds, as a person would make it.
  const press = async (selector) => {
    // Where it stays, for ten frames: a badge pressed before scrolls its row into the spec
    // smoothly, and a press measured before that starts, or while it goes on, lands where the
    // element was.
    await tab.eval(`new Promise((done) => {
      const el = [...document.querySelectorAll(${q(selector)})].find((e) => e.getClientRects().length > 0);
      let last = "";
      let still = 0;
      let tries = 0;
      const tick = () => {
        const r = el ? el.getBoundingClientRect() : null;
        const now = r ? [r.left, r.top, r.width, r.height].join() : "";
        still = now === last ? still + 1 : 0;
        last = now;
        if (still >= 10 || ++tries > 150) done(true);
        else requestAnimationFrame(tick);
      };
      tick();
    })`);
    const r = await tab.eval(box(selector));
    assert.ok(r, `nothing shows at ${selector}`);
    const at = { x: r.left + r.width / 2, y: r.top + r.height / 2, button: "left", clickCount: 1 };
    await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: at.x, y: at.y });
    await tab.send("Input.dispatchMouseEvent", { type: "mousePressed", ...at });
    await tab.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...at });
  };
  const escape = async () => {
    for (const type of ["keyDown", "keyUp"]) {
      await tab.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
    }
  };
  // What is picked: the rows and the badges showing with a ring, and the boxes drawn. The boxes
  // come as the badges are placed, after the next frame: it waits a while for what it expects.
  const PICKED = `({
    rows: [...document.querySelectorAll(".fm-table .fm-row.is-picked")].map((r) => r.getAttribute("data-row")),
    badges: [...document.querySelectorAll(".fm-badge.is-picked")].filter((b) => !b.hidden).map((b) => b.textContent),
    boxes: [...document.querySelectorAll(".fm-badges .fm-picks .fm-pick")].filter((b) => b.getClientRects().length > 0).length,
  })`;
  const picked = async (want, message) => {
    await tab.until(`JSON.stringify(${PICKED}) === ${q(JSON.stringify(want))}`, 3000).catch(() => { /* the assertion says how */ });
    assert.deepEqual(await tab.eval(PICKED), want, message);
  };
  const none = { rows: [], badges: [], boxes: 0 };
  // Whether row n's first line shows in the spec's pane, under its grip and over the talk box.
  const rowShows = (n) => `(() => {
    const r = document.querySelector(${q(`${row(n)} .fm-row-head`)}).getBoundingClientRect();
    const spec = document.querySelector(".fm-spec").getBoundingClientRect();
    const top = Math.max(spec.top, document.querySelector(".fm-island-grip").getBoundingClientRect().bottom);
    const ask = document.querySelector(".fm-ask");
    return r.top >= top - 0.5 && r.bottom <= Math.min(ask ? ask.getBoundingClientRect().top : innerHeight, spec.bottom) + 0.5;
  })()`;
  // Whether badge n shows whole in the device's pane, under its toolbar, and nothing covers its middle.
  const badgeShows = (n) => `(() => {
    const el = document.querySelector(${q(badge(n))});
    const r = el.getBoundingClientRect();
    return r.top >= document.querySelector(".fm-stage-head").getBoundingClientRect().bottom && r.bottom <= document.querySelector(".fm-stage").getBoundingClientRect().bottom
      && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === el;
  })()`;

  before(async () => {
    p = project(null, spec());
    // The spec served, with an event that points at S-01's part 13, as serve.mjs --show --n does.
    const serveFiles = staticFiles(p.path("fermata"));
    server = await httpServer((req, res) => {
      if (req.url !== "/__events") return serveFiles(req, res);
      res.writeHead(200, { "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-store" });
      res.write(`id: 1\ndata: ${q({ screen: "S-01", n: "13" })}\n\n`);
    });
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1600, height: 900 });
  });
  after(async () => {
    await browser?.close();
    await server?.close();
    p?.remove();
  });

  test("beside the device the spec scrolls in its pane, and the window doesn't; the toolbar and the device stay in view under the tabs; a taller state scrolls in its own, its top first", async () => {
    await open(1920, url("#S-01"));
    assert.deepEqual(await layout(), ["beside"]);
    const inner = () => tab.eval(`[...document.querySelectorAll("body *")].filter((el) => /auto|scroll/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 1).map((el) => el.className)`);
    assert.deepEqual(await inner(), ["fm-stage", "fm-spec"]);
    assert.ok(await tab.eval(`document.documentElement.scrollHeight <= innerHeight`), "the window has nothing to scroll");
    const tops = `[".fm-tabs", ".fm-tools", ".fm-device"].map((s) => document.querySelector(s).getBoundingClientRect().top)`;
    const before = await tab.eval(tops);
    await tab.eval(`document.querySelector(".fm-spec").scrollTop = 1200, true`);
    await tab.until(`document.querySelector(".fm-spec").getBoundingClientRect().top - document.querySelector(".fm-own").getBoundingClientRect().top > 1000`);
    assert.deepEqual(await tab.eval(tops), before);

    // Another state with a taller device: its top in view, under the toolbar.
    await press('.fm-state[data-state="long"]');
    await tab.until(`location.hash === "#S-01/long"`);
    await placed();
    const long = await tab.eval(box(".fm-device"));
    assert.ok(long.height > 1600, `${long.height} tall`);
    assert.deepEqual(await tab.eval(tops), before);
    assert.deepEqual(await inner(), ["fm-stage", "fm-spec"]);

    // Under the device the spec scrolls in its pane too, and the window doesn't.
    await open(600, url("#S-01"));
    assert.deepEqual(await layout(), ["under"]);
    assert.deepEqual([(await inner()).includes("fm-spec"), await tab.eval(`document.documentElement.scrollHeight <= innerHeight`)], [true, true]);
  });

  test("pressing a badge picks its part: a box in ink round it, rings on the badge and the row's number, and the row scrolled into view, the badge still in view", async () => {
    await open(1920, url("#S-01"));
    await picked(none);
    assert.equal(await tab.eval(rowShows(12)), false, "row 12 starts below the pane's bottom");
    await press(badge(12));
    await picked({ rows: ["12"], badges: ["12"], boxes: 1 });
    await tab.until(rowShows(12));
    assert.ok(await tab.eval(`document.querySelector(".fm-spec").scrollTop > 0`));
    await tab.until(badgeShows(12));

    // The box: 2px of ink, 7px out from the part all round.
    const part = await tab.eval(box('.fm-screen [data-n="12"]'));
    const pick = await tab.eval(box(".fm-pick"));
    for (const [side, want] of [["left", part.left - 9], ["top", part.top - 9], ["right", part.right + 9], ["bottom", part.bottom + 9]]) {
      assert.ok(Math.abs(pick[side] - want) <= 0.5, `${side}: ${pick[side]}, not ${want}`);
    }
    assert.deepEqual(await tab.eval(`[...["borderTopWidth", "borderTopStyle", "borderTopColor"].map((k) => getComputedStyle(document.querySelector(".fm-pick"))[k])]`), ["2px", "solid", INK]);
    for (const selector of [badge(12), `${row(12)} .fm-num`]) {
      assert.match(await tab.eval(`getComputedStyle(document.querySelector(${q(selector)})).boxShadow`), new RegExp(`${INK.replace(/[()]/g, "\\$&")} 0px 0px 0px 4px`), selector);
    }

    // Another badge moves the pick; the rest of the badges' layer lets a press through to the screen.
    await press(badge(2));
    await picked({ rows: ["2"], badges: ["2"], boxes: 1 });
    await tab.until(rowShows(2));
    // The box follows its part when the screen changes.
    await tab.eval(`document.querySelector('.fm-screen [data-n="2"]').style.height = "100px", true`);
    await tab.until(`Math.abs(document.querySelector(".fm-pick").getBoundingClientRect().height - document.querySelector('.fm-screen [data-n="2"]').getBoundingClientRect().height - 18) <= 0.5`);
    const through = await tab.eval(`(() => {
      const r = document.querySelector('.fm-screen [data-n="7"]').getBoundingClientRect();
      return document.elementFromPoint(r.left + 20, r.top + r.height / 2).getAttribute("data-n");
    })()`);
    assert.equal(through, "7");
  });

  test("on a device taller than its pane, a badge pressed brings its row into view, its badge still in view; a row's number pressed brings its part's badge into view, the row still in view", async () => {
    await open(1920, url("#S-01/long"));
    assert.ok(await tab.eval(`document.querySelector(".fm-stage").scrollHeight > 1600`));
    const before = await tab.eval(box(row(8)));
    assert.ok(before.top > 900, `row 8 at ${before.top}`);
    await press(badge(8));
    await picked({ rows: ["8"], badges: ["8"], boxes: 1 });
    await tab.until(rowShows(8));
    await tab.until(badgeShows(8));
    // Part 14, 1400px tall, under the others: its badge comes into view as its row is picked, the
    // device scrolled to its end, away from it, before.
    await escape();
    await tab.eval(`document.querySelector(".fm-spec").scrollBy(0, document.querySelector(${q(`${row(14)} .fm-num`)}).getBoundingClientRect().top - 450), true`);
    await new Promise((done) => setTimeout(done, 800)); // the stage, smoothly on its way to what is read
    await tab.eval(`document.querySelector(".fm-stage").scrollTop = 1e5, true`);
    await tab.until(`!${badgeShows(14)}`);
    await press(`${row(14)} .fm-num`);
    await picked({ rows: ["14"], badges: ["14"], boxes: 1 });
    await tab.until(`${badgeShows(14)} && ${rowShows(14)}`);
  });

  test("the same badge again, or Esc, lets it go; another state keeps it, and draws no box for a part it hides; another screen lets it go", async () => {
    await open(1920, url("#S-01"));
    await press(badge(3));
    await picked({ rows: ["3"], badges: ["3"], boxes: 1 });
    await press(badge(3));
    await picked(none);

    await press(badge(3));
    await escape();
    await picked(none);

    await press(badge(4));
    await press('.fm-state[data-state="long"]');
    await tab.until(`location.hash === "#S-01/long"`);
    await placed();
    await picked({ rows: ["4"], badges: [], boxes: 0 }, "part 4 is hidden in Long");
    await tab.eval(`document.querySelector('.fm-state[data-state="short"]').click(), true`);
    await tab.until(`location.hash === "#S-01"`);
    await placed();
    await picked({ rows: ["4"], badges: ["4"], boxes: 1 });

    await tab.eval(`location.hash = "#S-03", true`);
    await tab.until(`document.querySelector(".fm-id")?.textContent === "S-03"`);
    await placed();
    await picked(none);
    await tab.eval("history.back(), true");
    await tab.until(`document.querySelector(".fm-id")?.textContent === "S-01"`);
    await placed();
    await picked(none);
  });

  test("a number in the table picks its part, and brings the part into view", async () => {
    await open(1920, url("#S-01"));
    await press(`${row(2)} .fm-num`);
    await picked({ rows: ["2"], badges: ["2"], boxes: 1 });
    await press(`${row(2)} .fm-num`);
    await picked(none);

    // Under the device: the table is below it, and the part scrolled out of its pane.
    await open(600, url("#S-02"));
    assert.deepEqual(await layout(), ["under"]);
    await tab.eval(`document.querySelector(".fm-stage").scrollTop = 1e5, true`);
    const before = await tab.eval(box('.fm-screen [data-n="1"]'));
    const tools = await tab.eval(box(".fm-stage-head"));
    assert.ok(before.bottom < tools.bottom, `part 1 at ${before.top}–${before.bottom}, the toolbar to ${tools.bottom}`);
    await press(`${row(1)} .fm-num`);
    await picked({ rows: ["1"], badges: ["1"], boxes: 1 });
    await tab.until(`(() => {
      const r = document.querySelector('.fm-screen [data-n="1"]').getBoundingClientRect();
      return r.top >= document.querySelector(".fm-stage-head").getBoundingClientRect().bottom && r.bottom <= document.querySelector(".fm-stage").getBoundingClientRect().bottom;
    })()`);

    // And a badge there scrolls the spec to its row.
    await press(badge(1));
    await picked(none);
    assert.equal(await tab.eval(rowShows(5)), false);
    await tab.eval(`document.querySelector(${q(badge(5))}).scrollIntoView({ block: "center" }), true`);
    await press(badge(5));
    await picked({ rows: ["5"], badges: ["5"], boxes: 1 });
    await tab.until(rowShows(5));
  });

  test("a desktop's wireframe shown smaller beside the spec has a button, Expand; pressed, at its own size above the spec, and Collapse on the button, where it was; and back", async () => {
    await open(1440, url("#S-01"));
    const view = () => tab.eval(`(() => {
      const button = document.querySelector(".fm-zoom");
      const r = button.getBoundingClientRect();
      return {
        layout: ["beside", "under"].filter((name) => document.querySelector(".fm-page").classList.contains("is-" + name))[0],
        says: button.textContent, name: button.getAttribute("aria-label"), pressed: button.getAttribute("aria-pressed"), tip: button.title, top: Math.round(r.top),
        device: Math.round(document.querySelector(".fm-device").getBoundingClientRect().width),
      };
    })()`);
    // Where each badge is from its part's top left corner, in the wireframe's own pixels.
    const places = () => tab.eval(`(() => {
      const zoom = parseFloat(document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom")) || 1;
      return [1, 2, 3, 4, 5].map((n) => {
        const b = document.querySelector('.fm-badges .fm-badge[data-test="' + n + '"]').getBoundingClientRect();
        const p = document.querySelector('.fm-screen [data-n="' + n + '"]').getBoundingClientRect();
        return [(b.left + b.width / 2 - p.left) / zoom, (b.top + b.height / 2 - p.top) / zoom];
      });
    })()`);
    const fitted = await view();
    const smaller = await places();
    assert.deepEqual([fitted.layout, fitted.says, fitted.name, fitted.pressed, fitted.tip], ["beside", "Expand", "Show at actual size", "false", "Show at actual size"]);
    assert.ok(fitted.device < 1024, `the device ${fitted.device} wide`);
    await tab.eval(`document.querySelector(".fm-spec").scrollTop = 600, true`);
    const was = (await view()).top;
    await press(".fm-zoom");
    await tab.until(`document.querySelector(".fm-page").classList.contains("is-under")`);
    const full = await view();
    assert.deepEqual([full.layout, full.says, full.name, full.pressed, full.tip, full.device, full.top], ["under", "Collapse", "Fit beside the spec", "true", "Fit beside the spec", 1024, was]);
    await placed();
    // The badges where they were on the wireframe shown smaller, as far from their parts.
    (await places()).forEach(([x, y], i) => {
      assert.ok(Math.abs(x - smaller[i][0]) <= 1 && Math.abs(y - smaller[i][1]) <= 1, `badge ${i + 1}: ${smaller[i]} smaller, ${[x, y]} at its own size`);
    });
    // On another screen it stays at its own size, and back.
    await tab.eval(`location.hash = "#S-02", true`);
    await tab.until(`document.querySelector(".fm-id")?.textContent === "S-02"`);
    await tab.eval(`location.hash = "#S-01", true`);
    await tab.until(`document.querySelector(".fm-id")?.textContent === "S-01" && document.querySelector(".fm-zoom")`);
    assert.equal((await view()).layout, "under");
    await press(".fm-zoom");
    await tab.until(`document.querySelector(".fm-page").classList.contains("is-beside")`);
    assert.deepEqual(await view(), fitted);
  });

  test("a text in the table still changes in place and picks nothing; Esc that ends a change keeps the pick", async () => {
    await open(1920, url("#S-01"));
    const name = `${row(3)} .fm-item .fm-edit`;
    await press(name);
    assert.equal(await tab.eval(`document.activeElement === document.querySelector(${q(name)}) && document.activeElement.isContentEditable`), true);
    await picked(none);
    await escape();

    await press(badge(3));
    await press(name);
    await escape();
    assert.equal(await tab.eval(`document.activeElement === document.querySelector(${q(name)})`), false, "the change ended");
    await picked({ rows: ["3"], badges: ["3"], boxes: 1 });
    await escape();
    await picked(none);
  });

  test("beside the device, the row of a part serve.mjs --show --n names is scrolled into view, and its badge", async () => {
    await open(1600, `${server.url}/served.html#S-01`);
    await tab.until(`document.querySelector(${q(row(13))})?.classList.contains("is-hot")`);
    assert.deepEqual(await layout(), ["beside"]);
    await tab.until(rowShows(13));
    assert.ok(await tab.eval(`document.querySelector(".fm-spec").scrollTop > 0`));
    await tab.until(badgeShows(13));
    await picked(none, "a part the AI points at isn't picked");
  });

  test("look mode picks nothing", async () => {
    await tab.goto(`${url("#S-01")}`.replace("#", "?look#"));
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    await tab.eval(`[...document.querySelectorAll(".fm-badge")].forEach((b) => b.click()), true`);
    await new Promise((done) => setTimeout(done, 100));
    assert.equal(await tab.eval(`document.querySelectorAll(".is-picked, .fm-picks, .fm-pick").length`), 0);
  });
});
