#!/usr/bin/env node
// fermata version: keeps the spec as it is now as a version, before it is changed, so the page can
// show that version again and mark what changed since.
//   node <skill>/scripts/version.mjs [dir] [--note "짧은 변경 요약"]
//   node <skill>/scripts/version.mjs [dir] --list
//   node <skill>/scripts/version.mjs [dir] --unbuilt <screen-id> "<남은 일>"
//   node <skill>/scripts/version.mjs [dir] --built <screen-id>
//   node <skill>/scripts/version.mjs [dir] --rename <old-id>=<new-id> [<old-id>=<new-id> ...]
// dir defaults to ./fermata. The spec as it is (flows.js and every screen file) goes into
// <dir>/versions.js as a snapshot, and the spec's version goes up by one: v1 is kept and the spec
// is v2 from then on, --note saying what changes in it. index.html loads versions.js from then on.
// It holds 20 versions at most, the spec as it is now and the 19 kept last: past that, the oldest is
// dropped, and a file a later one had from it is written in that one.
// When nothing was changed since the last snapshot, no new one is made: --note then only replaces
// the note of the current version. What only says when a screen was written, where the app has it or
// what is still to build (version, updated, seen, source, route, url, from, want, unbuilt) isn't a
// change. --list prints the versions and changes nothing.
// --unbuilt records in versions.js what is left to do in the app about a screen taken out of the spec,
// which has no file of its own to say so (or replaces what was recorded), and --built takes that
// record away. Both can be given more than once, and neither makes a version.
// --rename gives screens other ids, all in one pass, so two can change places (A=B B=A): the screen
// files and their script lines, the id each registers, each `go`, the screens flows.js lists, a
// wf-rough's text in a screen's html, context.md, the page's talk (.serve/talk.json) and every version
// kept in versions.js. It makes no version, and right after it nothing has changed since the last one.
// Any other text stays as it was: what each file says is read again and compared before anything is
// written, and a write that fails puts every file back. Not while notes from the page wait.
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
  "       node <skill>/scripts/version.mjs [dir] --rename <old-id>=<new-id> [<old-id>=<new-id> ...]",
];

const MAX_VERSIONS = 20; // the spec as it is now among them, as many as the page lists (fermata.js)
const MAX_HISTORY = MAX_VERSIONS - 1;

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
  let pairs = null; // what follows each --rename, <old>=<new> as given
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
    else if (flag === "--rename") {
      pairs = [...(pairs ?? []), ...(inline === undefined ? [] : [inline])];
      // With no folder given yet, what isn't a pair may be it.
      while (i + 1 < args.length && !args[i + 1].startsWith("--") && (dirArg !== null || args[i + 1].includes("="))) pairs.push(args[++i]);
    }
    else if (arg.startsWith("--") || dirArg !== null) stop(2, `fermata version: unknown argument ${arg}`, ...USAGE);
    else dirArg = arg;
  }
  if (note === undefined || (note !== null && note.trim() === "")) stop(2, "fermata version: an option is missing its value", ...USAGE);
  if (list && note !== null) stop(2, "fermata version: --list changes nothing, so it takes no --note", ...USAGE);
  if (marks.length && (list || note !== null)) stop(2, "fermata version: --unbuilt and --built make no version, so they take no --note or --list", ...USAGE);
  if (pairs && (list || note !== null || marks.length)) stop(2, "fermata version: --rename makes no version, so it takes no --note, --list, --unbuilt or --built", "nothing was written", ...USAGE);
  const ids = pairs && idPairs(pairs); // old id → new id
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
        if (at < 0) wrong(`${screen} isn't recorded as unbuilt in ${shown}versions.js`);
        unbuilt = unbuilt.filter((entry) => entry.screen !== screen);
        continue;
      }
      if (files.includes(`${screen}.js`)) wrong(`${screen} is still in the spec: write its unbuilt in ${shown}screens/${screen}.js`);
      // One recorded already may have been in a version dropped since.
      if (at < 0 && ![...prior.snapshots.values()].some(({ screens }) => screens.has(screen))) wrong(`no version kept before has a screen ${screen}`);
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

  if (ids) {
    const changes = renamed(ids, { dir, shown, refuse, flows: flows?.call, screens, prior, earlier });
    writeAll(changes, display);
    console.log(`fermata version: renamed ${[...ids].map(([from, to]) => `${from} → ${to}`).join(", ")} in ${shown} (${changes.length} file${changes.length === 1 ? "" : "s"}); no new version`);
    return 0;
  }

  if (!screens.length) { console.log(`fermata version: ${shown} has no screens yet, so there is nothing to keep`); return 0; }

  // ---------- a snapshot, when something changed since the last one ----------

  const last = prior && prior.snapshots.get(prior.history.at(-1)?.version);
  const same = last && last.screens.size === screens.length && sameSpecContent(last.flows, flows?.call)
    && screens.every(({ name, call }) => last.screens.has(name) && sameSpecContent(last.screens.get(name).def, call.def));

  let written = null; // versions.js as it will be
  let version = prior?.current.version ?? 1;
  let dropped = []; // the versions no longer kept
  if (same) {
    const { current, history } = prior;
    if (note !== null && note !== current.note) written = versionsText({ current: { ...current, note }, history, snapshots: earlier });
  } else {
    const updated = [prior?.current.updated, ...screens.map(({ call }) => call.def.updated)].filter(isDate).sort().at(-1) ?? today();
    const all = [...(prior?.history ?? []), { version, updated, note: prior?.current.note, order: screens.map(({ name }) => name) }];
    const history = all.slice(-MAX_HISTORY);
    dropped = all.slice(0, -MAX_HISTORY).map((entry) => entry.version);
    // What was confirmed and is still to build stays so in the next version.
    const current = { version: version + 1, updated: today(), note: note ?? undefined, unbuilt: prior?.current.unbuilt };
    const snapshot = { version, flows: flows?.source ?? null, ...placed(screens.map(({ name, source }) => [name, source]), earlier) };
    const snapshots = dropped.length ? withoutOldest([...earlier, snapshot], history) : [...earlier, snapshot];
    // What each version kept must still say, read again from versions.js as it will be: with \n line ends.
    const says = new Map(kept === null ? [] : readVersions(versionsFile, kept.replace(/\r\n/g, "\n")).snapshots);
    says.set(version, { flows: flows?.call, screens: new Map(screens.map(({ name, call }) => [name, { def: call.def, setup: call.setup }])) });
    const saysSo = ([id, held]) => {
      const was = says.get(id);
      return JSON.stringify(held.flows) === JSON.stringify(was.flows) && held.screens.size === was.screens.size
        && [...was.screens].every(([screen, value]) => JSON.stringify(held.screens.get(screen)) === JSON.stringify(value));
    };
    // A snapshot's own name in versions.js is v, unless a file in it has a top-level v of its own.
    for (const name of ["v", "_v", "__v"]) {
      const text = versionsText({ current, history, snapshots: snapshots.map((one) => ({ ...one, name: one.name ?? name })) });
      const back = readVersions(versionsFile, text);
      if (back.problems.length || ![...back.snapshots].every(saysSo)) continue;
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
  if (dropped.length) console.log(`fermata version: ${dropped.map((n) => `v${n}`).join(", ")} dropped: ${shown}versions.js keeps the latest ${MAX_VERSIONS} versions`);
  if (indexText !== null) console.log(`fermata version: ${shown}index.html loads versions.js now`);
  return 0;
}

// How a snapshot holds its screens' files, [id, source] each, after the snapshots before it: one that
// is the same as in any of them is reused from the latest that has it written, the others are written.
function placed(files, before) {
  const reuse = new Map(); // version → the ids whose files are the same as there
  const fresh = [];
  for (const [id, source] of files) {
    const from = before.findLast((snapshot) => snapshot.screens.some((screen) => screen.id === id && screen.source === source))?.version;
    if (from === undefined) fresh.push({ id, source });
    else reuse.set(from, [...(reuse.get(from) || []), id]);
  }
  return { reuse: [...reuse].map(([from, ids]) => ({ from, ids })), screens: fresh };
}

// The snapshots of the versions in history alone, the others dropped: a file one of them reused from a
// dropped one is written in the first that has it. That one has no name then, as the file may have a
// top-level name of its own that is the snapshot's.
function withoutOldest(snapshots, history) {
  const files = new Map(); // version → its screens' files, id → source, the reused ones too
  for (const { version, reuse, screens } of snapshots) {
    files.set(version, new Map([
      ...screens.map(({ id, source }) => [id, source]),
      ...reuse.flatMap(({ from, ids }) => ids.map((id) => [id, files.get(from).get(id)])),
    ]));
  }
  const left = [];
  for (const { version, order } of history) {
    const was = snapshots.find((snapshot) => snapshot.version === version);
    const mine = files.get(version);
    const now = placed(order ? order.map((id) => [id, mine.get(id)]) : [...mine], left);
    const gained = now.screens.some(({ id }) => !was.screens.some((screen) => screen.id === id));
    left.push({ ...was, ...now, name: gained ? undefined : was.name });
  }
  return left;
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

// ---------- --rename: other ids for the screens ----------

// What follows --rename, as old id → new id: each <old>=<new>, two ids that differ, none on the same
// side twice, in other case either (one file on macOS and Windows).
function idPairs(pairs) {
  const wrong = (why) => stop(2, `fermata version: ${why}`, "nothing was written", ...USAGE);
  if (!pairs.length) wrong("--rename needs at least one <old-id>=<new-id>");
  const ids = new Map();
  const given = [new Set(), new Set()];
  for (const pair of pairs) {
    const sides = pair.split("=");
    if (sides.length !== 2) wrong(`--rename takes <old-id>=<new-id>, not ${JSON.stringify(pair)}`);
    sides.forEach((id, i) => {
      if (!isScreenId(id)) wrong(`${pair}: ${JSON.stringify(id)} can't be a screen's id: letters, digits, _ and - only`);
      if (given[i].has(id.toLowerCase())) wrong(`--rename has the ${i ? "new" : "old"} id ${id} more than once`);
      given[i].add(id.toLowerCase());
    });
    if (sides[0] === sides[1]) wrong(`${pair}: the new id is the old one`);
    ids.set(...sides);
  }
  return ids;
}

// The files --rename writes, each { from, to, text }: the file there now, the one it becomes (the
// same, but for a screen given another id) and what it will hold. Refused, with nothing written, when
// a pair can't be done, or when a file wouldn't say what it said with only its ids changed.
function renamed(ids, { dir, shown, refuse, flows, screens, prior, earlier }) {
  // A file as it is, so that what isn't renamed in it stays byte for byte.
  const raw = (file) => {
    let bytes;
    try { bytes = readFileSync(file); } catch (err) { refuse(file, `can't read it: ${err.message}`); }
    const text = bytes.toString("utf8");
    if (!Buffer.from(text).equals(bytes)) refuse(file, "isn't UTF-8 text");
    return text;
  };
  // A list the page's server keeps in .serve/, as { "<key>": [...] }; none without the file.
  const served = (file, key) => {
    if (!existsSync(file)) return [];
    const text = raw(file);
    let value;
    try { value = JSON.parse(text); } catch (err) { refuse(file, `can't read it: ${err.message}`); }
    if (!Array.isArray(value?.[key])) refuse(file, `can't read it: it should hold { "${key}": [...] }`);
    return value[key];
  };

  const notesFile = join(dir, ".serve", "notes.json");
  if (served(notesFile, "notes").length) refuse(notesFile, "notes from the page wait, and they go by the old ids: apply them first (node <skill>/scripts/serve.mjs --notes)");

  // Every id in use: a screen's, now or in a version kept (the only ones its order and reuse can
  // name), one flows.js or a go names with no file yet, and one of a screen taken out.
  const known = new Set();
  const add = (id) => { known.add(id); return id; };
  const kept = [...(prior?.snapshots.values() ?? [])];
  for (const list of [flows, ...kept.map((snapshot) => snapshot.flows)]) flowsWith(list, add);
  for (const [id, { def }] of [...screens.map(({ name, call }) => [name, call]), ...kept.flatMap((snapshot) => [...snapshot.screens])]) { add(id); defWith(def, add); }
  for (const { screen } of prior?.current.unbuilt ?? []) add(screen);
  for (const [from, id] of ids) {
    if (!known.has(from)) stop(2, `fermata version: ${shown} has no screen ${from}, now or in a version kept before`, "nothing was written");
    const taken = [...known].find((other) => !ids.has(other) && other.toLowerCase() === id.toLowerCase());
    if (taken) stop(2, `fermata version: ${from}=${id}: ${taken} is in use already, now or in a version kept before`, "nothing was written");
  }

  const to = (id) => ids.get(id) ?? id;
  const said = (text) => text.replace(aloneIn(anyOf(ids)), to);
  const changes = [];
  const change = (from, was, text, file = from) => { if (file !== from || text !== was) changes.push({ from, to: file, text }); };
  const source = (file) => { const was = raw(file); return [was, sourceRenamed(file, was, ids, (why) => refuse(file, why))]; };

  for (const { name } of screens) {
    const file = join(dir, "screens", `${name}.js`);
    change(file, ...source(file), join(dir, "screens", `${to(name)}.js`));
  }
  if (flows) change(join(dir, "flows.js"), ...source(join(dir, "flows.js")));

  const indexFile = join(dir, "index.html");
  const index = raw(indexFile);
  change(indexFile, index, scriptsIn(index).reduceRight((html, { start, end }) => html.slice(0, start)
    + html.slice(start, end).replace(/(\bsrc\s*=\s*["'](?:\.\/)?screens\/)([\w-]+)(?=\.js["'])/i, (tag, before, id) => before + to(id))
    + html.slice(end), index));

  const contextFile = join(dir, "context.md");
  if (existsSync(contextFile)) {
    const was = raw(contextFile);
    // An id standing alone (#S-01 too), and the one in screens/S-01.js and in #S-01/state.
    const any = anyOf(ids);
    change(contextFile, was, was.replace(new RegExp(`${aloneIn(any).source}|(?<=(?<![\\w-])screens/)(?:${any})(?=\\.js(?![\\w-]|\\.\\w))|(?<=#)(?:${any})(?=/)`, "g"), to));
  }

  const talkFile = join(dir, ".serve", "talk.json");
  const talk = served(talkFile, "talk");
  // As serve.mjs writes it.
  if (talk.some((entry) => ids.has(entry?.screen))) {
    change(talkFile, null, `${JSON.stringify({ talk: talk.map((entry) => (ids.has(entry?.screen) ? { ...entry, screen: to(entry.screen) } : entry)) }, null, 2)}\n`);
  }

  if (prior) {
    const file = join(dir, "versions.js");
    const { current, history } = prior;
    const about = (entry) => ({ ...entry, note: entry.note && said(entry.note), order: entry.order?.map(to) });
    const next = {
      current: { ...about(current), unbuilt: current.unbuilt?.map(({ screen, text }) => ({ screen: to(screen), text: said(text) })) },
      history: history.map(about),
      snapshots: earlier.map((snapshot) => {
        const one = (name, text) => sourceRenamed(file, text, ids, (why) => refuse(file, `v${snapshot.version}'s ${name}: ${why}`));
        return {
          ...snapshot,
          flows: snapshot.flows === null ? null : one("flows.js", snapshot.flows),
          reuse: snapshot.reuse.map(({ from, ids: list }) => ({ from, ids: list.map(to) })),
          screens: snapshot.screens.map(({ id, source: text }) => ({ id: to(id), source: one(id, text) })),
        };
      }),
    };
    // Read again, each version must say what it said, by the new ids.
    const text = versionsText(next);
    const back = readVersions(file, text);
    const all = (snapshots, ...by) => [...snapshots].map(([version, held]) => [version, saying({ flows: [held.flows], screen: [...held.screens].map(([id, screen]) => ({ id, ...screen })) }, ...by)]);
    const heads = ({ current: now, history: past }) => [...past, now].map((entry) => Object.entries(entry).filter(([, value]) => value !== undefined).sort());
    if (back.problems.length || JSON.stringify([heads(back), all(back.snapshots)]) !== JSON.stringify([heads(next), all(prior.snapshots, to, said)])) {
      refuse(file, "a version kept there wouldn't say the same with its ids renamed");
    }
    change(file, versionsText({ current, history, snapshots: earlier }), text);
  }
  return changes;
}

// The old ids for a pattern, the longest first; and the pattern of one standing alone in a text: in
// "S-01은" and "(S-01)", not in "src/S-01.js", "S-01.svg" or "S-01-2". A . that ends a sentence
// isn't part of a name.
function anyOf(ids) { return [...ids.keys()].sort((a, b) => b.length - a.length).join("|"); }
function aloneIn(any) { return new RegExp(`(?<![\\w./-])(?:${any})(?![\\w/-]|\\.\\w)`, "g"); }

// The text of a screen's file or of flows.js with its ids renamed: the id it registers, each go, each
// screen flows.js lists and each id standing alone in a wf-rough. Where those are written is read
// rather than guessed from the code: every place with an old id is given a word of its own, and the
// places whose words are then read as one of those are the ones to rename. A comment, a message or a
// file's name isn't. Fails unless the new text says what the old one did but for its ids, as when an
// id is put together in code.
function sourceRenamed(file, text, ids, fail) {
  const to = (id) => ids.get(id) ?? id;
  const read = (source) => {
    const { calls, failed } = loadSpecFile(file, source);
    return failed || calls.screen.length + calls.flows.length !== 1 ? null : calls;
  };
  const places = [...text.matchAll(new RegExp(anyOf(ids), "g"))];
  const put = (word) => {
    let out = "";
    let at = 0;
    places.forEach((m, i) => { out += text.slice(at, m.index) + word(m[0], i); at = m.index + m[0].length; });
    return out + text.slice(at);
  };

  let word = "fermata_id_";
  while (text.includes(word)) word += "_";
  const whole = new RegExp(`^${word}(\\d+)_$`);
  const alone = aloneIn(`${word}(\\d+)_`);
  const ours = new Set(); // the places to rename
  const look = (which) => {
    const calls = read(put((id, i) => (which === null || which === i ? `${word}${i}_` : id)));
    if (calls) saying(calls, (id) => { const m = whole.exec(id); if (m) ours.add(Number(m[1])); return id; }, (words) => words.replace(alone, (m, i) => { ours.add(Number(i)); return m; }));
    return calls !== null;
  };
  // All at once; one at a time where the file can't run so, as with an old id that is a word of its code.
  if (!look(null)) places.forEach((m, i) => look(i));

  const next = put((id, i) => (ours.has(i) ? to(id) : id));
  const calls = read(next);
  if (!calls || JSON.stringify(saying(calls)) !== JSON.stringify(saying(read(text), to, (words) => words.replace(aloneIn(anyOf(ids)), to)))) {
    fail("its ids can't be renamed without changing something else in it: write the id it registers, each go and each screen in flows.js as plain text");
  }
  return next;
}

// What a file registers, with each screen's id put through `to` and each text of a wf-rough through `said`.
function saying({ screen, flows }, to = (id) => id, said = (text) => text) {
  return { screen: screen.map(({ id, def, setup }) => [to(id), defWith(def, to, said), setup]), flows: flows.map((list) => flowsWith(list, to)) };
}

// The list in flows.js with each screen a feature lists put through `to`.
function flowsWith(list, to) {
  const each = (value, key, map) => (Array.isArray(value?.[key]) ? { ...value, [key]: value[key].map(map) } : value);
  return Array.isArray(list) ? list.map((entry) => each(entry, "features", (feature) => each(feature, "screens", (id) => (typeof id === "string" ? to(id) : id)))) : list;
}

// A screen's definition with the go of each outcome, its own and its parts', put through `to`, and
// each text of a wf-rough in its html through `said`.
function defWith(def, to, said) {
  const isMap = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
  const moved = (holder) => (isMap(holder) && Array.isArray(holder.outcomes)
    ? { ...holder, outcomes: holder.outcomes.map((o) => (typeof o?.go === "string" ? { ...o, go: to(o.go) } : o)) } : holder);
  if (!isMap(def)) return def;
  const next = moved(def);
  return {
    ...next,
    ...(said && typeof def.html === "string" && { html: roughWith(def.html, said) }),
    ...(isMap(def.items) && { items: Object.fromEntries(Object.entries(def.items).map(([n, item]) => [n, moved(item)])) }),
  };
}

// A screen's html with each text inside a wf-rough put through `said`, but for what is in a wf-sample
// there; its tags and comments stay as they are.
function roughWith(html, said) {
  const open = [{ tag: "" }]; // the elements open here, each { tag, rough, sample }: whether it is in one
  const words = (text) => (open.at(-1).rough && !open.at(-1).sample ? said(text) : text);
  let out = "";
  let at = 0;
  for (const m of html.matchAll(/<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][^\s/>]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi)) {
    out += words(html.slice(at, m.index)) + m[0];
    at = m.index + m[0].length;
    const tag = m[2]?.toLowerCase();
    if (!tag || /^(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/.test(tag)) continue;
    if (m[1]) {
      const i = open.findLastIndex((element) => element.tag === tag);
      if (i > 0) open.length = i; // with those in it never closed
      continue;
    }
    const names = (/\sclass\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(m[3])?.slice(1).find((value) => value !== undefined) ?? "").split(/\s+/);
    open.push({ tag, rough: open.at(-1).rough || names.includes("wf-rough"), sample: open.at(-1).sample || names.includes("wf-sample") });
  }
  return out + words(html.slice(at));
}

// Writes the files of --rename, all or none. Each is written whole beside where it goes, the screen
// files that get another name are taken away, and then each is moved into place, so two that change
// places, or a name that changes only in case, never overwrite each other. When any of it fails,
// every file is put back as it was.
function writeAll(changes, display) {
  const temp = (path) => `${path}.${process.pid}.tmp`;
  const before = new Map(); // each file there now → its bytes
  const gone = [];
  const made = [];
  let at;
  try {
    for (const { from } of changes) before.set(at = from, readFileSync(from));
    for (const { to, text } of changes) writeFileSync(temp(at = to), text);
    for (const { from, to } of changes) if (from !== to) { rmSync(at = from); gone.push(from); }
    for (const { to } of changes) { renameSync(temp(to), at = to); made.push(to); }
  } catch (err) {
    const why = `fermata version: can't write ${display(at)}: ${err.message}`;
    try {
      for (const { to } of changes) rmSync(temp(to), { force: true });
      // What was put in place first: in other case it is the same file as the one it came from.
      for (const path of made) rmSync(path, { force: true });
      for (const path of new Set([...gone, ...made])) if (before.has(path)) writeFileSync(at = path, before.get(path));
    } catch (error) {
      stop(2, why, `and can't put back ${display(at)}: ${error.message}`);
    }
    stop(2, why, "nothing was written");
  }
}
