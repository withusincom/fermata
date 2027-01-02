// Notes on the spec page, read from its DOM in a browser: a text of the table changed in place,
// an answer to a question (a choice picked or an answer written), kept in the browser,
// copied as text, sent to serve.mjs and shown as sent until --done reloads the page; a question with
// no answer marking its part's number and its screen's id with a "?"; opened as a
// file, Copy only; in look mode and a walk, none of it; in the export's copy of the page, no answer.
// One browser for the whole file, and one serve.mjs, at a free port: --done finds it by its note.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { SKILL, freePort, project, scriptAsync } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const WANT = "rgb(209, 61, 0)"; // --fm-want in fermata.css
const FILL = "rgb(244, 244, 244)"; // --fm-fill
const PAPER = "rgb(255, 255, 255)"; // --fm-paper
const NOTES = "fermata/.serve/notes.json";
const NAME = '.fm-row[data-row="2"] .fm-item .fm-edit'; // S-01's part 2, "Next"
const WHEN = '.fm-row[data-row="4"] .fm-when'; // S-01's part 4, outcome "compare": "pressed"
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// serve.mjs at a terminal, resolved once it prints its address. One that ends first fails with
// all it printed, its errors too (why it couldn't listen, say).
async function startServe(cwd) {
  const port = String(await freePort());
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [`${SKILL}/scripts/serve.mjs`, "fermata", "--port", port], { cwd, windowsHide: true });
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

describe("notes on the spec page", { skip: SKIP, timeout: 180000 }, () => {
  let p;
  let server;
  let browser;
  let tab;
  let served;
  let file;
  let copied = null; // the text Copy gave, to compare with --notes

  const q = (selector) => JSON.stringify(selector);
  const open = async (url) => {
    await tab.goto(url);
    await tab.until(`document.querySelector(".fm-spec")`);
  };
  // A fresh start on the served page: no notes kept in the browser or on the server.
  const fresh = async (hash = "#S-01") => {
    p.write(NOTES, '{ "notes": [] }\n');
    await open(`${served}${hash}`);
    await tab.eval("localStorage.clear(), true");
    await open(`${served}${hash}`);
  };
  const key = async (name, code, keyCode, text) => {
    await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, ...(text ? { text, unmodifiedText: text } : {}) });
    await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  };
  const enter = () => key("Enter", "Enter", 13, "\r");
  const escape = () => key("Escape", "Escape", 27);
  // Into a text, as a person would: focus it, select what it has, type over it.
  const typeInto = async (selector, text) => {
    await tab.eval(`(() => { const el = document.querySelector(${q(selector)}); el.scrollIntoView({ block: "center" }); el.focus(); document.execCommand("selectAll"); return true; })()`);
    if (text) await tab.send("Input.insertText", { text });
    else await tab.eval(`document.execCommand("delete"), true`);
  };
  const hover = async (selector) => {
    const [x, y] = await tab.eval(`(() => { const el = document.querySelector(${q(selector)}); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); return [r.left + Math.min(r.width / 2, 20), r.top + r.height / 2]; })()`);
    await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  };
  const click = (selector) => tab.eval(`document.querySelector(${q(selector)}).click(), true`);
  const mark = (selector) => tab.eval(`(() => {
    const el = document.querySelector(${q(selector)});
    const style = getComputedStyle(el);
    return {
      text: el.textContent, noted: el.classList.contains("is-noted"), sent: el.classList.contains("is-sent"),
      title: el.getAttribute("title"), editable: el.getAttribute("contenteditable"),
      undo: Boolean(el.nextElementSibling && el.nextElementSibling.classList.contains("fm-undo")),
      line: style.textDecorationLine === "none" ? "none" : [style.textDecorationLine, style.textDecorationStyle, style.textDecorationColor].join(" "),
    };
  })()`);
  const barOf = () => tab.eval(`(() => {
    const bar = document.querySelector(".fm-bar");
    return bar && [...bar.querySelectorAll("button, .fm-sent")].filter((el) => !el.hidden).map((el) => [el.className, el.textContent]);
  })()`);
  const kept = () => tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-notes:")).map((k) => JSON.parse(localStorage.getItem(k)).notes)`);
  const UNDERLINE = `underline dashed ${WANT}`;

  before(async () => {
    p = project("spec");
    server = await startServe(p.root);
    served = server.address;
    file = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    await server?.stop();
    p?.remove();
  });

  test("the table's texts can be changed, and nothing else: no number, tag, code place or try line", async (t) => {
    t.diagnostic(`browser: ${browser.program}`);
    await fresh();
    const texts = await tab.eval(`[...document.querySelectorAll(".fm-spec .fm-edit")].map((el) => [el.closest(".fm-row") ? el.closest(".fm-row").getAttribute("data-row") : "screen", el.textContent])`);
    assert.deepEqual(texts, [
      ["screen", "Start"], ["screen", "Pick a plan and give it a name to save it under."],
      ["1", "Name"], ["2", "Next"], ["2", "pressed"], ["3", "Plans"], ["3", "The plans on offer"], ["4", "Compare"], ["4", "pressed"], ["5", "Version"],
    ]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll("[contenteditable]")].filter((el) => !el.classList.contains("fm-edit")).length`), 0);
    assert.deepEqual(await tab.eval(`document.querySelectorAll(":is(.fm-num, .fm-kind, .fm-tag, .fm-from, .fm-go, .fm-how, .fm-id, .fm-origin) [contenteditable], :is(.fm-num, .fm-kind, .fm-tag, .fm-from, .fm-go, .fm-how, .fm-id)[contenteditable]").length`), 0);
    // Under the pointer: a faint ground and a text cursor; nothing else says it can be changed.
    await hover(NAME);
    assert.deepEqual(await tab.eval(`[getComputedStyle(document.querySelector(${q(NAME)})).backgroundColor, getComputedStyle(document.querySelector(${q(NAME)})).cursor]`), [FILL, "text"]);
    assert.equal(await barOf(), null, "no bar without notes");
  });

  test("typed over and Enter: the new text shows, underlined dashed in the page's color, with the spec's text in its tooltip, and the bar can send it", async () => {
    await fresh();
    await typeInto(NAME, "Go on");
    await enter();
    assert.deepEqual(await mark(NAME), { text: "Go on", noted: true, sent: false, title: "Next", editable: "plaintext-only", undo: true, line: UNDERLINE });
    assert.equal(await tab.eval(`document.activeElement === document.body`), true, "Enter ends the change");
    assert.deepEqual(await barOf(), [["fm-send", "보내기 1"], ["fm-copy", "복사"]]);
    assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-send")).backgroundColor`), WANT);
    assert.deepEqual(await kept(), [[{ screen: "S-01", part: "2", field: "name", from: "Next", to: "Go on" }]]);
  });

  test("the spec's text typed again, or nothing, takes the note out; Esc puts back what the text had", async () => {
    await fresh();
    await typeInto(NAME, "Go on");
    await enter();
    await typeInto(NAME, "Next");
    await enter();
    assert.deepEqual(await mark(NAME), { text: "Next", noted: false, sent: false, title: null, editable: "plaintext-only", undo: false, line: "none" });
    assert.equal(await barOf(), null);

    await typeInto(NAME, "Go");
    await escape();
    assert.equal((await mark(NAME)).noted, false);
    assert.equal((await mark(NAME)).text, "Next");

    await typeInto(NAME, "Go on");
    await enter();
    await typeInto(NAME, "Gone");
    await escape();
    assert.equal((await mark(NAME)).text, "Go on", "Esc keeps the note it had");

    await typeInto(NAME, "");
    await enter();
    assert.deepEqual([(await mark(NAME)).text, (await mark(NAME)).noted], ["Next", false]);
    assert.deepEqual(await kept(), []);
  });

  test("pasted text comes in as plain text, on one line", async () => {
    await fresh();
    await typeInto(WHEN, "");
    await tab.eval(`(() => {
      const data = new DataTransfer();
      data.setData("text/plain", "tapped\\n  twice");
      data.setData("text/html", "<b>tapped</b> <i>twice</i>");
      document.querySelector(${q(WHEN)}).dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
      return true;
    })()`);
    assert.equal(await tab.eval(`document.querySelector(${q(WHEN)}).innerHTML`), "tapped twice");
    await enter();
    assert.deepEqual(await kept(), [[{ screen: "S-01", part: "4", outcome: "compare", field: "when", from: "pressed", to: "tapped twice" }]]);
  });

  test("undo takes a note out, from the keyboard too, and the focus goes back to the text", async () => {
    await fresh();
    await typeInto(NAME, "Go on");
    await enter();
    await tab.eval(`document.querySelector(${q(NAME)}).nextElementSibling.focus(), true`);
    assert.deepEqual(await tab.eval(`[document.activeElement.className, document.activeElement.getAttribute("aria-label"), getComputedStyle(document.activeElement).opacity]`), ["fm-undo", "되돌리기", "1"]);
    await enter();
    assert.deepEqual(await mark(NAME), { text: "Next", noted: false, sent: false, title: null, editable: "plaintext-only", undo: false, line: "none" });
    assert.equal(await tab.eval(`document.activeElement === document.querySelector(${q(NAME)})`), true);
    assert.equal(await barOf(), null);
  });

  test("notes stay in the browser: after a reload, and across states and screens", async () => {
    await fresh();
    await typeInto(NAME, "Go on");
    await enter();
    await open(`${served}#S-01`);
    assert.equal((await mark(NAME)).text, "Go on");
    await tab.eval(`location.hash = "#S-02/failed"`);
    await tab.until(`document.querySelector(".fm-id").textContent === "S-02"`);
    assert.deepEqual(await barOf(), [["fm-send", "보내기 1"], ["fm-copy", "복사"]]);
    await tab.eval(`location.hash = "#S-01"`);
    await tab.until(`document.querySelector(".fm-id").textContent === "S-01"`);
    assert.equal((await mark(NAME)).text, "Go on");
  });

  test("Copy puts the notes on the clipboard as text for the agent, by the clipboard or, without it, the copy command", async () => {
    await fresh();
    await typeInto(NAME, "Go on");
    await enter();
    await typeInto(WHEN, "tapped");
    await enter();
    await tab.eval(`navigator.clipboard.writeText = (text) => { window.copied = text; return Promise.resolve(); }, true`);
    await click(".fm-copy");
    copied = await tab.until("window.copied");
    assert.equal(copied, [
      "fermata notes: 2 from the page (fermata/)",
      '1  S-01 part 2, name: "Next" → "Go on"',
      '2  S-01 part 4, outcome "compare", when: "pressed" → "tapped"',
    ].join("\n"));
    assert.equal(await tab.until(`document.querySelector(".fm-say").textContent`), "복사했어요");

    await tab.eval(`(() => {
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
      const command = document.execCommand.bind(document);
      document.execCommand = (name, ...rest) => (name === "copy" ? ((window.byHand = document.querySelector(".fm-clip").value), true) : command(name, ...rest));
      return true;
    })()`);
    await click(".fm-copy");
    assert.equal(await tab.until("window.byHand"), copied);
    assert.equal(await tab.eval(`document.activeElement.className`), "fm-copy", "the focus goes back to Copy");
  });

  test("Send: the server keeps the notes as --notes prints them, and the page shows them as sent, no longer to be changed", async () => {
    await open(`${served}#S-01`); // the notes of the test before, kept in the browser
    assert.deepEqual(await barOf(), [["fm-send", "보내기 2"], ["fm-copy", "복사"]]);
    await click(".fm-send");
    await tab.until(`document.querySelector(".fm-sent:not([hidden])")`);
    assert.deepEqual(await barOf(), [["fm-sent", "보냄 2"]]);
    assert.deepEqual(await kept(), []);
    const stored = JSON.parse(p.read(NOTES)).notes.map(({ id, at, ...note }) => [id, note]);
    assert.deepEqual(stored, [
      [1, { screen: "S-01", part: "2", field: "name", from: "Next", to: "Go on" }],
      [2, { screen: "S-01", part: "4", outcome: "compare", field: "when", from: "pressed", to: "tapped" }],
    ]);
    const printed = await scriptAsync("serve.mjs", ["--notes", "fermata"], { cwd: p.root });
    assert.equal(printed.out.trim(), copied, "the text Copy gave is what --notes prints");

    const sentNow = async () => {
      assert.deepEqual(await mark(NAME), { text: "Go on", noted: true, sent: true, title: "Next", editable: null, undo: false, line: UNDERLINE });
      assert.equal((await mark(WHEN)).sent, true);
    };
    await sentNow();
    await open(`${served}#S-01`);
    await tab.until(`document.querySelector(".fm-sent:not([hidden])")`);
    await sentNow();
  });

  test("--done reloads the page, which stays on its screen, and the sent notes go", async () => {
    await scriptAsync("serve.mjs", ["--show", `${served}#S-01`], { cwd: p.root }); // the last --show, sent to pages that open
    await tab.eval(`location.hash = "#S-02"`);
    await tab.until(`document.querySelector(".fm-id").textContent === "S-02" && document.querySelector(".fm-sent:not([hidden])")`);
    await tab.eval("window.before = true");
    const done = await scriptAsync("serve.mjs", ["--done", "fermata"], { cwd: p.root });
    assert.equal(done.code, 0, done.err);
    assert.deepEqual(done.lines, ["fermata notes: cleared 2 from fermata/; 1 open page reloads"]);
    await tab.until(`!window.before && document.readyState === "complete" && document.querySelector(".fm-spec")`);
    await sleep(1000);
    assert.deepEqual(await tab.eval(`[location.hash, document.querySelector(".fm-id").textContent, document.querySelectorAll(".fm-bar, .is-sent").length]`), ["#S-02", "S-02", 0]);
    // A page opened afresh still starts at the last --show.
    await tab.goto(`${served}#S-02`);
    await tab.until(`location.hash === "#S-01" && document.querySelector(".fm-id").textContent === "S-01"`);
    assert.equal((await mark(NAME)).noted, false);
  });

  test("a send that fails keeps the notes, and the bar says so", async () => {
    await fresh();
    await typeInto(NAME, "Go on");
    await enter();
    await tab.eval(`window.fetch = () => Promise.reject(new TypeError("Failed to fetch")), true`);
    await click(".fm-send");
    assert.equal(await tab.until(`document.querySelector(".fm-say").textContent`), "보내지 못했어요");
    assert.deepEqual(await barOf(), [["fm-send", "보내기 1"], ["fm-copy", "복사"]]);
    assert.equal((await kept()).length, 1);
    assert.equal(JSON.parse(p.read(NOTES)).notes.length, 0);
  });

  test("Send pressed with the pointer while a text is being changed sends that text too, on the first press", async () => {
    await fresh();
    await typeInto(NAME, "Go on");
    await enter();
    await typeInto(WHEN, "tapped"); // no Enter: the press on Send ends the change
    const [x, y] = await tab.eval(`(() => { const r = document.querySelector(".fm-send").getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
    await tab.until(`document.querySelector(".fm-sent:not([hidden])")`);
    assert.deepEqual(JSON.parse(p.read(NOTES)).notes.map((note) => note.to), ["Go on", "tapped"]);
  });

  test("opened as a file: Copy with the count, no Send, and no request to a server", async () => {
    await open(`${file}#S-01`);
    await tab.eval("localStorage.clear(), true");
    await open(`${file}#S-01`);
    await typeInto(NAME, "Go on");
    await enter();
    assert.deepEqual(await barOf(), [["fm-copy", "복사 1"]]);
    await tab.eval(`navigator.clipboard.writeText = (text) => { window.copied = text; return Promise.resolve(); }, true`);
    await click(".fm-copy");
    assert.equal(await tab.until("window.copied"), 'fermata notes: 1 from the page (fermata/)\n1  S-01 part 2, name: "Next" → "Go on"');
    await open(`${file}#S-01`);
    assert.equal((await mark(NAME)).text, "Go on", "kept after a reload");
    assert.deepEqual(await tab.eval(`performance.getEntriesByType("resource").map((e) => e.name).filter((name) => name.includes("__fermata"))`), []);
  });

  test("look mode and a walk show none of it, with notes kept in the browser and on the server", async () => {
    const none = `[document.querySelectorAll(".fm-edit, .fm-bar, .fm-ask, .fm-add, .fm-undo, [contenteditable]").length, performance.getEntriesByType("resource").map((e) => e.name).filter((name) => name.includes("__fermata/notes")).length]`;
    // As a file, with the note the test before kept.
    await tab.goto(`${file}?look#S-01`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.deepEqual(await tab.eval(none), [0, 0]);
    await tab.goto(`${file}?look&press=2#S-01`);
    await tab.until(`document.documentElement.getAttribute("data-fm-walk")`);
    assert.deepEqual(await tab.eval(none), [0, 0]);
    // Served, with a note sent and one not.
    await fresh();
    await typeInto(NAME, "Go on");
    await enter();
    await typeInto(WHEN, "tapped");
    await enter();
    await tab.eval(`(() => { const el = document.querySelector(".fm-send"); el.click(); return true; })()`);
    await tab.until(`document.querySelector(".fm-sent:not([hidden])")`);
    await typeInto('.fm-row[data-row="3"] .fm-fields .fm-edit', "Plans");
    await enter();
    assert.deepEqual(await barOf(), [["fm-sent", "보냄 2"], ["fm-send", "보내기 1"], ["fm-copy", "복사"]]);
    await tab.goto(`${served}?look#S-01`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.deepEqual(await tab.eval(none), [0, 0]);
  });

  test("a line of the screen's pre and of a part's process changes in place too, and is copied and sent as its field and line", async () => {
    p.edit("fermata/screens/S-01.js", '  purpose: "Pick a plan and give it a name to save it under.",\n', '  purpose: "Pick a plan and give it a name to save it under.",\n  pre: ["Signed in", "A plan on offer"],\n');
    p.edit("fermata/screens/S-01.js", 'name: "Next", kind: "button", from: "app/start.js:4",', 'name: "Next", kind: "button", from: "app/start.js:4", process: "Keeps the name",');
    const PRE = ".fm-facts dd > div:nth-child(2) .fm-edit";
    const PROCESS = '.fm-row[data-row="2"] .fm-fields .fm-edit';
    await fresh();
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-facts dd > div .fm-edit")].map((el) => el.textContent)`), ["Signed in", "A plan on offer"]);
    assert.equal(await tab.eval(`document.querySelectorAll(".fm-way [contenteditable]").length`), 0, "the ways in take no notes");
    await typeInto(PRE, "Two plans on offer");
    await enter();
    await typeInto(PROCESS, "Saves the name");
    await enter();
    assert.deepEqual(await mark(PRE), { text: "Two plans on offer", noted: true, sent: false, title: "A plan on offer", editable: "plaintext-only", undo: true, line: UNDERLINE });
    assert.deepEqual(await mark(PROCESS), { text: "Saves the name", noted: true, sent: false, title: "Keeps the name", editable: "plaintext-only", undo: true, line: UNDERLINE });
    await tab.eval(`navigator.clipboard.writeText = (text) => { window.copied = text; return Promise.resolve(); }, true`);
    await click(".fm-copy");
    const text = await tab.until("window.copied");
    assert.equal(text, [
      "fermata notes: 2 from the page (fermata/)",
      '1  S-01, pre line 2: "A plan on offer" → "Two plans on offer"',
      '2  S-01 part 2, process line 1: "Keeps the name" → "Saves the name"',
    ].join("\n"));
    await click(".fm-send");
    await tab.until(`document.querySelector(".fm-sent:not([hidden])")`);
    assert.deepEqual(JSON.parse(p.read(NOTES)).notes.map(({ id, at, ...note }) => note), [
      { screen: "S-01", field: "pre", line: 2, from: "A plan on offer", to: "Two plans on offer" },
      { screen: "S-01", part: "2", field: "process", line: 1, from: "Keeps the name", to: "Saves the name" },
    ]);
    const printed = await scriptAsync("serve.mjs", ["--notes", "fermata"], { cwd: p.root });
    assert.equal(printed.out.trim(), text, "the text Copy gave is what --notes prints");
  });

  // Questions (`unsure`) answered on the page: S-01's own, a string; S-01's part 2, with choices;
  // and on S-02, part 2's outcome "failed", with choices. Written into the spec by the first of
  // these tests, for the rest.
  const SCREEN_Q = "Who uses this screen?";
  const NEXT_Q = { text: "Where does Next go with no name?", choices: ["Nowhere: it waits for a name (Recommended)", "On, with a name made up"] };
  const FAILED_Q = { text: "Keep the name on a failure?", choices: ["Keep it (Recommended)", "Clear it", "Ask"] };
  const SCREEN_ASK = ".fm-own > .fm-desc > .fm-note.is-unsure .fm-choices";
  const PART_ASK = '.fm-row[data-row="2"] .fm-choices';
  const WANT_SOFT = "rgb(252, 243, 239)"; // --fm-want-soft
  const LINE = "rgb(212, 212, 212)"; // --fm-line
  const MUTED = "rgb(107, 107, 107)"; // --fm-muted on screen
  const INK = "rgb(27, 27, 27)"; // --fm-ink
  const choose = (selector, i) => tab.eval(`[...document.querySelectorAll(${q(`${selector} .fm-choice`)})][${i}].click(), true`);
  const answerOf = (selector) => tab.eval(`(() => {
    const group = document.querySelector(${q(selector)});
    const reply = group.querySelector(".fm-reply");
    return {
      pressed: [...group.querySelectorAll(".fm-choice")].filter((b) => b.getAttribute("aria-pressed") === "true").map((b) => b.textContent),
      noted: [...group.querySelectorAll(".fm-choice.is-noted")].map((b) => b.textContent),
      reply: reply.hidden ? null : [reply.textContent, reply.classList.contains("is-noted"), reply.getAttribute("contenteditable")],
    };
  })()`);
  // The numbers marked as having a question with no answer, on the screen and in the table, and
  // the ids so marked: in the spec's head, and in the cards and tabs at the top.
  // The page marks them when it next draws the screen, so these are read after two draws.
  const drawn = () => tab.eval("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))");
  const open_ = async () => (await drawn(), tab.eval(`({
    badges: [...document.querySelectorAll(".fm-badge.is-open")].map((b) => b.textContent).sort(),
    numbers: [...document.querySelectorAll(".fm-table .fm-num.is-open")].map((n) => n.textContent),
    head: document.querySelector(".fm-head .fm-id").classList.contains("is-open"),
    cards: [...document.querySelectorAll(":is(.fm-card-id, .fm-tab-id).is-open")].map((el) => el.textContent),
  })`));

  test("a question shows its choices, a button each in a group it names, and a line to write an answer in, its hint faint, last in its part; with no answer, its part's number has a \"?\" on it, and so has the id of a screen with one of its own", async () => {
    p.edit("fermata/screens/S-01.js", '  device: "phone",\n', `  device: "phone",\n  unsure: ${q(SCREEN_Q)},\n`);
    p.edit("fermata/screens/S-01.js", 'name: "Next", kind: "button",', `name: "Next", kind: "button", unsure: ${q(NEXT_Q)},`);
    p.edit("fermata/screens/S-02.js", 'id: "failed", type: "failure",', `id: "failed", type: "failure", unsure: ${q(FAILED_Q)},`);
    await fresh();
    const box = await tab.eval(`(() => {
      const note = document.querySelector('.fm-row[data-row="2"] .fm-note.is-unsure');
      const group = note.querySelector(".fm-choices");
      const reply = group.querySelector(".fm-reply");
      const choice = group.querySelector(".fm-choice");
      const s = getComputedStyle(choice);
      const hint = getComputedStyle(reply, "::before");
      return {
        kids: [...note.children].map((el) => el.className),
        group: [group.getAttribute("role"), group.getAttribute("aria-label")],
        choices: [...group.querySelectorAll(".fm-choice")].map((b) => [b.localName, b.type, b.textContent, b.getAttribute("aria-pressed")]),
        look: [s.borderTopWidth, s.borderTopStyle, s.borderTopColor, s.borderTopLeftRadius, s.fontSize, s.backgroundColor, s.color],
        stacked: [...group.children].every((el, i, all) => !i || all[i - 1].getBoundingClientRect().bottom <= el.getBoundingClientRect().top),
        reply: [reply.className, reply.getAttribute("role"), reply.getAttribute("contenteditable"), reply.textContent, hint.content, hint.color],
      };
    })()`);
    assert.deepEqual(box, {
      kids: ["fm-tag is-unsure", "fm-note-text", "fm-choices"],
      group: ["group", NEXT_Q.text],
      choices: NEXT_Q.choices.map((text) => ["button", "button", text, "false"]),
      look: ["1px", "solid", LINE, "6px", "13px", "rgb(255, 255, 255)", INK],
      stacked: true,
      reply: ["fm-edit fm-reply", "textbox", "plaintext-only", "", '"직접 입력"', MUTED],
    });
    assert.equal(await tab.eval(`document.querySelector(${q(`${PART_ASK} .fm-reply`)}).getAttribute("aria-label")`), "직접 입력", "the line to write in is named by its hint");
    // A question with no choices: its text as before, and the line to write in only.
    assert.deepEqual(await tab.eval(`(() => {
      const note = document.querySelector(".fm-own > .fm-desc > .fm-note.is-unsure");
      return [[...note.children].map((el) => el.className), note.querySelector(".fm-note-text").textContent, [...note.querySelector(".fm-choices").children].map((el) => el.className)];
    })()`), [["fm-tag is-unsure", "fm-note-text", "fm-choices"], SCREEN_Q, ["fm-edit fm-reply"]]);
    // A part's question last in its description, after its outcomes.
    assert.deepEqual(await tab.eval(`[...document.querySelector('.fm-row[data-row="2"] .fm-desc').children].map((el) => el.className)`),
      ["fm-fields", "fm-ocs", "fm-note is-unsure fm-split"]);
    // No bar with questions alone: it holds notes.
    assert.equal(await barOf(), null);
    // Part 2's number, on the screen and in the table, has a "?" on its top right, white on ink;
    // the screen's id too, in its head and its card, its own box as it was.
    assert.deepEqual(await open_(), { badges: ["2"], numbers: ["2"], head: true, cards: ["S-01"] });
    const mark = (selector) => tab.eval(`(() => { const s = getComputedStyle(document.querySelector(${q(selector)}), "::before"); return [s.content, s.backgroundColor, s.color]; })()`);
    for (const selector of [".fm-badge.is-open", ".fm-num.is-open", ".fm-head .fm-id", ".fm-card-id.is-open"]) assert.deepEqual(await mark(selector), ['"?"', INK, PAPER], selector);
    assert.equal((await mark(".fm-badge:not(.is-open)"))[0], "none", "a number with no question has none");
    // Its box as it was: dashed, as S-01 has a pre and nothing for when it isn't true (screenGaps).
    assert.deepEqual(await tab.eval(`(() => { const s = getComputedStyle(document.querySelector(".fm-head .fm-id")); return [s.borderTopStyle, s.borderTopLeftRadius]; })()`), ["dashed", "4px"]);
    // S-02's question is an outcome's: its part's number; S-01's card stays marked there.
    await tab.eval(`location.hash = "#S-02"`);
    await tab.until(`document.querySelector(".fm-id").textContent === "S-02" && document.querySelector(".fm-badge")`);
    assert.deepEqual(await open_(), { badges: ["2"], numbers: ["2"], head: false, cards: ["S-01"] });
    // Look mode shows none of it.
    await tab.goto(`${served}?look#S-01`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.equal(await tab.eval(`document.querySelectorAll(".fm-reply, .fm-bar, [contenteditable], .fm-choice:not(:disabled), .is-open").length`), 0);
  });

  test("a choice pressed is the answer, marked in the page's color; pressed again it goes; an answer written takes its place, and a choice the written one's", async () => {
    await fresh();
    await choose(PART_ASK, 0);
    assert.deepEqual(await answerOf(PART_ASK), { pressed: [NEXT_Q.choices[0]], noted: [NEXT_Q.choices[0]], reply: ["", false, "plaintext-only"] });
    assert.deepEqual(await tab.eval(`(() => { const s = getComputedStyle(document.querySelector(${q(`${PART_ASK} .fm-choice.is-noted`)})); return [s.borderTopStyle, s.borderTopColor, s.backgroundColor]; })()`), ["dashed", WANT, WANT_SOFT]);
    assert.deepEqual(await barOf(), [["fm-send", "보내기 1"], ["fm-copy", "복사"]]);
    assert.deepEqual(await kept(), [[{ screen: "S-01", part: "2", question: NEXT_Q.text, answer: NEXT_Q.choices[0] }]]);
    // Answered, part 2's number is a badge again; the screen's own question still has none.
    assert.deepEqual(await open_(), { badges: [], numbers: [], head: true, cards: ["S-01"] });

    await choose(PART_ASK, 1);
    assert.deepEqual((await answerOf(PART_ASK)).pressed, [NEXT_Q.choices[1]]);
    await choose(PART_ASK, 1);
    assert.deepEqual(await answerOf(PART_ASK), { pressed: [], noted: [], reply: ["", false, "plaintext-only"] });
    assert.equal(await barOf(), null);
    assert.deepEqual(await kept(), []);
    assert.deepEqual(await open_(), { badges: ["2"], numbers: ["2"], head: true, cards: ["S-01"] }, "the answer taken back");

    await choose(PART_ASK, 0);
    await typeInto(`${PART_ASK} .fm-reply`, "Back to the plans");
    await enter();
    assert.deepEqual(await answerOf(PART_ASK), { pressed: [], noted: [], reply: ["Back to the plans", true, "plaintext-only"] });
    assert.equal((await mark(`${PART_ASK} .fm-reply`)).line, UNDERLINE);
    assert.deepEqual(await kept(), [[{ screen: "S-01", part: "2", question: NEXT_Q.text, answer: "Back to the plans" }]]);
    await choose(PART_ASK, 1);
    assert.deepEqual(await answerOf(PART_ASK), { pressed: [NEXT_Q.choices[1]], noted: [NEXT_Q.choices[1]], reply: ["", false, "plaintext-only"] });

    // Esc keeps the answer it had; a written answer emptied goes.
    await typeInto(`${PART_ASK} .fm-reply`, "Nowhere");
    await escape();
    assert.deepEqual((await answerOf(PART_ASK)).pressed, [NEXT_Q.choices[1]]);
    await typeInto(`${SCREEN_ASK} .fm-reply`, "Staff");
    await enter();
    await typeInto(`${SCREEN_ASK} .fm-reply`, "");
    await enter();
    assert.deepEqual(await answerOf(SCREEN_ASK), { pressed: [], noted: [], reply: ["", false, "plaintext-only"] });
    assert.deepEqual(await barOf(), [["fm-send", "보내기 1"], ["fm-copy", "복사"]]);
  });

  test("a mark goes once every question of its place has an answer, and comes back with one taken away: a part's own and its outcomes', a screen's own, in its head, card and tab", async () => {
    await fresh();
    // A second question on S-02's part 2, its own: the part stays marked until both are answered.
    p.edit("fermata/screens/S-02.js", 'name: "Save again", kind: "button",', 'name: "Save again", kind: "button", unsure: "Save twice?",');
    await fresh();
    await sleep(500); // the last --show, which an opened page gets, names S-01
    const toS02 = async () => {
      await tab.eval(`location.hash = "#S-02"`);
      await tab.until(`document.querySelector(".fm-id").textContent === "S-02" && document.querySelector(".fm-badge")`);
    };
    await toS02();
    assert.deepEqual(await open_(), { badges: ["2"], numbers: ["2"], head: false, cards: ["S-01"] });
    await choose('.fm-row[data-row="2"] .fm-oc .fm-choices', 2);
    assert.deepEqual(await open_(), { badges: ["2"], numbers: ["2"], head: false, cards: ["S-01"] }, "one of two answered");
    await typeInto('.fm-row[data-row="2"] .fm-desc > .fm-note.is-unsure .fm-reply', "Once");
    await enter();
    assert.deepEqual(await open_(), { badges: [], numbers: [], head: false, cards: ["S-01"] }, "both answered");
    p.edit("fermata/screens/S-02.js", 'name: "Save again", kind: "button", unsure: "Save twice?",', 'name: "Save again", kind: "button",');
    await open(`${served}#S-01`); // the answer to a question gone goes too

    // Without flows.js (none given now), a tab per screen: S-01's tab is marked until its own
    // question is answered, and its card with flows.js.
    await tab.eval("fermata.flows([]), true");
    await tab.until(`document.querySelector(".fm-tabs")`);
    assert.deepEqual(await open_(), { badges: ["2"], numbers: ["2"], head: true, cards: ["S-01"] });
    await choose(PART_ASK, 0);
    await typeInto(`${SCREEN_ASK} .fm-reply`, "Staff only");
    await enter();
    assert.deepEqual(await open_(), { badges: [], numbers: [], head: false, cards: [] });
    await open(`${served}#S-01`);
    await toS02();
    assert.deepEqual(await open_(), { badges: [], numbers: [], head: false, cards: [] }, "S-01's card, with flows.js");
    assert.deepEqual(await barOf(), [["fm-send", "보내기 3"], ["fm-copy", "복사"]]);
  });

  test("Send: the server keeps the answers as --notes prints them, the page's copy the same, and shows them as sent, no longer to be changed", async () => {
    await open(`${served}#S-01`); // the answers of the test before, kept in the browser
    await tab.eval(`navigator.clipboard.writeText = (text) => { window.copied = text; return Promise.resolve(); }, true`);
    await click(".fm-copy");
    const text = await tab.until("window.copied");
    assert.equal(text, [
      "fermata notes: 3 from the page (fermata/)",
      `1  S-01, answer: ${q(SCREEN_Q)} → "Staff only"`,
      `2  S-01 part 2, answer: ${q(NEXT_Q.text)} → ${q(NEXT_Q.choices[0])}`,
      `3  S-02 part 2, outcome "failed", answer: ${q(FAILED_Q.text)} → "Ask"`,
    ].join("\n"));
    await click(".fm-send");
    await tab.until(`document.querySelector(".fm-sent:not([hidden])")`);
    assert.deepEqual(await barOf(), [["fm-sent", "보냄 3"]]);
    assert.deepEqual(JSON.parse(p.read(NOTES)).notes.map(({ id, at, ...note }) => note), [
      { screen: "S-01", question: SCREEN_Q, answer: "Staff only" },
      { screen: "S-01", part: "2", question: NEXT_Q.text, answer: NEXT_Q.choices[0] },
      { screen: "S-02", part: "2", outcome: "failed", question: FAILED_Q.text, answer: "Ask" },
    ]);
    const printed = await scriptAsync("serve.mjs", ["--notes", "fermata"], { cwd: p.root });
    assert.equal(printed.out.trim(), text, "the text Copy gave is what --notes prints");

    const sentNow = async () => {
      assert.deepEqual(await answerOf(SCREEN_ASK), { pressed: [], noted: [], reply: ["Staff only", true, null] });
      assert.deepEqual(await answerOf(PART_ASK), { pressed: [NEXT_Q.choices[0]], noted: [NEXT_Q.choices[0]], reply: null });
      assert.deepEqual(await tab.eval(`[...document.querySelectorAll(${q(`${PART_ASK} .fm-choice`)})].map((b) => [b.disabled, b.classList.contains("is-sent")])`), [[true, true], [true, false]]);
      await choose(PART_ASK, 1);
      assert.deepEqual((await answerOf(PART_ASK)).pressed, [NEXT_Q.choices[0]], "a sent answer stays");
    };
    await sentNow();
    await open(`${served}#S-01`);
    await tab.until(`document.querySelector(".fm-sent:not([hidden])")`);
    await sentNow();
    await scriptAsync("serve.mjs", ["--done", "fermata"], { cwd: p.root });
  });

  test("opened as a file: Copy gives the answers; the export's copy of the page shows the questions and their choices, with none picked and no line to write in", async () => {
    await open(`${file}#S-01`);
    await tab.eval("localStorage.clear(), true");
    await open(`${file}#S-01`);
    assert.equal(await barOf(), null);
    await choose(PART_ASK, 1);
    await typeInto(`${SCREEN_ASK} .fm-reply`, "Staff only");
    await enter();
    assert.deepEqual(await barOf(), [["fm-copy", "복사 2"]]);
    await tab.eval(`navigator.clipboard.writeText = (text) => { window.copied = text; return Promise.resolve(); }, true`);
    await click(".fm-copy");
    assert.equal(await tab.until("window.copied"), [
      "fermata notes: 2 from the page (fermata/)",
      `1  S-01, answer: ${q(SCREEN_Q)} → "Staff only"`,
      `2  S-01 part 2, answer: ${q(NEXT_Q.text)} → ${q(NEXT_Q.choices[1])}`,
    ].join("\n"));

    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const got = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true });\n})()`);
    const spec = `${got.head}${got.table}`;
    for (const text of [SCREEN_Q, NEXT_Q.text, ...NEXT_Q.choices]) assert.ok(spec.includes(text), text);
    assert.equal((spec.match(/class="fm-choice"/g) || []).length, 2);
    assert.ok(!/fm-reply|is-noted|is-sent|aria-pressed|contenteditable|Staff only/.test(spec), spec);
    assert.ok(!got.head.includes("fm-choices"), "the screen's question had no choices: no group is left");

    // A question the spec now asks otherwise: its answer not sent goes when the page opens.
    p.edit("fermata/screens/S-01.js", `unsure: ${q(SCREEN_Q)},`, 'unsure: "Who uses it?",');
    await open(`${file}#S-01`);
    assert.deepEqual(await kept(), [[{ screen: "S-01", part: "2", question: NEXT_Q.text, answer: NEXT_Q.choices[1] }]]);
    assert.deepEqual(await answerOf(SCREEN_ASK), { pressed: [], noted: [], reply: ["", false, "plaintext-only"] });
  });

  // The bar stays at the window's bottom right, over the spec. A question at the end of a screen's
  // table, the spec scrolled to its end, in a window 1280 by 800 and, the spec under the device, in
  // one 600 wide: no part of its choices or of the line to write in is under the bar. Last, as it
  // adds a question to S-02.
  for (const width of [1280, 600]) test(`the bar leaves the last question of a screen clear, the spec scrolled to its end in a window ${width}px wide: each choice and the line to write in, at its left, middle and right`, async () => {
    const BACK_Q = { text: "Back to the plans, or to where it came from?", choices: ["To the plans (Recommended)", "To where it came from"] };
    p.edit("fermata/screens/S-02.js", 'go: "S-01", from: "app/saved.js:15" }', `go: "S-01", unsure: ${q(BACK_Q)}, from: "app/saved.js:15" }`);
    await tab.send("Emulation.setDeviceMetricsOverride", { width, height: 800, deviceScaleFactor: 1, mobile: false });
    try {
      await open(`${file}#S-02`);
      await tab.eval("localStorage.clear(), true");
      await open(`${file}#S-02`);
      await choose('.fm-row[data-row="2"] .fm-oc .fm-choices', 2);
      assert.deepEqual(await barOf(), [["fm-copy", "복사 1"]]);
      await tab.eval(`(() => {
        const spec = document.querySelector(".fm-spec");
        spec.scrollTop = spec.scrollHeight;
        return true;
      })()`);
      await sleep(100);
      const parts = await tab.eval(`(() => {
        const group = document.querySelector(${q('.fm-row[data-row="4"] .fm-choices')});
        return [...group.children].map((el) => {
          const r = el.getBoundingClientRect();
          const y = r.top + r.height / 2;
          return [el.className, [r.left + 2, r.left + r.width / 2, r.right - 2].map((x) => {
            const hit = document.elementFromPoint(x, y);
            return Boolean(hit && el.contains(hit)) || (hit ? hit.className || hit.localName : "nothing");
          })];
        });
      })()`);
      assert.deepEqual(parts, [
        ["fm-choice", [true, true, true]],
        ["fm-choice", [true, true, true]],
        ["fm-edit fm-reply", [true, true, true]],
      ]);
    } finally {
      await tab.send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
      p.edit("fermata/screens/S-02.js", `go: "S-01", unsure: ${q(BACK_Q)}, from: "app/saved.js:15" }`, 'go: "S-01", from: "app/saved.js:15" }');
    }
  });
});
