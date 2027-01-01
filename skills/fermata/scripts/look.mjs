#!/usr/bin/env node
// fermata look: a screenshot of each screen in each of its states, for the agent to look at.
//   node <skill>/scripts/look.mjs [dir] [--feature "name"] [--screens S-01,S-02]
//   node <skill>/scripts/look.mjs [dir] --screens S-01[/state] --parts 3,4 [--before]
//   node <skill>/scripts/look.mjs [dir] (--feature "name" | --screens S-01[/state][,S-02[/state]])
//        --preview [--before]
//   node <skill>/scripts/look.mjs [dir] --walk S-03[/state] [--press "@512,830,@500,412=text"]
//   node <skill>/scripts/look.mjs [dir] --app http://localhost:5173 [--feature "name" | --screens S-01,S-02]
//        [--sign-in "/#/login" [--press "@500,390=text,@500,520=text,@500,640"]]
// dir defaults to ./fermata; with no option it shoots every screen. Shots go to <dir>/.look/.
// --parts clips one screen to the slice that holds those numbered parts, as wide as the whole
// image, with a little of what is above and below them, to <dir>/.look/parts/, keeping every
// earlier image: in the state named, or else in the first state, the default one first, that
// shows any of them.
// --preview shoots each screen named whole, in the state named or else the default one, to show in
// chat: to <dir>/.look/preview/, keeping every earlier image, each printed as a Markdown image too.
// A screen taken out since the version kept before shows as it was then.
// The images of --parts and --preview have the marks the page has: what the version added in
// green, what it changed in blue, what is planned in orange, a "?" or "!" on a question to answer.
// With --before they are of the version kept before (versions.js) instead, with its numbers: what
// was changed since in blue, what was taken out since in red. They need the skill's own runtime.
// --walk starts at a screen, or in one of its states (S-04/loggedout), presses in order and
// shoots where that leads, with no badges, to <dir>/.look/walk/, keeping earlier walks' images.
// A press is a place on the image of the walk so far (@512,830: 512/1000 of its width from the
// left, 830/1000 of its height from the top; @512,830=text: types there) or a numbered part (4:
// the part numbered 4; 4.2: the second of them; 1=text: types into 1); \, is a comma in the
// text. It needs the skill's own runtime.
// --app shoots each screen the app has today (one with `source`) in the running app, at that
// address plus the screen's `url` (or its `route`, when it starts with / and has no parameters),
// to <dir>/.look/app/, beside the spec's default state, so the two can be compared. The first
// line names the app by its page title. All app screens are shot one after another in one tab
// of one browser, so a login holds, each the whole page at the device's width. A screen's line
// says when its image may not be that screen: the app went to another address, answered with an
// error, kept loading, showed a dialog, or gave the same image as another screen. A skeleton
// (wf-rough and no items) isn't shot in the app: its line says it isn't compared.
// --sign-in opens that path in the app first, in the same tab, and saves what it shows as
// <dir>/.look/app/sign-in.png; with --press (places only), it presses those places on it first,
// as a walk does, and prints what each hit. What is typed is never printed.
// One browser takes every shot of a run, one after another: the spec's first, then the app's.
// Each spec shot loads the page twice in look mode (index.html?look#S-01, only the device): once
// to read the page's height from it, then to take the screenshot in a window that tall.
// A state whose image is byte for byte that of an earlier shot of its screen (the default state
// or another state) is then pressed, in the same tab, and so is that shot's state: the first part
// of each number that has an outcome with a `go`, in order, with nothing typed, each press a load
// of its own with no image (index.html?look&press=6#S-04/loggedout). A press that takes the
// state to another screen, and that shot's state not to it, tells the two apart. Told apart from
// every earlier shot with its image, the state's line says where the press goes, in place of the
// warning that it looks the same. A press that doesn't finish tells nothing apart, and fails no
// shot.
// A unit with no screen (device "none") has nothing to shoot: it is skipped with a note, and a
// walk can't start there.
// Exit codes: 0 all shots ok, or nothing to shoot (a walk: its image was shot, even if a press
// missed; a sign-in: its image was shot, even if it didn't sign in), 1 some shots failed (a screen
// index.html doesn't load among them), or none of the parts asked for shows, or the sign-in page
// couldn't be opened or shot, 2 bad arguments, or the folder, index.html, a feature or a screen
// can't be found, or no screen in scope is written yet, or a walk, --parts or --preview names a
// unit with no screen or a state its screen doesn't have, or its runtime isn't the skill's, or
// --before has no version kept before, or the app can't be reached, 3 no browser.
// Node 18+, no dependencies; uses Chrome, Chromium, Edge or Brave (or FERMATA_BROWSER).

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { delimiter, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadSpecFile } from "./sandbox.mjs";
import { readVersions } from "./versions-file.mjs";

const USAGE = [
  'usage: node <skill>/scripts/look.mjs [dir] [--feature "name" | --screens S-01,S-02]',
  '       node <skill>/scripts/look.mjs [dir] --screens S-01[/state] --parts 3,4 [--before]',
  '       node <skill>/scripts/look.mjs [dir] (--feature "name" | --screens S-01[/state][,S-02[/state]]) --preview [--before]',
  '       node <skill>/scripts/look.mjs [dir] --walk S-01[/state] [--press "@512,830,@500,412=text"]',
  '       node <skill>/scripts/look.mjs [dir] --app http://localhost:5173 [--feature "name" | --screens S-01,S-02] [--sign-in "/#/login" [--press "@500,390=text,@500,640"]]',
].join("\n");
const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BLANK_BYTES = 5000;
// Virtual time the browser gives a spec page before reading or shooting it; a walk gets more per press.
const BUDGET_MS = 2500;
const PRESS_MS = 250;
// Window sizes in CSS px for the spec's shots: the device plus a margin (the sizes the images
// have always had), and a short window for reading the height.
const WIDTH = { phone: 500, desktop: 1100 };
const PROBE_HEIGHT = 600;
const FALLBACK_HEIGHT = { phone: 1400, desktop: 1300 }; // when the page doesn't say its height
const MAX_HEIGHT = 5000;
// A clip around parts (--parts), in CSS px: what it takes above and below them, how near the
// image's top or bottom it goes all the way there, and the least of its height.
const PARTS_PAD = 36;
const PARTS_SNAP = 48;
const PARTS_MIN = 80;
// The running app (--app): a window of the spec's device (the width of .fm-device and the
// min-height of .fm-screen in fermata.css), grown to the page's height for the shot.
const APP_SIZE = { phone: [375, 640], desktop: [1024, 600] };
// Virtual time a screen of the app gets to load.
const APP_BUDGET_MS = 5000;
// The most real time a page may take to use its virtual time. A request that never ends stops
// virtual time: after one screen of the app runs out, the rest get less, since such a request is
// usually on every screen of the app.
const WAIT_MS = 15000;
const WAIT_SHORT_MS = 5000;
// The most opening a page may take: a dev server can compile for a while on its first request,
// and on Windows a new tab took over 15 s to open, and a tab's first move from the app to
// about:blank took up to 20 s.
const SHOT_TIMEOUT_MS = 60000;
// After the window changes size, and the most real time that may take.
const SETTLE_MS = 300;
const SETTLE_WAIT_MS = 3000;
// After a sign-in press, in real time: until nothing has loaded for a while, or at most this long.
const PRESS_QUIET_MS = 500;
const PRESS_WAIT_MS = 10000;
// The most any other call to the browser may take.
const CALL_MS = 15000;
// A route's parameters: :id, [id], [...slug], {id}, *.
const ROUTE_PARAM = /:[\p{L}\p{N}_]+|\[[^\]]*\]|\{[^}]*\}|\*/u;
// What a press may hit: the control around the element at a place.
const CONTROLS = 'input, textarea, select, button, a[href], label, [role="button"], [role="link"], [contenteditable]:not([contenteditable="false"])';
const ENTITIES = { quot: '"', amp: "&", lt: "<", gt: ">", "#39": "'", nbsp: "\u00a0" };

// Ends the run with an exit code. Not process.exit(): exiting right away after vm
// contexts can crash Node (seen on 24.7), so main() returns and sets exitCode.
class Stop { constructor(code, lines) { this.code = code; this.lines = lines; } }
function stop(code, ...lines) { throw new Stop(code, lines); }

// A press as a message shows it, its text hidden when it may be a password (signing in).
const pressShown = (step, hide) => JSON.stringify(hide ? step.replace(/=[\s\S]*$/, "=…") : step);

// --press "@512,830, @500,412=text, 4, 4.2, 1=text": steps split at commas and trimmed, but for
// the comma inside a place; "\," is a comma inside a step.
function readPresses(text, hide) {
  const parts = text.split(/(?<!\\),/).map((part) => part.trim());
  const steps = [];
  for (let i = 0; i < parts.length; i++) {
    const step = /^@[^=]*$/.test(parts[i]) && i + 1 < parts.length ? `${parts[i]},${parts[++i]}` : parts[i];
    if (step) steps.push(step.replace(/\\,/g, ","));
  }
  const bad = steps.find((step) => {
    const at = step.match(/^@(\d+),(\d+)(=[\s\S]*)?$/);
    return at ? Number(at[1]) > 1000 || Number(at[2]) > 1000 : !/^\d+(\.\d+)?(=[\s\S]*)?$/.test(step);
  });
  if (bad !== undefined) {
    stop(2, `fermata look: can't read press ${pressShown(bad, hide)}: use @x,y or @x,y=text, with x and y whole numbers from 0 to 1000 (or 4, 4.2, 1=text); write a comma in the text as \\,`);
  }
  return steps;
}

// A page's <title>, on one line and at most 60 characters, or null.
function titleIn(html) {
  const m = html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
  const text = m ? m[1].replace(/&(quot|amp|lt|gt|#39|nbsp);/g, (_, entity) => ENTITIES[entity]).replace(/\s+/g, " ").trim() : "";
  return !text ? null : text.length > 60 ? `${text.slice(0, 59)}…` : text;
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
// A promise, or `fallback` once ms have passed, whichever comes first; the timer doesn't outlive it.
function within(promise, ms, fallback) {
  let timer;
  const late = new Promise((done) => { timer = setTimeout(() => done(fallback), ms); });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
}
const decode = (text) => { try { return decodeURIComponent(text); } catch { return text; } };

try {
  process.exitCode = await main();
} catch (err) {
  if (!(err instanceof Stop)) throw err;
  for (const line of err.lines) console.error(line);
  process.exitCode = err.code;
}

async function main() {
  // ---------- arguments ----------

  let dirArg = null;
  let feature = null;
  let screenList = null;
  let partList = null;
  let preview = false;
  let before = false;
  let walkFrom = null;
  let pressList = null;
  let app = null;
  let signIn = null;
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const [flag, inline] = arg.startsWith("--") ? arg.split(/=(.*)/s, 2) : [arg];
    const value = () => (inline !== undefined ? inline : args[++i]);
    if (flag === "--feature") feature = value();
    else if (flag === "--screens") screenList = value();
    else if (flag === "--parts") partList = value();
    else if (arg === "--preview") preview = true;
    else if (arg === "--before") before = true;
    else if (flag === "--walk") walkFrom = value();
    else if (flag === "--press") pressList = value();
    else if (flag === "--app") app = value();
    else if (flag === "--sign-in") signIn = value();
    else if (arg.startsWith("--") || dirArg !== null) stop(2, `fermata look: unknown argument ${arg}`, USAGE);
    else dirArg = arg;
  }
  if (feature === undefined || screenList === undefined || feature === "" || screenList === "") stop(2, "fermata look: an option is missing its value", USAGE);
  if (walkFrom === undefined || walkFrom === "" || pressList === undefined) stop(2, "fermata look: an option is missing its value", USAGE);
  if (signIn === undefined || signIn === "") stop(2, "fermata look: an option is missing its value", USAGE);
  if (partList === undefined || partList === "") stop(2, "fermata look: an option is missing its value", USAGE);
  if (before && partList === null && !preview) stop(2, "fermata look: --before needs --parts or --preview", USAGE);
  if (preview && ((feature === null && screenList === null) || [partList, walkFrom, app, signIn, pressList].some((option) => option !== null))) {
    stop(2, 'fermata look: --preview needs --screens <id>[/<state>] or --feature "name" (without --parts, --walk or --app)', USAGE);
  }
  // --parts 3,4: the numbers in order, each once.
  let partNums = null;
  if (partList !== null) {
    if (screenList === null || [feature, walkFrom, app, signIn, pressList].some((option) => option !== null)) {
      stop(2, "fermata look: --parts needs --screens <id>[/<state>] alone (without --feature, --walk or --app)", USAGE);
    }
    if (screenList.includes(",")) stop(2, `fermata look: with --parts, --screens takes one screen (<id> or <id>/<state>), not ${JSON.stringify(screenList)}`, USAGE);
    const numbers = partList.split(",").map((n) => n.trim()).filter(Boolean);
    const bad = numbers.length ? numbers.find((n) => !/^[1-9]\d*$/.test(n)) : partList;
    if (bad !== undefined) stop(2, `fermata look: --parts takes part numbers such as 3 or 3,4, not ${JSON.stringify(bad)}`, USAGE);
    partNums = [...new Set(numbers)].sort((a, b) => a - b);
  }
  // The screens --parts and --preview name, { id, state }: --screens S-04/loggedout names a state too,
  // after the first /, as a walk's start does; null for none.
  const asked = screenList === null || (partNums === null && !preview) ? null
    : screenList.split(",").map((name) => name.trim()).filter(Boolean).map((name) => {
      const at = name.indexOf("/");
      if (at === name.length - 1) stop(2, `fermata look: missing state after / in ${JSON.stringify(name)}`, USAGE);
      return at < 0 ? { id: name, state: null } : { id: name.slice(0, at).trim(), state: name.slice(at + 1) };
    });
  const partsText = partNums && `parts ${partNums.join(", ")}`;
  if (feature !== null && screenList !== null) stop(2, "fermata look: use --feature or --screens, not both", USAGE);
  if (walkFrom !== null && (feature !== null || screenList !== null)) stop(2, "fermata look: use --walk without --feature or --screens", USAGE);
  if (pressList !== null && walkFrom === null && signIn === null) stop(2, "fermata look: --press needs --walk or --sign-in", USAGE);
  if (app === undefined || app === "") stop(2, "fermata look: an option is missing its value", USAGE);
  if (app !== null && walkFrom !== null) stop(2, "fermata look: use --app without --walk", USAGE);
  if (app !== null && !/^https?:\/\/[^/\s]/i.test(app)) stop(2, `fermata look: --app takes the app's address, such as http://localhost:5173, not ${JSON.stringify(app)}`, USAGE);
  if (signIn !== null && app === null) stop(2, "fermata look: --sign-in needs --app, the address the app answers at", USAGE);
  if (signIn !== null && !signIn.startsWith("/")) stop(2, `fermata look: --sign-in takes the login screen's path in the app, starting with /, such as "/#/login", not ${JSON.stringify(signIn)}`, USAGE);
  const steps = pressList === null ? [] : readPresses(pressList, signIn !== null);
  // Signing in presses places on sign-in.png: the app's page has no numbered parts.
  const numbered = signIn === null ? undefined : steps.find((step) => !step.startsWith("@"));
  if (numbered !== undefined) stop(2, `fermata look: with --sign-in, a press is a place on sign-in.png, @x,y or @x,y=text, not ${pressShown(numbered, true)}`, USAGE);
  // --walk S-04/loggedout starts in a state: the screen's id before the first /, the state's key
  // after it, as the page reads its address.
  const cut = walkFrom === null ? -1 : walkFrom.indexOf("/");
  const walkId = cut < 0 ? walkFrom : walkFrom.slice(0, cut);
  const walkState = cut < 0 ? null : walkFrom.slice(cut + 1);

  const dir = resolve(dirArg || "fermata");
  const shown = (path) => relative(process.cwd(), path) || ".";
  // A path to put in a command: relative to here, or absolute when that is shorter; quoted if needed.
  const pathArg = (path) => {
    const rel = shown(path);
    const text = rel.length <= path.length ? rel : path;
    return /^[\w./:@%+=,-]+$/.test(text) ? text : `"${text}"`;
  };
  const read = (file) => { try { return readFileSync(file, "utf8"); } catch { return null; } };
  const index = read(join(dir, "index.html"));
  if (index == null) stop(2, `fermata look: can't read ${shown(dir)}/index.html`, USAGE);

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

  // The version kept before the spec as it is now, as the page takes it (fermata.js, useVersion):
  // { version, flows, screens: id → { def } }, or null when index.html loads no versions.js.
  function keptBefore() {
    const file = join(dir, "versions.js");
    const text = /<script\b[^>]*\bsrc\s*=\s*["'](?:\.\/)?versions\.js["']/i.test(cleanIndex) ? read(file) : null;
    if (text === null) return null;
    const { problems, history, snapshots } = readVersions(file, text);
    if (problems.length) stop(2, `fermata look: can't read ${shown(file)}: ${problems.join("; ")}`);
    const last = history.at(-1);
    return last ? { version: last.version, ...snapshots.get(last.version) } : null;
  }
  // What --before shoots, and a screen --preview names that was taken out since.
  const prior = before || (preview && asked?.some(({ id }) => !written.has(id))) ? keptBefore() : null;
  if (before && !prior) stop(2, `fermata look: --before needs a version kept before this one, in a versions.js that ${shown(dir)}/index.html loads`);
  const inPrior = before ? ` in version ${prior.version}` : "";
  // A screen's definition, { def } or { failed }: as its file has it, or as that version did.
  const screenOf = (id) => {
    if (before || !written.has(id)) return prior.screens.get(id);
    const { calls, failed } = load(join(screenDir, `${id}.js`));
    return { def: calls.screen[0] && calls.screen[0].def, failed };
  };

  // A state named after a screen's id must be one of the screen's.
  function needState(id, def, state) {
    const { states } = def;
    const keys = states && typeof states === "object" && !Array.isArray(states) ? Object.keys(states) : [];
    if (!keys.length) stop(2, `fermata look: ${id} has no states`);
    if (!keys.includes(state)) stop(2, `fermata look: ${id} has no state ${JSON.stringify(state)}; its states: ${keys.join(", ")}`);
  }

  // Only the skill's own runtime replays presses (--walk), and has the marks of --parts and
  // --preview: init.mjs brings the spec's up to date.
  const refresh = `run node ${pathArg(join(SKILL, "scripts/init.mjs"))} ${pathArg(dir)}`;

  let targets;
  let scope;
  const notes = [];
  if (feature !== null) {
    const { calls, failed } = before ? { calls: { flows: [prior.flows] }, failed: !prior.flows && `version ${prior.version} had none` }
      : existsSync(join(dir, "flows.js")) ? load(join(dir, "flows.js")) : { calls: { flows: [] }, failed: "there is no flows.js" };
    const list = calls.flows[calls.flows.length - 1];
    if (failed || !Array.isArray(list)) stop(2, `fermata look: can't read the features in flows.js (${failed || "fermata.flows needs a list"})`);
    const matches = [];
    const names = [];
    for (const entry of list) {
      const features = entry && Array.isArray(entry.features) ? entry.features : [];
      names.push(`  ${entry && entry.name}: ${features.map((f) => f && f.name).join(", ")}`);
      for (const f of features) if (f && f.name === feature && Array.isArray(f.screens)) matches.push(...f.screens);
    }
    if (!matches.length) stop(2, `fermata look: no feature ${JSON.stringify(feature)} in flows.js${inPrior}. Features by entry page:`, ...names);
    targets = [];
    for (const id of new Set(matches.map(String))) {
      if ((before ? prior.screens : written).has(id)) targets.push(id);
      else notes.push(`SKIP  ${id}  not written yet`);
    }
    scope = `${preview ? "preview of " : ""}feature ${JSON.stringify(feature)}${inPrior}`;
  } else if (asked !== null) {
    for (const { id, state } of asked) {
      if (before && !prior.screens.has(id)) stop(2, `fermata look: no ${id}${inPrior}`);
      if (!before && !written.has(id) && !(preview && prior?.screens.has(id))) stop(2, `fermata look: no screen file for ${id} in ${shown(screenDir)}`);
      const { def } = screenOf(id);
      if (def && def.device === "none") stop(2, `fermata look: ${id} has no screen to shoot`);
      if (state !== null && def && typeof def === "object") needState(id, def, state);
    }
    targets = [...new Set(asked.map(({ id }) => id))];
    const list = asked.map(({ id, state }) => (state === null ? id : `${id}/${state}`)).join(", ");
    scope = preview ? `preview of screens ${list}${inPrior}` : `screen ${list}${inPrior}, ${partsText}`;
  } else if (screenList !== null) {
    targets = [...new Set(screenList.split(",").map((id) => id.trim()).filter(Boolean))];
    const unknown = targets.filter((id) => !written.has(id));
    if (unknown.length) stop(2, `fermata look: no screen file for ${unknown.join(", ")} in ${shown(screenDir)}`);
    scope = `screens ${targets.join(", ")}`;
  } else if (walkFrom !== null) {
    if (!written.has(walkId)) stop(2, `fermata look: no screen file for ${walkId} in ${shown(screenDir)}`);
    const from = load(join(screenDir, `${walkId}.js`)).calls.screen[0];
    if (from && from.def && from.def.device === "none") stop(2, `fermata look: ${walkId} has no screen to walk`);
    if (walkState !== null && from && from.def && typeof from.def === "object") needState(walkId, from.def, walkState);
    const firstLine = (file) => { const text = read(file); return text == null ? null : text.split(/\r?\n/, 1)[0].trim(); };
    const versionOf = (line) => ((line || "").match(/^\/\*\s*fermata\s+(\S+)\s*\*\/$/) || [])[1] || "(no version)";
    const own = firstLine(join(dir, "runtime/fermata.js"));
    const skill = firstLine(join(SKILL, "assets/runtime/fermata.js"));
    if (own == null || own !== skill) {
      stop(2, own == null
        ? `fermata look: runtime/fermata.js is missing: ${refresh}`
        : `fermata look: runtime is ${versionOf(own)}, the skill has ${versionOf(skill)}, which a walk needs: ${refresh}`);
    }
    targets = [walkId];
    scope = `walk from ${walkFrom}, ${steps.length} press${steps.length === 1 ? "" : "es"}`;
  } else {
    targets = allScreens;
    scope = "all screens";
  }
  if (!targets.length) stop(2, `fermata look: no screens to shoot for ${scope}`);
  if (partNums !== null || preview) {
    const bytes = (file) => { try { return readFileSync(file); } catch { return null; } };
    const own = bytes(join(dir, "runtime/fermata.js"));
    if (own === null) stop(2, `fermata look: runtime/fermata.js is missing: ${refresh}`);
    if (!own.equals(readFileSync(join(SKILL, "assets/runtime/fermata.js")))) {
      stop(2, `fermata look: runtime/fermata.js isn't the same as the skill's, which ${preview ? "--preview" : "--parts"} needs: ${refresh}`);
    }
  }
  // The running app must answer before anything is shot. Its page's title goes on the first
  // line, so an app other than this project's, answering at that address, shows at once.
  let title = null;
  if (app !== null) {
    let reply = null;
    try {
      reply = await fetch(app, { signal: AbortSignal.timeout(10000) });
    } catch {
      stop(2, `fermata look: can't reach ${app}; start the app first`);
    }
    try {
      // Only as far as the title: a page may be long, or never end.
      const reader = reply.body.getReader();
      const decoder = new TextDecoder();
      let head = "";
      for (let part; !/<\/title\s*>/i.test(head) && head.length < 200000 && !(part = await reader.read()).done;) {
        head += decoder.decode(part.value, { stream: true });
      }
      reader.cancel().catch(() => {});
      title = titleIn(head);
    } catch { /* no title */ }
  }

  // ---------- shots: the default state, then each other state ----------

  const lookDir = join(dir, ".look");
  const page = pathToFileURL(join(dir, "index.html")).href;
  const safe = (text) => text.replace(/[^\p{L}\p{M}\p{N}_.-]/gu, "_");
  // The names of a screen's states after the first in its images' names (<id>--<name>): each key
  // made safe, letters and digits of any language kept, and when two come out the same (a b and
  // a_b, or Error and error, one file where the system doesn't tell case apart), the later one's
  // with -2, -3 and on, never another state's name, nor one of `taken`. export.mjs names its SVGs
  // the same way.
  const stateNames = (keys, taken = []) => {
    const same = (name) => name.normalize("NFC").toLowerCase();
    const plain = new Set(keys.map((key) => same(safe(key))));
    const used = new Set(taken);
    return new Map(keys.map((key) => {
      const base = safe(key);
      let name = base;
      for (let n = 2; used.has(same(name)) || (name !== base && plain.has(same(name))); n++) name = `${base}-${n}`;
      used.add(same(name));
      return [key, name];
    }));
  };
  // A walk's one shot: the presses replayed from the screen, in its state when it starts in one,
  // named after the screen, the state and the presses, so the same walk gives the same file and
  // other walks can run at once. The page is told the most of its height a shot takes, so it reads
  // a place on the image as it was shot.
  const walkShot = (id, desktop) => ({
    id, label: "", desktop, budget: BUDGET_MS + PRESS_MS * steps.length,
    url: `${page}?look&max=${MAX_HEIGHT}&press=${steps.map(encodeURIComponent).join(",")}#${encodeURIComponent(id)}${walkState === null ? "" : `/${encodeURIComponent(walkState)}`}`,
    file: join(lookDir, "walk", `${safe(id)}-${createHash("sha1").update(JSON.stringify(walkState === null ? [id, steps] : [id, walkState, steps])).digest("hex").slice(0, 10)}.png`),
  });
  // A screen in a state (null: it has none) as --parts and --preview shoot it, with the page's marks
  // (?look&marks, fermata.js): `at`, the screen and the state that must show, as openSpec gives
  // them, and `name`, its image's. A state of its own called "before" isn't taken for --before's.
  const marked = (id, keys, key, named) => {
    const other = key !== null && key !== keys[0];
    return {
      label: key === null ? "" : named(key),
      at: key ? `${id}/${key}` : id,
      url: `${page}?look&marks${before ? "=before" : ""}#${encodeURIComponent(id)}${other ? `/${encodeURIComponent(key)}` : ""}`,
      name: [safe(id), before && "before", other && stateNames(keys.slice(1), ["before"]).get(key)].filter(Boolean).join("--"),
    };
  };
  // The one shot of --parts: the states to look for the parts in, in order, each with its own
  // address and image; the first that shows any of them is shot (partsShot). Its file is known
  // before that only when there is one state to look in.
  const partsOf = (id, desktop, keys, named) => {
    const [{ state }] = asked;
    const tries = (state !== null ? [state] : keys.length ? keys : [null]).map((key) => {
      const view = marked(id, keys, key, named);
      return { ...view, file: join(lookDir, "parts", `${view.name}--parts-${partNums.join("-")}.png`) };
    });
    return { id, label: state === null ? "" : tries[0].label, desktop, tries, file: tries.length === 1 ? tries[0].file : null };
  };
  // --preview's shots of a screen: in each state named, else in the default one, each state once.
  const previewsOf = (id, desktop, keys, named) => {
    const first = keys[0] ?? null;
    const wanted = asked === null ? [first] : asked.filter((one) => one.id === id).map(({ state }) => state ?? first);
    return [...new Set(wanted)].map((key) => {
      const view = marked(id, keys, key, named);
      return { id, desktop, ...view, file: join(lookDir, "preview", `${view.name}.png`) };
    });
  };
  // The app's address for a screen it has today: --app plus `url`, or a `route` that starts with /
  // and has no parameters; null when there is neither.
  const appBase = app === null ? "" : app.replace(/\/+$/, "");
  const appPath = (def) => (typeof def.url === "string" && def.url.startsWith("/") ? def.url
    : typeof def.route === "string" && def.route.startsWith("/") && !ROUTE_PARAM.test(def.route) ? def.route : null);
  const hasSource = (def) => [].concat(def.source == null ? [] : def.source).some((path) => typeof path === "string" && path.trim() !== "");
  // A skeleton (wf-rough and no items) holds its places only: never compared with the app.
  const skeleton = (def) => typeof def.html === "string" && /\bclass\s*=\s*["'][^"']*\bwf-rough\b/.test(def.html)
    && !(def.items && typeof def.items === "object" && !Array.isArray(def.items) && Object.keys(def.items).length);
  const names = new Map();

  const shots = [];
  const failures = [];
  for (const id of targets) {
    const { def, failed } = screenOf(id);
    if (failed || !def || typeof def !== "object") {
      failures.push(`FAIL  ${id}  can't load the screen file${failed ? `: ${failed}` : ""}`);
      continue;
    }
    if (def.device === "none") { notes.push(`SKIP  ${id}  no screen: nothing to shoot`); continue; }
    const states = def.states && typeof def.states === "object" && !Array.isArray(def.states) ? def.states : {};
    const keys = Object.keys(states);
    const desktop = def.device === "desktop";
    if (walkFrom !== null) { shots.push(walkShot(id, desktop)); continue; }
    const named = (key) => `${states[key]} (${key})`;
    if (partNums !== null) { shots.push(partsOf(id, desktop, keys, named)); continue; }
    if (preview) { shots.push(...previewsOf(id, desktop, keys, named)); continue; }
    // The parts a press may take to another screen, to tell apart states that look the same: those
    // with an outcome that has a `go`, in order.
    const items = def.items && typeof def.items === "object" && !Array.isArray(def.items) ? def.items : {};
    const goes = Object.keys(items)
      .filter((n) => /^\d+$/.test(n) && items[n] && Array.isArray(items[n].outcomes) && items[n].outcomes.some((o) => o && o.go))
      .sort((a, b) => a - b);
    const base = { id, label: keys.length ? named(keys[0]) : "", url: `${page}?look#${encodeURIComponent(id)}`, file: join(lookDir, `${id}.png`), desktop, goes };
    shots.push(base);
    // Beside the running app: the spec's default state, and the app's screen when it has one; a
    // skeleton's line says it isn't compared.
    if (app !== null) {
      names.set(id, typeof def.name === "string" ? def.name : "");
      const path = hasSource(def) ? appPath(def) : null;
      if (hasSource(def) && skeleton(def)) base.aside = "a skeleton: not compared with the app";
      else if (path) shots.push({ id, app: true, desktop, url: appBase + path, file: join(lookDir, "app", `${id}.png`) });
      else if (hasSource(def)) notes.push(`${id}: no url; add url to shoot it`);
      continue;
    }
    const files = stateNames(keys.slice(1));
    for (const key of keys.slice(1)) {
      shots.push({
        id, label: named(key), desktop, base, goes,
        url: `${page}?look#${encodeURIComponent(id)}/${encodeURIComponent(key)}`,
        file: join(lookDir, `${id}--${files.get(key)}.png`),
      });
    }
  }

  // Every target is a unit with no screen: nothing to shoot, so no browser, and earlier images stay.
  const against = app === null ? "" : `, against ${app}${title ? ` ("${title}")` : ""}`;
  if (!shots.length && !failures.length) {
    console.log(`fermata look: ${shown(dir)}/ — ${scope}${against}, 0 shots`);
    for (const line of notes) console.log(line);
    return 0;
  }

  // ---------- browser ----------

  function findBrowser() {
    const custom = process.env.FERMATA_BROWSER;
    if (custom) {
      if (!existsSync(custom)) {
        stop(3, `fermata look: FERMATA_BROWSER points to nothing: ${custom}`, "Set it to the program of Chrome, Chromium, Edge or Brave, or unset it.");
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
      stop(3, "fermata look: no Chrome, Chromium, Edge or Brave found.",
        'Set FERMATA_BROWSER to the browser program, e.g. FERMATA_BROWSER="/path/to/chrome" node <skill>/scripts/look.mjs');
    }
    return found;
  }
  const browser = findBrowser();

  // ---------- one browser for every shot, driven over a pipe ----------

  // The browser with --remote-debugging-pipe: each message is JSON ended by "\0", written to its
  // fd 3 and read from its fd 4, so no WebSocket and no dependency. Every call has a time limit,
  // so a page that hangs can't hang the run. close() removes its temp profile. Never with
  // --allow-file-access-from-files: the spec page's screen files run in it, and must not be able
  // to read other files on the computer.
  function driveBrowser() {
    const profile = mkdtempSync(join(tmpdir(), "fermata-look-"));
    const child = spawn(browser, [
      "--headless=new", "--disable-gpu", "--hide-scrollbars",
      "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, "--remote-debugging-pipe", "about:blank",
    ], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });
    const [, , , toBrowser, fromBrowser] = child.stdio;
    const waiting = new Map();
    const listeners = new Set();
    let nextId = 1;
    let gone = null; // why the browser no longer answers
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
    // A call to the browser, or to a tab when given its session. One that gets no answer in ms
    // fails with `late` set: the tab may be stuck.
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
      try { rmSync(profile, { recursive: true, force: true }); } catch { /* a temp folder */ }
    }
    return { call, listeners, close, gone: () => gone };
  }

  // A tab, with what every shot in it needs: calls with a time limit, what the page does (its
  // document's status, its dialogs, its requests) and the browser's virtual time. It opens with
  // the first shot, and again in place of one that stopped answering (`broken`); once it can't,
  // `dead` says why.
  function tabIn(drive) {
    const tab = {
      target: null, session: null, frame: null, broken: false, dead: null, width: 0, height: 0,
      status: null, dialogs: [], requests: new Set(), loading: false, active: 0,
      expired: null, realTime: false, kept: false, blank: null,
    };
    const listen = ({ method, params = {}, sessionId }) => {
      if (sessionId !== tab.session) return;
      if (method === "Emulation.virtualTimeBudgetExpired") tab.expired?.();
      else if (method === "Page.javascriptDialogOpening") {
        // A dialog stops the page until it is closed.
        tab.dialogs.push({ type: params.type, message: String(params.message || "") });
        drive.call("Page.handleJavaScriptDialog", { accept: true }, tab.session).catch(() => {});
      } else if (method === "Network.responseReceived") {
        if (params.type === "Document" && params.frameId === tab.frame) tab.status = params.response.status;
      } else if (method === "Network.requestWillBeSent") {
        // A stream that never ends would keep a press waiting.
        if (params.type !== "EventSource" && params.type !== "WebSocket") tab.requests.add(params.requestId);
        tab.active = Date.now();
      } else if (method === "Network.loadingFinished" || method === "Network.loadingFailed") {
        tab.requests.delete(params.requestId);
        tab.active = Date.now();
      } else if (method === "Page.frameNavigated" && params.frame && !params.frame.parentId) {
        tab.frame = params.frame.id;
        if (tab.blank) tab.blank.there = params.frame.url === "about:blank";
      } else if ((method === "Page.frameStartedLoading" || method === "Page.frameStoppedLoading") && params.frameId === tab.frame) {
        tab.loading = method === "Page.frameStartedLoading";
        tab.active = Date.now();
        if (!tab.loading && tab.blank?.there) tab.blank.done();
      }
    };
    drive.listeners.add(listen);
    const send = (method, params, ms) => drive.call(method, params, tab.session, ms);

    async function start() {
      if (tab.target) await drive.call("Target.closeTarget", { targetId: tab.target }).catch(() => {});
      try {
        const { targetId } = await drive.call("Target.createTarget", { url: "about:blank" }, null, SHOT_TIMEOUT_MS);
        const { sessionId } = await drive.call("Target.attachToTarget", { targetId, flatten: true }, null, SHOT_TIMEOUT_MS);
        Object.assign(tab, { target: targetId, session: sessionId, broken: false });
        await send("Page.enable", {}, SHOT_TIMEOUT_MS);
        await send("Network.enable", {}, SHOT_TIMEOUT_MS);
        tab.frame = (await send("Page.getFrameTree", {}, SHOT_TIMEOUT_MS)).frameTree.frame.id;
      } catch (err) {
        tab.dead = drive.gone() || err.message;
        throw err;
      }
    }
    async function close() {
      drive.listeners.delete(listen);
      if (tab.target && !drive.gone()) await drive.call("Target.closeTarget", { targetId: tab.target }).catch(() => {});
    }
    // Each shot in turn, its result in `results`: one that fails leaves the rest to go on, and
    // once the browser or the tab is gone for good, every shot left fails with why.
    async function inTurn(list, take) {
      for (const shot of list) {
        const at = shots.indexOf(shot);
        try {
          const why = drive.gone() || tab.dead;
          if (why) throw new Error(why);
          if (!tab.session || tab.broken) await start();
          results[at] = await take(shot);
        } catch (err) {
          if (err.late) tab.broken = true;
          results[at] = { ...shot, problem: drive.gone() || err.message };
        }
      }
    }
    // Once, again if the page was between documents.
    async function evaluate(expression) {
      for (let tries = 1; ; tries++) {
        try {
          const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true });
          if (exceptionDetails) throw new Error(`the page couldn't be read: ${exceptionDetails.exception?.description || exceptionDetails.text}`);
          return result.value;
        } catch (err) {
          if (err.late || drive.gone() || tries > 1) throw err;
          await sleep(SETTLE_MS);
        }
      }
    }
    // A call that, when the browser gives no answer, is asked once more in the same tab before the
    // shot fails: a tab started afresh would lose a login kept in this one.
    async function twice(method, params) {
      try {
        return await send(method, params);
      } catch (err) {
        if (!err.late || drive.gone()) throw err;
        return send(method, params);
      }
    }
    // The window's size, asked twice.
    async function resize(width, height) {
      Object.assign(tab, { width, height });
      return twice("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    }
    // Lets the page run for `budget` ms of the browser's virtual time, which stands still while a
    // request is pending, so a page is waited for until its data is in. A request that never ends
    // keeps it standing still: after `limit` ms of real time, time runs on as it does outside
    // (a shot can hang while it stands still), and the page counts as still loading.
    async function runFor(budget, limit) {
      const expired = new Promise((done) => { tab.expired = done; });
      try {
        await send("Emulation.setVirtualTimePolicy", { policy: "pauseIfNetworkFetchesPending", budget, maxVirtualTimeTaskStarvationCount: 9999999 });
        if (await within(expired.then(() => true), limit, false)) return true;
      } finally {
        tab.expired = null;
      }
      await send("Emulation.setVirtualTimePolicy", { policy: "advance" });
      Object.assign(tab, { realTime: true, kept: true });
      await sleep(SETTLE_MS);
      return false;
    }
    // After the window changes size: a moment for the page to lay itself out again.
    const settle = () => (tab.realTime ? sleep(SETTLE_MS) : runFor(SETTLE_MS, SETTLE_WAIT_MS));
    // Opens about:blank, and waits until it is there and done loading. Page.navigate answers as
    // soon as the browser starts going, before the new document is there, and a call to the page
    // sent while its document is being replaced may get no answer: seen on Windows, the window's
    // size sent at that moment after a sign-in, which made the tab start afresh, signed out.
    // When the browser doesn't go (the page went elsewhere first), there is nothing to wait for.
    async function blank() {
      const opened = new Promise((done) => { tab.blank = { there: false, done }; });
      try {
        const { errorText } = await send("Page.navigate", { url: "about:blank" }, SHOT_TIMEOUT_MS);
        if (!errorText && !(await within(opened.then(() => true), SHOT_TIMEOUT_MS, false))) {
          throw Object.assign(new Error(`the browser didn't open about:blank in ${SHOT_TIMEOUT_MS / 1000} s`), { late: true });
        }
      } finally {
        tab.blank = null;
      }
    }
    // Opens an address afresh, from about:blank (a new hash alone would keep the document), in a
    // window of the given size; `paused` holds virtual time still until runFor(), so all of the
    // page's time is in its budget. Returns the browser's error when it can't open it. The window
    // takes its size on the page the tab is leaving, while that page is there, not while
    // about:blank replaces it.
    async function go(url, width, height, paused) {
      await resize(width, height);
      await blank();
      Object.assign(tab, { status: null, dialogs: [], realTime: false, kept: false });
      tab.requests.clear();
      if (paused) await send("Emulation.setVirtualTimePolicy", { policy: "pause" });
      const { errorText } = await send("Page.navigate", { url }, SHOT_TIMEOUT_MS);
      return errorText || null;
    }
    // The window as it is, or beyond it, within `clip`, asked twice: seen on Windows, the browser
    // gave no image of a page that kept a request open in 15 s. Returns the image's size in bytes.
    async function screenshot(file, clip = null) {
      const { data } = await twice("Page.captureScreenshot", clip ? { format: "png", captureBeyondViewport: true, clip } : { format: "png" });
      const image = Buffer.from(data, "base64");
      writeFileSync(file, image);
      return image.length;
    }
    return Object.assign(tab, { send, start, close, inTurn, evaluate, resize, runFor, settle, go, screenshot });
  }

  // A spec page opened for its shot, in two passes: the first reads the page's height
  // (data-fm-height on <html>, set by the runtime in look mode), a walk's report (data-fm-walk) and
  // which screen shows, in which state (data-fm-screen, data-fm-state: `at`, null from an older
  // runtime); the second opens it in a window that tall, so the whole device shows. A height of 0
  // is a screen the page doesn't have: one index.html doesn't load.
  const unloaded = `not loaded by ${shown(dir)}/index.html`;
  async function openSpec(tab, url, device, budget) {
    const loadAt = async (height) => {
      const error = await tab.go(url, WIDTH[device], height, true);
      if (error) throw new Error(`can't open the page: ${error}`);
      if (!(await tab.runFor(budget, WAIT_MS))) throw new Error(`the page didn't finish in ${WAIT_MS / 1000} s`);
    };
    await loadAt(PROBE_HEIGHT);
    const [said, walk, screen, state] = await tab.evaluate(`["height", "walk", "screen", "state"].map((name) => document.documentElement.getAttribute("data-fm-" + name))`);
    if (said === "0") throw new Error(unloaded);
    const measured = Number(said) || 0;
    const height = Math.min(measured || FALLBACK_HEIGHT[device], MAX_HEIGHT);
    await loadAt(height);
    const note = !measured ? "WARN height not measured, may be cut off"
      : measured > MAX_HEIGHT ? `WARN cut off at ${MAX_HEIGHT}px of ${measured}px` : null;
    return { height, note, walk, at: state ? `${screen}/${state}` : screen };
  }
  const specShot = (tab) => async (shot) => {
    const { note, walk, at } = await openSpec(tab, shot.url, shot.desktop ? "desktop" : "phone", shot.budget ?? BUDGET_MS);
    // Its setup went to another screen: that one's image isn't this one's, to show in chat.
    if (preview && at !== shot.at) throw new Error(`goes to ${at} as it opens`);
    const bytes = await tab.screenshot(shot.file);
    return { ...shot, bytes, note, walk, problem: null };
  };
  // Where the parts with these numbers show on the page, their badges included: the top of the
  // highest and the bottom of the lowest, or null when none shows on an image `height` tall.
  const PARTS_AT = (nums, height) => `(() => {
    const nums = ${JSON.stringify(nums)};
    const all = (selector) => Array.from(document.querySelectorAll(selector));
    const rects = [
      ...all(".fm-device .fm-screen [data-n]").filter((el) => nums.includes(el.getAttribute("data-n"))),
      ...all(".fm-device .fm-badges .fm-badge:not(.is-new)").filter((el) => !el.hidden && nums.includes(el.textContent.trim())),
    ].filter((el) => getComputedStyle(el).visibility !== "hidden").map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0 && r.top + window.scrollY < ${height});
    return rects.length ? {
      top: Math.min(...rects.map((r) => r.top + window.scrollY)),
      bottom: Math.max(...rects.map((r) => r.bottom + window.scrollY)),
    } : null;
  })()`;
  // A shot of parts: the first of its states that shows any of them, clipped to the slice around
  // those that show, as wide as the whole image.
  const partsShot = (tab) => async (shot) => {
    const device = shot.desktop ? "desktop" : "phone";
    for (const { label, url, file, at } of shot.tries) {
      const { height, note, at: shows } = await openSpec(tab, url, device, BUDGET_MS);
      const box = shows === at && await tab.evaluate(PARTS_AT(partNums, height)); // not another screen's, which its setup went to
      if (!box) continue;
      let y0 = Math.max(0, Math.floor(box.top - PARTS_PAD));
      let y1 = Math.min(height, Math.ceil(box.bottom + PARTS_PAD));
      if (y0 <= PARTS_SNAP) y0 = 0;
      if (height - y1 <= PARTS_SNAP) y1 = height;
      const h = Math.min(height - y0, Math.max(y1 - y0, Math.min(PARTS_MIN, height)));
      unlink(file);
      const bytes = await tab.screenshot(file, { x: 0, y: y0, width: WIDTH[device], height: h, scale: 1 });
      // A slice of an image is blank at fewer bytes than the whole of it.
      return { ...shot, label, file, bytes, blank: (BLANK_BYTES * h) / height, note, problem: null };
    }
    return { ...shot, problem: `${partsText} not visible` };
  };

  // The shots of r's screen before it, the default state or another state, whose image is r's
  // byte for byte: r is a state, and both images were shot.
  const alike = (r) => {
    if (!r || r.problem || !r.base) return [];
    let image;
    try { image = readFileSync(r.file); } catch { return []; }
    return results.slice(0, results.indexOf(r)).filter((other) => {
      if (!other || other.id !== r.id || other.problem) return false;
      try { return readFileSync(other.file).equals(image); } catch { return false; }
    });
  };
  // What each state that looks the same as an earlier shot of its screen says at the end of its
  // line: where a press takes it, when one tells it apart from every such shot, else that it looks
  // the same as the first it isn't told apart from.
  const sameAs = new Map();
  // Tells such states apart by pressing, in the tab that shot them: each part with an outcome
  // that has a `go`, in order, in the state and in the earlier shot's. A press tells them apart
  // when it takes the state to another screen, and the earlier shot's state not to that one.
  async function tellApart(drive, tab) {
    const done = new Map();
    // What pressing the first part numbered n, with no text, did on a shot's page, opened afresh
    // with press=n (index.html?look&press=6#S-04/loggedout), with no image: the walk's report of
    // it ({ from, to, note, toast, miss }), or null when that isn't known (the page didn't finish,
    // the browser didn't answer, or the runtime doesn't report walks). Each page opens once.
    const press = async (r, n) => {
      const key = `${r.url}\n${n}`;
      if (done.has(key)) return done.get(key);
      let step = null;
      try {
        const why = drive.gone() || tab.dead;
        if (why) throw new Error(why);
        if (!tab.session || tab.broken) await tab.start();
        const at = r.url.indexOf("#");
        const error = await tab.go(`${r.url.slice(0, at)}&press=${encodeURIComponent(n)}${r.url.slice(at)}`, WIDTH[r.desktop ? "desktop" : "phone"], PROBE_HEIGHT, true);
        if (!error && (await tab.runFor(BUDGET_MS + PRESS_MS, WAIT_MS))) {
          const walked = JSON.parse((await tab.evaluate(`document.documentElement.getAttribute("data-fm-walk")`)) || "null");
          const first = walked && Array.isArray(walked.steps) ? walked.steps[0] : null;
          if (first && typeof first.from === "string" && typeof first.to === "string") step = first;
        }
      } catch (err) {
        if (err.late) tab.broken = true; // a tab started afresh for the next press
      }
      done.set(key, step);
      return step;
    };
    // The first press that tells r apart from an earlier shot, with what it did in each, or null.
    const apart = async (r, other) => {
      for (const n of r.goes) {
        const mine = await press(r, n);
        if (!mine || mine.to === mine.from) continue;
        const theirs = await press(other, n);
        if (theirs && theirs.to !== mine.to) return { n, mine, theirs };
      }
      return null;
    };
    for (const r of results) {
      let first = null;
      let warn = null;
      for (const other of alike(r)) {
        const found = await apart(r, other);
        if (!found) { warn = `WARN looks the same as ${other.label}`; break; }
        if (!first) first = { other, ...found };
      }
      if (warn) sameAs.set(r, warn);
      else if (first) {
        const { other, n, mine, theirs } = first;
        sameAs.set(r, `same image as ${other.label}: ${n} goes to ${mine.to}${theirs.to !== theirs.from ? `, not ${theirs.to}` : " only in this state"}`);
      }
    }
  }

  // The page's height, and the most that a box scrolling inside it hides (an app whose frame is
  // as tall as the window, its content scrolling within): a box set to scroll, at least a third
  // of the window tall. <body> scrolls itself only when <html> doesn't take its overflow.
  const MEASURE = `(() => {
    const page = document.scrollingElement || document.documentElement;
    const bodyScrolls = getComputedStyle(document.documentElement).overflowY !== "visible";
    let hidden = 0;
    for (const el of document.querySelectorAll("*")) {
      if (el === page || (el === document.body && !bodyScrolls)) continue;
      const over = el.scrollHeight - el.clientHeight;
      if (over < 2 || el.clientHeight < innerHeight / 3) continue;
      const y = getComputedStyle(el).overflowY;
      if (y === "auto" || y === "scroll") hidden = Math.max(hidden, over);
    }
    return { height: page ? page.scrollHeight : 0, hidden };
  })()`;
  // What is at a place: the control around it, else the element itself; its kind (and an input's
  // type), and its name: aria-label, placeholder, visible text or a button's value, never what
  // was typed into it (nor the whole page's text, for a place on the page's background).
  const HIT = (x, y) => `(() => {
    const at = document.elementFromPoint(${x}, ${y});
    if (!at) return null;
    const el = at.closest(${JSON.stringify(CONTROLS)}) || at;
    const tag = el.tagName.toLowerCase();
    const type = tag === "input" ? (el.getAttribute("type") || "text").toLowerCase() : "";
    const tidy = (text) => String(text || "").replace(/\\s+/g, " ").trim();
    const name = [el.getAttribute("aria-label"), el.getAttribute("placeholder"),
      /^(input|textarea|html|body)$/.test(tag) ? "" : el.innerText,
      /^(button|submit|reset)$/.test(type) ? el.value : ""].map(tidy).find(Boolean) || "";
    return { tag, type, name: name.length > 30 ? name.slice(0, 29) + "…" : name };
  })()`;
  // The element a press focused, when it takes text: what is in it is selected, so typing replaces it.
  const TYPE_INTO = `(() => {
    const el = document.activeElement;
    if (!el) return false;
    const tag = el.tagName.toLowerCase();
    if (el.isContentEditable) { getSelection().selectAllChildren(el); return true; }
    if (tag === "textarea" || (tag === "input" && !/^(button|checkbox|color|file|hidden|image|radio|range|reset|submit)$/i.test(el.type))) {
      try { el.select(); } catch { /* a type that can't select */ }
      return true;
    }
    return false;
  })()`;

  // Whether the app ended at another screen than the one asked for: another origin, path or hash
  // route, read decoded. A query alone doesn't make another screen, nor a / at the end, and "",
  // "#" and "#/" are the same route.
  function elsewhere(asked, at) {
    let from, to;
    try { from = new URL(asked); to = new URL(at); } catch { return true; }
    const path = (url) => decode(url.pathname).replace(/\/+$/, "");
    const route = (url) => decode(url.hash.slice(1).split("?")[0]).replace(/\/+$/, "");
    return from.origin !== to.origin || path(from) !== path(to) || route(from) !== route(to);
  }
  // An address as a line shows it: its path and hash, decoded, after its origin when that isn't the app's.
  function address(href) {
    let url;
    try { url = new URL(href); } catch { return String(href); }
    if (url.origin === "null") return decode(href);
    return `${url.origin === new URL(appBase).origin ? "" : url.origin}${decode(url.pathname)}${decode(url.hash)}`;
  }
  const dialogNote = (dialogs) => {
    const text = dialogs[0].message.replace(/\s+/g, " ").trim();
    return `"${text.length > 80 ? `${text.slice(0, 79)}…` : text}"${dialogs.length > 1 ? ` and ${dialogs.length - 1} more` : ""}`;
  };
  // What a line says about opening a screen of the app: where it went, an error, a dialog.
  const openWarns = (asked, r) => [
    elsewhere(asked, r.href) && `WARN app went to ${address(r.href)}`,
    r.status >= 400 && `WARN app answered ${r.status}`,
    r.kept && "WARN app kept loading",
    r.dialogs.length && `WARN app showed a dialog: ${dialogNote(r.dialogs)}`,
  ].filter(Boolean);

  // The device the sign-in page is shot at: that of the screen at the sign-in path, else of the
  // spec's first screen, whatever this run shoots, so the places on sign-in.png stay the same.
  function signInDevice() {
    let first = null;
    for (const id of allScreens) {
      const def = (load(join(screenDir, `${id}.js`)).calls.screen[0] || {}).def;
      const ok = def && typeof def === "object";
      if (ok && appPath(def) === signIn) return def.device === "desktop" ? "desktop" : "phone";
      if (first === null) first = ok ? def : {};
    }
    return first && first.device === "desktop" ? "desktop" : "phone";
  }

  // Signs in, if asked, then shoots each screen of the app, in one tab, one after another: a
  // login kept in the tab's session storage holds only there. Fills `results`; returns the
  // sign-in's lines.
  async function shootApp(drive, list) {
    const signedIn = { lines: [], failed: false };
    const tab = tabIn(drive);
    let device = APP_SIZE.phone;

    // The window as tall as the page, and what a box scrolling inside it hides, up to MAX_HEIGHT.
    async function grow() {
      const first = await tab.evaluate(MEASURE);
      const full = Math.max(first.height, device[1]) + first.hidden;
      const tall = Math.min(full, MAX_HEIGHT);
      if (tall !== tab.height) {
        await tab.resize(device[0], tall);
        await tab.settle();
      }
      return { first, full, tall };
    }
    // Opens an address afresh in a window of the device's size, and waits for it to load.
    let waitLimit = WAIT_MS;
    async function open(url) {
      const error = await tab.go(url, device[0], device[1], false);
      if (error) return { problem: `can't open ${url}: ${error}` };
      if (!(await tab.runFor(APP_BUDGET_MS, waitLimit))) waitLimit = WAIT_SHORT_MS;
      return { status: tab.status, href: await tab.evaluate("location.href") };
    }
    // The whole page. With the window as tall as the page, a bar fixed at the bottom shows at the
    // bottom; but a page that grows with the window (a block 100vh tall, then more) is shot
    // beyond a window of the device's size instead. Signing in grows the window only, so a place
    // on the image is the same place in the window.
    async function capture(file, growOnly) {
      const { first, full, tall } = await grow();
      let clip = null;
      if (!growOnly && tall > device[1] && !first.hidden && (await tab.evaluate(MEASURE)).height > tall + 1) {
        await tab.resize(device[0], device[1]);
        await tab.settle();
        clip = { x: 0, y: 0, width: device[0], height: tall, scale: 1 };
      }
      return { bytes: await tab.screenshot(file, clip), full };
    }

    // One press on the page, at a place on its image; typing only into what takes text, since text
    // typed elsewhere (a password) could end up where it shouldn't. Then real time, until the page
    // is quiet: virtual time can't follow a page that moves on by itself.
    async function press(step) {
      const [, px, py, text] = step.match(/^@(\d+),(\d+)(?:=([\s\S]*))?$/);
      const said = text === undefined ? `@${px},${py}` : `@${px},${py}=…`;
      await grow();
      const x = Math.min(Math.round((Number(px) / 1000) * device[0]), device[0] - 1);
      const y = Math.min(Math.round((Number(py) / 1000) * tab.height), tab.height - 1);
      const hit = await tab.evaluate(HIT(x, y));
      tab.dialogs = [];
      await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
      await tab.send("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
      await tab.send("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
      const typed = text === undefined || await tab.evaluate(TYPE_INTO);
      if (text !== undefined && typed) await tab.send("Input.insertText", { text });
      tab.active = Date.now();
      for (const until = tab.active + PRESS_WAIT_MS; Date.now() < until;) {
        if (!tab.loading && !tab.requests.size && Date.now() - tab.active >= PRESS_QUIET_MS) break;
        await sleep(50);
      }
      const kind = !hit ? "nothing" : `${hit.tag}${hit.type && hit.type !== "text" ? ` (${hit.type})` : ""}${hit.name ? ` "${hit.name}"` : ""}`;
      const dialogs = tab.dialogs.map((dialog) => `${dialog.type} "${dialog.message.replace(/\s+/g, " ").trim().slice(0, 80)}"`);
      return { line: [said, `hit ${kind}`, ...dialogs, !typed && "nothing to type into there: stopped here"].filter(Boolean).join("  "), typed };
    }

    // The sign-in page, the presses on it, and the image of where they led.
    async function signInFirst() {
      const url = appBase + signIn;
      device = APP_SIZE[signInDevice()];
      const opened = await open(url);
      if (opened.problem) throw new Error(opened.problem);
      signedIn.lines.push([`sign-in ${signIn}`, ...openWarns(url, { ...opened, kept: tab.kept, dialogs: tab.dialogs })].join("  "));
      if (steps.length) {
        await tab.send("Emulation.setVirtualTimePolicy", { policy: "advance" });
        tab.realTime = true;
      }
      for (const step of steps) {
        const { line, typed } = await press(step);
        signedIn.lines.push(line);
        if (!typed) break;
      }
      const at = await tab.evaluate("location.href");
      await capture(signInFile, true);
      signedIn.lines.push([`now at ${address(at)}`, shown(signInFile),
        !steps.length ? "view it, then run again adding --press, a place on it for each field and the button"
          : !elsewhere(url, at) && "WARN still at the sign-in address"].filter(Boolean).join("  "));
    }

    if (signIn !== null) {
      try {
        const why = drive.gone() || tab.dead;
        if (why) throw new Error(why);
        await tab.start();
        await signInFirst();
      } catch (err) {
        if (err.late) tab.broken = true;
        if (!signedIn.lines.length) signedIn.lines.push(`sign-in ${signIn}`);
        signedIn.lines.push(`FAIL  sign-in  ${drive.gone() || err.message}`);
        signedIn.failed = true;
      }
    }
    await tab.inTurn(list, async (shot) => {
      device = APP_SIZE[shot.desktop ? "desktop" : "phone"];
      const opened = await open(shot.url);
      if (opened.problem) return { ...shot, problem: opened.problem };
      const image = await capture(shot.file, false);
      return { ...shot, ...opened, ...image, kept: tab.kept, dialogs: tab.dialogs };
    });
    await tab.close();
    return signedIn;
  }

  // ---------- run ----------

  // A walk's images, --parts' and --preview's each have a folder of their own in .look/, and stay there.
  const folder = walkFrom !== null ? "walk" : partNums !== null ? "parts" : preview ? "preview" : null;
  mkdirSync(folder ? join(lookDir, folder) : lookDir, { recursive: true });
  if (app !== null) mkdirSync(join(lookDir, "app"), { recursive: true });
  const signInFile = join(lookDir, "app", "sign-in.png");
  const unlink = (file) => { try { unlinkSync(file); } catch { /* not there */ } };
  const pngs = (folder) => readdirSync(folder).filter((name) => name.toLowerCase().endsWith(".png"));
  // This run's own images go first, so a shot that fails leaves no older image in its place.
  for (const shot of shots) if (shot.file) unlink(shot.file);
  if (signIn !== null) unlink(signInFile);
  // Then, but never in a walk (walks can run at once, and earlier images stay) nor for parts or a
  // preview: the spec's images of the screens shot, all of them for the whole spec, so a screen
  // taken out leaves none. Beside the app only the default states are shot: the other states'
  // images stay.
  if (!folder) {
    const whole = feature === null && screenList === null;
    const ofTargets = (name, withStates) => targets.some((id) => name === `${id}.png` || (withStates && name.startsWith(`${id}--`)));
    if (app === null) {
      for (const name of pngs(lookDir)) if (whole || ofTargets(name, true)) unlink(join(lookDir, name));
    } else {
      for (const name of pngs(join(lookDir, "app"))) if (whole || ofTargets(name, false)) unlink(join(lookDir, "app", name));
    }
  }
  // The images are disposable: keep them out of the user's repository.
  const ignore = join(lookDir, ".gitignore");
  if ((read(ignore) || "").trim() !== "*") writeFileSync(ignore, "*\n");

  // Every shot in one browser, one after another, the spec's and then the app's, so the browser
  // starts once, and no two pages share the computer at once.
  const results = new Array(shots.length);
  let signedIn = null;
  if (shots.length || signIn !== null) {
    const drive = driveBrowser();
    try {
      const specTab = tabIn(drive);
      await specTab.inTurn(shots.filter((shot) => !shot.app), (partNums === null ? specShot : partsShot)(specTab));
      if (app === null && walkFrom === null) await tellApart(drive, specTab);
      await specTab.close();
      const appShots = shots.filter((shot) => shot.app);
      if (appShots.length || signIn !== null) signedIn = await shootApp(drive, appShots);
    } finally {
      await drive.close();
    }
  }

  if (walkFrom !== null) return reportWalk(results[0]);
  if (app !== null) return reportApp(signedIn);

  // A walk: each press, the part a place hit ("(near)" when it was beside the place, not under it),
  // and where it led, with the toast it showed or a dropdown's choices, then the image of where the
  // walk ended.
  function reportWalk(r) {
    let walked = null;
    try { walked = r && r.walk != null ? JSON.parse(r.walk) : null; } catch { /* not reported */ }
    console.log(`fermata look: ${shown(dir)}/ — ${scope}`);
    for (const step of walked ? walked.steps : []) {
      const where = step.to !== step.from ? `${step.from} → ${step.to}` : step.from;
      const hit = [step.hit != null && `hit ${step.hit}`, step.near && "(near)"].filter(Boolean).join(" ");
      const pressed = hit ? `${step.press}  ${hit}` : step.press;
      console.log(step.miss ? `${pressed}  ${step.miss}: stopped here`
        : step.choices ? `${pressed}  ${where}: choices ${step.choices.map((choice) => `"${choice}"`).join(" · ")}`
        : `${pressed}  ${where}${step.note ? `: ${step.note}` : ""}${step.toast ? `  "${step.toast}"` : ""}`);
    }
    if (r && !walked) failures.push(`FAIL  ${r.id}  the page didn't report the walk`);
    if (r && r.problem) failures.push(`FAIL  ${r.id}  ${r.problem}`);
    else if (walked) console.log([walked.at, shown(r.file), r.bytes < BLANK_BYTES ? `WARN possibly blank (${r.bytes} bytes)` : r.note].filter(Boolean).join("  "));
    for (const line of failures) console.log(line);
    if (!failures.length) console.log("View the image, then pick the next press.");
    return failures.length ? 1 : 0;
  }

  // Beside the running app: the sign-in, then one line per screen, its app image then its spec
  // image, with what may make the app image not that screen.
  function reportApp(signedIn) {
    const count = shots.length + (signIn !== null ? 1 : 0);
    console.log(`fermata look: ${shown(dir)}/ — ${scope}${against}, ${count} shot${count === 1 ? "" : "s"}`);
    for (const line of signedIn ? signedIn.lines : []) console.log(line);
    // App images that are the same, byte for byte: each of them names the first other screen
    // with that image, since at most one of them shows its own screen.
    const byImage = new Map();
    for (const r of results) {
      if (!r.app || r.problem) continue;
      let key;
      try { key = createHash("sha1").update(readFileSync(r.file)).digest("hex"); } catch { continue; }
      byImage.set(key, [...(byImage.get(key) || []), r]);
    }
    const twin = new Map();
    for (const group of byImage.values()) {
      for (const r of group) if (group.length > 1) twin.set(r, group.find((other) => other !== r).id);
    }
    const appWarns = (r) => [
      ...openWarns(r.url, r),
      twin.has(r) && `WARN app looks the same as ${twin.get(r)}`,
      r.bytes < BLANK_BYTES && `WARN app possibly blank (${r.bytes} bytes)`,
      r.full > MAX_HEIGHT && `WARN app cut off at ${MAX_HEIGHT}px of ${r.full}px`,
    ].filter(Boolean);
    for (const id of new Set(results.map((r) => r.id))) {
      const pair = results.filter((r) => r.id === id);
      for (const r of pair) {
        if (r.problem) failures.push(`FAIL  ${r.id}  ${r.app ? "app" : "spec"}  ${r.problem}`);
      }
      const done = pair.filter((r) => !r.problem).sort((a, b) => Number(Boolean(b.app)) - Number(Boolean(a.app)));
      if (!done.length) continue;
      const warns = done.flatMap((r) => (r.app ? appWarns(r) : [r.bytes < BLANK_BYTES ? `WARN spec possibly blank (${r.bytes} bytes)` : r.note, r.aside])).filter(Boolean);
      const images = done.map((r) => `${r.app ? "app" : "spec"} ${shown(r.file)}`).join(" · ");
      console.log([`${[id, names.get(id)].filter(Boolean).join(" ")}: ${images}`, ...warns].join("  "));
    }
    for (const line of [...notes, ...failures]) console.log(line);
    console.log("Look at every image listed above, one by one, before reporting.");
    return failures.length || (signedIn && signedIn.failed) ? 1 : 0;
  }

  // A preview's image as Markdown, to paste into the reply: its path whole, with / on Windows too, in
  // < > when a space or a bracket in it would end it.
  const markdown = (r) => {
    const path = r.file.split(sep).join("/");
    return `![${r.id}](${/[\s()]/.test(path) ? `<${path}>` : path})`;
  };
  console.log(`fermata look: ${shown(dir)}/ — ${scope}, ${shots.length} shot${shots.length === 1 ? "" : "s"}`);
  for (const r of results) {
    if (r.problem) failures.push(`FAIL  ${r.id}${r.label && r.problem !== unloaded ? `  ${r.label}` : ""}  ${r.problem}`);
    else {
      console.log([r.id, r.label, partsText, shown(r.file), r.bytes < (r.blank ?? BLANK_BYTES) ? `WARN possibly blank (${r.bytes} bytes)` : r.note, sameAs.get(r)].filter(Boolean).join("  "));
      if (preview) console.log(markdown(r));
    }
  }
  for (const line of [...notes, ...new Set(failures)]) console.log(line); // a screen not loaded, once for all its states
  if (!folder) console.log("Look at every image listed above, one by one, before reporting.");
  return failures.length ? 1 : 0;
}
