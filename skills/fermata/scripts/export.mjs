#!/usr/bin/env node
// fermata export: the spec as one PDF, each screen in each of its states as an SVG of shapes
// and text to drag into Figma or Penpot, or one self-contained HTML file to send to someone.
//   node <skill>/scripts/export.mjs [dir] [--pdf] [--svg] [--html] [--feature "name" | --screens CLUB-01,CLUB-02]
// dir defaults to ./fermata. With none of --pdf, --svg and --html it makes the PDF and the SVGs;
// with neither --feature nor --screens, of every screen. Everything goes to <dir>/export/:
// - the PDF, "<the spec's title>.pdf" (index.html's <title>, made fit for a file name; spec.pdf
//   without one), or "<title> - <the feature or the screens>.pdf" for a run given some, so it never
//   takes the whole spec's place. A4 across, in color, its text text: a cover with the title, the
//   date, the number of screens and flows.js's entry pages, features and screens, each screen a link
//   to its pages; then each screen from a new page, as its page shows it: the device in its first
//   state beside the spec (a desktop's above the table), then its other states, each with its
//   name. A unit with no screen (device "none") is its spec alone; a skeleton, its device and
//   purpose. The title and the page's number at the foot of each page. With versions.js, the PDF of
//   the whole spec ends with the screens taken out since the last version kept, struck through.
// - svg/CLUB-01.svg, and svg/CLUB-01--loading.svg for each other state (named as Look's images are):
//   the device alone, as shapes and text a design tool can change, never foreignObject or an image;
//   each numbered part a group part-N, the page's marks round parts in a group "marks", and its
//   numbers in a group "numbers" on top. A unit with no screen has none.
// - "<the spec's title>.html" (or "<title> - <the feature or the screens>.html"), with --html:
//   the clickable spec page, its runtime, flows and screens in one file, so anyone can open it by
//   double-click without the folder or a browser at export time. With versions.js, the versions kept
//   before are in it too, which a line says; of a run given some screens, with those screens alone.
// Each picture is what the spec page draws, opened as a file (index.html#CLUB-01/state): its numbers,
// what isn't in the app yet and what the version changed in their colors, what isn't written whole yet
// gray and dashed, and a "?" on what has a question with no answer. What the user wrote on the page
// (changed texts, answers, numbers to add) and the page's buttons stay out, and a screen's ways in link
// to the screens' pages.
// A run of all screens removes the SVGs of screens and states the spec no longer has, when they are
// named as screens are (SEAT-03.svg, SEAT-03--empty.svg, or S-07.svg in an older spec); a run given
// some rewrites only theirs. Any other file in svg/ stays. It prints each file it made, from here,
// then the PDF's pages and the number of files. What it writes while it works goes to the system's
// temporary folder, and goes.
// Exit codes: 0 all made, or nothing to make, 1 some failed, 2 bad arguments, or the folder,
// index.html, a feature or a screen can't be found, or no screen in scope is written yet,
// 3 no browser.
// Node 18+, no dependencies; uses Chrome, Chromium, Edge or Brave (or FERMATA_BROWSER), with no window.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { basename, delimiter, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadSpecFile } from "./sandbox.mjs";
import { readVersions, snapshotsIn, versionsText } from "./versions-file.mjs";

const USAGE = 'usage: node <skill>/scripts/export.mjs [dir] [--pdf] [--svg] [--html] [--feature "name" | --screens CLUB-01,CLUB-02]';
// What runs inside the spec page: the SVG and the HTML of what it shows.
const PAGE_CODE = join(dirname(fileURLToPath(import.meta.url)), "export-page.js");
// The spec page's window: wide enough for a desktop's device at its own size beside the spec, as on
// a large screen. A narrower one shows the wireframe smaller, which the pictures mustn't be.
const WINDOW = { width: 1920, height: 900 };
// Virtual time a page gets to draw a screen, as Look gives it, so the pictures are Look's.
const BUDGET_MS = 2500;
// The most real time a page may take to use it, to open, and any other call to the browser.
// Opening a tab and going to about:blank count as opening: on Windows they took over 15 s.
const WAIT_MS = 15000;
const OPEN_MS = 60000;
const CALL_MS = 15000;
// After its virtual time, until the numbers stand still, at most this long.
const STILL_MS = 5000;
// Printing a long spec takes a while.
const PRINT_MS = 180000;
// Round an SVG's device, as round Look's.
const MARGIN = 24;
// A4 across, in inches as the browser takes them; the bottom margin holds the foot line. The
// page's content in CSS px (96 to the inch) is what the pictures are fitted to.
const PAPER = { width: 11.69, height: 8.27, top: 0.45, bottom: 0.6, side: 0.45 };
const CONTENT = {
  width: Math.floor((PAPER.width - 2 * PAPER.side) * 96),
  height: Math.floor((PAPER.height - PAPER.top - PAPER.bottom) * 96),
};
// The few words the cover adds: "not built yet" is the page's own (fermata.js), as is the language.
const WORDS = {
  ko: { missing: "아직 없는 화면", screens: (n) => `화면 ${n}개` },
  zh: { missing: "尚未创建的页面", screens: (n) => `${n} 个页面` },
  en: { missing: "not built yet", screens: (n) => `${n} screen${n === 1 ? "" : "s"}` },
};
const ENTITIES = { quot: '"', amp: "&", lt: "<", gt: ">", "#39": "'", nbsp: "\u00a0" };

// Ends the run with an exit code. Not process.exit(): exiting right away after vm contexts can
// crash Node (seen on 24.7), so main() returns and sets exitCode.
class Stop { constructor(code, lines) { this.code = code; this.lines = lines; } }
function stop(code, ...lines) { throw new Stop(code, lines); }

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
function within(promise, ms, fallback) {
  let timer;
  const late = new Promise((done) => { timer = setTimeout(() => done(fallback), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}
const html = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function main() {
  // ---------- arguments ----------

  let dirArg = null;
  let feature = null;
  let screenList = null;
  let pdf = false;
  let svg = false;
  let htmlOut = false;
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const [flag, inline] = arg.startsWith("--") ? arg.split(/=(.*)/s, 2) : [arg];
    const value = () => (inline !== undefined ? inline : args[++i]);
    if (arg === "--pdf") pdf = true;
    else if (arg === "--svg") svg = true;
    else if (arg === "--html") htmlOut = true;
    else if (flag === "--feature") feature = value();
    else if (flag === "--screens") screenList = value();
    else if (arg.startsWith("--") || dirArg !== null) stop(2, `fermata export: unknown argument ${arg}`, USAGE);
    else dirArg = arg;
  }
  if (feature === undefined || screenList === undefined || feature === "" || screenList === "") stop(2, "fermata export: an option is missing its value", USAGE);
  if (feature !== null && screenList !== null) stop(2, "fermata export: use --feature or --screens, not both", USAGE);
  if (!pdf && !svg && !htmlOut) pdf = svg = true;

  const dir = resolve(dirArg || "fermata");
  const shown = (path) => relative(process.cwd(), path) || ".";
  const read = (file) => { try { return readFileSync(file, "utf8"); } catch { return null; } };
  const index = read(join(dir, "index.html"));
  if (index == null) stop(2, `fermata export: can't read ${shown(dir)}/index.html`, USAGE);

  // ---------- what the spec has ----------

  // What the file registered, as plain data (sandbox.mjs).
  function load(file) {
    const { calls, failed } = loadSpecFile(file);
    return failed ? { calls, failed } : { calls };
  }

  const screenDir = join(dir, "screens");
  const files = existsSync(screenDir) ? readdirSync(screenDir).filter((name) => name.endsWith(".js")) : [];
  const written = new Set(files.map((name) => name.slice(0, -3)));
  const cleanIndex = index.replace(/<!--[\s\S]*?-->/g, "");
  const inIndex = [...cleanIndex.matchAll(/<script\b[^>]*\bsrc\s*=\s*["'](?:\.\/)?screens\/([^"'/]+)\.js["']/gi)]
    .map((m) => m[1]).filter((id) => written.has(id));
  const allScreens = [...new Set([...inIndex, ...[...written].sort()])];

  // flows.js's entry pages, as the page reads them; null without one it can read.
  const flowsFile = join(dir, "flows.js");
  const flowsRead = existsSync(flowsFile) ? load(flowsFile) : { calls: { flows: [] }, failed: "there is no flows.js" };
  const entriesIn = (list) => (Array.isArray(list) && list.every((entry) => entry && typeof entry.name === "string"
    && Array.isArray(entry.features) && entry.features.every((f) => f && typeof f.name === "string" && Array.isArray(f.screens)))
    ? list : null);
  const flows = flowsRead.failed ? null : entriesIn(flowsRead.calls.flows[flowsRead.calls.flows.length - 1]);

  let targets;
  let scope;
  let scopeName = null; // what a run given some screens adds to the PDF's name
  if (feature !== null) {
    if (!flows) stop(2, `fermata export: can't read the features in flows.js (${flowsRead.failed || "fermata.flows needs a list"})`);
    const matches = [];
    const names = [];
    for (const entry of flows) {
      names.push(`  ${entry.name}: ${entry.features.map((f) => f.name).join(", ")}`);
      for (const f of entry.features) if (f.name === feature) matches.push(...f.screens);
    }
    if (!matches.length) stop(2, `fermata export: no feature ${JSON.stringify(feature)} in flows.js. Features by entry page:`, ...names);
    targets = [...new Set(matches.map(String))].filter((id) => written.has(id));
    scope = `feature ${JSON.stringify(feature)}`;
    scopeName = feature;
  } else if (screenList !== null) {
    targets = [...new Set(screenList.split(",").map((id) => id.trim()).filter(Boolean))];
    const unknown = targets.filter((id) => !written.has(id));
    if (unknown.length) stop(2, `fermata export: no screen file for ${unknown.join(", ")} in ${shown(screenDir)}`);
    scope = `screens ${targets.join(", ")}`;
    scopeName = targets.join(", ");
  } else {
    targets = allScreens;
    scope = "all screens";
  }
  if (!targets.length) stop(2, `fermata export: no screens to export for ${scope}`);
  const whole = scopeName === null;

  const title = titleIn(index);
  const lang = (index.match(/<html\b[^>]*\blang\s*=\s*["']?([^"'\s>]+)/i) || [])[1] || "";
  const words = /^ko\b/i.test(lang) ? WORDS.ko : /^zh\b/i.test(lang) ? WORDS.zh : WORDS.en;

  // Each unit, and what to make of it: a view is the page at one state of one screen.
  const exportDir = join(dir, "export");
  const svgDir = join(exportDir, "svg");
  const safe = (text) => text.replace(/[^\p{L}\p{M}\p{N}_.-]/gu, "_");
  // The names of a screen's states after the first in its files' names (<id>--<name>): each key
  // made safe, letters and digits of any language kept, and when two come out the same (a b and
  // a_b, or Error and error, one file where the system doesn't tell case apart), the later one's
  // with -2, -3 and on, never another state's name. look.mjs names its images the same way.
  const stateNames = (keys) => {
    const same = (name) => name.normalize("NFC").toLowerCase();
    const plain = new Set(keys.map((key) => same(safe(key))));
    const used = new Set();
    return new Map(keys.map((key) => {
      const base = safe(key);
      let name = base;
      for (let n = 2; used.has(same(name)) || (name !== base && plain.has(same(name))); n++) name = `${base}-${n}`;
      used.add(same(name));
      return [key, name];
    }));
  };
  const units = [];
  const views = [];
  const notes = [];
  const failures = [];

  // versions.js, when the page loads it: the spec's earlier versions; null without it, or with one
  // that can't be read.
  const versionsFile = join(dir, "versions.js");
  const versionsCode = /<script\b[^>]*\bsrc\s*=\s*["'](?:\.\/)?versions\.js["']/i.test(cleanIndex) ? read(versionsFile) : null;
  let versions = versionsCode === null ? null : readVersions(versionsFile, versionsCode);
  if (versions?.problems.length) {
    failures.push(`FAIL  versions.js  ${versions.problems.join("; ")}`);
    versions = null;
  }
  // The screens taken out since the last version kept, which the whole spec's PDF has too, after the
  // others: as the page shows them, struck through.
  const last = versions?.snapshots.get(versions.history.at(-1)?.version);
  const takenOut = whole && pdf && last ? [...last.screens].filter(([id]) => !written.has(id)) : [];

  for (const [id, kept] of [...targets.map((target) => [target]), ...takenOut]) {
    const { calls, failed } = kept ? { calls: { screen: [kept] } } : load(join(screenDir, `${id}.js`));
    const def = calls.screen[0] && calls.screen[0].def;
    if (failed || !def || typeof def !== "object") {
      failures.push(`FAIL  ${id}  can't load the screen file${failed ? `: ${failed}` : ""}`);
      continue;
    }
    const device = def.device === "desktop" || def.device === "none" ? def.device : "phone";
    const states = device !== "none" && def.states && typeof def.states === "object" && !Array.isArray(def.states) ? def.states : {};
    const keys = Object.keys(states);
    const unit = { id, name: typeof def.name === "string" ? def.name : "", device, keys, states, views: [], takenOut: Boolean(kept) };
    units.push(unit);
    const svgOf = (name) => (svg && !kept ? join(svgDir, `${name}.svg`) : null);
    if (device === "none") {
      if (svg && !kept) notes.push(`SKIP  ${id}  no screen: no SVG`);
      if (pdf) views.push({ unit, key: null, first: true, file: null });
      continue;
    }
    if (pdf || svg) {
      views.push({ unit, key: keys[0] ?? null, first: true, file: svgOf(id) });
      const names = stateNames(keys.slice(1));
      for (const key of keys.slice(1)) views.push({ unit, key, first: false, file: svgOf(`${id}--${names.get(key)}`) });
    }
  }
  for (const view of views) view.unit.views.push(view);

  const base = fileName(title) || "spec";
  const stem = whole ? base : fileName(`${base} - ${scopeName}`) || base;
  const pdfFile = pdf ? join(exportDir, `${stem}.pdf`) : null;
  const htmlFile = htmlOut ? join(exportDir, `${stem}.html`) : null;
  const kinds = [pdf && "PDF", svg && "SVG", htmlOut && "HTML"].filter(Boolean);
  const head = `fermata export: ${shown(dir)}/ — ${scope}, ${kinds.length > 2 ? `${kinds.slice(0, -1).join(", ")} and ${kinds.at(-1)}` : kinds.join(" and ")}`;
  const unlink = (file) => { try { unlinkSync(file); } catch { /* not there */ } };

  // Nothing to make (only units with no screen and only SVGs asked for, or screen files that
  // don't load): no browser, and nothing written.
  if (!views.length && (!htmlFile || !units.length)) {
    if (htmlFile) {
      unlink(htmlFile);
      failures.push("FAIL  HTML  no screen could be read");
    }
    console.log(head);
    for (const line of [...notes, ...failures]) console.log(line);
    console.log("0 files");
    return failures.length ? 1 : 0;
  }

  // ---------- browser ----------

  function findBrowser() {
    const custom = process.env.FERMATA_BROWSER;
    if (custom) {
      if (!existsSync(custom)) {
        stop(3, `fermata export: FERMATA_BROWSER points to nothing: ${custom}`, "Set it to the program of Chrome, Chromium, Edge or Brave, or unset it.");
      }
      return custom;
    }
    const candidates = [];
    if (process.platform === "darwin") {
      for (const root of ["/Applications", join(homedir(), "Applications")]) {
        candidates.push(
          join(root, "Google Chrome.app/Contents/MacOS/Google Chrome"),
          join(root, "Chromium.app/Contents/MacOS/Chromium"),
          join(root, "Microsoft Edge.app/Contents/MacOS/Microsoft Edge"),
          join(root, "Brave Browser.app/Contents/MacOS/Brave Browser"));
      }
    } else if (process.platform === "win32") {
      const roots = [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA].filter(Boolean);
      for (const root of roots) {
        candidates.push(
          join(root, "Google/Chrome/Application/chrome.exe"),
          join(root, "Chromium/Application/chrome.exe"),
          join(root, "Microsoft/Edge/Application/msedge.exe"),
          join(root, "BraveSoftware/Brave-Browser/Application/brave.exe"));
      }
    } else {
      const names = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "microsoft-edge-stable", "brave-browser"];
      for (const folder of (process.env.PATH || "").split(delimiter).filter(Boolean)) {
        for (const name of names) candidates.push(join(folder, name));
      }
    }
    const found = candidates.find((path) => existsSync(path));
    if (!found) {
      stop(3, "fermata export: no Chrome, Chromium, Edge or Brave found.",
        'Set FERMATA_BROWSER to the browser program, e.g. FERMATA_BROWSER="/path/to/chrome" node <skill>/scripts/export.mjs');
    }
    return found;
  }
  const browser = views.length ? findBrowser() : null;
  const pageCode = views.length ? readFileSync(PAGE_CODE, "utf8") : "";

  // The browser with --remote-debugging-pipe, as look.mjs drives it: each message JSON ended by
  // "\0", written to its fd 3 and read from its fd 4. Every call has a time limit. Never with
  // --allow-file-access-from-files, as look.mjs says.
  function driveBrowser(profile) {
    const child = spawn(browser, [
      "--headless=new", "--disable-gpu", "--hide-scrollbars",
      "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, "--remote-debugging-pipe", "about:blank",
    ], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"], windowsHide: true });
    const [, , , toBrowser, fromBrowser] = child.stdio;
    const waiting = new Map();
    const listeners = new Set();
    let nextId = 1;
    let gone = null;
    const closed = new Promise((done) => { child.once("close", done); child.once("error", done); });
    const end = (why) => {
      if (gone) return;
      gone = why;
      for (const call of waiting.values()) call.fail(new Error(why));
      waiting.clear();
    };
    child.once("error", (err) => end(`can't start the browser: ${err.message}`));
    child.once("exit", (code, signal) => end(signal ? `the browser was stopped (${signal})` : `the browser exited with ${code}`));
    toBrowser.on("error", () => end("the browser stopped answering"));
    fromBrowser.on("error", () => end("the browser stopped answering"));
    fromBrowser.setEncoding("utf8");
    let pending = "";
    fromBrowser.on("data", (chunk) => {
      let start = 0;
      for (let at; (at = chunk.indexOf("\0", start)) !== -1; start = at + 1) {
        let message = null;
        try { message = JSON.parse(pending + chunk.slice(start, at)); } catch { /* not a message */ }
        pending = "";
        if (!message) continue;
        if (message.id === undefined) {
          for (const listener of listeners) listener(message);
          continue;
        }
        const call = waiting.get(message.id);
        waiting.delete(message.id);
        if (call && message.error) call.fail(new Error(`${call.method}: ${message.error.message}`));
        else if (call) call.done(message.result || {});
      }
      pending += chunk.slice(start);
    });
    function call(method, params = {}, session = null, ms = CALL_MS) {
      if (gone) return Promise.reject(new Error(gone));
      return new Promise((done, fail) => {
        const id = nextId++;
        const timer = setTimeout(() => {
          waiting.delete(id);
          fail(Object.assign(new Error(`the browser gave no answer to ${method} in ${ms / 1000} s`), { late: true }));
        }, ms);
        waiting.set(id, {
          method,
          done: (result) => { clearTimeout(timer); done(result); },
          fail: (err) => { clearTimeout(timer); fail(err); },
        });
        toBrowser.write(`${JSON.stringify(session ? { id, method, params, sessionId: session } : { id, method, params })}\0`);
      });
    }
    async function close() {
      if (!gone) await call("Browser.close", {}, null, 2000).catch(() => {});
      if (child.exitCode === null && child.signalCode === null && !(await within(closed.then(() => true), 3000, false))) {
        child.kill();
        await within(closed, 2000);
      }
    }
    return { call, listeners, close, gone: () => gone };
  }

  // A tab: its calls, the browser's virtual time in it, and a way to open an address afresh.
  async function openTab(drive) {
    const { targetId } = await drive.call("Target.createTarget", { url: "about:blank" }, null, OPEN_MS);
    const { sessionId } = await drive.call("Target.attachToTarget", { targetId, flatten: true }, null, OPEN_MS);
    const send = (method, params, ms) => drive.call(method, params, sessionId, ms);
    let expired = null;
    const listen = (message) => {
      if (message.sessionId === sessionId && message.method === "Emulation.virtualTimeBudgetExpired") expired?.();
    };
    drive.listeners.add(listen);
    await send("Page.enable", {}, OPEN_MS);
    const tab = {
      send,
      // The value of an expression in the page, awaited when it is a promise.
      async evaluate(expression, ms = CALL_MS) {
        const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, ms);
        if (exceptionDetails) throw new Error(`the page couldn't be read: ${exceptionDetails.exception?.description || exceptionDetails.text}`);
        return result.value;
      },
      // A fresh document at url (from about:blank: a new hash alone would keep the document), in a
      // window of the given size, given its virtual time as Look gives it, then time as it runs.
      async open(url, width, height, budget) {
        await send("Page.navigate", { url: "about:blank" }, OPEN_MS);
        await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
        if (budget) await send("Emulation.setVirtualTimePolicy", { policy: "pause" });
        const { errorText } = await send("Page.navigate", { url }, OPEN_MS);
        if (errorText) throw new Error(`can't open the page: ${errorText}`);
        if (budget) {
          const done = new Promise((ok) => { expired = ok; });
          try {
            await send("Emulation.setVirtualTimePolicy", { policy: "pauseIfNetworkFetchesPending", budget, maxVirtualTimeTaskStarvationCount: 9999999 });
            await within(done, WAIT_MS, false);
          } finally {
            expired = null;
          }
          await send("Emulation.setVirtualTimePolicy", { policy: "advance" });
        }
        for (const until = Date.now() + WAIT_MS; ;) {
          const ready = await tab.evaluate("document.readyState").catch(() => null);
          if (ready === "complete") break;
          if (Date.now() > until) throw new Error(`the page didn't finish in ${WAIT_MS / 1000} s`);
          await sleep(50);
        }
      },
      close: async () => {
        drive.listeners.delete(listen);
        if (!drive.gone()) await drive.call("Target.closeTarget", { targetId }).catch(() => {});
      },
    };
    return tab;
  }

  // Where the page's numbers are, once it shows the screen and they are placed (the runtime places
  // them in an animation frame after drawing the screen, and again when fonts or sizes change);
  // null before.
  const numbers = (id) => `(() => {
    const head = document.querySelector(".fm-spec .fm-id");
    if (!head || head.textContent !== ${JSON.stringify(id)}) return null;
    if (document.fonts && document.fonts.status !== "loaded") return null;
    const badges = Array.from(document.querySelectorAll(".fm-device .fm-badge"));
    if (document.querySelector(".fm-screen [data-n]") && !badges.length) return null;
    return badges.map((b) => (b.hidden ? "-" : b.style.left + "," + b.style.top)).join(" ");
  })()`;

  // Until the numbers stand still: the same three times in a row, read from here in real time
  // (the page's own clock follows the virtual time it was given).
  async function standStill(tab, id) {
    let last = null;
    let same = 0;
    for (const until = Date.now() + STILL_MS; ;) {
      const now = await tab.evaluate(numbers(id));
      if (now !== null && now === last) {
        if (++same >= 2) return;
      } else {
        same = 0;
      }
      last = now;
      if (Date.now() > until) {
        if (now === null) throw new Error(`the page didn't show ${id} in ${STILL_MS / 1000} s`);
        return; // numbers that keep moving: as they are now
      }
      await sleep(50);
    }
  }

  // One view: the page at the screen and state, read once it stands still.
  async function take(tab, view, withStyles) {
    const { unit, key } = view;
    const hash = `#${encodeURIComponent(unit.id)}${key !== null && !view.first ? `/${encodeURIComponent(key)}` : ""}`;
    await tab.open(`${pageUrl}${hash}`, WINDOW.width, WINDOW.height, BUDGET_MS);
    await standStill(tab, unit.id);
    const label = unit.keys.length > 1 && key !== null ? ` (${unit.states[key]})` : "";
    const options = {
      svg: Boolean(view.file), html: pdf, styles: withStyles, margin: MARGIN,
      title: `${[unit.id, unit.name].filter(Boolean).join(" ")}${label}`,
    };
    const got = await tab.evaluate(`(() => {\n${pageCode}\nreturn fermataExport(${JSON.stringify(options)});\n})()`, 60000);
    if (!got || typeof got !== "object") throw new Error("the page gave nothing back");
    if (view.file && typeof got.svg !== "string") throw new Error("the page has no device to draw");
    if (pdf && unit.device !== "none" && typeof got.device !== "string") throw new Error("the page has no device to copy");
    return got;
  }

  // ---------- run ----------

  const pageUrl = pathToFileURL(join(dir, "index.html")).href;
  const made = [];
  let pages = 0;
  if (svg) mkdirSync(svgDir, { recursive: true });
  else mkdirSync(exportDir, { recursive: true });
  // This run's own files go first, so one that fails leaves no older file in its place: the SVGs
  // of the screens given, or of every screen, and, for the whole spec, those named as a screen
  // the spec no longer has would be (capitals, - and a number). Any other file there is left as
  // it is.
  if (svg) {
    const own = (name) => targets.some((id) => name === `${id}.svg` || name.startsWith(`${id}--`))
      || (whole && /^[A-Z]{1,6}-\d+(\.svg$|--)/.test(name));
    for (const name of readdirSync(svgDir).filter((n) => n.toLowerCase().endsWith(".svg"))) {
      if (own(name)) unlink(join(svgDir, name));
    }
  }
  if (pdfFile) unlink(pdfFile);
  if (htmlFile) unlink(htmlFile);

  if (views.length) {
    const temp = mkdtempSync(join(tmpdir(), "fermata-export-"));
    try {
      const drive = driveBrowser(join(temp, "profile"));
      try {
        let tab = null;
        let styles = null;
        for (const view of views) {
          try {
            const why = drive.gone();
            if (why) throw new Error(why);
            if (!tab) tab = await openTab(drive);
            const got = await take(tab, view, pdf && !styles);
            if (got.styles) styles = got.styles;
            view.got = got;
            if (view.file) {
              writeFileSync(view.file, got.svg);
              made.push(view.file);
            }
          } catch (err) {
            if (err.late && tab) { await tab.close(); tab = null; }
            view.problem = drive.gone() || err.message;
            const label = view.unit.keys.length > 1 && view.key !== null ? `  ${view.unit.states[view.key]} (${view.key})` : "";
            failures.push(`FAIL  ${view.unit.id}${label}  ${view.problem}`);
          }
        }
        if (tab) await tab.close();

        if (pdfFile) {
          const printed = units.filter((unit) => unit.views.length && unit.views[0].got);
          if (!printed.length) {
            failures.push("FAIL  PDF  no screen could be read");
          } else {
            try {
              const why = drive.gone();
              if (why) throw new Error(why);
              const printFile = join(temp, "print.html");
              writeFileSync(printFile, printPage(printed, styles || []));
              const bytes = await print(drive, pathToFileURL(printFile).href);
              pages = (bytes.toString("latin1").match(/\/Type\s*\/Page(?![A-Za-z])/g) || []).length;
              writeFileSync(pdfFile, bytes);
              made.unshift(pdfFile);
            } catch (err) {
              failures.push(`FAIL  PDF  ${drive.gone() || err.message}`);
            }
          }
        }
      } finally {
        await drive.close();
      }
    } finally {
      // The browser's profile and the PDF's page: a browser that just ended can hold them a moment.
      try { rmSync(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* a temp folder */ }
    }
  }

  if (htmlFile) writeHtml(units.filter((unit) => !unit.takenOut));

  // ---------- the single-file HTML page ----------

  // The spec page in one file: its stylesheet, runtime, flows, earlier versions and screens inline,
  // with no browser needed to build it and no folder needed to open it. A scoped run keeps only the
  // flows that hold the exported screens, and of each version only those screens.
  function writeHtml(included) {
    if (!included.length) {
      failures.push("FAIL  HTML  no screen could be read");
      return;
    }
    const css = read(join(dir, "runtime", "fermata.css"));
    const js = read(join(dir, "runtime", "fermata.js"));
    if (css == null || js == null) {
      failures.push(`FAIL  HTML  can't read ${css == null ? "runtime/fermata.css" : "runtime/fermata.js"}`);
      return;
    }
    const safeStyle = (text) => text.replace(/<\/(style)/gi, "<\\/$1");
    const safeScript = (text) => text.replace(/<\/(script)/gi, "<\\/$1");
    const hasFlows = /<script\b[^>]*\bsrc\s*=\s*["'](?:\.\/)?flows\.js["']/i.test(cleanIndex) && existsSync(flowsFile);
    const inHtml = new Set(included.map((u) => u.id));
    // The call of fermata.flows for the exported screens, from a list of entry pages and the screens
    // written then; null when none has them.
    const flowsFor = (list, has) => {
      const scopedFlows = (list || []).map((entry) => ({
        ...entry,
        features: entry.features
          .filter((f) => feature === null || f.name === feature)
          .map((f) => ({ ...f, screens: f.screens.filter((id) => inHtml.has(String(id)) || (feature !== null && !has(String(id)))) }))
          .filter((f) => f.screens.length > 0),
      })).filter((entry) => entry.features.length > 0);
      return scopedFlows.length ? `fermata.flows(${JSON.stringify(scopedFlows, null, 2)});` : null;
    };
    const flowsCode = !hasFlows ? null : whole ? read(flowsFile) : flowsFor(flows, (id) => written.has(id));
    const earlier = versions && (whole ? versionsCode : versionsFor(inHtml, flowsFor));
    const had = !earlier ? [] : versions.history.map(({ version }) => version)
      .filter((version) => whole || [...inHtml].some((id) => versions.snapshots.get(version).screens.has(id)));
    if (had.length) notes.push(`NOTE  versions.js  the HTML has v${had[0]}${had.length > 1 ? ` to v${had.at(-1)}` : ""} in it too, with what was taken out since`);
    const scripts = [
      `<script>\n${safeScript(js.trimEnd())}\n</script>`,
      flowsCode != null && `<script>\n${safeScript(flowsCode.trimEnd())}\n</script>`,
      earlier && `<script>\n${safeScript(earlier.trimEnd())}\n</script>`,
      ...included.map((u) => `<script>\n${safeScript((read(join(screenDir, `${u.id}.js`)) || "").trimEnd())}\n</script>`),
    ].filter(Boolean);
    const out = [
      "<!doctype html>",
      `<html lang="${html(lang)}">`,
      "<head>",
      '  <meta charset="utf-8">',
      '  <meta name="viewport" content="width=device-width, initial-scale=1">',
      `  <meta name="fermata-folder" content="${html(`${basename(dir)}/`)}">`,
      `  <title>${html(title || base)}</title>`,
      '  <link rel="icon" href="data:,">',
      "  <style>",
      safeStyle(css.trimEnd()),
      "  </style>",
      "</head>",
      "<body>",
      ...scripts,
      "</body>",
      "</html>",
      "",
    ].join("\n");
    writeFileSync(htmlFile, out);
    made.push(htmlFile);
  }

  // versions.js with the exported screens alone, the text of their files in each version as it is;
  // null, with a line, when their blocks can't be told apart.
  function versionsFor(inHtml, flowsFor) {
    const kept = snapshotsIn(versionsCode);
    if (kept?.length !== versions.snapshots.size) {
      failures.push("FAIL  versions.js  its snapshots aren't as version.mjs wrote them, so the HTML can't have those of some screens alone; undo the edit");
      return null;
    }
    const { current, history, snapshots } = versions;
    const unbuilt = (current.unbuilt || []).filter(({ screen }) => inHtml.has(screen));
    return versionsText({
      current: { ...current, unbuilt: unbuilt.length ? unbuilt : undefined },
      history: history.map((entry) => ({ ...entry, order: entry.order?.filter((id) => inHtml.has(id)) })),
      snapshots: kept.map((snapshot) => {
        const { flows: list, screens } = snapshots.get(snapshot.version);
        return {
          ...snapshot,
          flows: flowsFor(entriesIn(list), (id) => screens.has(id)),
          reuse: snapshot.reuse.map(({ from, ids }) => ({ from, ids: ids.filter((id) => inHtml.has(id)) })).filter(({ ids }) => ids.length),
          screens: snapshot.screens.filter(({ id }) => inHtml.has(id)),
        };
      }),
    });
  }

  // ---------- the PDF ----------

  // The page the PDF is printed from: the spec page's stylesheets, the cover, then a section for
  // each unit, from what each view's page gave back.
  function printPage(printed, styleList) {
    const inPdf = new Set(printed.map((unit) => unit.id));
    const sections = printed.map((unit) => section(unit, inPdf));
    return [
      "<!doctype html>",
      `<html lang="${html(lang)}">`,
      "<head>",
      '<meta charset="utf-8">',
      `<title>${html(title || base)}</title>`,
      ...styleList.map((s) => (s.href ? `<link rel="stylesheet" href="${html(s.href)}">` : `<style>${s.text.replace(/<\/style/gi, "<\\/style")}</style>`)),
      `<style>${PRINT_CSS}</style>`,
      "</head>",
      "<body>",
      cover(printed, inPdf),
      ...sections,
      "</body>",
      "</html>",
      "",
    ].join("\n");
  }

  function cover(printed, inPdf) {
    const today = new Date();
    const date = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map((n, i) => String(n).padStart(i ? 2 : 4, "0")).join("-");
    const byId = new Map(printed.map((unit) => [unit.id, unit]));
    const item = (id) => {
      const tag = `<span class="fx-id">${html(id)}</span>`;
      const { name, takenOut: gone } = byId.get(id) || {};
      if (inPdf.has(id)) return `<li${gone ? ' class="is-ver-del"' : ""}><a href="#${html(encodeURIComponent(anchor(id)))}">${tag} ${gone ? `<del>${html(name)}</del>` : html(name)}</a></li>`;
      if (!written.has(id)) return `<li class="is-missing">${tag} ${html(words.missing)}</li>`;
      return null; // written, but not in this PDF
    };
    const list = (ids) => {
      const items = ids.map(item).filter(Boolean);
      return items.length ? `<ul class="fx-list">${items.join("")}</ul>` : "";
    };
    const parts = [];
    const listed = new Set();
    for (const entry of flows || []) {
      const features = entry.features.map((f) => {
        const ids = [...new Set(f.screens.map(String))].filter((id) => inPdf.has(id) || (whole && !written.has(id)));
        for (const id of ids) listed.add(id);
        const items = list(ids);
        return items && `<div class="fx-feature"><h3>${html(f.name)}</h3>${items}</div>`;
      }).filter(Boolean);
      if (features.length) parts.push(`<section class="fx-entry"><h2>${html(entry.name)}</h2>${features.join("")}</section>`);
    }
    // Screens in no feature, or every screen without flows.js.
    const rest = list(printed.map((unit) => unit.id).filter((id) => !listed.has(id)));
    if (rest) parts.push(`<section class="fx-entry">${rest}</section>`);
    return [
      '<section class="fx-cover">',
      `<h1>${html(title || base)}</h1>`,
      `<p class="fx-meta">${date} · ${html(words.screens(printed.filter((unit) => !unit.takenOut).length))}</p>`,
      `<div class="fx-flows">${parts.join("")}</div>`,
      "</section>",
    ].join("\n");
  }

  // The links to the screens a screen is entered from (under its purpose): to their sections when
  // they are in the PDF, else no link.
  function waysIn(head, inPdf) {
    return head.replace(/<a class="fm-way-id" href="#([^"]*)">/g, (whole, hash) => {
      let id = hash.replace(/&amp;/g, "&");
      try { id = decodeURIComponent(id); } catch { /* as written */ }
      return inPdf.has(id) ? `<a class="fm-way-id" href="#${html(encodeURIComponent(anchor(id)))}">` : '<a class="fm-way-id">';
    });
  }

  function section(unit, inPdf) {
    const [main, ...others] = unit.views.filter((view) => view.got);
    const got = { ...main.got, head: main.got.head && waysIn(main.got.head, inPdf) };
    const spec = got.head ? got.head.replace(/<\/section>\s*$/, `${got.table || ""}</section>`) : "";
    const open = `<section class="fx-screen is-${unit.device}" id="${html(anchor(unit.id))}">`;
    if (unit.device === "none") return `${open}${spec}</section>`;
    const named = unit.keys.length > 1;
    const figure = (view, first) => [
      `<figure class="fx-figure${first ? " is-main" : ""}">`,
      named && view.key !== null ? `<figcaption><span class="fm-state is-current">${html(unit.states[view.key])}</span></figcaption>` : "",
      `<div class="fx-fit"><div class="fx-zoom">${view.got.device}</div></div>`,
      "</figure>",
    ].join("");
    const states = others.length ? `<div class="fx-states">${others.map((view) => figure(view, false)).join("")}</div>` : "";
    if (unit.device === "desktop") {
      // A desktop's device is as wide as the page: the head, the device, then the table.
      const table = got.table ? `<section class="fm-spec fx-table">${got.table}</section>` : "";
      return `${open}<div class="fx-head">${got.head || ""}</div>${figure(main, true)}${table}${states}</section>`;
    }
    return `${open}<div class="fx-main">${figure(main, true)}<div class="fx-side">${spec}</div></div>${states}</section>`;
  }

  // Prints the page: each picture first scaled to fit a page, then the whole as a PDF, read in
  // pieces (a long spec makes a large one).
  async function print(drive, url) {
    const tab = await openTab(drive);
    try {
      await tab.send("Emulation.setEmulatedMedia", { media: "print" });
      await tab.open(url, CONTENT.width, CONTENT.height, 0);
      await tab.evaluate("document.fonts ? document.fonts.ready.then(() => true) : true");
      await tab.evaluate(FIT);
      const footer = `<div style="width:100%;box-sizing:border-box;padding:0 ${PAPER.side}in;display:flex;justify-content:space-between;gap:24px;font-size:9px;font-family:-apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic','PingFang SC','Noto Sans CJK SC','Microsoft YaHei','Segoe UI',system-ui,sans-serif;color:#737373"><span style="overflow:hidden;white-space:nowrap;text-overflow:ellipsis">${html(title || base)}</span><span style="white-space:nowrap"><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
      const { stream } = await tab.send("Page.printToPDF", {
        paperWidth: PAPER.width, paperHeight: PAPER.height,
        marginTop: PAPER.top, marginBottom: PAPER.bottom, marginLeft: PAPER.side, marginRight: PAPER.side,
        printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: footer,
        transferMode: "ReturnAsStream",
      }, PRINT_MS);
      const parts = [];
      for (;;) {
        const { data, base64Encoded, eof } = await tab.send("IO.read", { handle: stream, size: 1 << 20 });
        parts.push(Buffer.from(data, base64Encoded ? "base64" : "latin1"));
        if (eof) break;
      }
      await tab.send("IO.close", { handle: stream }).catch(() => {});
      return Buffer.concat(parts);
    } finally {
      await tab.close();
    }
  }

  // ---------- report ----------

  console.log(head);
  for (const file of made) console.log(file === pdfFile ? `${shown(file)}  ${pages} page${pages === 1 ? "" : "s"}` : shown(file));
  for (const line of [...notes, ...failures]) console.log(line);
  const svgs = made.filter((file) => file.endsWith(".svg")).length;
  const what = [
    made.includes(pdfFile) && `a PDF of ${pages} page${pages === 1 ? "" : "s"}`,
    svgs && `${svgs} SVG${svgs === 1 ? "" : "s"}`,
    made.includes(htmlFile) && "an HTML file",
  ].filter(Boolean);
  const summary = what.length > 2 ? `${what.slice(0, -1).join(", ")} and ${what.at(-1)}` : what.join(" and ");
  console.log(`${made.length} file${made.length === 1 ? "" : "s"}${summary ? `: ${summary}` : ""}`);
  return failures.length ? 1 : 0;
}

// ---------- shared ----------

// A page's <title>, on one line, or "".
function titleIn(text) {
  const m = text.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
  return m ? m[1].replace(/&(quot|amp|lt|gt|#39|nbsp);/g, (_, entity) => ENTITIES[entity]).replace(/\s+/g, " ").trim() : "";
}

// A name fit for a file on any system: no characters a system refuses, no dot or space at its
// ends, not a name Windows keeps for itself, and not too long.
function fileName(text) {
  // eslint-disable-next-line no-control-regex
  let name = String(text).replace(/[\u0000-\u001f<>:"/\\|?*]/g, " ").replace(/\s+/g, " ").trim();
  name = Array.from(name).slice(0, 120).join("").replace(/^[.\s]+|[.\s]+$/g, "");
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name)) name = `${name}_`;
  return name;
}

// A section's id in the PDF's page, for the cover's links and the ways in.
const anchor = (id) => `fx-${id}`;

// The PDF's own layout, over the spec page's stylesheets: white paper, the pictures' boxes (sized
// by FIT), a screen from a new page, and a part's block of the table never cut between two pages;
// and the sample values' shading, on the spans export-page.js puts round their letters, as
// fermata.css's highlights have it.
const PRINT_CSS = `
html, body { background: #fff; }
body { width: ${CONTENT.width}px; margin: 0; }
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.fx-cover h1 { margin: 0; color: var(--fm-ink); font-size: 30px; line-height: 1.3; }
.fx-meta { margin: 8px 0 0; color: var(--fm-muted); font-size: 13px; font-variant-numeric: tabular-nums; }
.fx-flows { margin-top: 32px; columns: 3; column-gap: 40px; }
.fx-entry { margin: 0 0 20px; }
.fx-entry h2 { margin: 0 0 10px; padding-bottom: 6px; border-bottom: 1.5px solid var(--fm-ink); color: var(--fm-ink); font-size: 15px; break-after: avoid; }
.fx-feature { margin: 0 0 14px; break-inside: avoid; }
.fx-feature h3 { margin: 0 0 4px; color: var(--fm-muted); font-size: 12px; font-weight: 600; }
.fx-list { margin: 0; padding: 0; list-style: none; }
.fx-list li { padding: 2px 0; font-size: 13px; line-height: 1.45; break-inside: avoid; }
.fx-list a { color: var(--fm-ink); text-decoration: none; }
.fx-list .is-missing { color: var(--fm-muted); }
.fx-id { margin-right: 2px; color: var(--fm-muted); font: 500 11px var(--fm-mono); }
.fx-list .is-ver-del :is(a, .fx-id) { color: var(--fm-del); }
.fx-screen { break-before: page; }
.fx-main { display: grid; grid-template-columns: max-content minmax(0, 1fr); column-gap: 32px; align-items: start; }
.fx-figure { margin: 0; break-inside: avoid; }
.fx-figure figcaption { margin-bottom: 8px; }
.fx-figure figcaption .fm-state { display: inline-flex; align-items: center; }
.fx-fit { overflow: hidden; }
.fx-zoom { width: max-content; transform-origin: 0 0; }
.fx-zoom .fm-device { max-width: none; }
.fx-screen .fm-spec { max-width: none; }
.fx-screen.is-none .fm-spec { max-width: 880px; }
.fx-head { margin-bottom: 20px; }
.fx-figure.is-alone { break-before: page; }
.fx-states { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 24px 32px; margin-top: 32px; }
.fm-table .fm-row { break-inside: avoid; }
.fm-sample { background: rgba(0, 0, 0, 0.085); }
.fm-sample-invert { background: rgba(255, 255, 255, 0.22); }
`;

// In the PDF's page, before printing: each picture scaled down to fit a page, the device kept
// whole, so its numbers and marks stay on their parts. A desktop's first state shares its page
// with the head above it, unless that would make it too small: then it starts the next page.
// A phone's other states go three to a row.
const FIT = `(() => {
  const W = ${CONTENT.width};
  const H = ${CONTENT.height} - 8;
  for (const figure of document.querySelectorAll(".fx-figure")) {
    const fit = figure.querySelector(".fx-fit");
    const zoom = fit.firstElementChild;
    const w = zoom.offsetWidth;
    const h = zoom.offsetHeight;
    if (!w || !h) continue;
    const caption = figure.querySelector("figcaption");
    const above = caption ? caption.offsetHeight + parseFloat(getComputedStyle(caption).marginBottom || "0") : 0;
    const screen = figure.closest(".fx-screen");
    const desktop = screen.classList.contains("is-desktop");
    let wide = W;
    let tall = H - above;
    if (figure.classList.contains("is-main") && desktop) {
      const head = screen.querySelector(".fx-head");
      const used = head ? head.offsetHeight + parseFloat(getComputedStyle(head).marginBottom || "0") : 0;
      if (Math.min(1, W / w, (tall - used) / h) >= 0.6) tall -= used;
      else figure.classList.add("is-alone");
    } else if (!figure.classList.contains("is-main") && !desktop) {
      wide = (W - 2 * 32) / 3;
    }
    const s = Math.min(1, wide / w, tall / h);
    zoom.style.transform = "scale(" + s + ")";
    fit.style.width = w * s + "px";
    fit.style.height = h * s + "px";
  }
  return true;
})()`;

// Last, so the constants above are set before main() runs.
try {
  process.exitCode = await main();
} catch (err) {
  if (!(err instanceof Stop)) throw err;
  for (const line of err.lines) console.error(line);
  process.exitCode = err.code;
}
