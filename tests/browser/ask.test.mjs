// The talk box and adding a number on the spec page, read from its DOM in a browser: a part's
// number, or the screen's id, opens the box at the window's bottom, under the spec beside the
// device, clear of the part's row and badge; Send posts a memo at once
// (served) or copies it (opened as a file); serve.mjs --reply's answer comes by an event, and what
// was said stays after a reload and --done, and so does what was written and not sent. A memo the
// agent hasn't read says so after a while, and one it is done with unanswered has a check. With +
// on, the screen's setup hears nothing, the innermost element under the pointer is tinted and
// takes the next number, dashed, in a numbered part or round one too, the box's first line moving
// it to an element round it; words written for one and not sent stay with its element and its
// number, while being sent and through --done's reload too, and another element takes the next;
// a numbered element is picked, and the screen's frame asks for something there. None of it in look mode, print or the export. The box fits a low window, takes
// no more than a memo holds, keeps both texts when a send fails while more is written, keeps its
// talk where it is read, opens from the keyboard, waits with the dots for a memo another tab sent,
// and keeps an answer that comes before the server's word on a send. One browser and one serve.mjs
// for the whole file, the server started again once, at the same port, by the test of an answer
// given while it was stopped.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { SKILL, freePort, project, scriptAsync } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const NOTES = "fermata/.serve/notes.json";
const TALK = "fermata/.serve/talk.json";
const READ = "fermata/.serve/notes-read";
const WANT = "rgb(209, 61, 0)"; // --fm-want in fermata.css
const FILL = "rgb(244, 244, 244)"; // --fm-fill
const MUTED = "rgb(107, 107, 107)"; // --fm-muted on screen
const RULE = "rgb(27, 27, 27) 3px 0px 0px 0px inset"; // --fm-ink, down a block's left

// S-01: a title and a line with no number (the line in a bar, which only lays it out), a field, a
// button that toasts, in a bar, and a list setup fills, with a line setup adds under it, then an
// empty block; S-02: another screen; S-03, a unit with no screen.
function spec() {
  const screen = (id, def, setup = "") => `fermata.screen(${q(id)}, Object.assign(${JSON.stringify(def, null, 2)}, {${setup}}));\n`;
  return {
    "fermata/screens/S-01.js": screen("S-01", {
      name: "Plans", purpose: "Pick a plan.", device: "phone", version: 1, updated: "2026-12-10",
      states: { ok: "Plans", empty: "No plans" },
      html: [
        '<h1 class="wf-title">Plans</h1>',
        '<div class="wf-bar"><p class="wf-meta">Free for a month</p></div>',
        '<input class="wf-input" data-n="1" placeholder="Name">',
        '<div class="wf-bar"><button type="button" class="wf-button" data-n="2">Save</button></div>',
        '<ul class="wf-list" data-n="3"></ul>',
        '<div style="height: 160px"></div>',
      ].join("\n"),
      items: {
        1: { name: "Name", kind: "input", desc: "Names the plan", rules: "Up to 20 characters" },
        2: { name: "Save", kind: "button", desc: "Saves it", outcomes: [{ id: "saved", type: "success", when: "pressed", message: "Saved" }] },
        3: { name: "Plan list", kind: "list", desc: "Shows the plans", data: "The plans on offer", outcomes: [{ id: "none", type: "empty", when: "no plans", text: "Says there are none" }] },
      },
    }, `
  setup(screen) {
    window.setupHeard = window.setupHeard || [];
    screen.el(3).innerHTML = '<li class="wf-row"><span>Plan A</span></li><li class="wf-row"><span>Plan B</span></li>';
    screen.el(3).insertAdjacentHTML("afterend", '<p class="wf-meta">Updated just now</p>');
    screen.on(2, "click", () => { window.setupHeard.push("save"); screen.outcome("saved"); });
    screen.on(1, "input", () => window.setupHeard.push("type"));
  },`),
    "fermata/screens/S-02.js": screen("S-02", {
      name: "Plan", purpose: "One plan.", device: "phone", version: 1, updated: "2026-12-10",
      html: '<h1 class="wf-title" data-n="1">Plan A</h1>',
      items: { 1: { name: "Title", kind: "display", desc: "Names the plan" } },
    }),
    "fermata/screens/S-03.js": screen("S-03", {
      name: "Nightly", purpose: "Runs at night.", device: "none", version: 1, updated: "2026-12-10",
      items: { 1: { name: "When it runs", desc: "Starts the run", rules: "Every day at 00:00" } },
    }),
    "fermata/index.html": [
      "<!doctype html>",
      '<html lang="en">',
      "<head>",
      '  <meta charset="utf-8">',
      "  <title>Ask screen spec</title>",
      '  <link rel="stylesheet" href="runtime/fermata.css">',
      "</head>",
      "<body>",
      '  <script src="runtime/fermata.js"></script>',
      ...["S-01", "S-02", "S-03"].map((id) => `  <script src="screens/${id}.js"></script>`),
      "</body>",
      "</html>",
      "",
    ].join("\n"),
  };
}

// serve.mjs at a terminal, resolved once it prints its address. One that ends first fails with
// all it printed, its errors too (why it couldn't listen, say).
function startServe(cwd, port) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [`${SKILL}/scripts/serve.mjs`, "fermata", "--port", String(port)], { cwd, windowsHide: true });
    let out = "";
    let err = "";
    const stop = () => new Promise((ended) => {
      if (child.exitCode !== null || child.signalCode !== null) return ended();
      child.once("exit", () => ended());
      child.kill();
    });
    child.stderr.setEncoding("utf8").on("data", (text) => { err += text; });
    child.stdout.setEncoding("utf8").on("data", (text) => {
      out += text;
      const m = out.match(/^fermata serve: (http:\/\/\S+\/) serves/m);
      if (m) done({ address: m[1], stop });
    });
    // On close, not exit: by then its output has all been read.
    child.once("close", (code) => fail(new Error(`serve.mjs ended (${code}): ${out}${err}`)));
  });
}

describe("the talk box and adding a number", { skip: SKIP, timeout: 180000 }, () => {
  let p;
  let server;
  let browser;
  let tab;
  let served;
  let file;

  const serve = (...args) => scriptAsync("serve.mjs", args, { cwd: p.root });
  const open = async (url, width = 1280, height = 800) => {
    await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await tab.goto(url);
    await tab.until(`document.querySelector(".fm-spec") && (!document.querySelector(".fm-device") || [...document.querySelectorAll(".fm-badge")].some((b) => b.style.left))`);
  };
  // A fresh start on the served page: no notes or talk on the server, nothing read by the agent,
  // none in the browser.
  const fresh = async (hash = "#S-01", width = 1280, height = 800) => {
    p.write(NOTES, '{ "notes": [] }\n');
    p.write(TALK, '{ "talk": [] }\n');
    rmSync(p.path(READ), { force: true });
    await open(`${served}${hash}`, width, height);
    await tab.eval("localStorage.clear(), sessionStorage.clear(), true");
    await open(`${served}${hash}`, width, height);
  };
  const box = (selector) => tab.eval(`(() => {
    const el = [...document.querySelectorAll(${q(selector)})].find((e) => e.getClientRects().length > 0);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
  })()`);
  // A press of the mouse in the middle of what the selector finds, or at a point.
  const pressAt = async (x, y) => {
    await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  };
  // Until what the selector finds stays where it is, for ten frames: a smooth scroll a press before
  // started (a badge brings its row into view) may still be moving the page, or be about to.
  const settle = (selector) => tab.eval(`new Promise((done) => {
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
  const middleOf = async (selector) => {
    await settle(selector);
    await tab.eval(`(() => { const el = [...document.querySelectorAll(${q(selector)})].find((e) => e.getClientRects().length > 0); if (el && getComputedStyle(el).position !== "fixed" && !el.closest(".fm-ask")) el.scrollIntoView({ block: "center" }); return true; })()`);
    await settle(selector);
    const r = await box(selector);
    assert.ok(r, `nothing shows at ${selector}`);
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const press = async (selector) => pressAt(...await middleOf(selector));
  const hover = async (selector) => {
    const [x, y] = await middleOf(selector);
    await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  };
  const key = async (name, code, keyCode, text) => {
    await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, ...(text ? { text, unmodifiedText: text } : {}) });
    await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  };
  const escape = () => key("Escape", "Escape", 27);
  const enter = () => key("Enter", "Enter", 13, "\r");
  const badge = (n) => `.fm-badges > .fm-badge[data-test="${n}"]`;
  const mark = () => tab.eval(`[...document.querySelectorAll(".fm-badges > .fm-badge")].forEach((b) => b.setAttribute("data-test", b.textContent)), true`);
  // The box: its first line, what was said in it, whether it waits, what the line to write in says.
  const ISLAND = `(() => {
    const box = document.querySelector(".fm-ask");
    if (!box) return null;
    const head = box.querySelector(".fm-ask-head");
    return {
      head: [...head.children].filter((el) => !el.matches(".fm-ask-close")).map((el) => [el.className, el.textContent]),
      talk: [...box.querySelectorAll(".fm-talk > li")].map((li) => [li.className, li.textContent]),
      field: [box.querySelector(".fm-ask-field").placeholder, box.querySelector(".fm-ask-field").value],
      send: box.querySelector(".fm-ask-send").textContent,
    };
  })()`;
  const island = () => tab.eval(ISLAND);
  // What was written is sent: the server has it, and the box no longer shows it as being sent.
  const sentAll = `document.querySelector(".fm-talk-me") && !document.querySelector(".fm-talk-me.is-sending")`;
  // The blocks of the spec on a ground of their own: the screen's (own), a part's by its number;
  // each with the rule down its left and its first line's ground. Not the part being read, unless it
  // is picked: its amber is reading.test.mjs's.
  const grounds = () => tab.eval(`[...document.querySelectorAll(".fm-own, .fm-table .fm-row")].filter((el) => !el.matches(".is-reading:not(.is-picked)") && getComputedStyle(el).backgroundColor !== "rgba(0, 0, 0, 0)").map((el) => {
    const head = el.querySelector(":scope > .fm-row-head");
    return [el.getAttribute("data-row") || "own", getComputedStyle(el).backgroundColor, getComputedStyle(el).boxShadow, head && getComputedStyle(head).backgroundColor];
  })`);
  const picked = () => tab.eval(`({
    rows: [...document.querySelectorAll(".fm-table .fm-row.is-picked")].map((r) => r.getAttribute("data-row")),
    id: document.querySelector(".fm-head .fm-id").classList.contains("is-picked"),
  })`);
  const news = () => tab.eval(`[...document.querySelectorAll(".fm-badges .fm-badge.is-new")].filter((b) => b.getClientRects().length).map((b) => b.textContent)`);
  // The box's first line while a number to add isn't sent: its element and those it is in, each a
  // chip [its words, pressed] or a number of their own [the number, its class]; "›" between them.
  const steps = () => tab.eval(`(() => {
    const line = document.querySelector(".fm-ask-steps");
    if (!line) return null;
    const kids = [...line.children];
    if (kids.some((el, i) => el.matches(".fm-ask-sep") !== (i % 2 === 1) || (el.matches(".fm-ask-sep") && el.textContent !== "›"))) return "not a chip, then › between";
    return kids.filter((el) => !el.matches(".fm-ask-sep")).map((el) => (el.matches("button.fm-ask-step") ? [el.textContent, el.getAttribute("aria-pressed") === "true"] : [el.textContent, el.className]));
  })()`);
  // Where the dashed box, the dashed number and the tint are, from the element's box: [left, top,
  // right, bottom] of the box outside it, the number's middle from its top right corner, the tint's.
  const marks = (selector) => tab.eval(`(() => {
    const el = document.querySelector(${q(selector)}).getBoundingClientRect();
    const box = document.querySelector(".fm-new-box").getBoundingClientRect();
    const badge = document.querySelector(".fm-badges .fm-badge.is-new").getBoundingClientRect();
    const tint = document.querySelector(".fm-hover");
    const t = tint && !tint.hidden ? tint.getBoundingClientRect() : null;
    return {
      box: [el.left - box.left, el.top - box.top, box.right - el.right, box.bottom - el.bottom].map(Math.round),
      badge: [badge.left + badge.width / 2 - el.right, badge.top + badge.height / 2 - el.top].map(Math.round),
      tint: t && [t.left - el.left, t.top - el.top, t.right - el.right, t.bottom - el.bottom].map(Math.round),
    };
  })()`);
  const write = async (text) => {
    await tab.eval(`document.querySelector(".fm-ask-field").focus(), true`);
    await tab.send("Input.insertText", { text });
  };
  const adding = (on) => tab.eval(`(() => {
    const button = document.querySelector(".fm-add");
    if ((button.getAttribute("aria-pressed") === "true") !== ${on}) button.click();
    return button.getAttribute("aria-pressed");
  })()`);

  before(async () => {
    p = project(null, spec());
    server = await startServe(p.root, await freePort());
    served = server.address;
    file = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 800 });
  });
  after(async () => {
    await browser?.close();
    await server?.stop();
    p?.remove();
  });

  test("a part's number, on the screen or in the table, opens the box at the window's bottom, under the spec beside the device, for that part; no memo button is left", async (t) => {
    t.diagnostic(`browser: ${browser.program}`);
    await fresh();
    assert.equal(await tab.eval(`document.querySelectorAll(".fm-memo-add, .fm-memo").length`), 0, "no memo button");
    assert.equal(await island(), null);
    await mark();
    await press(badge(2));
    // Its number as the table draws it (part 2's row isn't whole yet: dashed).
    assert.deepEqual(await island(), { head: [["fm-num is-rough", "2"], ["fm-ask-name", "Save"]], talk: [], field: ["Ask, or say what to change", ""], send: "Send" });
    assert.deepEqual(await picked(), { rows: ["2"], id: false });
    assert.equal(await tab.eval(`document.activeElement.className`), "fm-ask-field", "ready to write in");
    // Its block in the spec on a light gray ground, an ink rule down its left, its first line too;
    // none in print.
    assert.deepEqual(await grounds(), [["2", FILL, RULE, FILL]]);
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual(await grounds(), []);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
    // At the bottom, in the middle of the spec's column, clear of the device; and clear of the
    // part's row, which the spec scrolled up over it.
    const r = await box(".fm-ask");
    const spec = await box(".fm-spec");
    const device = await box(".fm-device");
    assert.equal(r.width, 480);
    assert.ok(Math.abs(r.left + r.width / 2 - (spec.left + spec.width / 2)) <= 1, `from ${r.left} to ${r.right}, the spec from ${spec.left} to ${spec.right}`);
    assert.ok(r.left >= device.right, `from ${r.left}, the device to ${device.right}`);
    assert.ok(Math.abs(r.bottom - (800 - 16)) <= 1, `to ${r.bottom}`);
    assert.ok(r.height < 800 * 0.45 + 1);
    await tab.until(`document.querySelector('.fm-table .fm-row[data-row="2"]').getBoundingClientRect().bottom <= document.querySelector(".fm-ask").getBoundingClientRect().top`);
    // Its first line, a part's name, and only a hint in the line to write in: no other words.
    assert.deepEqual(await tab.eval(`[...document.querySelector(".fm-ask").querySelectorAll("*")].filter((el) => !el.children.length && el.textContent.trim()).map((el) => el.textContent)`), ["2", "Save", "×", "Send"]);

    // Another number moves it; a number in the table too; the same number again closes it.
    await press(badge(1));
    assert.deepEqual((await island()).head, [["fm-num", "1"], ["fm-ask-name", "Name"]]);
    assert.deepEqual(await grounds(), [["1", FILL, RULE, FILL]], "the ground moves with the pick");
    await press('.fm-table .fm-row[data-row="3"] .fm-num');
    assert.deepEqual((await island()).head, [["fm-num", "3"], ["fm-ask-name", "Plan list"]]);
    assert.deepEqual(await picked(), { rows: ["3"], id: false });
    assert.deepEqual(await grounds(), [["3", FILL, RULE, FILL]]);
    await press('.fm-table .fm-row[data-row="3"] .fm-num');
    assert.equal(await island(), null);
    assert.deepEqual(await picked(), { rows: [], id: false });
    assert.deepEqual(await grounds(), [], "let go: no ground");

    // The screen's id: the box for the screen, the id ringed, the screen's own block on the
    // ground; again, it closes.
    await press(".fm-head .fm-id");
    assert.deepEqual((await island()).head, [["fm-id", "S-01"], ["fm-ask-name", "Plans"]]);
    assert.deepEqual(await picked(), { rows: [], id: true });
    assert.deepEqual(await grounds(), [["own", FILL, RULE, null]]);
    await press(".fm-head .fm-id");
    assert.equal(await island(), null);
    assert.deepEqual(await grounds(), []);

    // Esc, from the line to write in or anywhere, closes it; so does its close; what was written stays for the next time.
    await press(badge(2));
    await write("Later");
    await escape();
    assert.equal(await island(), null);
    assert.deepEqual(await picked(), { rows: [], id: false });
    assert.deepEqual(await grounds(), []);
    await press(badge(2));
    assert.deepEqual((await island()).field, ["Ask, or say what to change", "Later"]);
    await press(".fm-ask-close");
    assert.equal(await island(), null);
    await press(badge(1));
    await tab.eval(`document.activeElement.blur(), true`);
    await escape();
    assert.equal(await island(), null);

    // Another state keeps it; another screen closes it.
    await press(badge(1));
    await press('.fm-state[data-state="empty"]');
    await tab.until(`location.hash === "#S-01/empty"`);
    assert.deepEqual((await island()).head, [["fm-num", "1"], ["fm-ask-name", "Name"]]);
    await tab.eval(`location.hash = "#S-02", true`);
    await tab.until(`document.querySelector(".fm-id").textContent === "S-02"`);
    assert.equal(await island(), null);
    assert.deepEqual(await grounds(), []);
    // A unit with no screen: a number in its table, and its id, open the box too.
    await tab.eval(`location.hash = "#S-03", true`);
    await tab.until(`document.querySelector(".fm-id").textContent === "S-03"`);
    await press('.fm-table .fm-row[data-row="1"] .fm-num');
    assert.deepEqual((await island()).head, [["fm-num", "1"], ["fm-ask-name", "When it runs"]]);
    await press(".fm-head .fm-id");
    assert.deepEqual((await island()).head, [["fm-id", "S-03"], ["fm-ask-name", "Nightly"]]);
  });

  test("Send posts a memo at once: it shows, three dots wait under it, --notes prints it; --reply's answer shows by an event, and stays after a reload and --done", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    await write("Does it save a draft too?");
    // The server's reply held until the box is read, so "at once" doesn't race it.
    await tab.eval(`(() => {
      const real = window.fetch;
      window.fetch = (url, options) => (options && options.method === "POST"
        ? new Promise((done) => { window.release = () => done(real(url, options)); })
        : real(url, options));
      return true;
    })()`);
    await enter();
    await tab.until("window.release");
    assert.deepEqual((await island()).talk, [["fm-talk-me is-sending", "Does it save a draft too?"], ["fm-talk-wait", ""]], "at once");
    await tab.eval("window.release(), true");
    await tab.until(sentAll);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-wait", ""]]);
    assert.deepEqual((await island()).field, ["Ask, or say what to change", ""]);
    assert.equal(await tab.eval(`document.querySelector(".fm-talk-wait").textContent`), "", "the dots are a shape, with no word");
    assert.deepEqual(JSON.parse(p.read(NOTES)).notes.map(({ id, at, ...note }) => [id, note]), [[1, { screen: "S-01", part: "2", memo: "Does it save a draft too?" }]]);
    assert.equal(await tab.eval(`document.querySelector(".fm-bar")`), null, "the bar holds the table's notes, not memos");
    const printed = await serve("--notes", "fermata");
    assert.deepEqual(printed.lines, ["fermata notes: 1 from the page (fermata/)", "1  S-01 part 2, memo: Does it save a draft too?"]);

    const replied = await serve("--reply", "1", "No: only what is saved.", "fermata");
    assert.deepEqual(replied.lines, ["fermata reply: answered memo 1 (S-01 part 2); 1 open page shows it"]);
    await tab.until(`document.querySelector(".fm-talk-ai")`);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-ai", "No: only what is saved."]]);

    // Closed and opened again, and after a reload: the same talk; another part's box has none.
    await press(".fm-ask-close");
    await press(badge(1));
    assert.deepEqual((await island()).talk, []);
    await open(`${served}#S-01`);
    await mark();
    await press(badge(2));
    await tab.until(`document.querySelector(".fm-talk-ai")`);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-ai", "No: only what is saved."]]);

    // --done reloads the page: the box opens again where it was, and the talk is still there.
    await tab.eval("window.before = true");
    const done = await serve("--done", "fermata");
    assert.equal(done.code, 0, done.err);
    await tab.until(`!window.before && document.querySelector(".fm-talk-ai")`);
    assert.deepEqual(await island(), { head: [["fm-num is-rough", "2"], ["fm-ask-name", "Save"]], talk: [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-ai", "No: only what is saved."]], field: ["Ask, or say what to change", ""], send: "Send" });
    assert.deepEqual(JSON.parse(p.read(NOTES)).notes, []);
    assert.equal(JSON.parse(p.read(TALK)).talk.length, 1, "--done leaves the talk");

    // A memo the AI is done with and didn't answer waits no more.
    await write("And a copy?");
    await enter();
    await tab.until(sentAll);
    await serve("--notes", "fermata");
    await serve("--done", "fermata");
    await tab.until(`document.querySelectorAll(".fm-talk-me").length === 2 && !document.querySelector(".fm-talk-wait")`);
  });

  test("a send that fails keeps what was written in the box, and Send says so", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    await tab.eval(`window.fetch = () => Promise.reject(new TypeError("Failed to fetch")), true`);
    await write("Lost?");
    await enter();
    await tab.until(`document.querySelector(".fm-ask-send").textContent === "Couldn't send"`);
    assert.deepEqual(await island(), { head: [["fm-num is-rough", "2"], ["fm-ask-name", "Save"]], talk: [], field: ["Ask, or say what to change", "Lost?"], send: "Couldn't send" });
  });

  test("opened as a file: Send copies the memo as a note to paste, and asks no server", async () => {
    await open(`${file}#S-01`);
    await tab.eval("localStorage.clear(), true");
    await open(`${file}#S-01`);
    await mark();
    await press(badge(2));
    assert.equal((await island()).send, "Copy");
    await tab.eval(`navigator.clipboard.writeText = (text) => { window.copied = text; return Promise.resolve(); }, true`);
    await write("Does it save a draft too?");
    await enter();
    assert.equal(await tab.until("window.copied"), "fermata notes: 1 from the page (fermata/)\n1  S-01 part 2, memo: Does it save a draft too?");
    await tab.until(`document.querySelector(".fm-ask-send").textContent === "Copied"`);
    assert.deepEqual((await island()).field, ["Ask, or say what to change", ""]);
    assert.deepEqual(await tab.eval(`performance.getEntriesByType("resource").map((e) => e.name).filter((name) => name.includes("__fermata"))`), []);
  });

  test("adding a number: + turns it on and off; the setup hears nothing while it is on; the innermost element under the pointer that shows is tinted; a numbered one is picked", async () => {
    await fresh();
    const plus = await tab.eval(`(() => {
      const button = document.querySelector(".fm-add");
      const tools = document.querySelector(".fm-tools");
      const states = [...document.querySelectorAll(".fm-state")];
      return { label: [button.getAttribute("aria-label"), button.title, button.getAttribute("aria-pressed"), button.textContent], last: tools.lastElementChild === button,
        right: Math.round(tools.getBoundingClientRect().right - button.getBoundingClientRect().right), level: Math.round(button.getBoundingClientRect().top - states[0].getBoundingClientRect().top) };
    })()`);
    assert.deepEqual(plus, { label: ["Add a number", "Add a number", "false", "+"], last: true, right: 0, level: 0 });
    // Off: the screen is the screen.
    await press('.fm-screen [data-n="2"]');
    await tab.until(`document.querySelector(".fm-toast.is-on")`);
    assert.deepEqual(await tab.eval("window.setupHeard"), ["save"]);
    assert.equal(await island(), null);

    assert.equal(await adding(true), "true");
    assert.equal(await tab.eval(`document.querySelector(".fm-stage").classList.contains("is-adding")`), true);
    // On: a press on a numbered part reaches no setup, and picks it as its badge does; typing in
    // one reaches no setup either.
    await press('.fm-screen [data-n="2"]');
    await tab.eval(`document.querySelector('.fm-screen [data-n="1"]').dispatchEvent(new InputEvent("input", { bubbles: true })), true`);
    await sleep(200);
    assert.deepEqual(await tab.eval("window.setupHeard"), ["save"]);
    assert.deepEqual((await island()).head, [["fm-num is-rough", "2"], ["fm-ask-name", "Save"]]);
    assert.deepEqual(await picked(), { rows: ["2"], id: false });
    assert.deepEqual(await news(), [], "no number to add");
    assert.equal(await tab.eval(`document.activeElement.closest(".fm-screen")`), null, "the field took no focus");
    // The same part again lets it go.
    await press('.fm-screen [data-n="2"]');
    assert.equal(await island(), null);
    assert.deepEqual(await picked(), { rows: [], id: false });
    // The tint: on the innermost element under the pointer, as big as it, whatever it is in: the
    // title; the line in a bar, not the bar; a row's text in the numbered list; the bar round
    // part 2, beside it. None on a numbered part, or on the screen's frame.
    const tintAt = async (x, y, selector) => {
      await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
      await sleep(50);
      return tab.eval(`(() => {
        const tint = document.querySelector(".fm-hover");
        if (!tint || tint.hidden) return null;
        const t = tint.getBoundingClientRect();
        const el = document.querySelector(${q(selector)}).getBoundingClientRect();
        return [Math.round(t.left - el.left), Math.round(t.top - el.top), Math.round(t.width - el.width), Math.round(t.height - el.height), getComputedStyle(tint).backgroundColor];
      })()`);
    };
    const tint = async (selector) => tintAt(...await middleOf(selector), selector);
    const TINT = "rgba(209, 61, 0, 0.08)";
    assert.deepEqual(await tint(".fm-screen .wf-title"), [0, 0, 0, 0, TINT]);
    assert.deepEqual(await tint(".fm-screen .wf-bar .wf-meta"), [0, 0, 0, 0, TINT]);
    assert.deepEqual(await tint(".fm-screen .wf-row span"), [0, 0, 0, 0, TINT]);
    const bar = await box(".fm-screen .wf-bar:has(> [data-n])");
    assert.deepEqual(await tintAt(bar.right - 10, bar.top + bar.height / 2, ".fm-screen .wf-bar:has(> [data-n])"), [0, 0, 0, 0, TINT]);
    assert.equal(await tint('.fm-screen [data-n="2"]'), null);
    const screen = await box(".fm-screen");
    assert.equal(await tintAt(screen.left + 40, screen.bottom - 20, ".fm-screen"), null);
    // An element with no size gives way to the one it is in; a shape in an SVG, to the SVG.
    const over = (selector, outer) => tab.eval(`(() => {
      document.querySelector(${q(selector)}).dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
      const t = document.querySelector(".fm-hover").getBoundingClientRect();
      const r = document.querySelector(${q(outer)}).getBoundingClientRect();
      return [t.left - r.left, t.top - r.top, t.width - r.width, t.height - r.height].map(Math.round);
    })()`);
    await tab.eval(`document.querySelector(".fm-screen .wf-title").insertAdjacentHTML("beforeend", '<span class="t-zero" style="display: inline-block; width: 0"></span><svg class="t-svg" width="20" height="20"><circle cx="10" cy="10" r="8"/></svg>'), true`);
    assert.deepEqual(await over(".fm-screen .t-zero", ".fm-screen .wf-title"), [0, 0, 0, 0]);
    assert.deepEqual(await over(".fm-screen .t-svg circle", ".fm-screen .t-svg"), [0, 0, 0, 0]);
    await tab.eval(`document.querySelectorAll(".fm-screen .t-zero, .fm-screen .t-svg").forEach((el) => el.remove()), true`);
    // Off again: the setup hears the screen again, and no tint is left.
    await hover(".fm-screen .wf-title");
    assert.equal(await adding(false), "false");
    assert.equal(await tab.eval(`!document.querySelector(".fm-hover") || document.querySelector(".fm-hover").hidden`), true);
    await press('.fm-screen [data-n="2"]');
    await sleep(100);
    assert.deepEqual(await tab.eval("window.setupHeard"), ["save", "save"]);
  });

  test("a press on an element with no number puts the next number on it, dashed in the page's color, and opens the box for it; closed unsent, the number goes", async () => {
    await fresh();
    await adding(true);
    await press(".fm-screen .wf-title");
    assert.deepEqual(await island(), { head: [["fm-num is-new", "4"], ["fm-ask-steps", "Plans"]], talk: [], field: ["Say what it does", ""], send: "Send" });
    assert.deepEqual(await steps(), [["Plans", true]], "in the screen's frame: itself alone");
    await tab.until(`document.querySelector(".fm-badge.is-new")`);
    const look = await tab.eval(`(() => {
      const b = document.querySelector(".fm-badge.is-new");
      const s = getComputedStyle(b);
      const el = document.querySelector(".fm-screen .wf-title").getBoundingClientRect();
      const r = b.getBoundingClientRect();
      const frame = document.querySelector(".fm-new-box");
      const f = getComputedStyle(frame);
      const fr = frame.getBoundingClientRect();
      return { badge: [b.textContent, s.backgroundColor, s.outlineStyle, s.outlineColor, Math.round(r.left + r.width / 2 - el.right), Math.round(r.top + r.height / 2 - el.top)],
        frame: [f.borderTopStyle, f.borderTopColor, Math.round(el.left - fr.left), Math.round(fr.right - el.right)] };
    })()`);
    assert.deepEqual(look, { badge: ["4", WANT, "dashed", WANT, 0, 0], frame: ["dashed", WANT, 5, 5] });
    assert.deepEqual(await picked(), { rows: [], id: false });
    // The same element again: the box closes, and the number with it.
    await press(".fm-screen .wf-title");
    assert.equal(await island(), null);
    await tab.until(`!document.querySelector(".fm-badge.is-new")`);
    // Another element: the box moves to it, with the same next number; Esc closes it.
    await press(".fm-screen .wf-title");
    await press(".fm-screen .wf-bar .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "4"]);
    assert.deepEqual(await steps(), [["Free for a…", true], ["Bar", false]]);
    await tab.until(`document.querySelectorAll(".fm-badge.is-new").length === 1`);
    await escape();
    assert.equal(await island(), null);
    await tab.until(`!document.querySelector(".fm-badge.is-new")`);
    // A number pressed meanwhile is picked as ever, and the number to add goes.
    await press(".fm-screen .wf-title");
    await mark();
    await press(badge(1));
    assert.deepEqual((await island()).head, [["fm-num", "1"], ["fm-ask-name", "Name"]]);
    await tab.until(`!document.querySelector(".fm-badge.is-new")`);
    // Turning + off closes a box about a number not sent.
    await press(".fm-screen .wf-title");
    await adding(false);
    assert.equal(await island(), null);
  });

  test("a number to add sent: posted with where the element is, printed as a request to add; its number stays, after a reload too, until the AI is done", async () => {
    await fresh();
    await adding(true);
    await press(".fm-screen .wf-title");
    await write("The screen's title; it says how many plans there are");
    await enter();
    await tab.until(sentAll);
    assert.deepEqual((await island()).head, [["fm-num is-new", "4"], ["fm-ask-name", "Plans"]], "sent: where it is, no chips");
    const title = await tab.eval(`(() => { const s = document.querySelector(".fm-screen").getBoundingClientRect(); const r = document.querySelector(".fm-screen .wf-title").getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.width, r.height].map(Math.round); })()`);
    const [note] = JSON.parse(p.read(NOTES)).notes;
    assert.deepEqual(note.add, { n: "4", path: "0", tag: "h1", class: "wf-title", text: "Plans", rect: title });
    assert.equal(note.memo, "The screen's title; it says how many plans there are");
    // An element setup drew, in a state other than the first: said so.
    await press('.fm-state[data-state="empty"]');
    await tab.until(`location.hash === "#S-01/empty"`);
    await press(".fm-screen ul + .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"], "the next number after the one sent");
    assert.deepEqual(await steps(), [["Updated jus…", true]]);
    await write("When the plans were loaded");
    await enter();
    await tab.until(sentAll);
    const second = JSON.parse(p.read(NOTES)).notes[1];
    assert.deepEqual([second.add.n, second.add.path, second.add.tag, second.add.setup, second.add.state], ["5", "5", "p", true, "empty"]);
    const printed = await serve("--notes", "fermata");
    const [x, y, w, h] = title;
    assert.deepEqual(printed.lines.slice(0, 2), [
      "fermata notes: 2 from the page (fermata/)",
      `1  S-01, add number 4 to h1.wf-title "Plans" (html 0, box ${x},${y},${w},${h}), memo: The screen's title; it says how many plans there are`,
    ]);
    assert.match(printed.lines[2], /^2 {2}S-01, add number 5 to p\.wf-meta "Updated just now" \(state "empty", html 5 drawn by setup, box [\d,-]+\), memo: When the plans were loaded$/);
    // Closed, the numbers stay; pressed, one opens its box again, with its talk.
    await press(".fm-ask-close");
    await sleep(100);
    assert.deepEqual((await news()).sort(), ["4", "5"]);
    await press(".fm-badges .fm-badge.is-new");
    assert.equal((await island()).talk[0][0], "fm-talk-me");
    await press(".fm-ask-close");
    // + off, and a reload: the numbers sent stay, the AI not done with them.
    await adding(false);
    await open(`${served}#S-01/empty`);
    await tab.until(`document.querySelectorAll(".fm-badges .fm-badge.is-new").length === 2`);
    // The AI answers and is done: they go, and the box opens on the part the AI wrote.
    await serve("--reply", "1", "Part 4 is the title now.", "fermata");
    await press('.fm-badges .fm-badge.is-new');
    await tab.until(`document.querySelector(".fm-talk-ai")`);
    p.edit("fermata/screens/S-01.js", '"<h1 class=\\"wf-title\\">Plans</h1>', '"<h1 class=\\"wf-title\\" data-n=\\"4\\">Plans</h1>');
    p.edit("fermata/screens/S-01.js", '  "items": {\n', '  "items": {\n    "4": { "name": "Title", "kind": "display", "desc": "Says how many plans there are" },\n');
    await tab.eval("window.before = true");
    await serve("--done", "fermata");
    await tab.until(`!window.before && document.querySelector(".fm-ask") && document.querySelector(".fm-talk-ai")`);
    assert.deepEqual(await island(), { head: [["fm-num", "4"], ["fm-ask-name", "Title"]], talk: [["fm-talk-me", "The screen's title; it says how many plans there are"], ["fm-talk-ai", "Part 4 is the title now."]], field: ["Ask, or say what to change", ""], send: "Send" });
    assert.deepEqual(await news(), []);
  });

  test("a press on the screen's frame itself opens the box for what to add there, posted with the point; an empty block in it takes a number", async () => {
    p.write("fermata/screens/S-01.js", spec()["fermata/screens/S-01.js"]);
    await fresh();
    await adding(true);
    const [x, y] = await tab.eval(`(() => { const r = document.querySelector(".fm-screen").getBoundingClientRect(); return [Math.round(r.left + 40), Math.round(r.bottom - 20)]; })()`);
    assert.equal(await tab.eval(`document.elementFromPoint(${x}, ${y}).matches(".fm-screen")`), true, "the frame, with nothing in it there");
    await pressAt(x, y);
    assert.deepEqual(await island(), { head: [["fm-id", "S-01"], ["fm-num is-new", "+"]], talk: [], field: ["Say what to add here", ""], send: "Send" });
    await tab.until(`document.querySelector(".fm-badge.is-new")`);
    assert.deepEqual(await news(), ["+"]);
    await write("A link to compare the plans");
    await enter();
    await tab.until(sentAll);
    const [note] = JSON.parse(p.read(NOTES)).notes;
    const at = await tab.eval(`(() => { const s = document.querySelector(".fm-screen").getBoundingClientRect(); return [${x} - s.left, ${y} - s.top].map(Math.round); })()`);
    assert.deepEqual(note, { id: note.id, at: note.at, screen: "S-01", add: { at }, memo: "A link to compare the plans" });
    await serve("--notes", "fermata"); // read: it waits for an answer, however long the rest takes
    // An empty block is an element as any other: it takes a number, named by what it is.
    await press(".fm-ask-close");
    await press('.fm-screen [style*="height: 160px"]');
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "4"]);
    assert.deepEqual(await steps(), [["Area", true]]);
    await escape();
    // It is the screen's talk: the screen's id opens it too.
    await adding(false);
    await press(".fm-head .fm-id");
    assert.deepEqual((await island()).talk, [["fm-talk-me", "A link to compare the plans"], ["fm-talk-wait", ""]]);
  });

  test("in a numbered part: a press numbers the element there, in that part; a chip on the box's first line moves the number to an element round it, with its dashed box, its number and the tint", async () => {
    await fresh();
    await adding(true);
    await press(".fm-screen .wf-row span");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "4"]);
    assert.deepEqual(await steps(), [["Plan A", true], ["Row", false], ["3", "fm-num"]], "itself, the row, then the list's number, not to be pressed");
    await tab.until(`document.querySelector(".fm-new-box")`);
    assert.deepEqual(await marks(".fm-screen .wf-row span"), { box: [5, 5, 5, 5], badge: [0, 0], tint: [0, 0, 0, 0] });
    assert.deepEqual(await picked(), { rows: [], id: false }, "part 3 isn't picked");
    assert.deepEqual(await grounds(), [], "a number to add has no block to stand out");
    await write("The plan's name");
    // The row's chip: the number moves to the row; what was written stays, ready to go on.
    await press('.fm-ask-step[data-step="1"]');
    assert.deepEqual(await steps(), [["Plan A", false], ["Row", true], ["3", "fm-num"]]);
    await tab.until(`(() => { const b = document.querySelector(".fm-new-box").getBoundingClientRect(); const r = document.querySelector(".fm-screen .wf-row").getBoundingClientRect(); return Math.round(r.left - b.left) === 5 && Math.round(b.bottom - r.bottom) === 5; })()`);
    assert.deepEqual(await marks(".fm-screen .wf-row"), { box: [5, 5, 5, 5], badge: [0, 0], tint: [0, 0, 0, 0] });
    assert.deepEqual(await news(), ["4"], "one number, moved");
    assert.deepEqual((await island()).field, ["Say what it does", "The plan's name"]);
    assert.equal(await tab.eval(`document.activeElement.className`), "fm-ask-field");
    // A chip under the pointer tints its element; off it, the tint is the row's again.
    await hover('.fm-ask-step[data-step="0"]');
    assert.deepEqual((await marks(".fm-screen .wf-row span")).tint, [0, 0, 0, 0]);
    await hover(".fm-ask-field");
    assert.deepEqual((await marks(".fm-screen .wf-row")).tint, [0, 0, 0, 0]);
    // Sent: where it is, and the part it is in; the chips go, it stays where it is.
    await enter();
    await tab.until(sentAll);
    const row = await tab.eval(`(() => { const s = document.querySelector(".fm-screen").getBoundingClientRect(); const r = document.querySelector(".fm-screen .wf-row").getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.width, r.height].map(Math.round); })()`);
    const [note] = JSON.parse(p.read(NOTES)).notes;
    assert.deepEqual(note.add, { n: "4", path: "4>0", tag: "li", class: "wf-row", text: "Plan A", inside: "3", rect: row, setup: true });
    assert.deepEqual((await island()).head, [["fm-num is-new", "4"], ["fm-ask-name", "Plan A"]]);
    assert.equal(await steps(), null);
    const printed = await serve("--notes", "fermata");
    assert.equal(printed.lines[1], `1  S-01, add number 4 to li.wf-row "Plan A" inside 3 (html 4>0 drawn by setup, box ${row.join(",")}), memo: The plan's name`);
    // Its text again: the next number, the row's dashed one among the chips, not to be pressed.
    await press(".fm-ask-close");
    await press(".fm-screen .wf-row span");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"]);
    assert.deepEqual(await steps(), [["Plan A", true], ["4", "fm-num is-new"], ["3", "fm-num"]]);
    await escape();
  });

  test("round a numbered part: a press on what holds one numbers it, in no part", async () => {
    await fresh();
    await adding(true);
    const bar = await box(".fm-screen .wf-bar:has(> [data-n])");
    await pressAt(bar.right - 10, bar.top + bar.height / 2);
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "4"]);
    assert.deepEqual(await steps(), [["Bar", true]]);
    assert.deepEqual(await picked(), { rows: [], id: false }, "part 2 isn't picked");
    await write("The row of actions");
    await enter();
    await tab.until(sentAll);
    const rect = await tab.eval(`(() => { const s = document.querySelector(".fm-screen").getBoundingClientRect(); const r = document.querySelector(".fm-screen .wf-bar:has(> [data-n])").getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.width, r.height].map(Math.round); })()`);
    const [note] = JSON.parse(p.read(NOTES)).notes;
    assert.deepEqual(note.add, { n: "4", path: "3", tag: "div", class: "wf-bar", text: "Save", rect });
  });

  test("opened as a file: a number to add is copied as a note, and its number stays", async () => {
    await open(`${file}#S-01`);
    await tab.eval("localStorage.clear(), true");
    await open(`${file}#S-01`);
    await tab.eval(`navigator.clipboard.writeText = (text) => { window.copied = text; return Promise.resolve(); }, true`);
    await adding(true);
    await press(".fm-screen .wf-title");
    await write("The title");
    await enter();
    const text = await tab.until("window.copied");
    assert.match(text, /^fermata notes: 1 from the page \(fermata\/\)\n1 {2}S-01, add number 4 to h1\.wf-title "Plans" \(html 0, box [\d,]+\), memo: The title$/);
    await press(".fm-ask-close");
    await sleep(100);
    assert.deepEqual(await news(), ["4"]);
    await press(".fm-screen .wf-bar .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"]);
    // In a numbered part: copied with the part it is in.
    await escape();
    await tab.eval("window.copied = null, true");
    await press(".fm-screen .wf-row span");
    await write("The plan's name");
    await enter();
    assert.match(await tab.until("window.copied"), /\n1 {2}S-01, add number 5 to span "Plan A" inside 3 \(html 4>0>0 drawn by setup, box [\d,]+\), memo: The plan's name$/);
  });

  // Until the number to add dashed on an element, at its top right corner, as a sent one is, and
  // whether a dashed box is round it, are as expected: [null, false] for none. They are drawn
  // again as the badges are placed, after what changed them.
  const dashed = (selector, expected) => tab.until(`JSON.stringify((() => {
    const el = document.querySelector(${q(selector)}).getBoundingClientRect();
    const badge = [...document.querySelectorAll(".fm-badges .fm-news > .fm-badge")].find((b) => {
      const r = b.getBoundingClientRect();
      return b.className === "fm-badge is-new" && Math.round(r.left + r.width / 2 - el.right) === 0 && Math.round(r.top + r.height / 2 - el.top) === 0;
    });
    const box = [...document.querySelectorAll(".fm-new-box")].some((b) => {
      const r = b.getBoundingClientRect();
      return [el.left - r.left, el.top - r.top, r.right - el.right, r.bottom - el.bottom].every((d) => Math.round(d) === 5);
    });
    return [badge ? badge.textContent : null, box];
  })()) === ${q(q(expected))}`);
  // A press on the dashed number n.
  const pressNew = async (n) => pressAt(...await tab.eval(`(() => {
    const r = [...document.querySelectorAll(".fm-badges .fm-badge.is-new")].find((b) => b.textContent === ${q(n)}).getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  })()`));
  // What was written in the box, selected and deleted with the keyboard.
  const clear = async () => {
    await tab.eval(`(() => { const field = document.querySelector(".fm-ask-field"); field.focus(); field.select(); return true; })()`);
    await key("Backspace", "Backspace", 8);
  };
  const newsAre = (list) => tab.until(`${q(q([...list].sort()))} === JSON.stringify([...document.querySelectorAll(".fm-badges .fm-badge.is-new")].filter((b) => b.getClientRects().length).map((b) => b.textContent).sort())`);

  test("words written for a number to add stay with its element: another element pressed takes the next number, in an empty box, and Enter sends that box's words for it", async () => {
    await fresh();
    await adding(true);
    await press(".fm-screen .wf-title");
    await write("Make the title bigger");
    await press(".fm-screen .wf-bar .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"]);
    assert.deepEqual(await steps(), [["Free for a…", true], ["Bar", false]]);
    assert.deepEqual((await island()).field, ["Say what it does", ""]);
    // The title keeps its number, dashed as one sent is.
    await newsAre(["4", "5"]);
    await dashed(".fm-screen .wf-title", ["4", true]);
    await dashed(".fm-screen .wf-bar .wf-meta", ["5", true]);
    await write("Say when the trial ends");
    await enter();
    await tab.until(sentAll);
    // The title pressed again: its box, its number, its words and its chips; sent, for it.
    await press(".fm-screen .wf-title");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "4"]);
    assert.deepEqual(await steps(), [["Plans", true]]);
    assert.deepEqual((await island()).field, ["Say what it does", "Make the title bigger"]);
    await enter();
    await tab.until(sentAll);
    assert.deepEqual(JSON.parse(p.read(NOTES)).notes.map((n) => [n.add.n, n.add.path, n.add.text, n.memo]),
      [["5", "1>0", "Free for a month", "Say when the trial ends"], ["4", "0", "Plans", "Make the title bigger"]]);
    const printed = await serve("--notes", "fermata");
    assert.match(printed.lines[1], /^1 {2}S-01, add number 5 to p\.wf-meta "Free for a month" \(html 1>0, box [\d,]+\), memo: Say when the trial ends$/);
    assert.match(printed.lines[2], /^2 {2}S-01, add number 4 to h1\.wf-title "Plans" \(html 0, box [\d,]+\), memo: Make the title bigger$/);
  });

  test("a number to add's dashed number opens its box with its words, + on or off; a chip moves the number and the words together; emptied and closed, the number goes; an empty box's moves to the next element pressed", async () => {
    await fresh();
    await adding(true);
    await press(".fm-screen .wf-title");
    await write("Make the title bigger");
    await press(".fm-ask-close");
    await newsAre(["4"]);
    await dashed(".fm-screen .wf-title", ["4", true]);
    // Its dashed number, + off: its box, with its words and its chips.
    await adding(false);
    await pressNew("4");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "4"]);
    assert.deepEqual(await steps(), [["Plans", true]]);
    assert.deepEqual((await island()).field, ["Say what it does", "Make the title bigger"]);
    await escape();
    await newsAre(["4"]);
    // A chip: the number and the words move together, and stay where it put them.
    await adding(true);
    await press(".fm-screen .wf-row:nth-child(2) span");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"]);
    await write("The plan's name");
    await press('.fm-ask-step[data-step="1"]');
    await press(".fm-screen .wf-bar .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "6"]);
    await newsAre(["4", "5", "6"]);
    await dashed(".fm-screen .wf-row:nth-child(2)", ["5", true]);
    await pressNew("5");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"]);
    assert.deepEqual(await steps(), [["Row", true], ["3", "fm-num"]], "from the row out");
    assert.deepEqual((await island()).field, ["Say what it does", "The plan's name"]);
    // The meta's box was empty: its number went as it closed.
    await newsAre(["4", "5"]);
    // An empty box: its number moves to the next element pressed, none left where it was.
    await press(".fm-screen .wf-bar .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "6"]);
    await press(".fm-screen ul + .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "6"]);
    await newsAre(["4", "5", "6"]);
    await dashed(".fm-screen .wf-bar .wf-meta", [null, false]);
    await dashed(".fm-screen ul + .wf-meta", ["6", true]);
    // Its words cleared, a box closed loses its number, which the next element pressed takes.
    await pressNew("5");
    assert.deepEqual((await island()).field, ["Say what it does", "The plan's name"]);
    await clear();
    await press(".fm-ask-close");
    await newsAre(["4"]);
    await press(".fm-screen .wf-bar .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"]);
    assert.deepEqual((await island()).field, ["Say what it does", ""]);
    await escape();
  });

  test("a number to add being sent keeps its number: an element pressed meanwhile takes the next", async () => {
    await fresh();
    await adding(true);
    await press(".fm-screen .wf-title");
    await write("Make the title bigger");
    // The first POST held until the test lets it go.
    await tab.eval(`(() => {
      const real = window.fetch;
      let held = false;
      window.fetch = (url, options) => (options && options.method === "POST" && !held
        ? (held = true, new Promise((done) => { window.release = () => done(real(url, options)); }))
        : real(url, options));
      return true;
    })()`);
    await enter();
    await tab.until("window.release");
    await press(".fm-screen .wf-bar .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"]);
    assert.deepEqual((await island()).field, ["Say what it does", ""]);
    await newsAre(["4", "5"]);
    await dashed(".fm-screen .wf-title", ["4", true]);
    await tab.eval("window.release(), true");
    for (let i = 0; i < 100 && JSON.parse(p.read(NOTES)).notes.length < 1; i++) await sleep(50);
    await write("Say when the trial ends");
    await enter();
    await tab.until(sentAll);
    assert.deepEqual(JSON.parse(p.read(NOTES)).notes.map((n) => [n.add.n, n.add.path, n.memo]),
      [["4", "0", "Make the title bigger"], ["5", "1>0", "Say when the trial ends"]]);
    // Each in a thread of its own.
    const memos = async () => (await island()).talk.filter(([kind]) => kind === "fm-talk-me").map(([, text]) => text);
    assert.deepEqual(await memos(), ["Say when the trial ends"]);
    await press(".fm-screen .wf-title");
    assert.deepEqual((await island()).head, [["fm-num is-new", "4"], ["fm-ask-name", "Plans"]]);
    assert.deepEqual(await memos(), ["Make the title bigger"]);
  });

  test("opened as a file: words written for a number to add stay with its element, and each box's words are copied for its own element", async () => {
    await open(`${file}#S-01`);
    await tab.eval("localStorage.clear(), true");
    await open(`${file}#S-01`);
    await tab.eval(`navigator.clipboard.writeText = (text) => { window.copied = text; return Promise.resolve(); }, true`);
    await adding(true);
    await press(".fm-screen .wf-title");
    await write("Make the title bigger");
    await press(".fm-screen .wf-bar .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"]);
    assert.deepEqual((await island()).field, ["Say what it does", ""]);
    await newsAre(["4", "5"]);
    await dashed(".fm-screen .wf-title", ["4", true]);
    await write("Say when the trial ends");
    await enter();
    assert.match(await tab.until("window.copied"), /\n1 {2}S-01, add number 5 to p\.wf-meta "Free for a month" \(html 1>0, box [\d,]+\), memo: Say when the trial ends$/);
    await tab.eval("window.copied = null, true");
    await press(".fm-screen .wf-title");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "4"]);
    assert.deepEqual(await steps(), [["Plans", true]]);
    assert.deepEqual((await island()).field, ["Say what it does", "Make the title bigger"]);
    await enter();
    assert.match(await tab.until("window.copied"), /\n1 {2}S-01, add number 4 to h1\.wf-title "Plans" \(html 0, box [\d,]+\), memo: Make the title bigger$/);
    // Closed with words, its dashed number opens it; emptied and closed, the number goes.
    await press(".fm-screen ul + .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "6"]);
    await write("When were they updated?");
    await press(".fm-ask-close");
    await newsAre(["4", "5", "6"]);
    await pressNew("6");
    assert.deepEqual((await island()).field, ["Say what it does", "When were they updated?"]);
    await clear();
    await press(".fm-ask-close");
    await newsAre(["4", "5"]);
    // An empty box's number moves to the next element pressed.
    await press(".fm-screen .wf-row:nth-child(2) span");
    await press(".fm-screen ul + .wf-meta");
    assert.deepEqual((await island()).head[0], ["fm-num is-new", "6"]);
    await dashed(".fm-screen ul + .wf-meta", ["6", true]);
    await escape();
  });

  test("--done's reload keeps a number to add not sent, with its words and its element; one the spec has as a part since takes the next number, its words with it", async () => {
    p.write("fermata/screens/S-01.js", spec()["fermata/screens/S-01.js"]);
    try {
      await fresh();
      await adding(true);
      await press(".fm-screen .wf-title");
      await write("Make the title bigger");
      await press(".fm-screen .wf-bar .wf-meta");
      await write("Say when the trial ends");
      const reload = async () => {
        await tab.eval("window.before = true");
        assert.equal((await serve("--done", "fermata")).code, 0);
        await tab.until(`!window.before && document.querySelector(".fm-ask") && [...document.querySelectorAll(".fm-badge")].some((b) => b.style.left)`);
      };
      await reload();
      assert.deepEqual((await island()).head[0], ["fm-num is-new", "5"]);
      assert.deepEqual(await steps(), [["Free for a…", true], ["Bar", false]]);
      assert.deepEqual((await island()).field, ["Say what it does", "Say when the trial ends"]);
      await newsAre(["4", "5"]);
      await dashed(".fm-screen .wf-title", ["4", true]);
      await press(".fm-screen .wf-title");
      assert.deepEqual((await island()).head[0], ["fm-num is-new", "4"]);
      assert.deepEqual((await island()).field, ["Say what it does", "Make the title bigger"]);

      // The AI writes parts 4 and 5 for other memos, and is done: the title, its box open, and
      // the line in the bar take 6 and 7, in the order they were, each with its words.
      p.edit("fermata/screens/S-01.js", '<div style=\\"height: 160px\\"></div>"', '<div style=\\"height: 160px\\" data-n=\\"4\\"></div>\\n<p class=\\"wf-text\\" data-n=\\"5\\">Ends in 30 days</p>"');
      p.edit("fermata/screens/S-01.js", '  "items": {\n', '  "items": {\n    "4": { "name": "Plan picture", "kind": "display", "desc": "Shows the plan" },\n    "5": { "name": "Trial end", "kind": "display", "desc": "Says when the trial ends" },\n');
      await reload();
      assert.deepEqual((await island()).head[0], ["fm-num is-new", "6"]);
      assert.deepEqual(await steps(), [["Plans", true]]);
      assert.deepEqual((await island()).field, ["Say what it does", "Make the title bigger"]);
      await newsAre(["6", "7"]);
      await dashed(".fm-screen .wf-bar .wf-meta", ["7", true]);
      await press(".fm-screen .wf-bar .wf-meta");
      assert.deepEqual((await island()).head[0], ["fm-num is-new", "7"]);
      assert.deepEqual((await island()).field, ["Say what it does", "Say when the trial ends"]);
      // The parts the AI wrote have none of it.
      await mark();
      await press(badge(5));
      assert.deepEqual((await island()).head, [["fm-num", "5"], ["fm-ask-name", "Trial end"]]);
      assert.deepEqual((await island()).field, ["Ask, or say what to change", ""]);
      await press(badge(4));
      assert.deepEqual((await island()).field, ["Ask, or say what to change", ""]);
      // And the next number after them all.
      await press(".fm-ask-close");
      await press(".fm-screen ul + .wf-meta");
      assert.deepEqual((await island()).head[0], ["fm-num is-new", "8"]);
      await escape();
    } finally {
      p.write("fermata/screens/S-01.js", spec()["fermata/screens/S-01.js"]);
    }
  });

  test("in a narrow window the box fits it, above the bar; look mode, print and the export show none of it", async () => {
    await fresh("#S-01", 375, 700);
    // A note for the bar, then the box: both in the window, the box above the bar.
    await tab.eval(`document.querySelector('.fm-row[data-row="1"] .fm-item .fm-edit').focus(), true`);
    await tab.eval(`document.execCommand("selectAll"), true`);
    await tab.send("Input.insertText", { text: "Plan name" });
    await enter();
    await mark();
    await press(badge(1));
    const [ask, bar] = [await box(".fm-ask"), await box(".fm-bar")];
    assert.ok(ask.left >= 8 && ask.right <= 375 - 8, `box from ${ask.left} to ${ask.right}`);
    assert.ok(ask.bottom <= bar.top, `box to ${ask.bottom}, bar from ${bar.top}`);
    assert.equal(await tab.eval(`document.elementFromPoint(${ask.left + ask.width / 2}, ${ask.bottom - 20}).closest(".fm-ask") !== null`), true);

    // Printed: no box, no +, no number to add.
    await adding(true);
    await press(".fm-screen .wf-title");
    await tab.until(`document.querySelector(".fm-badge.is-new")`);
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual(await tab.eval(`[".fm-ask", ".fm-add", ".fm-news", ".fm-hover"].map((s) => [...document.querySelectorAll(s)].filter((el) => el.getClientRects().length).length)`), [0, 0, 0, 0]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
    // The export's copy: none of it.
    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const got = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true, svg: true, margin: 24 });\n})()`);
    assert.ok(!/fm-news|fm-new-box|is-new|fm-hover|fm-ask|is-picked/.test(`${got.device}${got.head}${got.table}`));
    assert.ok(/id="number-1"/.test(got.svg) && !/id="number-4"/.test(got.svg), "the numbers, and no number to add, in the SVG");
    // Look mode: no box, no +.
    await tab.goto(`${served}?look#S-01`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.deepEqual(await tab.eval(`[document.querySelectorAll(".fm-ask, .fm-add, .fm-news").length, performance.getEntriesByType("resource").map((e) => e.name).filter((name) => name.includes("__fermata/talk")).length]`), [0, 0]);
  });

  test("in a narrow window, one press of Send in the box sends while a text of the table is being changed; the bar that change brings comes below the box, and as it goes the box moves back", async () => {
    await fresh("#S-01", 375, 812);
    await mark();
    await press(badge(1));
    await write("Is the name needed?");
    // A text of the table pressed and changed, its change not ended: no bar yet.
    await press('.fm-row[data-row="2"] .fm-item .fm-edit');
    await tab.eval(`document.execCommand("selectAll"), true`);
    await tab.send("Input.insertText", { text: "Save it" });
    assert.equal(await tab.eval(`document.querySelector(".fm-bar")`), null);
    // Send, pressed once with the mouse: the memo goes, and the text is still being changed.
    await press(".fm-ask-send");
    await tab.until(sentAll);
    assert.deepEqual(JSON.parse(p.read(NOTES)).notes.map(({ id, at, ...note }) => note), [{ screen: "S-01", part: "1", memo: "Is the name needed?" }]);
    assert.equal(await tab.eval(`document.activeElement.matches('.fm-row[data-row="2"] .fm-item .fm-edit')`), true, "the change goes on");
    // Ended with Enter: the bar comes, and the box moves up above it.
    await enter();
    await tab.until(`document.querySelector(".fm-bar")`);
    const apart = (a, b) => a.bottom <= b.top || a.top >= b.bottom || a.right <= b.left || a.left >= b.right;
    const [ask, bar] = [await box(".fm-ask"), await box(".fm-bar")];
    assert.ok(apart(ask, bar), `box ${JSON.stringify(ask)}, bar ${JSON.stringify(bar)}`);
    assert.ok(ask.left >= 8 && ask.right <= 375 - 8 && ask.bottom <= bar.top, `box from ${ask.left} to ${ask.right}, to ${ask.bottom}; bar from ${bar.top}`);
    // The change taken back: the bar goes, and the box is at the window's bottom again.
    await press('.fm-row[data-row="2"] .fm-item .fm-undo');
    await tab.until(`!document.querySelector(".fm-bar")`);
    assert.ok(Math.abs((await box(".fm-ask")).bottom - (812 - 16)) <= 1);
  });

  test("with the spec under the device, the box stays over the spec however long the talk, the part's first line clear above it, and covers none of the wireframe; so does it over the bar", async () => {
    for (const [width, height] of [[600, 900], [390, 844]]) {
      await fresh("#S-01", width, height);
      const at = "2026-12-10T09:00:00.000Z";
      p.write(TALK, `${JSON.stringify({ talk: Array.from({ length: 8 }, (_, i) => ({ id: i + 1, at, screen: "S-01", part: "2", memo: `Question ${i + 1}: does it save a draft too, and what does it say then?`, replies: [{ at, text: "No: only what is saved, and it says so in a line under the button." }] })) })}\n`);
      await open(`${served}#S-01`, width, height);
      const clear = async (what) => {
        await settle(".fm-ask");
        await settle('.fm-row[data-row="2"]');
        const [ask, spec, stage, head, number] = await Promise.all([".fm-ask", ".fm-spec", ".fm-stage", '.fm-row[data-row="2"] .fm-row-head', badge(2)].map(box));
        assert.ok(ask.top >= spec.top && stage.bottom <= spec.top, `${what}: box from ${ask.top}, spec from ${spec.top}, the device's pane to ${stage.bottom}`);
        assert.ok(head.top >= spec.top && head.bottom <= ask.top, `${what}: the row's first line from ${head.top} to ${head.bottom}, box from ${ask.top}`);
        assert.ok(number.bottom <= stage.bottom, `${what}: the badge to ${number.bottom}, the pane to ${stage.bottom}`);
        return ask;
      };
      await mark();
      await press(badge(2));
      await tab.until(`document.querySelectorAll(".fm-talk-ai").length === 8`);
      const alone = await clear(`${width} wide`);
      // With the bar there too, the box is above it.
      await tab.eval(`document.querySelector('.fm-row[data-row="1"] .fm-item .fm-edit').focus(), true`);
      await tab.eval(`document.execCommand("selectAll"), true`);
      await tab.send("Input.insertText", { text: "Plan name" });
      await enter();
      await tab.until(`document.querySelector(".fm-bar")`);
      await press(".fm-ask-close");
      await press(badge(2));
      const above = await clear(`${width} wide, with the bar`);
      assert.ok(above.bottom <= (await box(".fm-bar")).top && above.height < alone.height, `box to ${above.bottom}, ${above.height} tall, ${alone.height} without the bar`);
    }
  });

  test("the box grown over the part's first line, by the talk coming after the press, by lines written or by an answer, leaves it clear above it again; a spec scrolled on from it stays where it is", async () => {
    // The talk held back until the page is let have it, from before its own script runs.
    const { identifier } = await tab.send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
      const real = window.fetch;
      const allowed = new Promise((done) => { window.letTalk = done; });
      window.fetch = (url, options) => (String(url).includes("/__fermata/talk") ? allowed.then(() => real(url, options)) : real(url, options));
    })();` });
    const at = "2026-12-10T09:00:00.000Z";
    const answer = Array.from({ length: 12 }, (_, i) => `Line ${i + 1} of what it keeps.`).join("\n");
    // The page with one question asked about part n, and its badge pressed.
    const asked = async (n, replies, width, height) => {
      await fresh("#S-01", width, height);
      p.write(TALK, `${JSON.stringify({ talk: [{ id: 1, at, screen: "S-01", part: String(n), memo: "What does it keep?", replies }] })}\n`);
      await open(`${served}#S-01`, width, height);
      await mark();
      await press(badge(n));
    };
    const line = (n) => `.fm-row[data-row="${n}"] .fm-row-head`;
    const clear = async (what) => {
      await settle(".fm-ask");
      await settle(line(1));
      const [ask, spec, head] = await Promise.all([".fm-ask", ".fm-spec", line(1)].map(box));
      assert.ok(head.top >= spec.top + 24 && head.bottom <= ask.top, `${what}: the first line from ${head.top} to ${head.bottom}, the spec from ${spec.top}, the box from ${ask.top}`);
      return { ask, head };
    };
    try {
      for (const [width, height] of [[600, 900], [390, 844]]) {
        // While the row is still on its way into view.
        await asked(1, [{ at, text: answer }], width, height);
        await tab.eval(`letTalk(), true`);
        await tab.until(`document.querySelector(".fm-talk-ai")`);
        await clear(`${width} wide, the talk late`);

        await asked(1, [], width, height);
        const { head: first } = await clear(`${width} wide, no talk yet`);
        await write("And the draft?\nAnd a copy?\nAnd the name?");
        await clear(`${width} wide, lines written`);
        await tab.eval(`letTalk(), true`);
        await serve("--reply", "1", answer, "fermata");
        await tab.until(`document.querySelector(".fm-talk-ai")`);
        const { ask } = await clear(`${width} wide, an answer`);
        assert.ok(first.bottom > ask.top - 8, `where its first line was, to ${first.bottom}, the box is now, from ${ask.top}, or 8px from it`);

        // Read on from it, at the spec's start: its first line is under the box already.
        await asked(3, [], width, height);
        await settle(line(3));
        await tab.eval(`document.querySelector(".fm-spec").scrollTop = 0, true`);
        await settle(line(3));
        assert.ok((await box(line(3))).bottom > (await box(".fm-ask")).top);
        await tab.eval(`letTalk(), true`);
        await serve("--reply", "1", answer, "fermata");
        await tab.until(`document.querySelector(".fm-talk-ai")`);
        await settle(line(3));
        assert.equal(await tab.eval(`document.querySelector(".fm-spec").scrollTop`), 0, `${width} wide, read on`);
      }
    } finally {
      await tab.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    }
  });

  test("--done's reload keeps what was written and not sent in every box, those closed and another screen's too; a number to add's goes to its part once the AI has written it", async () => {
    p.write("fermata/screens/S-01.js", spec()["fermata/screens/S-01.js"]);
    try {
      await fresh("#S-02");
      await mark();
      await press(badge(1));
      await write("A subtitle too?");
      await tab.eval(`location.hash = "#S-01", true`);
      await tab.until(`document.querySelector(".fm-id").textContent === "S-01" && [...document.querySelectorAll(".fm-badge")].some((b) => b.style.left)`);
      // A number to add, sent, and a word more for it left in its box, closed.
      await adding(true);
      await press(".fm-screen .wf-title");
      await write("The screen's title");
      await enter();
      await tab.until(sentAll);
      await write("With how many plans there are");
      await press(".fm-ask-close");
      await adding(false);
      // Part 1's box written in and left for part 2's, which stays open.
      await mark();
      await press(badge(1));
      await write("Is the name needed?");
      await press(badge(2));
      await write("Does it save a draft?");
      assert.deepEqual((await island()).field, ["Ask, or say what to change", "Does it save a draft?"]);

      // The AI writes part 4 for the title and is done.
      p.edit("fermata/screens/S-01.js", '"<h1 class=\\"wf-title\\">Plans</h1>', '"<h1 class=\\"wf-title\\" data-n=\\"4\\">Plans</h1>');
      p.edit("fermata/screens/S-01.js", '  "items": {\n', '  "items": {\n    "4": { "name": "Title", "kind": "display", "desc": "Says how many plans there are" },\n');
      await serve("--notes", "fermata");
      await tab.eval("window.before = true");
      assert.equal((await serve("--done", "fermata")).code, 0);
      await tab.until(`!window.before && document.querySelector(".fm-ask") && [...document.querySelectorAll(".fm-badge")].some((b) => b.style.left)`);
      assert.deepEqual((await island()).field, ["Ask, or say what to change", "Does it save a draft?"], "the open box, as it was");
      await mark();
      await press(badge(1));
      assert.deepEqual((await island()).field, ["Ask, or say what to change", "Is the name needed?"], "a box closed");
      await press(badge(4));
      assert.deepEqual((await island()).head, [["fm-num", "4"], ["fm-ask-name", "Title"]]);
      assert.deepEqual((await island()).field, ["Ask, or say what to change", "With how many plans there are"], "the number to add's, now its part's");
      await tab.eval(`location.hash = "#S-02", true`);
      await tab.until(`document.querySelector(".fm-id").textContent === "S-02" && [...document.querySelectorAll(".fm-badge")].some((b) => b.style.left)`);
      await mark();
      await press(badge(1));
      assert.deepEqual((await island()).field, ["Ask, or say what to change", "A subtitle too?"], "another screen's");

      // Sent, a box's words go: after the next --done it is empty.
      await enter();
      await tab.until(sentAll);
      await serve("--notes", "fermata");
      await tab.eval("window.before = true");
      assert.equal((await serve("--done", "fermata")).code, 0);
      await tab.until(`!window.before && document.querySelector(".fm-ask")`);
      assert.deepEqual((await island()).field, ["Ask, or say what to change", ""]);
    } finally {
      p.write("fermata/screens/S-01.js", spec()["fermata/screens/S-01.js"]);
    }
  });

  const UNREAD = "Your agent hasn't read this yet. Tell it in chat: check the fermata notes.";
  // The time the server gave memo id, as the page reads it.
  const sentAt = (id) => Date.parse(JSON.parse(p.read(TALK)).talk.find((entry) => entry.id === id).at);

  test("a memo the agent hasn't read says so, faint and small, in place of the dots 3 s after it was sent, and at once on a page opened later; once --notes prints it, the dots again", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    await write("Does it save a draft too?");
    await enter();
    await tab.until(sentAll);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-wait", ""]], "the dots, at first");
    await tab.until(`document.querySelector(".fm-talk-unread")`, 6000);
    assert.ok(Date.now() - sentAt(1) >= 3000, `${Date.now() - sentAt(1)} ms after it was sent`);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-unread", UNREAD]]);
    assert.deepEqual(await tab.eval(`(() => {
      const s = getComputedStyle(document.querySelector(".fm-talk-unread"));
      return [s.color, s.fontSize, s.backgroundColor, document.querySelector(".fm-talk").getAttribute("aria-busy")];
    })()`), [MUTED, "12px", "rgba(0, 0, 0, 0)", "false"]);
    // Opened again later: the line at once.
    await open(`${served}#S-01`);
    await mark();
    await press(badge(2));
    await tab.until(`document.querySelector(".fm-talk-unread")`, 1500);
    // --notes prints it: the dots again, and they stay.
    await serve("--notes", "fermata");
    await tab.until(`document.querySelector(".fm-talk-wait") && !document.querySelector(".fm-talk-unread")`);
    await sleep(500);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-wait", ""]]);
  });

  test("with --wait waiting, a memo sent is read at once: only the dots, and --reply's answer shows as ever", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    const waiting = serve("--wait", "fermata", "--for", "30");
    await sleep(1500); // until it waits on the server
    await write("Does it save a draft too?");
    await enter();
    await tab.until(sentAll);
    const woke = await waiting;
    assert.deepEqual(woke.lines, ["fermata notes: 1 from the page (fermata/)", "1  S-01 part 2, memo: Does it save a draft too?"]);
    await sleep(Math.max(0, sentAt(1) + 3500 - Date.now()));
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-wait", ""]]);
    await serve("--reply", "1", "No: only what is saved.", "fermata");
    await tab.until(`document.querySelector(".fm-talk-ai")`);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-ai", "No: only what is saved."]]);
  });

  test("a memo the agent is done with and didn't answer gets a small check after it, with a name for screen readers and no word; an answered one doesn't", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    await write("Does it save a draft too?");
    await enter();
    await tab.until(sentAll);
    await write("And a copy?");
    await enter();
    await tab.until(`document.querySelectorAll(".fm-talk-me").length === 2 && !document.querySelector(".fm-talk-me.is-sending")`);
    await serve("--notes", "fermata");
    await serve("--reply", "2", "Yes, a copy too.", "fermata");
    await tab.until(`document.querySelector(".fm-talk-ai")`);
    await tab.eval("window.before = true");
    assert.equal((await serve("--done", "fermata")).code, 0);
    await tab.until(`!window.before && document.querySelector(".fm-talk-ai")`);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?✓"], ["fm-talk-me", "And a copy?"], ["fm-talk-ai", "Yes, a copy too."]]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-talk-done")].map((el) => [el.closest("li").firstChild.textContent, el.getAttribute("role"), el.getAttribute("aria-label"), el.textContent, getComputedStyle(el).fontSize])`),
      [["Does it save a draft too?", "img", "Done, no answer", "✓", "12px"]]);
    assert.equal(await tab.eval(`document.querySelector(".fm-talk").getAttribute("aria-busy")`), "false");
    assert.deepEqual(JSON.parse(p.read(TALK)).talk.map((entry) => typeof entry.done), ["string", "string"]);
  });

  test("a server that doesn't say how far the agent has read (an older serve.mjs): the dots, however long", async () => {
    // Its answers without `read`, from before the page's own script runs.
    const { identifier } = await tab.send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
      const real = window.fetch;
      window.fetch = (url, options) => real(url, options).then((reply) => (!String(url).includes("/__fermata/notes") ? reply
        : reply.clone().json().then((body) => { delete body.read; return new Response(JSON.stringify(body), { status: reply.status, headers: reply.headers }); }, () => reply)));
    })();` });
    try {
      await fresh();
      await mark();
      await press(badge(2));
      await write("Does it save a draft too?");
      await enter();
      await tab.until(sentAll);
      await sleep(Math.max(0, sentAt(1) + 3500 - Date.now()));
      assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-wait", ""]]);
    } finally {
      await tab.send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    }
  });

  test("an answer given while the server was stopped shows once the page is back in touch with it", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    await write("Does it save a draft too?");
    await enter();
    await tab.until(sentAll);
    await serve("--notes", "fermata");
    const { port } = new URL(served);
    await server.stop();
    const replied = await serve("--reply", "1", "No: only what is saved.", "fermata");
    assert.deepEqual(replied.lines, ["fermata reply: answered memo 1 (S-01 part 2)"], "with no server, in the file");
    server = await startServe(p.root, Number(port));
    assert.equal(server.address, served);
    await tab.until(`document.querySelector(".fm-talk-ai")`, 15000);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-ai", "No: only what is saved."]]);
  });

  // Whether the box's first line, the line to write in and Send are inside the box, and the box
  // in the window; how tall the line to write in is, and whether it scrolls.
  const fits = () => tab.eval(`(() => {
    const box = document.querySelector(".fm-ask").getBoundingClientRect();
    const field = document.querySelector(".fm-ask-field");
    const inside = [".fm-ask-head", ".fm-ask-field", ".fm-ask-send"].map((s) => {
      const r = document.querySelector(s).getBoundingClientRect();
      return r.top >= box.top - 0.5 && r.bottom <= box.bottom + 0.5;
    });
    return { inside, inWindow: box.top >= 0 && box.bottom <= document.documentElement.clientHeight, field: Math.round(field.getBoundingClientRect().height), scrolls: field.scrollHeight > field.clientHeight };
  })()`);

  test("in a low window, the box's first line, the line to write in and Send stay in the box however much is written: the line scrolls, and what was said gets what is left", async () => {
    await fresh("#S-01", 390, 300);
    await mark();
    await press(badge(2));
    await write("Does it save a draft too?");
    await enter();
    await tab.until(sentAll);
    await write("One\nTwo\nThree\nFour\nFive\nSix");
    const low = await fits();
    assert.deepEqual(low.inside, [true, true, true], JSON.stringify(low));
    assert.ok(low.inWindow && low.scrolls, JSON.stringify(low));
    // A tall window again: the line as tall as five lines, as ever.
    await tab.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 800, deviceScaleFactor: 1, mobile: false });
    await tab.until(`document.documentElement.clientHeight === 800`);
    await sleep(100);
    const tall = await fits();
    assert.deepEqual([tall.inside, tall.field], [[true, true, true], 116], JSON.stringify(tall));
  });

  test("the line to write in takes no more than a memo holds, 2,000 characters, so none is cut off as it is sent", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    await write("a".repeat(2011));
    assert.equal(await tab.eval(`document.querySelector(".fm-ask-field").value.length`), 2000);
    await enter();
    await tab.until(sentAll);
    assert.equal(JSON.parse(p.read(NOTES)).notes[0].memo, "a".repeat(2000));
    assert.deepEqual((await island()).field, ["Ask, or say what to change", ""]);
    // Words put back in it can be more (two boxes' after a reload, a send that failed and what was
    // written meanwhile): the first 2,000 go, and the rest stays, to send next.
    await tab.eval(`document.querySelector(".fm-ask-field").value = ${q(`${"b".repeat(1500)}\n\n${"c".repeat(700)}`)}, true`);
    await enter();
    await tab.until(`document.querySelectorAll(".fm-talk-me").length === 2 && !document.querySelector(".fm-talk-me.is-sending")`);
    assert.equal(JSON.parse(p.read(NOTES)).notes[1].memo, `${"b".repeat(1500)}\n\n${"c".repeat(498)}`);
    assert.deepEqual((await island()).field, ["Ask, or say what to change", "c".repeat(202)]);
  });

  test("a send that fails while more is written keeps both, the memo first and a line between: in the same box, in a box left meanwhile, and in one left and opened again", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    // Each POST held until the test makes it fail.
    await tab.eval(`(() => {
      const real = window.fetch;
      window.fetch = (url, options) => (options && options.method === "POST"
        ? new Promise((done, fail) => { window.fail = () => fail(new TypeError("Failed to fetch")); })
        : real(url, options));
      return true;
    })()`);
    const failing = async (first) => {
      await tab.eval("window.fail = null, true");
      await write(first);
      await enter();
      await tab.until("window.fail");
    };
    const field = (text) => tab.until(`document.querySelector(".fm-ask-field").value === ${q(text)}`);
    // In the same box.
    await failing("Does it save a draft?");
    await write("And a copy?");
    await tab.eval("window.fail(), true");
    await tab.until(`document.querySelector(".fm-ask-send").textContent === "Couldn't send"`);
    assert.deepEqual(await island(), { head: [["fm-num is-rough", "2"], ["fm-ask-name", "Save"]], talk: [], field: ["Ask, or say what to change", "Does it save a draft?\n\nAnd a copy?"], send: "Couldn't send" });
    // In a box left for another part meanwhile: both are there as it opens again.
    await tab.eval(`document.querySelector(".fm-ask-field").value = "", true`);
    await failing("Is it saved at once?");
    await write("Or on leaving?");
    await press(badge(1));
    await tab.eval("window.fail(), true");
    await sleep(50);
    await press(badge(2));
    await field("Is it saved at once?\n\nOr on leaving?");
    // In a box left and opened again while it was sent: both, in the box open.
    await tab.eval(`document.querySelector(".fm-ask-field").value = "", true`);
    await failing("Where does it go?");
    await write("To the list?");
    await press(badge(1));
    await press(badge(2));
    await tab.eval("window.fail(), true");
    await field("Where does it go?\n\nTo the list?");
    assert.deepEqual((await island()).talk, []);
  });

  // A memo posted as the page posts one, as from another tab.
  const postMemo = (note) => tab.eval(`fetch("/__fermata/notes", { method: "POST", headers: { "Content-Type": "application/json", "X-Fermata": "notes" }, body: JSON.stringify({ notes: [${q(note)}] }) }).then((reply) => reply.status)`);

  test("the talk drawn again stays where it is being read: it goes to its end only from its end, or as the user sends", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    await write("What does Save keep?");
    await enter();
    await tab.until(sentAll);
    await serve("--reply", "1", Array.from({ length: 30 }, (_, i) => `Line ${i + 1} of what it keeps.`).join("\n"), "fermata");
    await tab.until(`document.querySelector(".fm-talk-ai")`);
    const log = () => tab.eval(`(() => { const l = document.querySelector(".fm-talk"); return { top: Math.round(l.scrollTop), end: Math.round(l.scrollHeight - l.clientHeight) }; })()`);
    // Until the talk is drawn again after what then does.
    const drawn = async (then) => {
      await tab.eval(`document.querySelector(".fm-talk > li").dataset.old = "1", true`);
      await then();
      await tab.until(`!document.querySelector(".fm-talk > li").dataset.old`);
    };
    let at = await log();
    assert.ok(at.end > 100 && at.top === at.end, `the answer came in view at the end: ${JSON.stringify(at)}`);
    // Read from the top: another part's memo and its answer leave it there.
    await tab.eval(`document.querySelector(".fm-talk").scrollTop = 0, true`);
    await drawn(() => postMemo({ screen: "S-01", part: "1", memo: "Is the name needed?" }));
    assert.equal((await log()).top, 0);
    await drawn(() => serve("--reply", "2", "Yes.", "fermata"));
    assert.equal((await log()).top, 0);
    // At the end, it stays at the end as an answer comes.
    await tab.eval(`document.querySelector(".fm-talk").scrollTop = 1e6, true`);
    await drawn(() => serve("--reply", "1", "And the draft, until it is saved.", "fermata"));
    at = await log();
    assert.ok(at.top === at.end, JSON.stringify(at));
    // The line to write in, growing, leaves it at the end, and so does the box opened again with
    // more than a line written in it.
    await write("Is the draft kept\nafter a reload,\nor only\nuntil the tab closes?");
    at = await log();
    assert.ok(at.top === at.end, `writing: ${JSON.stringify(at)}`);
    await press(badge(1));
    await press(badge(2));
    at = await log();
    assert.ok(at.top === at.end, `opened again: ${JSON.stringify(at)}`);
    await tab.eval(`document.querySelector(".fm-ask-field").value = "", true`);
    // Read from the top, a memo sent goes to the end, to show it.
    await tab.eval(`document.querySelector(".fm-talk").scrollTop = 0, true`);
    await write("Thanks");
    await enter();
    await tab.until(`document.querySelectorAll(".fm-talk-me").length === 2 && !document.querySelector(".fm-talk-me.is-sending")`);
    at = await log();
    assert.ok(at.top === at.end, JSON.stringify(at));
  });

  test("a part's number in the table and the screen's id take the keyboard's focus, as buttons named as the box they open; Enter or Space opens it, as a press does", async () => {
    await fresh();
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-head .fm-id, .fm-table .fm-num")].map((el) => [el.textContent, el.tabIndex, el.getAttribute("role"), el.getAttribute("aria-haspopup"), el.getAttribute("aria-label")])`),
      [["S-01", 0, "button", "dialog", "S-01 Plans"], ["1", 0, "button", "dialog", "1 Name"], ["2", 0, "button", "dialog", "2 Save"], ["3", 0, "button", "dialog", "3 Plan list"]]);
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-badges").getAttribute("aria-hidden"), [...document.querySelectorAll(".fm-badge")].filter((b) => b.tabIndex >= 0).length]`), ["true", 0], "the layer of numbers on the screen stays out of it");
    // Tab from the page's top until the focus is on what the selector finds.
    const tabTo = async (selector) => {
      await tab.eval(`document.activeElement && document.activeElement.blur(), true`);
      for (let i = 0; i < 40; i++) {
        await key("Tab", "Tab", 9);
        if (await tab.eval(`document.activeElement.matches(${q(selector)})`)) return true;
      }
      return false;
    };
    const ring = () => tab.eval(`(() => { const el = document.activeElement; const s = getComputedStyle(el); return [el.matches(":focus-visible"), s.outlineStyle, s.outlineWidth]; })()`);
    // The screen's id: in focus, ringed; Enter opens the screen's box, ready to write in.
    assert.ok(await tabTo(".fm-head .fm-id"), "Tab reaches the screen's id");
    assert.deepEqual(await ring(), [true, "solid", "2px"]);
    await enter();
    assert.deepEqual(await island(), { head: [["fm-id", "S-01"], ["fm-ask-name", "Plans"]], talk: [], field: ["Ask, or say what to change", ""], send: "Send" });
    assert.equal(await tab.eval(`document.activeElement.className`), "fm-ask-field");
    await escape();
    assert.equal(await island(), null);
    // A part's number: Space opens its box and picks it, and types nothing; Enter on it again
    // closes the box, as a second press does.
    assert.ok(await tabTo('.fm-table .fm-row[data-row="2"] .fm-num'), "Tab reaches a part's number");
    assert.deepEqual(await ring(), [true, "solid", "2px"]);
    await key(" ", "Space", 32, " ");
    assert.deepEqual(await island(), { head: [["fm-num is-rough", "2"], ["fm-ask-name", "Save"]], talk: [], field: ["Ask, or say what to change", ""], send: "Send" });
    assert.deepEqual(await picked(), { rows: ["2"], id: false });
    await tab.eval(`document.querySelector('.fm-table .fm-row[data-row="2"] .fm-num').focus(), true`);
    await enter();
    assert.equal(await island(), null);
    assert.deepEqual(await picked(), { rows: [], id: false });
  });

  test("a memo sent from another tab of the same spec waits for an answer with the dots in this tab too", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    const other = await browser.open(`${served}#S-01`, { width: 1280, height: 800 });
    try {
      await other.until(`document.querySelector('.fm-table .fm-row[data-row="2"] .fm-num')`);
      await other.eval(`(() => {
        document.querySelector('.fm-table .fm-row[data-row="2"] .fm-num').click();
        document.querySelector(".fm-ask-field").value = "Does it save a draft too?";
        document.querySelector(".fm-ask-form").requestSubmit();
        return true;
      })()`);
      await other.until(`document.querySelector(".fm-talk-me") && !document.querySelector(".fm-talk-me.is-sending")`);
      await tab.until(`document.querySelector(".fm-talk-me")`);
      await tab.until(`document.querySelector(".fm-talk-wait")`, 2500);
      assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-wait", ""]]);
    } finally {
      await other.close();
    }
  });

  test("an answer that comes while the server's word on the send is on its way stays when that word comes", async () => {
    await fresh();
    await mark();
    await press(badge(2));
    // The server takes the memo at once; its word back is held until the test lets it go.
    await tab.eval(`(() => {
      const real = window.fetch;
      window.fetch = (url, options) => (options && options.method === "POST"
        ? real(url, options).then((reply) => new Promise((done) => { window.release = () => done(reply); }))
        : real(url, options));
      return true;
    })()`);
    await write("Does it save a draft too?");
    await enter();
    await tab.until("window.release");
    await serve("--reply", "1", "No: only what is saved.", "fermata");
    await tab.until(`document.querySelector(".fm-talk-ai")`);
    await tab.eval("window.release(), true");
    await tab.until(`!document.querySelector(".fm-talk-me.is-sending")`);
    assert.deepEqual((await island()).talk, [["fm-talk-me", "Does it save a draft too?"], ["fm-talk-ai", "No: only what is saved."]]);
  });
});
