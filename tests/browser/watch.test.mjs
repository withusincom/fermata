// Watch on the spec page, read from its DOM in a browser, with serve.mjs: a new spec's page, empty,
// then the spec's files on it as they are written, with no reload, the page going to the screen that
// changed and its first part that did standing out. A file that can't run changes nothing until it
// can. On the latest version the page stays on the latest. A screen the user goes to on their own
// turns Watch off: the page stays there, and Watch says which screen changed until it is pressed. A
// user in the middle of something is waited for, and what they wrote, picked and scrolled to stays.
// Back after a break, the page shows what is there then; from a server another took the place of, it
// goes to that one. Opened as a file, none of it.
// And Replay: the steps the spec went through, those before the page was opened, or serve.mjs started
// again, too, and of a spec written before any serve.mjs its screens in turn, shown one after another
// from the first, to read only; paused, stepped, and as fast as picked; and left, closed or by going anywhere, for
// the spec as it is then, with what was written meanwhile.
// What changed is drawn by a cursor in both, part by part, each text typed, until the user presses,
// scrolls or types; the screen and the spec are what they are all along.
// One browser for the whole file; each test has a spec and a serve.mjs of its own.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { appendFileSync, rmSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { SKILL, freePort, httpServer, project, script, scriptAsync, scriptEnv } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP, VERSION, VERSIONS, pickingVersion } from "./support.mjs";

const q = JSON.stringify;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const NEW = ["--lang", "en", "--title", "Book club screen spec"];

// ---------- what the spec's files hold ----------

// flows.js: [an entry page, { its features: their screens }] each.
const flows = (...pages) => `fermata.flows(${JSON.stringify(pages.map(([name, features]) => ({
  name, features: Object.entries(features).map(([feature, screens]) => ({ name: feature, goal: "It works.", status: "flow", screens })),
})), null, 2)});\n`;
const CLUBS = ["Clubs", { "Make a club": ["CLUB-01", "CLUB-02", "CLUB-03"] }];
const BOOKS = ["Books", { Read: ["BOOK-01"], Wanted: ["BOOK-02"] }];

// CLUB-01's file: a field and a button, and a const at its top, as an agent writes one.
const club = ({ limit = 12, name = "What the club is called.", next = "Keeps the name.", html = "", more = "" } = {}) => `const LIMIT = ${limit};

fermata.screen("CLUB-01", {
  name: "Name the club",
  purpose: "Give the club a name.",
  device: "phone",
  version: 1,
  updated: "2027-01-01",
  html: \`
    <input class="wf-input" data-n="1">
    <button type="button" class="wf-button" data-n="2">Next</button>${html}
  \`,
  items: {
    1: { name: "Name", kind: "input", desc: ${q(name)} },
    2: { name: "Next", kind: "button", desc: ${q(next)}, outcomes: [{ id: "next", type: "success", when: "pressed", go: "CLUB-02" }] },
  },${more}
  setup(screen) {
    screen.el(1).placeholder = \`Up to \${LIMIT} letters\`;
    screen.on(2, "click", () => screen.outcome("next"));
  },
});
`;
// Another screen: a title, and what else is given.
const plain = (id, name, more = {}) => `fermata.screen(${q(id)}, ${JSON.stringify({
  name, purpose: `${name}.`, device: "phone", version: 1, updated: "2027-01-01",
  html: `<h1 class="wf-title" data-n="1">${name}</h1>`, items: { 1: { name: "Title", kind: "display", desc: "Says where the user is." } }, ...more,
}, null, 2)});\n`;
const at = (id) => `fermata/screens/${id}.js`;
const TWO = { "fermata/flows.js": flows(CLUBS, BOOKS), [at("CLUB-01")]: club(), [at("CLUB-02")]: plain("CLUB-02", "How many") };

// serve.mjs at a terminal, resolved once it prints its address. At a free port unless one is given:
// serve.test.mjs, run at the same time, needs the default one.
async function startServe(cwd, ...args) {
  if (!args.includes("--port")) args.push("--port", String(await freePort()));
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [`${SKILL}/scripts/serve.mjs`, "fermata", ...args], { cwd, env: scriptEnv(), windowsHide: true });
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
    child.once("close", (code) => fail(new Error(`serve.mjs ended (${code}): ${out}${err}`)));
  });
}

describe("Watch on the spec page", { skip: SKIP, timeout: 480000 }, () => {
  let browser;
  let tab;

  before(async () => {
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
    // Whatever the system asks for: GitHub's Windows and macOS runners ask for less motion, and then no cursor draws.
    await tab.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  });
  after(() => browser?.close());

  // A page opened: what it can't run is noted, and the page itself, to tell it from one loaded again.
  const open = async (url) => {
    await tab.goto(url);
    await tab.until(`document.querySelector(".fm-page, .fm-overview")`);
    await tab.eval(`window.opened = true, window.errors = [], addEventListener("error", (event) => window.errors.push(event.message)), true`);
  };
  // A new spec as init.mjs makes it, and these files in it, served; and its page open.
  async function withServer(files, fn, ...args) {
    const p = project(null, {}, NEW);
    let server = null;
    try {
      for (const [path, text] of Object.entries(files)) p.write(path, text);
      server = await startServe(p.root, ...args);
      await fn(p, server);
    } finally {
      await server?.stop();
      p.remove();
    }
  }
  const withSpec = (files, hash, fn, ...args) => withServer(files, async (p, server) => {
    await open(`${server.address}${hash}`);
    await fn(p, server);
  }, ...args);

  const count = (selector) => tab.eval(`document.querySelectorAll(${q(selector)}).length`);
  const texts = (selector) => tab.eval(`[...document.querySelectorAll(${q(selector)})].map((el) => el.textContent)`);
  const limit = () => tab.eval(`document.querySelector(".fm-screen .wf-input").placeholder`);
  // Until an expression in the page gives this, compared then or after 20 s.
  async function until(expression, want, what) {
    let now;
    for (const stop = Date.now() + 20000; ;) {
      now = await tab.eval(expression);
      if (isDeepStrictEqual(now, want) || Date.now() > stop) break;
      await sleep(50);
    }
    assert.deepEqual(now, want, what);
  }
  // What shows: the screen (null: none), what Watch's button says, and whether it is on.
  const SHOWN = `(() => {
    const id = document.querySelector(".fm-head .fm-id");
    const button = document.querySelector(".fm-watch-btn");
    return [id && id.textContent, button.textContent, button.getAttribute("aria-pressed") === "true"];
  })()`;
  const shows = (screen, says, on, what) => until(SHOWN, [screen, says, on], what);
  // The part that stands out, in the spec and on the wireframe.
  const standsOut = (n, what) => until(`[".fm-table .fm-row.is-hot .fm-num", ".fm-badges .fm-badge.is-hot"].map((s) => [...document.querySelectorAll(s)].map((el) => el.textContent).join())`, [n, n], what);
  // How far what stands last on the line at the top, but for the screen's id and name, is from its right end.
  const offEnd = (selector) => tab.eval(`(() => {
    const line = document.querySelector(".fm-entries, .fm-tabs");
    return Math.round(line.getBoundingClientRect().right - parseFloat(getComputedStyle(line).paddingRight) - document.querySelector(${q(selector)}).getBoundingClientRect().right);
  })()`);
  const samePage = async () => assert.equal(await tab.eval("window.opened"), true, "the page wasn't loaded again");

  // ----- what a user does: with the mouse and the keys, as the page can tell those from a script's -----

  const press = async (selector) => {
    const [x, y] = await tab.eval(`(() => { const el = document.querySelector(${q(selector)}); el.scrollIntoView({ block: "nearest" }); const r = el.getBoundingClientRect(); return [r.left + Math.min(r.width / 2, 20), r.top + r.height / 2]; })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
  };
  const key = async (name, keyCode, text) => {
    for (const type of ["keyDown", "keyUp"]) await tab.send("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: keyCode, ...(text && type === "keyDown" ? { text } : {}) });
  };
  // Until the page has heard of it: the browser answers before that.
  const wheel = async () => {
    await tab.eval(`window.wheeled = false, addEventListener("wheel", (event) => { window.wheeled = event.isTrusted; }, { once: true, passive: true }), true`);
    await tab.send("Input.dispatchMouseEvent", { type: "mouseWheel", x: 900, y: 600, deltaX: 0, deltaY: 8 });
    await tab.until("window.wheeled");
  };
  const desc = (n) => `.fm-row[data-row="${n}"] .fm-desc > .fm-fields > dd`;
  const says = (n) => tab.eval(`document.querySelector(${q(`${desc(n)} .fm-line`)}).textContent`);
  // A text of the table typed over, and not ended.
  const typeOver = async (selector, text) => {
    await press(selector);
    await tab.until(`document.activeElement.isContentEditable`);
    await tab.eval(`document.execCommand("selectAll")`);
    await tab.send("Input.insertText", { text });
  };
  const notes = () => tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-notes:")).flatMap((k) => JSON.parse(localStorage.getItem(k)).notes)`);

  // ---------- from the first file on ----------

  test("a new spec: its title and Watch at the top, and an empty device; then flows.js, and the first screen, as each is written", async (t) => {
    t.diagnostic(`browser: ${browser.program}`);
    await withSpec({}, "", async (p) => {
      const line = `[...document.querySelector(".fm-tabs").children].filter((el) => el.getClientRects().length && el.textContent).map((el) => [el.className, el.textContent])`;
      assert.deepEqual(await tab.eval(line), [["fm-doc", "Book club screen spec"], ["fm-watch-btn", "Watch"]]);
      assert.equal(await offEnd(".fm-watch-btn"), 0);
      assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-doc-rule")).display`), "none", "no rule with nothing after it");
      await shows(null, "Watch", true);
      const empty = `(() => {
        const r = document.querySelector(".fm-page.is-empty > .fm-stage > .fm-device.is-empty").getBoundingClientRect();
        return { width: r.width, height: r.height, middle: r.left + r.width / 2, text: document.querySelector(".fm-page").innerText.trim() };
      })()`;
      assert.deepEqual(await tab.eval(empty), { width: 375, height: 640, middle: 640, text: "" });

      p.write("fermata/flows.js", flows(CLUBS, BOOKS));
      await until(`[...document.querySelectorAll(".fm-entry, .fm-feature")].map((el) => el.textContent)`, ["Clubs", "Books", "Make a club"]);
      await until(`[...document.querySelector(".fm-entries").children].map((el) => el.classList[0])`, ["fm-doc", "fm-flow-link", "fm-watch-btn", "fm-replay-open", "fm-here"]);
      assert.equal(await offEnd(".fm-replay-open"), 0);
      assert.deepEqual(await tab.eval(empty), { width: 375, height: 640, middle: 640, text: "" });

      p.write(at("CLUB-01"), club());
      await shows("CLUB-01", "Watch", true);
      assert.deepEqual([await tab.eval("location.hash"), await count(".is-empty"), await limit()], ["#CLUB-01", 0, "Up to 12 letters"]);
      p.write(at("CLUB-02"), plain("CLUB-02", "How many"));
      await shows("CLUB-02", "Watch", true, "the next one written");
      assert.deepEqual(await texts(".fm-hot, .fm-row.is-hot .fm-num"), [], "all of it is new, so no part of it stands out");
      await samePage();
      assert.deepEqual(await tab.eval("window.errors"), []);
    });
  });

  test("a screen written again, a const at its top and all: as it is now, the first part that changed standing out; a new number does too, and a screen that only says more of itself has none", async () => {
    await withSpec(TWO, "#CLUB-01", async (p) => {
      assert.equal(await limit(), "Up to 12 letters");
      p.write(at("CLUB-01"), club({ limit: 15, next: "Keeps the name and goes on." }));
      await standsOut("2");
      assert.equal(await limit(), "Up to 15 letters");
      assert.equal(await says(2), "Keeps the name and goes on.");
      p.write(at("CLUB-01"), club({ limit: 15, next: "Keeps the name and goes on.", html: '\n    <p class="wf-meta" data-n="3">You can change it later</p>' }));
      await until(`[...document.querySelectorAll(".fm-badges .fm-badge.is-hot")].map((el) => el.textContent)`, ["3"], "on the wireframe first: the table has no row for it yet");
      p.write(at("CLUB-01"), club({ limit: 20, next: "Keeps the name and goes on." }).replace("Give the club a name.", "Give it a name."));
      await until(`document.querySelector(".fm-own").textContent.includes("Give it a name.")`, true);
      assert.deepEqual([await limit(), await count(".is-hot")], ["Up to 20 letters", 0]);
      await samePage();
      assert.deepEqual(await tab.eval("window.errors"), []);
    });
  });

  test("a file that can't run leaves the screen as it was, and is asked for once, not again as others change; once it can, it shows", async () => {
    await withSpec(TWO, "#CLUB-01", async (p) => {
      p.write(at("CLUB-01"), `const LIMIT = ;\n${club({ limit: 15 })}`);
      await until("window.errors.length", 1);
      await shows("CLUB-01", "Watch", true);
      assert.deepEqual([await limit(), await says(2)], ["Up to 12 letters", "Keeps the name."]);
      p.write(at("CLUB-03"), plain("CLUB-03", "Ready"));
      await shows("CLUB-03", "Watch", true, "the others still come");
      p.write("fermata/flows.js", "fermata.flows([{ name: ");
      await until("window.errors.length", 2);
      assert.deepEqual(await texts(".fm-entry"), ["Clubs", "Books"]);
      p.write(at("CLUB-01"), club({ limit: 15 }));
      await shows("CLUB-01", "Watch", true);
      assert.equal(await limit(), "Up to 15 letters");
      assert.equal(await tab.eval(`performance.getEntriesByType("resource").filter((e) => e.name.includes("/__fermata/watch?") && e.name.includes("CLUB-01")).length`), 2, "the one that can't run, and the one that can");
      await samePage();
    });
  });

  // ---------- versions ----------

  test("version.mjs keeps a version, and another: the page is on the latest all along, where notes can be written; on one kept before it stays there, until Watch takes it to what changed", async () => {
    await withSpec(TWO, "#CLUB-01", async (p) => {
      const keep = (note) => {
        const run = script("version.mjs", ["fermata", "--note", note], p.root);
        assert.equal(run.code, 0, run.out + run.err);
      };
      const listed = async () => (await tab.eval(VERSIONS)).map(([num]) => num).join();
      const canWrite = () => count(".fm-row .fm-edit[contenteditable]");
      assert.equal(await tab.eval(VERSION), null);
      keep("Longer names");
      await until(VERSION, "2");
      assert.equal(await listed(), "v2,v1");
      assert.ok(await canWrite());
      p.write(at("CLUB-01"), club({ limit: 15, name: "What it is called." }));
      await standsOut("1");
      assert.deepEqual(await texts(".fm-row .fm-num.is-ver-mod"), ["1"], "what v2 changed");
      keep("Shorter names");
      await until(VERSION, "3");
      assert.equal(await listed(), "v3,v2,v1");
      assert.deepEqual([await says(1), await limit(), await count(".fm-num.is-ver-mod")], ["What it is called.", "Up to 15 letters", 0]);
      assert.ok(await canWrite());
      await shows("CLUB-01", "Watch", true);

      // v1, as the user picks it: read there, whatever is written meanwhile.
      await tab.eval(pickingVersion(1));
      await until(VERSION, "1");
      p.write(at("CLUB-01"), club({ limit: 10, name: "A short name." }));
      await shows("CLUB-01", "Watch · CLUB-01", true);
      assert.deepEqual([await tab.eval(VERSION), await listed(), await says(1), await limit(), await canWrite()], ["1", "v3,v2,v1", "What the club is called.", "Up to 12 letters", 0]);
      await press(".fm-watch-btn");
      await shows("CLUB-01", "Watch · CLUB-01", false);
      await press(".fm-watch-btn");
      await shows("CLUB-01", "Watch", true);
      await standsOut("1");
      assert.deepEqual([await tab.eval(VERSION), await listed(), await says(1), await limit()], ["3", "v3,v2,v1", "A short name.", "Up to 10 letters"]);
      rmSync(p.path("fermata/versions.js"));
      await until(VERSION, null, "no versions any more");
      assert.ok(await canWrite());
      await samePage();
    });
  });

  // ---------- Replay ----------

  const OPEN = ".fm-replay-open";
  // Writes a file of the spec, and waits until serve.mjs has the step it makes.
  async function step(p, server, path, text) {
    const steps = async () => (await (await fetch(`${server.address}__fermata/watch?steps=1`)).json()).steps.length;
    const before = await steps();
    p.write(path, text);
    for (const stop = Date.now() + 10000; await steps() === before;) {
      assert.ok(Date.now() < stop, `no step for ${path}`);
      await sleep(20);
    }
  }
  // The same spec, step by step: empty, flows.js, CLUB-01, CLUB-02, and CLUB-01 with another name.
  const STEPS = [["fermata/flows.js", flows(CLUBS, BOOKS)], [at("CLUB-01"), club()], [at("CLUB-02"), plain("CLUB-02", "How many")], [at("CLUB-01"), club({ limit: 15, name: "What it is called." })]];
  const withSteps = (hash, fn, steps = STEPS, ...args) => withServer({}, async (p, server) => {
    for (const [path, text] of steps) await step(p, server, path, text);
    await open(`${server.address}${hash}`);
    await tab.until(`document.querySelector(${q(OPEN)})`);
    await fn(p, server);
  }, ...args);
  // What a replay shows: its step, the screen (null: none), the entry pages, and the part that stands out.
  const FRAME = `(() => {
    const text = (s) => [...document.querySelectorAll(s)].map((el) => el.textContent).join();
    return [text(".fm-replay-step") || null, text(".fm-head .fm-id") || null, text(".fm-entry"), text(".fm-table .fm-row.is-hot .fm-num")];
  })()`;
  const frame = (want, what) => until(FRAME, want, what);
  const shown = (n, of = 5) => [`${n}/${of}`, ...[[null, "", ""], [null, "Clubs,Books", ""], ["CLUB-01", "Clubs,Books", ""], ["CLUB-02", "Clubs,Books", ""], ["CLUB-01", "Clubs,Books", "1"]][n - 1]];
  const plays = (says, what) => until(`document.querySelector(".fm-replay-play").getAttribute("aria-label")`, says, what);
  const focused = (name, what) => until("document.activeElement.className", name, what);
  // ▶ pressed, and paused at this step: with the keys, as the bar moves while the menus come in.
  const pausedAt = async (n) => {
    await press(OPEN);
    await focused("fm-replay-play");
    await key("Enter", 13, "\r");
    await plays("Play");
    const now = async () => Number((await texts(".fm-replay-step"))[0].split("/")[0]);
    for (let i = await now(); i !== n; i = await now()) await key(...(i < n ? ["ArrowRight", 39] : ["ArrowLeft", 37]));
  };
  // Does this in the page every few ms from here on; stopped, once more, and gives what an expression says.
  const watching = (what) => tab.eval(`window.look = () => { ${what} }, window.looking = setInterval(look, 10), true`);
  const watched = (expression) => tab.eval(`clearInterval(looking), look(), ${expression}`);
  // The window at this size, once the page has heard of it and is drawn again.
  const size = async (width, height) => {
    await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await until("[innerWidth, innerHeight]", [width, height]);
    await tab.eval("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))");
  };
  // The list of speeds: where it is, [the gap under its button, how far its middle and its arrow are from
  // that button's], and its lines, the one marked, the one with the focus and whether its button says it is
  // open; null while it isn't.
  const SPEEDS = `(() => {
    const box = document.querySelector(".fm-replay-menu");
    const button = document.querySelector(".fm-replay-speed");
    if (!box) return null;
    const r = box.getBoundingClientRect();
    const b = button.getBoundingClientRect();
    const middle = (b.left + b.right) / 2;
    const arrow = r.left + box.clientLeft + parseFloat(getComputedStyle(box, "::before").left);
    const says = (s) => [...box.querySelectorAll(s)].map((el) => el.textContent);
    return { at: [r.top - b.bottom, (r.left + r.right) / 2 - middle, arrow - middle].map((n) => Math.round(n)), lines: says('[role="option"]'), on: says('[aria-selected="true"]'), focus: says(":focus"), expanded: button.getAttribute("aria-expanded") };
  })()`;
  const speeds = (on, focus = on) => ({ at: [7, 0, 0], lines: ["0.5×", "0.75×", "1×", "1.5×", "2×"], on: [on], focus: [focus], expanded: "true" });
  // One picked there with the mouse: the list opens under its button, and is gone.
  const pickSpeed = async (speed) => {
    const on = (await texts(".fm-replay-speed"))[0];
    await press(".fm-replay-speed");
    assert.deepEqual(await tab.eval(SPEEDS), speeds(on));
    await press(`.fm-replay-opt[data-speed="${speed}"]`);
    assert.deepEqual([await tab.eval(SPEEDS), await texts(".fm-replay-speed"), await tab.eval("document.activeElement.className")], [null, [`${speed}×`], "fm-replay-speed"]);
  };
  const over = async (what) => assert.deepEqual([await count(".fm-replay-bar"), await count(OPEN)], [0, 1], what);

  test("▶ comes beside Watch with the spec's second step, and is there for those before the page was opened; it shows them from the first, each on the screen it changed, a file that couldn't run left out, and stops at the last", async () => {
    await withServer({}, async (p, server) => {
      await open(server.address);
      await sleep(500);
      assert.equal(await count(`${OPEN}, .fm-replay-bar`), 0, "nothing to show yet");
      await step(p, server, ...STEPS[0]);
      await until(`(() => { const el = document.querySelector(".fm-watch-btn").nextElementSibling; return [el.className, el.textContent, el.title, el.getAttribute("aria-label")]; })()`, ["fm-replay-open", "▶", "Replay", "Replay"]);
      for (const one of [STEPS[1], STEPS[2], [at("CLUB-01"), "fermata.screen("], STEPS[3]]) await step(p, server, ...one);

      await open(`${server.address}#CLUB-02`);
      await tab.until(`document.querySelector(${q(OPEN)})`);
      const asked = () => tab.eval(`performance.getEntriesByType("resource").filter((e) => e.name.includes("/__fermata/watch?file=")).length`);
      assert.equal(await asked(), 0, "no file of a step before is asked for until it is pressed");
      // Each thing the page shows from here on, as it comes.
      await tab.eval("window.seen = [], true");
      await watching(`const now = JSON.stringify(${FRAME}); if (now !== seen.at(-1)) seen.push(now);`);
      await press(OPEN);
      await frame(shown(5));
      await plays("Play", "stopped at the last, its bar still there");
      const seen = (await watched("seen")).map((text) => JSON.parse(text)).filter(([says]) => says);
      assert.deepEqual(seen, [1, 2, 3, 4, 5].map((n) => shown(n)));
      assert.equal(await limit(), "Up to 15 letters");
      assert.equal(await asked(), 2, "the one that can't run and the one before; the rest the page had");
      assert.equal(await tab.eval("window.errors.length"), 1, "the one that can't run");
      assert.deepEqual(await tab.eval("[location.hash, document.title]"), ["#CLUB-02", "Book club screen spec"]);

      // Pressed at the last, from the first again; with nothing more to load.
      await press(".fm-replay-play");
      await plays("Pause");
      await frame(shown(1));
      await frame(shown(3));
      assert.equal(await asked(), 2);
      await press(".fm-replay-close");
      await shows("CLUB-02", "Watch", true, "back where the page was");
      await over();
      await samePage();
    });
  });

  test("a spec written before serve.mjs started has ▶ at once, which draws its screens in turn; with serve.mjs started again, another runtime/ there too, it has those steps and the one written in between", async () => {
    const p = project(null, {}, NEW);
    let server = null;
    try {
      for (const [path, text] of Object.entries(TWO)) p.write(path, text);
      server = await startServe(p.root);
      await open(`${server.address}#CLUB-02`);
      await tab.until(`document.querySelector(${q(OPEN)})`);
      // Each step as it comes, and of each the longest text the cursor was typing.
      const played = async (want) => {
        await tab.eval("window.seen = [], window.typed = {}, true");
        await watching(`const now = JSON.stringify(${FRAME}); if (now !== seen.at(-1)) seen.push(now);
          const typing = document.querySelector(".fm-actor-cursor") && document.querySelector(".fm-actor-type");
          const says = document.querySelector(".fm-replay-step")?.textContent;
          if (says && typing && typing.textContent.length > (typed[says] || "").length) typed[says] = typing.textContent;`);
        await press(OPEN);
        await frame(want.at(-1));
        await plays("Play", "stopped at the last");
        const { seen, typed } = await watched("({ seen, typed })");
        assert.deepEqual(seen.map((text) => JSON.parse(text)).filter(([says]) => says), want);
        return typed;
      };
      const before = [["1/3", null, "Clubs,Books", ""], ["2/3", "CLUB-01", "Clubs,Books", ""], ["3/3", "CLUB-02", "Clubs,Books", ""]];
      const typed = await played(before);
      assert.deepEqual(Object.keys(typed), ["2/3", "3/3"], "typed by the cursor, a screen at a time");
      await press(".fm-replay-close");
      await shows("CLUB-02", "Watch", true, "the spec as it is now");
      await over();
      assert.deepEqual(await tab.eval("window.errors"), []);

      await step(p, server, at("CLUB-01"), club({ limit: 15, name: "What it is called." }));
      await server.stop();
      appendFileSync(p.path("fermata/runtime/fermata.css"), "\n/* another */\n");
      server = await startServe(p.root);
      await open(`${server.address}#CLUB-02`);
      await tab.until(`document.querySelector(${q(OPEN)})`);
      await played([...before.map(([says, ...rest]) => [says.replace("/3", "/4"), ...rest]), ["4/4", "CLUB-01", "Clubs,Books", "1"]]);
      assert.equal(await limit(), "Up to 15 letters");
      await press(".fm-replay-close");
      await shows("CLUB-02", "Watch", true);
      await over();
      assert.deepEqual(await tab.eval("window.errors"), []);
    } finally {
      await server?.stop();
      p.remove();
    }
  });

  test("of a spec written before, a unit with no screen listed first isn't drawn first: the first screen is, the unit in the menus by then, and it has no step; with one screen alone, it comes after it", async () => {
    const rule = plain("RULE-01", "Everywhere", { device: "none", html: undefined });
    const RULES = ["Rules", { Shared: ["RULE-01"] }];
    const playsAs = async (files, want) => withServer(files, async (p, server) => {
      await open(`${server.address}#CLUB-01`);
      await tab.until(`document.querySelector(${q(OPEN)})`);
      await tab.eval("window.seen = [], true");
      await watching(`const now = JSON.stringify([...${FRAME}.slice(0, 2), document.querySelectorAll(".fm-page.is-none").length]); if (now !== seen.at(-1)) seen.push(now);`);
      await press(OPEN);
      await until(`document.querySelector(".fm-replay-step")?.textContent`, want.at(-1)[0]);
      await plays("Play", "stopped at the last");
      assert.deepEqual((await watched("seen")).map((text) => JSON.parse(text)).filter(([says]) => says), want);
      assert.deepEqual(await tab.eval("window.errors"), []);
    });
    const spec = { ...TWO, "fermata/flows.js": flows(RULES, CLUBS), [at("RULE-01")]: rule };
    await playsAs(spec, [["1/3", null, 0], ["2/3", "CLUB-01", 0], ["3/3", "CLUB-02", 0]]);
    const { [at("CLUB-02")]: gone, ...alone } = spec;
    await playsAs(alone, [["1/3", null, 0], ["2/3", "CLUB-01", 0], ["3/3", "RULE-01", 1]]);
  });

  test("paused it stays; ‹ and › go a step back and on, and keep the keyboard's focus at either end; the arrows do too", async () => {
    await withSteps("#CLUB-02", async () => {
      const ends = () => tab.eval(`[".fm-replay-prev", ".fm-replay-next"].map((s) => document.querySelector(s).getAttribute("aria-disabled"))`);
      await tab.eval(`document.querySelector(${q(OPEN)}).focus(), true`);
      await key("Enter", 13, "\r");
      await focused("fm-replay-play");
      await key("Enter", 13, "\r");
      await plays("Play");
      await focused("fm-replay-play");
      const at = await tab.eval(FRAME);
      await sleep(2600);
      assert.deepEqual(await tab.eval(FRAME), at, "longer than a step");

      await tab.eval(`document.querySelector(".fm-replay-next").focus(), true`);
      for (let n = Number(at[0][0]) + 1; n <= 5; n++) {
        await key("Enter", 13, "\r");
        await frame(shown(n));
      }
      assert.deepEqual(await ends(), ["false", "true"]);
      await key("Enter", 13, "\r");
      await frame(shown(5));
      await focused("fm-replay-next");
      for (const n of [4, 3, 2, 1]) {
        await key("ArrowLeft", 37);
        await frame(shown(n));
      }
      assert.deepEqual(await ends(), ["true", "false"]);
      await key("ArrowLeft", 37);
      await key("ArrowRight", 39);
      await frame(shown(2));
      await focused("fm-replay-next");

      // A step while it plays pauses it; played on, it goes on from there.
      await press(".fm-replay-play");
      await plays("Pause");
      await press(".fm-replay-next");
      await plays("Play");
      await press(".fm-replay-play");
      await frame(shown(5));

      // On a narrow window the line at the top scrolls sideways: the bar is in view at each step.
      await size(375, 800);
      for (const n of [4, 3, 2, 1]) {
        await key("ArrowLeft", 37);
        await frame(shown(n));
        const [left, right] = await tab.eval(`(() => { const r = document.querySelector(".fm-replay-bar").getBoundingClientRect(); return [r.left, r.right]; })()`);
        assert.ok(left >= 0 && right <= 375, `step ${n}: ${left} to ${right}`);
      }
      await size(1280, 900);
      assert.deepEqual(await tab.eval("window.errors"), []);
      await samePage();
    });
  });

  test("its buttons stay where they are from step to step, whatever screen each is on and how far down it its part is", async () => {
    // Twelve parts, so the last one's row has the screen's head out of view.
    const long = (id, name, n, desc) => `fermata.screen(${q(id)}, ${q({
      name, purpose: "A case.", device: "phone", version: 1, updated: "2027-01-01",
      html: Array.from({ length: 12 }, (_, i) => `<button type="button" class="wf-button" data-n="${i + 1}">Part ${i + 1}</button>`).join(""),
      items: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, { name: `Part ${i + 1}`, kind: "button", desc: i + 1 === n ? desc : "Goes on.", rules: ["One rule", "Another"] }])),
    })});\n`;
    const wide = "How many people can be in it";
    const steps = [
      ["fermata/flows.js", flows(CLUBS)], [at("CLUB-01"), long("CLUB-01", "Name")], [at("CLUB-02"), long("CLUB-02", wide)],
      [at("CLUB-01"), long("CLUB-01", "Name", 12, "Says more.")], [at("CLUB-02"), long("CLUB-02", wide, 12, "Says more.")], [at("CLUB-01"), long("CLUB-01", "Name", 1, "Says more.")],
    ];
    await withSteps("#CLUB-01", async () => {
      await pausedAt(4);
      const places = [];
      for (const [step, screen, n] of [[5, "CLUB-01", "12"], [6, "CLUB-02", "12"], [7, "CLUB-01", "1"]]) {
        await press(".fm-replay-next");
        await until(`[".fm-replay-step", ".fm-head .fm-id", ".fm-table .fm-row.is-hot .fm-num"].map((s) => document.querySelector(s)?.textContent)`, [`${step}/7`, screen, n]);
        // Once its row is in view, the spec scrolled to it.
        await tab.until(`(() => { const r = document.querySelector(".fm-table .fm-row.is-hot .fm-row-head").getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()`);
        await sleep(100);
        places.push(await tab.eval(`document.querySelector(".fm-replay-next").getBoundingClientRect().left`));
      }
      assert.deepEqual(places, Array(3).fill(places[0]));
      assert.ok(await tab.eval(`document.querySelector(".fm-spec").scrollHeight > document.querySelector(".fm-spec").clientHeight + 300`));
      // Closed, and the spec scrolled: the screen's id and name are at the line's end.
      await press(".fm-replay-close");
      await over();
      await tab.eval(`document.querySelector(".fm-spec").scrollTop = 1e5, true`);
      await until(`document.querySelector(".fm-here.is-on")?.textContent`, "CLUB-01Name");
    }, steps);
  });

  test("the speed picked from the list its button opens is how fast it plays at once, with no pause, and stays picked in the tab; no button moves for it", async () => {
    await withSteps("#CLUB-02", async () => {
      // How long the steps from the second to the last take, as the page shows them.
      const taken = async () => {
        await tab.eval("window.at = {}, window.last = null, true");
        await watching(`const says = document.querySelector(".fm-replay-step").textContent; if (says !== last) at[last = says] = performance.now();`);
        await press(".fm-replay-play");
        await frame(shown(5));
        await plays("Play", "the last is drawn too before it stops: pressed sooner, it would pause");
        return watched(`at["5/5"] - at["2/5"]`);
      };
      await pausedAt(5);
      assert.deepEqual([await texts(".fm-replay-speed"), await tab.eval(SPEEDS)], [["1×"], null]);
      const slow = await taken();
      await pickSpeed(2);
      const fast = await taken();
      assert.ok(slow > 5900 && fast > 2900 && fast < slow * 0.75, `three steps: ${slow} ms, then ${fast} ms`);

      const places = [];
      for (const speed of [1.5, 1, 0.75, 0.5]) {
        await pickSpeed(speed);
        places.push(await tab.eval(`[...document.querySelectorAll(".fm-replay-bar > *")].map((el) => el.getBoundingClientRect().left)`));
      }
      assert.deepEqual(places, Array(4).fill(places[0]));
      await press(".fm-replay-play");
      await frame(shown(2));
      await sleep(2600);
      assert.deepEqual(await tab.eval(FRAME), shown(2), "longer than a step at 1×");
      for (const speed of [0.75, 1.5, 2]) { await pickSpeed(speed); await plays("Pause", `${speed}×, and on`); }
      await frame(shown(5));
      await tab.send("Page.reload");
      await until("Boolean(window.opened)", false);
      await tab.until(`document.querySelector(${q(OPEN)})`);
      await press(OPEN);
      await until(`document.querySelector(".fm-replay-bar .fm-replay-speed")?.textContent`, "2×");
      await press(".fm-replay-speed");
      assert.deepEqual(await tab.eval(SPEEDS), speeds("2×"));
      await tab.eval("sessionStorage.clear(), true");
    });
  });

  test("the list of speeds from the keyboard: an arrow opens it, the arrows, Home and End go through it, Enter and Space pick, Tab goes on from its button; Esc closes it alone, and the replay once it is closed", async () => {
    await withSteps("#CLUB-02", async () => {
      const ARROWS = { ArrowDown: 40, ArrowUp: 38, Home: 36, End: 35 };
      const go = (name) => key(name, ARROWS[name]);
      const on = async () => (await tab.eval(SPEEDS))?.focus.join();
      await pausedAt(3);
      await press(".fm-replay-play");
      await plays("Pause");
      await tab.eval(`document.querySelector(".fm-replay-speed").focus(), true`);
      assert.deepEqual(await tab.eval(`["aria-haspopup", "aria-expanded", "aria-controls"].map((name) => document.querySelector(".fm-replay-speed").getAttribute(name))`), ["listbox", "false", "fm-replay-menu"]);
      await go("ArrowDown");
      assert.deepEqual(await tab.eval(SPEEDS), speeds("1×"));
      assert.deepEqual(await tab.eval(`(() => { const el = document.querySelector(".fm-replay-menu"); return [el.parentElement === document.body, el.id, el.getAttribute("role"), el.getAttribute("aria-label")]; })()`), [true, "fm-replay-menu", "listbox", "Playback speed"]);
      const went = [];
      for (const name of ["ArrowDown", "ArrowDown", "ArrowDown", "Home", "ArrowUp", "End", "ArrowUp"]) { await go(name); went.push(await on()); }
      assert.deepEqual(went, ["1.5×", "2×", "2×", "0.5×", "0.5×", "2×", "1.5×"]);
      await key("Enter", 13, "\r");
      assert.deepEqual([await tab.eval(SPEEDS), await texts(".fm-replay-speed")], [null, ["1.5×"]]);
      await focused("fm-replay-speed");
      await go("ArrowUp");
      await go("Home");
      await key(" ", 32, " ");
      assert.deepEqual([await tab.eval(SPEEDS), await texts(".fm-replay-speed"), await tab.eval(`sessionStorage.getItem("fermata-replay-speed")`)], [null, ["0.5×"], "0.5"]);
      await focused("fm-replay-speed");
      await plays("Pause", "it plays on all the while");

      await go("ArrowDown");
      await key("Tab", 9);
      assert.equal(await tab.eval(SPEEDS), null);
      await focused("fm-replay-close");

      await press(".fm-replay-speed");
      await key("Escape", 27);
      assert.equal(await tab.eval(SPEEDS), null);
      await focused("fm-replay-speed");
      await sleep(200);
      assert.equal(await count(".fm-replay-bar"), 1, "Esc closed the list alone");
      await plays("Pause");
      await key("Escape", 27);
      await until("document.querySelectorAll('.fm-replay-bar').length", 0);
      await over();
      await focused("fm-replay-open");
      assert.deepEqual(await tab.eval("window.errors"), []);
      await tab.eval("sessionStorage.clear(), true");
    });
  });

  test("the list of speeds stays open from step to step, under its button and with the focus where it was; a press elsewhere, another list, the line scrolled, the window resized and the replay's end close it", async () => {
    await withSteps("#CLUB-02", async (p) => {
      const open = async () => { await press(".fm-replay-speed"); assert.ok(await tab.eval(SPEEDS)); };
      const isClosed = (what) => until(SPEEDS, null, what);
      // At each step to the last, as the replay plays on and stops; at 375px the line at the top scrolls sideways.
      for (const width of [1280, 375]) {
        await size(width, 800);
        await pausedAt(1);
        await pickSpeed(2);
        await press(".fm-replay-play");
        await frame(shown(1));
        await open();
        await key("ArrowUp", 38);
        for (const n of [2, 3, 4, 5]) {
          await frame(shown(n));
          await sleep(150); // the line's scroll is heard of a frame later
          assert.deepEqual(await tab.eval(SPEEDS), speeds("2×", "1.5×"), `step ${n} at ${width}px`);
        }
        await plays("Play");
        assert.deepEqual(await tab.eval(SPEEDS), speeds("2×", "1.5×"), "stopped at the last");
        await key("Enter", 13, "\r");
        assert.deepEqual([await tab.eval(SPEEDS), await texts(".fm-replay-speed")], [null, ["1.5×"]]);
        await focused("fm-replay-speed");
        if (width === 375) {
          await open();
          await tab.eval(`document.querySelector(".fm-entries").scrollBy(-20, 0), true`);
          await isClosed("the line scrolled");
        }
        await press(".fm-replay-close");
        await over();
      }
      await size(1280, 900);

      await pausedAt(4);
      await open();
      await press(".fm-replay-speed");
      await isClosed("its button again");
      await open();
      await press(".fm-head h1");
      await isClosed("a press elsewhere");
      assert.equal(await count(".fm-replay-bar"), 1);
      await open();
      await size(1200, 900);
      await isClosed("the window resized");
      await size(1280, 900);
      await open();
      await press(".fm-replay-close");
      await over();
      await isClosed("the replay closed");

      // A list of another button's in its place.
      const run = script("version.mjs", ["fermata", "--note", "Longer names"], p.root);
      assert.equal(run.code, 0, run.out + run.err);
      await until(VERSION, "2");
      await press(OPEN);
      await until(`document.querySelector(".fm-replay-step")?.textContent`, "6/6");
      await open();
      await tab.eval(`document.querySelector(".fm-ver-pick").click(), true`);
      assert.deepEqual([await tab.eval(SPEEDS), await count(".fm-ver-menu")], [null, 1]);
      await tab.eval(`document.querySelector(".fm-replay-speed").click(), true`);
      assert.deepEqual([Boolean(await tab.eval(SPEEDS)), await count(".fm-ver-menu")], [true, 0]);
      assert.deepEqual(await tab.eval("window.errors"), []);
      await samePage();
      await tab.eval("sessionStorage.clear(), true");
    });
  });

  test("a replay is to read only: no text to change, no talk box, no + and no App; it has the title of its step, and the address and the window's title stay; then all is there again, a note not sent too", async () => {
    const app = await httpServer((req, res) => { res.writeHead(200, { "content-type": "text/html" }); res.end("<!doctype html><title>Clubs</title><p>The app</p>"); });
    const [list, first, second] = STEPS;
    const withApp = (more) => club({ ...more, more: '\n  source: "src/club.js",\n  url: "/club",' });
    try {
      await withSteps("#CLUB-01", async (p, server) => {
        await step(p, server, "fermata/index.html", p.read("fermata/index.html").replaceAll("Book club screen spec", "Reading club screen spec"));
        await until("document.title", "Reading club screen spec");
        const tools = `[".fm-edit[contenteditable]", ".fm-add", ".fm-view", ".fm-ask", ".fm-spec .is-noted"].map((s) => document.querySelectorAll(s).length > 0)`;
        await typeOver(desc(2), "Goes on.");
        await key("Enter", 13, "\r");
        assert.deepEqual(await tab.eval(tools), [true, true, true, false, true]);
        await pausedAt(3);
        assert.deepEqual(await tab.eval(tools), [false, false, false, false, false]);
        assert.deepEqual(await texts(".fm-doc"), ["Book club screen spec"]);
        assert.deepEqual(await tab.eval("[location.hash, document.title]"), ["#CLUB-01", "Reading club screen spec"]);
        await press('.fm-row[data-row="1"] .fm-num');
        await press(desc(1));
        await key("x", 88, "x");
        assert.deepEqual(await tab.eval(tools), [false, false, false, false, false]);
        assert.equal(await says(1), "What the club is called.");
        for (const n of [4, 5]) { await press(".fm-replay-next"); await until(`document.querySelector(".fm-replay-step").textContent`, `${n}/5`); }
        assert.deepEqual(await texts(".fm-doc"), ["Reading club screen spec"]);
        await press(".fm-replay-close");
        await until(tools, [true, true, true, false, true]);
        assert.deepEqual(await texts(".fm-spec .is-noted"), ["Goes on."]);
        assert.deepEqual(await texts(".fm-bar button"), ["Send 1", "Copy"]);
        assert.deepEqual(await tab.eval("window.errors"), []);
        await samePage();
        await tab.eval("localStorage.clear(), true");
      }, [list, [first[0], withApp()], second], "--app", app.url);
    } finally {
      await app.close();
    }
  });

  test("closed, by × or Esc, the page is where it was, and ▶ has the focus; what was written meanwhile leaves the replay as it is, and shows then", async () => {
    await withSteps("#CLUB-02", async (p, server) => {
      const entry = `document.querySelector(".fm-entry.is-current").textContent`;
      await press('.fm-entry[data-entry="1"]');
      await shows("CLUB-02", "Watch", false);
      await pausedAt(3);
      await key("Escape", 27);
      await shows("CLUB-02", "Watch", false);
      await focused("fm-replay-open");
      await over();
      assert.deepEqual([await tab.eval(entry), await tab.eval("location.hash")], ["Books", "#CLUB-02"]);

      // With Watch off, it is named.
      await pausedAt(3);
      await step(p, server, at("CLUB-03"), plain("CLUB-03", "Ready"));
      await sleep(500);
      assert.deepEqual(await tab.eval(FRAME), shown(3));
      assert.equal(await tab.eval(`document.querySelector(".fm-watch-btn").textContent`), "Watch");
      await press(".fm-replay-close");
      await shows("CLUB-02", "Watch · CLUB-03", false);
      await focused("fm-replay-open");
      assert.equal(await tab.eval(entry), "Books");

      // With it on, the page goes there; and it is a step of the next replay.
      await press(".fm-watch-btn");
      await shows("CLUB-03", "Watch", true);
      await press(OPEN);
      await until(`document.querySelector(".fm-replay-step")?.textContent`, "2/6");
      await step(p, server, at("CLUB-02"), plain("CLUB-02", "How many people"));
      await key("Escape", 27);
      await shows("CLUB-02", "Watch", true);
      await standsOut("1");
      assert.ok((await texts(".fm-head"))[0].includes("How many people"));
      assert.deepEqual(await tab.eval("window.errors"), []);
      await samePage();
    });
  });

  test("gone anywhere from a replay, the page is there in the spec as it is now, Watch off: a card, the wireframe's button, an entry page, the title, an address; a screen not written then, but by now; Watch's own button and --show end it too", async () => {
    await withSteps("#CLUB-02", async (p, server) => {
      const entries = `[...document.querySelectorAll(".fm-entry")].map((el) => [el.textContent, el.classList.contains("is-current")])`;
      const on = `document.querySelector(".fm-watch-btn").getAttribute("aria-pressed") === "true"`;
      await step(p, server, "fermata/flows.js", flows(["Start", { Join: ["JOIN-01"] }], CLUBS, BOOKS));
      for (const [what, n, go, screen, more] of [
        ["a card of a screen not written at that step", 3, () => press('.fm-card[data-screen="CLUB-02"]'), "CLUB-02"],
        ["the wireframe's own button", 3, () => press('.fm-screen [data-n="2"]'), "CLUB-02"],
        ["a card", 4, () => press('.fm-card[data-screen="CLUB-01"]'), "CLUB-01", async () => assert.equal(await limit(), "Up to 15 letters")],
        ["an entry page, which was the second then", 3, () => press('.fm-entry[data-entry="1"]'), "CLUB-02", () => until(entries, [["Start", false], ["Clubs", false], ["Books", true]])],
        ["the title", 2, () => press(".fm-doc"), null, async () => assert.equal(await count(".fm-overview"), 1)],
        ["an address typed", 4, () => tab.eval(`location.hash = "#CLUB-01", true`), "CLUB-01"],
        ["Back", 3, () => tab.eval("history.back(), true"), "CLUB-02"],
      ]) {
        await tab.eval(`location.hash = "#CLUB-02", true`);
        await shows("CLUB-02", "Watch", await tab.eval(on), what);
        if (what === "Back") { await tab.eval(`location.hash = "#CLUB-01", true`); await shows("CLUB-01", "Watch", false); }
        if (!await tab.eval(on)) await press(".fm-watch-btn");
        await until(on, true, what);
        await pausedAt(n);
        await go();
        await shows(screen, "Watch", false, what);
        await over(what);
        await more?.();
      }

      // Watch pressed in a replay: off, and the page as it was; off already, on.
      await press(".fm-watch-btn");
      await until(on, true);
      await pausedAt(3);
      await press(".fm-watch-btn");
      await shows("CLUB-02", "Watch", false);
      await over();
      await pausedAt(3);
      await step(p, server, at("CLUB-03"), plain("CLUB-03", "Ready"));
      await press(".fm-watch-btn");
      await shows("CLUB-03", "Watch", true, "pressed, it goes to what was written");

      await pausedAt(3);
      const run = await scriptAsync("serve.mjs", ["--show", `${server.address}#CLUB-01`, "--n", "2"], { cwd: p.root });
      assert.equal(run.code, 0, run.err);
      await shows("CLUB-01", "Watch", true);
      await standsOut("2");
      await over();
      assert.deepEqual(await tab.eval("window.errors"), []);
      await samePage();
    });
  });

  test("the flow page, scrolled, a version kept before with what it changed, and a screen that goes on by itself: a replay shows each step on its own screen, and puts back what was there", async () => {
    const splash = 'fermata.screen("CLUB-03", { name: "Wait", purpose: "Waits.", device: "phone", version: 1, updated: "2027-01-01", html: `<p class="wf-meta" data-n="1">Wait</p>`, items: { 1: { name: "Wait", kind: "display", desc: "Waits.", outcomes: [{ id: "done", type: "auto", when: "done", go: "CLUB-01" }] } }, setup(screen) { screen.outcome("done"); } });\n';
    await withSteps("#CLUB-01", async (p, server) => {
      const keep = (note) => {
        const run = script("version.mjs", ["fermata", "--note", note], p.root);
        assert.equal(run.code, 0, run.out + run.err);
      };
      keep("Longer names");
      await until(VERSION, "2");
      await step(p, server, at("CLUB-03"), splash);
      await until(`document.querySelectorAll('.fm-card[data-screen="CLUB-03"]:not(.is-missing)').length > 0`, true);
      await tab.eval(pickingVersion(1));
      await until(VERSION, "1");
      const hash = await tab.eval("location.hash");
      await pausedAt(1);
      assert.equal(await tab.eval(VERSION), null, "no versions at the first step");
      await pickSpeed(2);
      await press(".fm-replay-play");
      // To the end, each step's screen on the page as it is its turn: the one that goes on by itself too.
      await tab.eval("window.ids = [], true");
      await watching(`const id = document.querySelector(".fm-head .fm-id"); if (id && id.textContent !== ids.at(-1)) ids.push(id.textContent);`);
      await plays("Play");
      assert.deepEqual(await watched("ids"), ["CLUB-01", "CLUB-02", "CLUB-01", "CLUB-03"]);
      assert.equal(await tab.eval(VERSION), "2");
      await press(".fm-replay-close");
      await until(VERSION, "1", "the version the user was on");
      assert.equal(await tab.eval("location.hash"), hash);
      assert.equal(await limit(), "Up to 15 letters", "as v1 had it");

      // A version picked in a replay is one of the spec as it is now.
      await press(OPEN);
      await until(`document.querySelector(".fm-replay-play")?.getAttribute("aria-label")`, "Play");
      // Esc closes the list it is picked from first, and not the replay.
      await press(".fm-ver-pick");
      await focused("fm-ver-opt is-current");
      await key("Escape", 27);
      await focused("fm-ver-pick");
      assert.deepEqual([await count(".fm-ver-menu"), await count(".fm-replay-bar")], [0, 1]);
      await tab.eval(pickingVersion(1));
      await over();
      await until(VERSION, "1");
      await tab.eval(pickingVersion(2));

      // From the overview and the flow page, scrolled.
      await size(1280, 260);
      for (const [hash, view] of [["#/", ".fm-overview"], ["#/flow", ".fm-flow-page"]]) {
        await tab.eval(`location.hash = ${q(hash)}, true`);
        await until(`document.querySelectorAll(${q(view)}).length`, 1, hash);
        await tab.eval("window.scrollTo(0, 60), true");
        await sleep(300);
        assert.equal(await tab.eval("window.scrollY"), 60, hash);
        await pausedAt(3);
        assert.deepEqual([await count(view), (await tab.eval(FRAME))[1]], [0, "CLUB-01"]);
        await key("Escape", 27);
        await until(`[document.querySelectorAll(${q(view)}).length, window.scrollY, location.hash]`, [1, 60, hash]);
      }
      await size(1280, 900);
      assert.deepEqual(await tab.eval("window.errors"), []);
      await samePage();
      await tab.eval("sessionStorage.clear(), true");
    });
  });

  // ---------- what changed, drawn by a cursor ----------

  // What the page shows of it from here on, looked at every few ms while the cursor is there: what
  // waits for its turn (the wireframe's parts, the badges and the rows, by number), where the cursor
  // is, and the text being typed, of what, and where its copy and the text itself are.
  const ACTING = `(() => {
    const clear = (s, of) => [...document.querySelectorAll(s)].filter((el) => getComputedStyle(el).opacity === "0").map(of);
    const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
    const copy = document.querySelector(".fm-actor-type");
    const typed = document.querySelector(".fm-stage-typing");
    return {
      parts: clear(".fm-screen [data-n]", (el) => el.getAttribute("data-n")),
      badges: clear(".fm-badges .fm-badge", (el) => el.textContent),
      rows: clear(".fm-table .fm-row", (el) => el.getAttribute("data-row")),
      at: document.querySelector(".fm-actor-cursor").style.transform.match(/-?[\\d.]+(?=px)/g).slice(0, 2).map(Number),
      typing: copy && { text: copy.textContent, n: typed.getAttribute("data-n"), copy: box(copy), box: box(typed) },
      hint: document.querySelector(".fm-screen .wf-input")?.placeholder,
    };
  })()`;
  // From the first frame on: the badges are placed as it is drawn, after the screen is there.
  const drawing = () => tab.eval(`window.acts = [], true`).then(() => watching(`if (document.querySelector(".fm-actor") && document.querySelector(".fm-badges .fm-badge")) acts.push(${ACTING});`));
  const isDrawn = (what) => until(`window.acts.length > 0 && !document.querySelector(".fm-actor")`, true, what);
  const nothingLeft = async (what) => assert.equal(await count(`.fm-actor, .fm-actor-type, .fm-stage-wait, .fm-stage-typing, .is-acting, .fm-screen [class=""]`), 0, what);
  // A list's runs of the same made one.
  const runs = (list) => list.map((one) => one.join()).filter((one, i, all) => one !== all[i - 1]);
  const boxOf = (selector) => tab.eval(`(() => { const r = document.querySelector(${q(selector)}).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; })()`);
  const isIn = ([x, y], [left, top, right, bottom]) => x >= left && x <= right && y >= top && y <= bottom;
  const CARD = (n, text) => `<div class="card"><p class="wf-meta" data-n="${n}">${text}</p></div>`;

  test("a new screen is drawn part by part, as it is read: each waits with its badge and its row, the cursor goes to it, and its text is typed; then all of it is there, and nothing of it was changed meanwhile", async () => {
    await withSpec({}, "", async (p) => {
      await drawing();
      // A number on two things, each in a box of its own, and a part that doesn't show now.
      p.write(at("CLUB-01"), club({ html: `${CARD(3, "You can change it later")}${CARD(3, "So can others")}<p class="wf-empty" data-n="4" hidden>Taken</p>` })
        .replace("    2: {", '    3: { name: "Hint", kind: "display", desc: "Says more." },\n    4: { name: "Taken", kind: "message", desc: "Says it is taken." },\n    2: {'));
      await isDrawn();
      const acts = await watched("acts");
      assert.deepEqual(runs(acts.map(({ parts }) => parts)), ["1,2,3,3", "2,3,3", "3,3", ""]);
      assert.deepEqual(runs(acts.map(({ rows }) => rows)), ["1,2,3,4", "2,3,4", "3,4", "4", ""], "a part that doesn't show: its row, last");
      const early = acts.filter(({ parts, badges }) => parts.some((n) => !badges.includes(n)));
      assert.deepEqual(early, [], "no badge before its part");
      assert.deepEqual(acts.filter(({ hint }) => hint !== "Up to 12 letters"), []);
      // The cursor, as each part comes, is on it.
      for (const [n, rest] of [["1", "2,3,3"], ["2", "3,3"]]) {
        const { at: spot } = acts.find(({ parts }) => parts.join() === rest);
        assert.ok(isIn(spot, await boxOf(`.fm-screen [data-n="${n}"]`)), `part ${n}: the cursor at ${spot}`);
      }
      // A letter more at a time, from none.
      const typed = acts.filter(({ typing }) => typing?.n === "1").map(({ typing }) => typing.text);
      assert.ok(typed.some((text) => text.length > 0 && text.length < 16), `typed: ${typed.join(" | ")}`);
      assert.ok(typed.every((text, i) => "Up to 12 letters".startsWith(text) && text.length >= (typed[i - 1] || "").length), typed.join(" | "));
      await nothingLeft();
      assert.deepEqual([await limit(), await texts(".fm-screen button"), await tab.eval("window.errors")], ["Up to 12 letters", ["Next"], []]);
      await samePage();
    });
  });

  test("of a screen that changed, only what did is drawn: a hint its setup writes, and a line of the spec; the rest shows all along", async () => {
    await withSpec(TWO, "#CLUB-01", async (p) => {
      await drawing();
      p.write(at("CLUB-01"), club({ limit: 15 }));
      await isDrawn("its setup's");
      const hint = await watched("acts");
      assert.deepEqual([runs(hint.map(({ parts }) => parts)), runs(hint.map(({ rows }) => rows)), runs(hint.map(({ badges }) => badges))], [["1", ""], [""], ["1", ""]]);
      assert.ok(hint.some(({ typing }) => typing && typing.text.length > 0 && "Up to 15 letters".startsWith(typing.text)));
      assert.ok(isIn(hint.at(-1).at, (await boxOf('.fm-screen [data-n="1"]')).map((edge, i) => edge + [0, 0, 0, 12][i])), "the cursor went nowhere else");
      await nothingLeft();

      await drawing();
      p.write(at("CLUB-01"), club({ limit: 15, next: "Keeps the name. Then it goes on." }));
      await isDrawn("the spec's");
      const line = await watched("acts");
      assert.deepEqual([runs(line.map(({ parts }) => parts)), runs(line.map(({ rows }) => rows)), runs(line.map(({ badges }) => badges))], [[""], [""], [""]]);
      const typed = line.filter(({ typing }) => typing).map(({ typing }) => typing.text);
      assert.ok(typed.length && typed.every((text) => "Then it goes on".startsWith(text.replace(/\.$/, ""))), `the line that is new alone: ${typed.join(" | ")}`);
      await nothingLeft();
      await samePage();
    });
  });

  test("a press, a key and a scroll end it at once, and land where they would: a button still to come does what it does; the mouse moving and Watch's own buttons don't end it", async () => {
    await withSpec({ "fermata/flows.js": flows(CLUBS, BOOKS), [at("CLUB-02")]: plain("CLUB-02", "How many") }, "#CLUB-02", async (p) => {
      // As the button waits still: what the page shows right as it is pressed, before the button hears of it.
      const waits = `[...document.querySelectorAll('.fm-screen [data-n="2"].fm-stage-wait')].length`;
      p.write(at("CLUB-01"), club());
      await tab.until(waits);
      await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 640, y: 500 });
      assert.equal(await tab.eval(waits), 1, "the mouse only moved");
      await press(".fm-watch-btn");
      assert.equal(await tab.eval(waits), 1, "Watch turned off");
      await tab.eval(`document.querySelector(".fm-screen").addEventListener("pointerdown", () => { window.left = document.querySelectorAll(".fm-stage-wait, .fm-stage-typing, .fm-actor").length; }, true), true`);
      await press('.fm-screen [data-n="2"]');
      await shows("CLUB-02", "Watch", false, "the button's own move");
      assert.equal(await tab.eval("window.left"), 0);

      for (const [what, act] of [["a key", () => key("a", 65, "a")], ["a scroll", wheel]]) {
        await press(".fm-watch-btn");
        await tab.eval(`document.activeElement.blur(), true`);
        await until(`document.querySelector(".fm-watch-btn").getAttribute("aria-pressed")`, "true");
        p.write(at("CLUB-01"), club({ limit: what.length + 20, name: `After ${what}.` }));
        await tab.until(`document.querySelector(".fm-actor")`);
        await act();
        await until(`document.querySelectorAll(".fm-actor").length`, 0, what);
        await nothingLeft(what);
        assert.equal(await says(1), `After ${what}.`);
        await press('.fm-card[data-screen="CLUB-02"]');
        await shows("CLUB-02", "Watch", false);
      }
      assert.deepEqual(await tab.eval("window.errors"), []);
    });
  });

  test("on a screen longer than its pane each part is in view as it is typed, the cursor on it; a unit with no screen is drawn row by row", async () => {
    await withSpec({}, "", async (p) => {
      const items = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, { name: `Rule ${i + 1}`, kind: "display", desc: "One of the rules." }]));
      await drawing();
      p.write(at("CLUB-01"), plain("CLUB-01", "Rules", { html: Array.from({ length: 14 }, (_, i) => `<p class="wf-row" data-n="${i + 1}">Rule ${i + 1}</p>`).join(""), items: items(14) }));
      await isDrawn();
      const acts = (await watched("acts")).filter(({ typing }) => typing);
      assert.deepEqual([...new Set(acts.map(({ typing }) => typing.n))], Array.from({ length: 14 }, (_, i) => String(i + 1)));
      const [, top, , bottom] = await boxOf(".fm-stage");
      for (const { at: [x, y], typing: { n, box } } of acts) assert.ok(box[1] >= top && box[3] <= bottom && y >= top && y <= bottom && x > 0, `part ${n}: ${box}, the cursor at ${x}, ${y}, in ${top} to ${bottom}`);
      assert.ok(await tab.eval(`document.querySelector(".fm-stage").scrollTop`) > 0, "long enough to scroll");
      await nothingLeft();

      await tab.eval("window.rows = [], true");
      await watching(`if (document.querySelector(".fm-actor")) rows.push([...document.querySelectorAll(".fm-page.is-none .fm-row.fm-stage-wait")].map((el) => el.getAttribute("data-row")));`);
      p.write(at("RULE-01"), plain("RULE-01", "Every night", { device: "none", html: "", items: items(3) }));
      await until(`window.rows.length > 0 && !document.querySelector(".fm-actor")`, true);
      assert.deepEqual(runs(await watched("rows")), ["1,2,3", "2,3", "3", ""]);
      await nothingLeft();
      assert.deepEqual(await tab.eval("window.errors"), []);
    });
  });

  test("with less motion asked for, a screen shows whole", async () => {
    await withSpec(TWO, "#CLUB-01", async (p) => {
      await tab.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      try {
        await drawing();
        p.write(at("CLUB-03"), plain("CLUB-03", "Ready"));
        await shows("CLUB-03", "Watch", true);
        await sleep(200);
        assert.deepEqual(await watched("acts"), []);
      } finally {
        await tab.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
      }
    });
  });

  test("a replay's steps are drawn too: paused, the last one as well, the cursor and the text stay as they are, and go on from there; at 2× it takes less; a step the user goes to shows whole", async () => {
    await withSteps("#CLUB-02", async () => {
      const now = `(() => { const c = document.querySelector(".fm-actor-cursor"); return c && [c.style.transform, document.querySelector(".fm-actor-type")?.textContent ?? null, document.querySelectorAll(".fm-stage-wait").length]; })()`;
      const typing = (n) => tab.until(`document.querySelector(".fm-replay-step")?.textContent === "${n}/5" && document.querySelector(".fm-actor-type")?.textContent`);
      await press(OPEN);
      for (const n of [3, 5]) {
        await typing(n);
        await press(".fm-replay-play");
        await plays("Play", `paused in step ${n}`);
        const then = await tab.eval(now);
        assert.ok(then, `step ${n} is drawn halfway`);
        await sleep(700);
        assert.deepEqual([await tab.eval(now), (await tab.eval(FRAME))[0]], [then, `${n}/5`]);
        await press(".fm-replay-play");
        await plays("Pause", "and on");
      }
      await plays("Play", "over");
      await nothingLeft();

      // Each step, by ‹ and ›, as soon as it is there.
      for (const [name, n] of [["prev", 4], ["prev", 3], ["next", 4], ["next", 5]]) {
        await press(`.fm-replay-${name}`);
        assert.equal((await tab.eval(FRAME))[0], `${n}/5`);
        await nothingLeft(`${n}/5, whole`);
      }

      // How long the third step is drawn for: a new screen.
      const taken = async () => {
        await tab.eval("window.from = window.till = 0, true");
        await watching(`if (document.querySelector(".fm-replay-step").textContent === "3/5" && document.querySelector(".fm-actor")) { from = from || performance.now(); till = performance.now(); }`);
        await press(".fm-replay-play");
        await plays("Pause");
        await plays("Play");
        return watched("till - from");
      };
      const slow = await taken();
      await pickSpeed(2);
      const fast = await taken();
      assert.ok(slow > 500 && fast > 200 && fast < slow * 0.75, `drawn in ${slow} ms, then ${fast} ms`);
      assert.deepEqual(await tab.eval("window.errors"), []);
      await tab.eval("sessionStorage.clear(), true");
    });
  });

  test("on a desktop's wireframe shown smaller, a text is typed right over where it stands, as large", async () => {
    await withSpec({}, "", async (p) => {
      await drawing();
      const html = `<h1 class="wf-title" data-n="1">All the clubs</h1><input class="wf-input" data-n="2" placeholder="Name of the club"><button type="button" class="wf-button" data-n="3">Look it up</button>`;
      p.write(at("CLUB-01"), plain("CLUB-01", "Clubs", { device: "desktop", html, items: Object.fromEntries([1, 2, 3].map((n) => [n, { name: `Part ${n}`, kind: "display", desc: "One of three." }])) }));
      await isDrawn();
      const zoom = await tab.eval(`Number(getComputedStyle(document.querySelector(".fm-screen")).zoom)`);
      assert.ok(zoom < 1, `shown at ${zoom}`);
      const typed = (await watched("acts")).filter(({ typing }) => typing).map(({ typing }) => typing);
      assert.deepEqual([...new Set(typed.map(({ n }) => n))], ["1", "2", "3"]);
      for (const { n, copy, box } of typed) assert.ok(copy.every((edge, i) => Math.abs(edge - box[i]) < 1), `part ${n}: ${copy} over ${box}`);
      await nothingLeft();
    });
  });

  // ---------- a user who goes their own way ----------

  test("a screen the user goes to turns Watch off: the page stays there, Watch says what changed, and pressed it goes there, with nothing for Back", async () => {
    await withSpec(TWO, "#CLUB-02", async (p) => {
      await shows("CLUB-02", "Watch", true);
      await press('.fm-card[data-screen="CLUB-01"]');
      await shows("CLUB-01", "Watch", false);
      const pages = await tab.eval("history.length");
      p.write(at("CLUB-03"), plain("CLUB-03", "Ready"));
      await shows("CLUB-01", "Watch · CLUB-03", false);
      // One the page's screen says nothing of: nothing but the menus is drawn again.
      await tab.eval(`window.drawn = [document.querySelector(".fm-screen"), document.querySelector(".fm-spec")], true`);
      p.write(at("BOOK-01"), plain("BOOK-01", "Shelf"));
      await shows("CLUB-01", "Watch · BOOK-01", false);
      assert.deepEqual(await tab.eval("window.drawn.map((el) => el.isConnected)"), [true, true]);
      // The screen on the page is drawn again in place, as it changes too; the last change is named.
      p.write(at("CLUB-01"), club({ limit: 15, next: "Goes on." }));
      await shows("CLUB-01", "Watch · CLUB-01", false);
      await until(`document.querySelector(".fm-screen .wf-input").placeholder`, "Up to 15 letters");
      assert.equal(await count(".is-hot"), 0, "nothing stands out of itself");
      p.write(at("CLUB-03"), plain("CLUB-03", "All ready"));
      await shows("CLUB-01", "Watch · CLUB-03", false);

      await press(".fm-watch-btn");
      await shows("CLUB-03", "Watch", true);
      await standsOut("1", "its title");
      assert.deepEqual(await tab.eval("[location.hash, history.length]"), ["#CLUB-03", pages]);
      await samePage();

      // Each of these ways off, from Watch on again.
      for (const [what, go, screen] of [
        ["Back", () => tab.eval("history.back(), true"), "CLUB-02"],
        ["an address typed", () => tab.eval(`location.hash = "#CLUB-01", true`), "CLUB-01"],
        ["the wireframe's own button", () => press('.fm-screen [data-n="2"]'), "CLUB-02"],
        ["the spec's title, and a row of the overview", async () => { await press(".fm-doc"); await tab.until(`document.querySelector(".fm-overview")`); await press('.fm-ov-table [data-screen="CLUB-01"] .fm-ov-what'); }, "CLUB-01"],
      ]) {
        if (!await tab.eval(`document.querySelector(".fm-watch-btn").getAttribute("aria-pressed") === "true"`)) await press(".fm-watch-btn");
        await until(`document.querySelector(".fm-watch-btn").getAttribute("aria-pressed")`, "true", what);
        await go();
        await shows(screen, "Watch", false, what);
      }
      // Not by --show.
      await press(".fm-watch-btn");
      const shown = await scriptAsync("serve.mjs", ["--show", `${(await tab.eval("location.origin"))}/#CLUB-02`], { cwd: p.root });
      assert.equal(shown.code, 0, shown.err);
      await shows("CLUB-02", "Watch", true);
    });
  });

  test("Watch off or on, and what it names, stay through a reload; --show goes to its screen all the same, which Watch then names no more", async () => {
    await withSpec(TWO, "#CLUB-01", async (p, server) => {
      await press(".fm-watch-btn");
      await shows("CLUB-01", "Watch", false);
      p.write(at("CLUB-03"), plain("CLUB-03", "Ready"));
      await shows("CLUB-01", "Watch · CLUB-03", false);
      // Another runtime: the page loads again, by itself.
      appendFileSync(p.path("fermata/runtime/fermata.css"), "\n/* another */\n");
      await until("Boolean(window.opened)", false);
      await tab.until(`document.querySelector(".fm-spec")`);
      await shows("CLUB-01", "Watch · CLUB-03", false);
      p.write(at("BOOK-01"), plain("BOOK-01", "Shelf"));
      await shows("CLUB-01", "Watch · BOOK-01", false);
      const shown = await scriptAsync("serve.mjs", ["--show", `${server.address}#BOOK-01`, "--n", "1"], { cwd: p.root });
      assert.equal(shown.code, 0, shown.err);
      await shows("BOOK-01", "Watch", false);
      await standsOut("1");
    });
  });

  test("the keyboard's focus stays on Watch, and on a menu, as the line at the top is drawn again", async () => {
    await withSpec(TWO, "#CLUB-01", async (p) => {
      const focused = `document.activeElement.className + " " + document.activeElement.textContent`;
      await tab.eval(`document.querySelector(".fm-watch-btn").focus(), true`);
      await key("Enter", 13, "\r");
      await shows("CLUB-01", "Watch", false);
      p.write(at("CLUB-03"), plain("CLUB-03", "Ready"));
      await until(focused, "fm-watch-btn Watch · CLUB-03");
      await key("Enter", 13, "\r");
      await shows("CLUB-03", "Watch", true);
      assert.equal(await tab.eval(focused), "fm-watch-btn Watch");
      await tab.eval(`document.querySelector(".fm-entry").focus(), true`);
      p.write("fermata/flows.js", flows(CLUBS));
      await until(`document.querySelectorAll(".fm-entry").length`, 1);
      assert.equal(await tab.eval(focused), "fm-entry is-current Clubs");
      await samePage();
    });
  });

  // ---------- a user in the middle of something ----------

  test("a text being changed stays as it is while its part is written anew: it keeps the focus, and its note says what the spec said as the change began", async () => {
    await withSpec(TWO, "#CLUB-01", async (p) => {
      await typeOver(desc(2), "Goes on to the next screen.");
      await tab.eval("window.cell = document.activeElement, true");
      p.write(at("CLUB-01"), club({ limit: 15, name: "A name.", next: "Keeps the name, then goes on." }));
      await shows("CLUB-01", "Watch · CLUB-01", true);
      assert.deepEqual(await tab.eval(`[window.cell.isConnected, document.activeElement === window.cell, window.cell.textContent, document.querySelector(".fm-screen .wf-input").placeholder]`), [true, true, "Goes on to the next screen.", "Up to 12 letters"]);
      await key("Enter", 13, "\r");
      assert.deepEqual(await notes(), [{ screen: "CLUB-01", part: "2", field: "desc", line: 1, from: "Keeps the name.", to: "Goes on to the next screen." }]);
      // The change over, the screen is drawn again, with the note on it.
      await until(`document.querySelector(".fm-screen .wf-input").placeholder`, "Up to 15 letters");
      assert.equal(await says(1), "A name.");
      assert.deepEqual(await texts(".fm-spec .is-noted"), ["Goes on to the next screen."]);
      await samePage();
    });
  });

  test("scrolling, a part in the talk box, a text selected, a field of the wireframe and the app in App hold the page, Watch on all the while; then it goes to what changed", async () => {
    const app = await httpServer((req, res) => { res.writeHead(200, { "content-type": "text/html" }); res.end("<!doctype html><title>Clubs</title><p>The app</p>"); });
    try {
      await withSpec({ ...TWO, [at("CLUB-01")]: club({ more: '\n  source: "src/club.js",\n  url: "/club",' }) }, "#CLUB-01", async (p) => {
        const NUMBER = '.fm-row[data-row="1"] .fm-num';
        const select = (what) => tab.eval(`getSelection().${what}, true`);
        for (const [what, begin, end, ms] of [
          ["scrolling", wheel, null, 0],
          ["the talk box", () => press(NUMBER), () => key("Escape", 27), 4500], // longer than one who does nothing is waited for
          ["a text selected", () => select('selectAllChildren(document.querySelector(".fm-own"))'), () => select("removeAllRanges()"), 4500],
          ["a field of the wireframe", () => press(".fm-screen .wf-input"), () => tab.eval("document.activeElement.blur(), true"), 300],
          ["the app, in App", () => press('.fm-view[data-view="live"]'), () => press('.fm-view[data-view="spec"]'), 300],
        ]) {
          await begin();
          if (!end) {
            // Each thing the page shows from here on, as it comes: it is held for a while only, which a slow runner may not look in.
            await tab.eval(`window.seen = [JSON.stringify(${SHOWN})], true`);
            await watching(`const now = JSON.stringify(${SHOWN}); if (now !== seen.at(-1)) seen.push(now);`);
          }
          p.write(at("CLUB-02"), plain("CLUB-02", `After ${what}`));
          if (!end) {
            // And still at it as the page hears of the file, however late: for up to 10 s.
            for (const stop = Date.now() + 10000; await tab.eval("seen.length") < 2 && Date.now() < stop;) await begin();
            assert.deepEqual((await watched("seen")).slice(0, 2).map((text) => JSON.parse(text)), [["CLUB-01", "Watch", true], ["CLUB-01", "Watch · CLUB-02", true]], what);
          } else {
            await shows("CLUB-01", "Watch · CLUB-02", true, what);
            await sleep(ms);
            await shows("CLUB-01", "Watch · CLUB-02", true, `still at it: ${what}`);
            await end();
          }
          // By itself, a while after what the user did last; or at once, asked to.
          if (ms < 300 || ms > 4000) await shows("CLUB-02", "Watch", true, `then: ${what}`);
          else for (const on of [false, true]) { await press(".fm-watch-btn"); await shows(on ? "CLUB-02" : "CLUB-01", on ? "Watch" : "Watch · CLUB-02", on, `asked: ${what}`); }
          assert.ok((await texts(".fm-head"))[0].includes(`After ${what}`));
          await tab.eval(`document.querySelector(".fm-watch-btn").click(), location.hash = "#CLUB-01", true`);
          await shows("CLUB-01", "Watch", false);
          await tab.eval(`document.querySelector(".fm-watch-btn").click(), true`);
          await shows("CLUB-01", "Watch", true);
        }
        await samePage();
      }, "--app", app.url);
    } finally {
      await app.close();
    }
  });

  test("drawn again in place, a screen keeps the state picked, and where it was scrolled and read; the app in App isn't loaded again under the user", async () => {
    const rows = (name) => Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, { name: `${name} ${i + 1}`, kind: "display", desc: "One of the rules there are to read here.", rules: ["First.", "Second.", "Third."] }]));
    const long = (name) => plain("CLUB-03", "Rules", {
      states: { all: "All", none: "None" }, url: "/rules", source: "src/rules.js", items: rows(name),
      html: Array.from({ length: 12 }, (_, i) => `<p class="wf-row" data-n="${i + 1}">${name} ${i + 1}</p>`).join(""),
    });
    let loads = 0;
    const app = await httpServer((req, res) => { if (req.url === "/rules") loads += 1; res.writeHead(200, { "content-type": "text/html" }); res.end("<!doctype html><title>Rules</title><p>The app</p>"); });
    try {
      await withSpec({ ...TWO, [at("CLUB-03")]: long("Rule") }, "#CLUB-03/none", async (p) => {
        await press(".fm-watch-btn");
        const where = `[location.hash, document.querySelector(".fm-state.is-current").textContent, Math.round(document.querySelector(".fm-spec").scrollTop), Math.round(document.querySelector(".fm-stage").scrollTop)]`;
        await tab.eval(`document.querySelector(".fm-spec").scrollTop = 900, document.querySelector(".fm-stage").scrollTop = 120, true`);
        await sleep(300); // a frame or two, in which the page notes where it is read
        const before = await tab.eval(where);
        assert.ok(before[2] > 500, `the spec is long enough to scroll: ${before}`);
        p.write(at("CLUB-03"), long("Line"));
        await until(`document.querySelector(".fm-row .fm-item").textContent.includes("Line 1")`, true);
        assert.deepEqual(await tab.eval(where), before);

        const live = loads;
        await press('.fm-view[data-view="live"]');
        await until(`document.querySelectorAll("iframe").length`, 1);
        for (const stop = Date.now() + 10000; loads === live && Date.now() < stop;) await sleep(50);
        await tab.eval(`window.frame = document.querySelector("iframe"), true`);
        p.write(at("CLUB-03"), long("Word"));
        await sleep(1000);
        assert.deepEqual([loads, await tab.eval("window.frame.isConnected")], [live + 1, true]);
        await press('.fm-view[data-view="spec"]');
        await until(`document.querySelector(".fm-screen [data-n]").textContent`, "Word 1");
        await samePage();
      }, "--app", app.url);
    } finally {
      await app.close();
    }
  });

  // ---------- what was picked and written ----------

  test("the entry page and feature picked stay, by name, as flows.js changes; a screen that is gone gives way to the first, and with none left the device is empty", async () => {
    await withSpec(TWO, "#CLUB-02", async (p) => {
      await press('.fm-entry[data-entry="1"]');
      await press('.fm-feature[data-feature="1"]');
      const marked = `[...document.querySelectorAll(":is(.fm-entry, .fm-feature).is-current")].map((el) => el.textContent)`;
      assert.deepEqual(await tab.eval(marked), ["Books", "Wanted"]);
      p.write("fermata/flows.js", flows(["Start", { Join: ["JOIN-01"] }], CLUBS, ["Books", { New: ["BOOK-03"], Read: ["BOOK-01"], Wanted: ["BOOK-02"] }]));
      await until(`[...document.querySelectorAll(".fm-entry")].map((el) => el.textContent)`, ["Start", "Clubs", "Books"]);
      assert.deepEqual(await tab.eval(marked), ["Books", "Wanted"]);
      await shows("CLUB-02", "Watch", false, "no screen to go to there yet, so the page stays");

      rmSync(p.path(at("CLUB-02")));
      await shows("CLUB-01", "Watch", false);
      assert.equal(await tab.eval("location.hash"), "#CLUB-01");
      rmSync(p.path(at("CLUB-01")));
      await shows(null, "Watch", false);
      assert.equal(await count(".fm-page.is-empty"), 1);
      p.write(at("CLUB-01"), club());
      await shows("CLUB-01", "Watch", false, "the first screen there is shows with Watch off too");
      rmSync(p.path("fermata/flows.js"));
      await until(`[...document.querySelectorAll(".fm-entry, .fm-tab")].map((el) => el.className)`, ["fm-tab is-current"]);
      await samePage();
    });
  });

  test("another title keeps the notes not sent", async () => {
    await withSpec(TWO, "#CLUB-01", async (p) => {
      await typeOver(desc(2), "Goes on.");
      await key("Enter", 13, "\r");
      p.edit("fermata/index.html", "Book club screen spec", "Reading club screen spec");
      await until(`[document.title, document.querySelector(".fm-doc").textContent]`, ["Reading club screen spec", "Reading club screen spec"]);
      assert.deepEqual(await notes(), [{ screen: "CLUB-01", part: "2", field: "desc", line: 1, from: "Keeps the name.", to: "Goes on." }]);
      assert.deepEqual(await texts(".fm-bar button"), ["Send 1", "Copy"]);
      assert.equal(await tab.eval("Object.keys(localStorage).filter((k) => k.startsWith('fermata-notes:')).length"), 1, "none left under the other title");
      await samePage();
    });
  });

  test("a number to add that the spec gives a part of its own meanwhile is the next one then, with what was written for it, its box open or closed", async () => {
    const line = '\n    <p class="wf-meta">You can change it later</p>';
    const more = (...ns) => club({ html: line + ns.map((n) => `\n    <button type="button" class="wf-link" data-n="${n}">More ${n}</button>`).join("") });
    await withSpec({ ...TWO, [at("CLUB-01")]: more() }, "#CLUB-01", async (p) => {
      const added = `[...document.querySelectorAll(".fm-badges .fm-badge.is-new")].map((el) => el.textContent)`;
      const box = `(() => { const el = document.querySelector(".fm-ask"); return el && [el.querySelector(".fm-ask-head .is-new").textContent, el.querySelector(".fm-ask-field").value]; })()`;
      await press(".fm-add");
      await press(".fm-screen .wf-meta");
      await until(box, ["3", ""]);
      await tab.send("Input.insertText", { text: "Say how" });
      p.write(at("CLUB-01"), more(3));
      await until(box, ["4", "Say how"]);
      assert.equal(await count('.fm-screen [data-n="3"]'), 0, "the screen stays as it is until the box closes and + is off");
      await press(".fm-ask-close");
      await press(".fm-add");
      await until(`[${added}, document.querySelectorAll('.fm-screen [data-n="3"]').length]`, [["4"], 1]);
      p.write(at("CLUB-01"), more(3, 4));
      await until(added, ["5"]);
      await press(".fm-badges .fm-badge.is-new");
      await until(box, ["5", "Say how"]);
      await samePage();
    });
  });

  test("on the overview: what is written shows there in place with Watch off, and the page leaves it for what changed with Watch on", async () => {
    await withSpec(TWO, "#/", async (p) => {
      const ids = `[...document.querySelectorAll(".fm-ov-table tbody tr")].map((row) => row.getAttribute("data-screen"))`;
      await press(".fm-watch-btn");
      p.write(at("CLUB-03"), plain("CLUB-03", "Ready"));
      await until(ids, ["CLUB-01", "CLUB-02", "CLUB-03"]);
      await shows(null, "Watch · CLUB-03", false);
      await press(".fm-watch-btn");
      await shows("CLUB-03", "Watch", true);
      assert.equal(await count(".fm-overview"), 0);
      await samePage();
    });
  });

  // ---------- the server gone, and back ----------

  test("back after a break, the page shows what was written meanwhile", async () => {
    const port = await freePort();
    await withSpec(TWO, "#CLUB-01", async (p, server) => {
      await server.stop();
      p.write(at("CLUB-03"), plain("CLUB-03", "Ready"));
      const again = await startServe(p.root, "--port", String(port));
      try {
        await shows("CLUB-03", "Watch", true);
        await samePage();
      } finally {
        await again.stop();
      }
    }, "--port", String(port));
  });

  test("open at a server that another takes the place of, the page goes to that one's address; with a note not sent, which is kept by address, it stays at its own", async () => {
    const p = project(null, {}, NEW);
    const app = await httpServer((req, res) => res.end("hello"));
    const port = await freePort();
    const serve = async (...args) => {
      const run = await scriptAsync("serve.mjs", ["fermata", "--background", ...args], { cwd: p.root });
      assert.equal(run.code, 0, run.out + run.err);
    };
    const beside = `(() => { const meta = document.querySelector('meta[name="fermata-app"]'); return [location.href, meta && meta.content, document.querySelector(".fm-head .fm-id")?.textContent]; })()`;
    try {
      for (const [path, text] of Object.entries(TWO)) p.write(path, text);
      await serve("--port", String(port));
      await open(`http://127.0.0.1:${port}/#CLUB-02`);
      const url = `http://localhost:${app.port}`;
      // At the same port: the page looks for the server only where it was.
      await serve("--port", String(port), "--app", url);
      await until(beside, [`http://localhost:${port}/#CLUB-02`, url, "CLUB-02"]);
      await typeOver(desc(1), "The title.");
      await key("Enter", 13, "\r");
      assert.equal((await notes()).length, 1);
      // With no --app, the server beside the app is used while the app answers.
      await app.close();
      await serve("--port", String(port));
      await until(beside, [`http://localhost:${port}/#CLUB-02`, null, "CLUB-02"]);
      assert.deepEqual((await notes()).map((note) => note.to), ["The title."]);
      assert.deepEqual(await texts(".fm-bar button"), ["Send 1", "Copy"]);
    } finally {
      await scriptAsync("serve.mjs", ["--stop", "fermata"], { cwd: p.root });
      await app.close();
      p.remove();
    }
  });

  test("opened as a file, no Watch, and a spec with no screen yet is a page with nothing on it", async () => {
    const p = project(null, {}, NEW);
    const file = pathToFileURL(p.path("fermata/index.html")).href;
    try {
      await tab.goto(file);
      await sleep(300);
      assert.equal(await count("body > :not(script)"), 0);
      for (const [path, text] of Object.entries(TWO)) p.write(path, text);
      p.edit("fermata/index.html", "\n</body>", '\n  <script src="screens/CLUB-01.js"></script>\n</body>');
      await tab.goto(file);
      await tab.until(`document.querySelector(".fm-spec")`);
      assert.deepEqual([await count(".fm-doc"), await count(".fm-watch-btn")], [1, 0]);
    } finally {
      p.remove();
    }
  });
});
