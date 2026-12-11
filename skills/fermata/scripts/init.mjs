#!/usr/bin/env node
// fermata init: creates a spec folder, or brings its runtime up to date.
//   node <skill>/scripts/init.mjs [dir] [--lang ko] [--title "북클럽 화면설계서"]
// dir defaults to ./fermata. Without <dir>/index.html it creates <dir>/ with index.html (from
// assets/template/index.html; --lang and --title are required), screens/ and runtime/.
// With it, it replaces the runtime files that differ from the skill's and touches nothing else.
// Exit codes: 0 done, 2 bad arguments, or the skill's files can't be read, or the folder
// can't be written. Node 18+, no dependencies.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = 'usage: node <skill>/scripts/init.mjs [dir] [--lang ko] [--title "북클럽 화면설계서"]';
const SKILL = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RUNTIME = ["fermata.js", "fermata.css"];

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
  let lang = null;
  let title = null;
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const [flag, inline] = arg.startsWith("--") ? arg.split(/=(.*)/s, 2) : [arg];
    const value = () => (inline !== undefined ? inline : args[++i]);
    if (flag === "--lang") lang = value();
    else if (flag === "--title") title = value();
    else if (arg.startsWith("--") || dirArg !== null) stop(2, `fermata init: unknown argument ${arg}`, USAGE);
    else dirArg = arg;
  }
  if (lang === undefined || title === undefined || lang === "" || (title !== null && title.trim() === "")) {
    stop(2, "fermata init: an option is missing its value", USAGE);
  }

  const dir = resolve(dirArg || "fermata");
  // Paths relative to here, or absolute when that is shorter.
  const display = (path) => { const rel = relative(process.cwd(), path) || "."; return rel.length <= path.length ? rel : path; };
  const shown = `${display(dir)}/`;

  // ---------- the skill's files, as exact bytes ----------

  const skillFile = (path) => {
    try { return readFileSync(join(SKILL, path)); } catch (err) { stop(2, `fermata init: can't read the skill's ${path}: ${err.message}`); }
  };
  const runtime = RUNTIME.map((name) => ({ name, bytes: skillFile(`assets/runtime/${name}`) }));
  const versionOf = (bytes) => ((bytes ? String(bytes).split(/\r?\n/, 1)[0] : "").match(/^\/\*\s*fermata\s+(\S+)\s*\*\/\s*$/) || [])[1] || "(no version)";
  const version = versionOf(runtime[0].bytes);

  const write = (file, data, flag) => {
    try { writeFileSync(file, data, { flag }); } catch (err) { stop(2, `fermata init: can't write ${display(file)}: ${err.message}`); }
  };
  const makeDir = (path) => {
    try { mkdirSync(path, { recursive: true }); } catch (err) { stop(2, `fermata init: can't create ${display(path)}/: ${err.message}`); }
  };

  // ---------- an existing spec: refresh the runtime only ----------

  if (existsSync(join(dir, "index.html"))) {
    const own = (name) => { try { return readFileSync(join(dir, "runtime", name)); } catch { return null; } };
    const before = own(RUNTIME[0]);
    const stale = runtime.filter(({ name, bytes }) => { const mine = own(name); return !mine || !mine.equals(bytes); });
    if (stale.length) {
      makeDir(join(dir, "runtime"));
      for (const { name, bytes } of stale) write(join(dir, "runtime", name), bytes);
      const was = before ? versionOf(before) : "missing";
      console.log(was === version
        ? `fermata init: ${shown}runtime ${version}: replaced ${stale.map((f) => f.name).join(" and ")}, which differed from the skill's`
        : `fermata init: ${shown}runtime ${was} → ${version}`);
    } else {
      console.log(`fermata init: ${shown}runtime is up to date (${version})`);
    }
    const unused = [lang !== null && "--lang", title !== null && "--title"].filter(Boolean);
    if (unused.length) {
      console.log(`fermata init: ${unused.join(" and ")} ${unused.length > 1 ? "weren't" : "wasn't"} used, because ${shown}index.html already exists`);
    }
    return 0;
  }

  // ---------- a new spec ----------

  if (lang === null || title === null) {
    stop(2, `fermata init: ${shown}index.html doesn't exist yet, so --lang and --title are both needed`, USAGE);
  }
  if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(lang)) {
    stop(2, `fermata init: --lang takes a language code such as ko or en, not ${JSON.stringify(lang)}`, USAGE);
  }
  const template = String(skillFile("assets/template/index.html"));
  const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const filled = { lang, title: escape(title.trim()) };
  const index = template.replace(/\{\{(lang|title)\}\}/g, (_, key) => filled[key]);

  for (const path of [dir, join(dir, "screens"), join(dir, "runtime")]) makeDir(path);
  for (const { name, bytes } of runtime) write(join(dir, "runtime", name), bytes);
  write(join(dir, "index.html"), index, "wx"); // never over an existing file
  console.log(`fermata init: created ${shown} (index.html, screens/, runtime ${version})`);
  return 0;
}
