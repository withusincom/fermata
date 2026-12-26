#!/usr/bin/env node
// fermata version: keeps the spec as it is now as a version, before it is changed, so the page can
// show that version again and mark what changed since.
//   node <skill>/scripts/version.mjs [dir] [--note "짧은 변경 요약"]
//   node <skill>/scripts/version.mjs [dir] --list
//   node <skill>/scripts/version.mjs [dir] --unbuilt <screen-id> "<남은 일>"
//   node <skill>/scripts/version.mjs [dir] --built <screen-id>
// dir defaults to ./fermata. The spec as it is (flows.js and every screen file) goes into
// <dir>/versions.js as a snapshot, and the spec's version goes up by one: v1 is kept and the spec
// is v2 from then on, --note saying what changes in it. index.html loads versions.js from then on.
// When nothing was changed since the last snapshot, no new one is made: --note then only replaces
// the note of the current version. What only says when a screen was written, where the app has it or
// what is still to build (version, updated, seen, source, route, url, from, want, unbuilt) isn't a
// change. --list prints the versions and changes nothing.
// --unbuilt records in versions.js what is left to do in the app about a screen taken out of the spec,
// which has no file of its own to say so (or replaces what was recorded), and --built takes that
// record away. Both can be given more than once, and neither makes a version.
// Every file is read and checked first (sandbox.mjs), and so is the versions.js about to be
// written: with anything wrong, nothing is written.
// Exit codes: 0 done, 2 bad arguments, or a file of the spec can't be read or written.
// Node 18+, no dependencies.

import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { loadSpecFile } from "./sandbox.mjs";
import { blockSource, isDate, isScreenId, isUnsafe, readVersions, sameSpecContent, snapshotsIn, versionsText } from "./versions-file.mjs";

const USAGE = [
  'usage: node <skill>/scripts/version.mjs [dir] [--note "짧은 변경 요약"]',
  "       node <skill>/scripts/version.mjs [dir] --list",
  '       node <skill>/scripts/version.mjs [dir] --unbuilt <screen-id> "<남은 일>"',
  "       node <skill>/scripts/version.mjs [dir] --built <screen-id>",
];

// Ends the run with an exit code, as the other scripts do (main() returns, exitCode is set).
class Stop { constructor(code, lines) { this.code = code; this.lines = lines; } }
function stop(code, ...lines) { throw new Stop(code, lines); }

try {
  process.exitCode = main();
} catch (err) {
  if (!(err instanceof Stop)) throw err;
  for (const line of err.lines) console.error(line);
  process.exitCode = err.code;
}

function main() {
  // ---------- arguments ----------

  let dirArg = null;
  let note = null;
  let list = false;
  const marks = []; // each --unbuilt, { screen, text }, and --built, { screen }, in the order given
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const [flag, inline] = arg.startsWith("--") ? arg.split(/=(.*)/s, 2) : [arg];
    if (flag === "--note") note = inline !== undefined ? inline : args[++i];
    else if (arg === "--list") list = true;
    else if (arg === "--unbuilt" || arg === "--built") {
      const values = args.slice(i + 1, i + (arg === "--unbuilt" ? 3 : 2)).map((value) => value.replace(/\s+/g, " ").trim());
      if (values.length < (arg === "--unbuilt" ? 2 : 1) || values.some((value) => value === "" || value.startsWith("--"))) stop(2, "fermata version: an option is missing its value", ...USAGE);
      marks.push({ screen: values[0], text: values[1] });
      i += values.length;
    }
    else if (arg.startsWith("--") || dirArg !== null) stop(2, `fermata version: unknown argument ${arg}`, ...USAGE);
    else dirArg = arg;
  }
  if (note === undefined || (note !== null && note.trim() === "")) stop(2, "fermata version: an option is missing its value", ...USAGE);
  if (list && note !== null) stop(2, "fermata version: --list changes nothing, so it takes no --note", ...USAGE);
  if (marks.length && (list || note !== null)) stop(2, "fermata version: --unbuilt and --built make no version, so they take no --note or --list", ...USAGE);
  if (note !== null) note = note.replace(/\s+/g, " ").trim();

  const dir = resolve(dirArg || "fermata");
  // Paths relative to here, or absolute when that is shorter.
  const display = (path) => { const rel = relative(process.cwd(), path) || "."; return rel.length <= path.length ? rel : path; };
  const shown = `${display(dir)}/`;
  const refuse = (file, why) => stop(2, `fermata version: ${display(file)}: ${why}`, "nothing was written");
  const read = (file) => { try { return readFileSync(file, "utf8"); } catch (err) { return refuse(file, `can't read it: ${err.message}`); } };
  // Written whole to a file beside it, then moved over it: a write cut short leaves the old file.
  const save = (file, text) => {
    const temp = `${file}.${process.pid}.tmp`;
    try {
      writeFileSync(temp, text);
      renameSync(temp, file);
    } catch (err) {
      rmSync(temp, { force: true });
      stop(2, `fermata version: can't write ${display(file)}: ${err.message}`);
    }
  };

  // ---------- the versions kept so far ----------

  const indexFile = join(dir, "index.html");
  if (!existsSync(indexFile)) stop(2, `fermata version: can't read ${shown}index.html`, ...USAGE);
  const versionsFile = join(dir, "versions.js");
  const kept = existsSync(versionsFile) ? read(versionsFile) : null;
  const prior = kept === null ? null : readVersions(versionsFile, kept);
  if (prior?.problems.length) refuse(versionsFile, prior.problems.join("; "));

  if (list) {
    if (!prior) { console.log(`fermata version: ${shown} has kept no version yet`); return 0; }
    for (const { version, updated, note: said } of [...prior.history, prior.current]) {
      const screens = prior.snapshots.get(version)?.screens.size;
      const size = screens === undefined ? "current" : `${screens} screen${screens === 1 ? "" : "s"}`;
      console.log([`v${version}`, updated, size, said].filter(Boolean).join("  "));
    }
    return 0;
  }

  const earlier = kept === null ? [] : snapshotsIn(kept);
  if (earlier?.length !== (prior?.snapshots.size ?? 0)) refuse(versionsFile, "its snapshots aren't as version.mjs wrote them, so writing them again could lose something; undo the edit");

  const screenDir = join(dir, "screens");
  const files = existsSync(screenDir) ? readdirSync(screenDir).filter((name) => name.endsWith(".js")).sort() : [];

  // ---------- what is left to do in the app about a screen taken out ----------

  if (marks.length) {
    const wrong = (why) => stop(2, `fermata version: ${why}`, "nothing was written");
    if (!prior) wrong(`${shown} has kept no version yet, so no screen was taken out of it`);
    let unbuilt = prior.current.unbuilt ?? [];
    for (const { screen, text } of marks) {
      const at = unbuilt.findIndex((entry) => entry.screen === screen);
      if (text === undefined) {
        if (at < 0) wrong(`${screen} isn't recorded as unbuilt in ${display(versionsFile)}`);
        unbuilt = unbuilt.filter((entry) => entry.screen !== screen);
        continue;
      }
      if (files.includes(`${screen}.js`)) wrong(`${screen} is still in the spec: write its unbuilt in ${shown}screens/${screen}.js`);
      if (![...prior.snapshots.values()].some(({ screens }) => screens.has(screen))) wrong(`no version kept before has a screen ${screen}`);
      unbuilt = at < 0 ? [...unbuilt, { screen, text }] : unbuilt.map((entry, i) => (i === at ? { screen, text } : entry));
    }
    save(versionsFile, versionsText({ current: { ...prior.current, unbuilt: unbuilt.length ? unbuilt : undefined }, history: prior.history, snapshots: earlier }));
    for (const { screen, text } of marks) console.log(`fermata version: ${screen} ${text === undefined ? "is no longer unbuilt" : `is unbuilt · ${text}`}`);
    return 0;
  }

  // ---------- the spec as it is ----------

  // A file's one call, and its text as versions.js would hold it. A key that reaches an object's
  // prototype is refused: a definition with it isn't read as the file says.
  const load = (file, name, method) => {
    const source = blockSource(read(file));
    const { calls, failed, line } = loadSpecFile(file, source);
    if (failed) refuse(file, `can't load: ${failed}${line ? ` (line ${line})` : ""}`);
    const other = method === "screen" ? "flows" : "screen";
    if (calls[method].length !== 1 || calls[other].length || calls.versions.length) refuse(file, `it must call fermata.${method} once, and nothing else of fermata's`);
    const unsafe = unsafeKey(calls[method]) || (/\b__proto__["'`]?\]?\s*:/.test(source) && "__proto__");
    if (unsafe) refuse(file, `has the key ${unsafe}, which can't be kept`);
    return { name, source, call: calls[method][0] };
  };

  const flowsFile = join(dir, "flows.js");
  const flows = existsSync(flowsFile) ? load(flowsFile, "flows.js", "flows") : null;
  if (flows && !Array.isArray(flows.call)) refuse(flowsFile, "fermata.flows needs a list of entry pages");

  // The screens in the order index.html loads them, those it leaves out after them by name.
  const index = read(indexFile);
  const scripts = scriptsIn(index);
  const loaded = scripts.map(({ src }) => (src.match(/^screens\/([^/]+\.js)$/) || [])[1]).filter(Boolean);
  for (const name of loaded) if (!files.includes(name)) refuse(indexFile, `loads screens/${name}, but the file is missing`);
  const screens = [...new Set([...loaded, ...files])].map((name) => {
    const id = name.slice(0, -3);
    const file = join(screenDir, name);
    if (!isScreenId(id)) refuse(file, `${JSON.stringify(id)} can't be a screen's id: letters, digits, _ and - only`);
    const screen = load(file, id, "screen");
    if (screen.call.id !== id) refuse(file, `registers ${JSON.stringify(screen.call.id)}, but the file is ${name}`);
    if (!screen.call.def || typeof screen.call.def !== "object" || Array.isArray(screen.call.def)) refuse(file, "fermata.screen needs a definition object");
    return screen;
  });
  if (!screens.length) { console.log(`fermata version: ${shown} has no screens yet, so there is nothing to keep`); return 0; }

  // ---------- a snapshot, when something changed since the last one ----------

  const last = prior && prior.snapshots.get(prior.history.at(-1)?.version);
  const same = last && last.screens.size === screens.length && sameSpecContent(last.flows, flows?.call)
    && screens.every(({ name, call }) => last.screens.has(name) && sameSpecContent(last.screens.get(name).def, call.def));

  let written = null; // versions.js as it will be
  let version = prior?.current.version ?? 1;
  if (same) {
    const { current, history } = prior;
    if (note !== null && note !== current.note) written = versionsText({ current: { ...current, note }, history, snapshots: earlier });
  } else {
    const updated = [prior?.current.updated, ...screens.map(({ call }) => call.def.updated)].filter(isDate).sort().at(-1) ?? today();
    const history = [...(prior?.history ?? []), { version, updated, note: prior?.current.note, order: screens.map(({ name }) => name) }];
    // What was confirmed and is still to build stays so in the next version.
    const current = { version: version + 1, updated: today(), note: note ?? undefined, unbuilt: prior?.current.unbuilt };
    const reuse = new Map(); // version → the ids whose files are the same as there
    const fresh = [];
    for (const { name: id, source } of screens) {
      const from = earlier.findLast((snapshot) => snapshot.screens.some((screen) => screen.id === id && screen.source === source))?.version;
      if (from === undefined) fresh.push({ id, source });
      else reuse.set(from, [...(reuse.get(from) || []), id]);
    }
    const snapshot = { version, flows: flows?.source ?? null, reuse: [...reuse].map(([from, ids]) => ({ from, ids })), screens: fresh };
    // The snapshot's own name in versions.js is v, unless a file has a top-level v of its own.
    for (const name of ["v", "_v", "__v"]) {
      const text = versionsText({ current, history, snapshots: [...earlier, { ...snapshot, name }] });
      const back = readVersions(versionsFile, text);
      const held = back.snapshots.get(version);
      if (back.problems.length || JSON.stringify(held.flows) !== JSON.stringify(flows?.call)
        || !screens.every(({ name: id, call }) => JSON.stringify(held.screens.get(id)) === JSON.stringify({ def: call.def, setup: call.setup }))) continue;
      written = text;
      break;
    }
    if (written === null) refuse(versionsFile, "the spec's files don't read the same once they are kept there: each must be one call of fermata.screen or fermata.flows");
    version += 1;
  }

  // ---------- writing ----------

  const listed = scripts.some(({ src }) => src === "versions.js");
  const indexText = listed || (written === null && kept === null) ? null : withVersions(index, scripts);
  if (indexText === undefined) refuse(indexFile, "doesn't load runtime/fermata.js, so there is no place to load versions.js after it");
  if (written !== null) save(versionsFile, written);
  if (indexText !== null) save(indexFile, indexText);

  const said = note === null ? "" : ` · ${note}`;
  console.log(same
    ? `fermata version: nothing changed since v${prior.history.at(-1).version}, so ${shown} is still v${version}${said}`
    : `fermata version: kept ${shown} as v${version - 1} (${screens.length} screen${screens.length === 1 ? "" : "s"}); it is v${version} from now on${said}`);
  if (indexText !== null) console.log(`fermata version: ${shown}index.html loads versions.js now`);
  return 0;
}

// Today's date here, YYYY-MM-DD.
function today() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

// The first key anywhere in a value that reaches an object's prototype, or undefined.
function unsafeKey(value) {
  if (value === null || typeof value !== "object") return undefined;
  if (!Array.isArray(value)) {
    const own = Object.keys(value).find(isUnsafe);
    if (own) return own;
  }
  for (const item of Object.values(value)) {
    const inside = unsafeKey(item);
    if (inside) return inside;
  }
  return undefined;
}

// The scripts index.html loads, comments aside: each one's src without ./, and where its tag starts and ends.
function scriptsIn(html) {
  const bare = html.replace(/<!--[\s\S]*?(?:-->|$)/g, (comment) => " ".repeat(comment.length));
  return [...bare.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>\s*<\/script\s*>/gi)]
    .map((m) => ({ src: m[1].replace(/^\.\//, ""), start: m.index, end: m.index + m[0].length }));
}

// index.html with versions.js loaded right after flows.js, or after the runtime when there is none;
// on a line of its own, indented and ended as that one is. Undefined when neither is there.
function withVersions(html, scripts) {
  const after = scripts.find(({ src }) => src === "flows.js") || scripts.find(({ src }) => src === "runtime/fermata.js");
  if (!after) return undefined;
  const lineStart = html.lastIndexOf("\n", after.start - 1) + 1;
  const indent = html.slice(lineStart, after.start).match(/^[ \t]*/)[0];
  const eol = html.includes("\r\n") ? "\r\n" : "\n";
  return `${html.slice(0, after.end)}${eol}${indent}<script src="versions.js"></script>${html.slice(after.end)}`;
}
