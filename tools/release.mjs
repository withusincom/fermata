#!/usr/bin/env node
// fermata release: raises the version, checks that it was raised, and makes the GitHub release.
//   node tools/release.mjs <patch|minor|major|X.Y.Z> [--dry-run] [--no-test]
//   node tools/release.mjs --check
//   node tools/release.mjs --publish [--dry-run]
// The version is written in five places: "version" in .claude-plugin/plugin.json and in the root
// plugin.json, the first line of the runtime's fermata.js and fermata.css, and the newest heading
// in CHANGELOG.md. Plugin users get a change only when it goes up; the Skills CLI and the website
// take main as it is. So a change to skills/, .claude-plugin/ or plugin.json raises it.
// <patch|minor|major|X.Y.Z> raises it in the five places: the changes under "## Unreleased" at
// the top of CHANGELOG.md become the new version's, with today's date. It then brings the
// runtime of each spec under examples/ up to date with init.mjs and runs node --test (not with
// --no-test). It never commits, tags or pushes. --dry-run prints what it would change instead.
// --check fails when skills/, .claude-plugin/ or plugin.json changed since the last v* tag
// (uncommitted and new files too) and the version isn't above the tag's, or when it is below it.
// --publish makes the GitHub release for the version, with gh, unless its tag is already on
// origin (or, with no origin, here); the notes are the version's section of CHANGELOG.md.
// --dry-run prints the command and the notes instead.
// --root <dir> works on another copy of the repository (the tests use it).
// Exit codes: 0 done, 1 stopped or failed, 2 bad arguments. Node 18+, no dependencies.

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = [
  "usage: node tools/release.mjs <patch|minor|major|X.Y.Z> [--dry-run] [--no-test]",
  "       node tools/release.mjs --check",
  "       node tools/release.mjs --publish [--dry-run]",
  "       (each takes --root <dir>: the repository, by default the folder above tools/)",
];
const MANIFESTS = [".claude-plugin/plugin.json", "plugin.json"];
const RUNTIME = ["skills/fermata/assets/runtime/fermata.js", "skills/fermata/assets/runtime/fermata.css"];
const INIT = "skills/fermata/scripts/init.mjs";
// What plugin users install: a change here needs a new version.
const RELEASED = ["skills", ".claude-plugin", "plugin.json"];
const RUNTIME_LINE = /^\/\*\s*fermata\s+(\S+)\s*\*\/\s*$/;

// Ends the run with an exit code, as the skill's scripts do (main() returns, exitCode is set).
class Stop { constructor(code, lines) { this.code = code; this.lines = lines; } }
function stop(code, ...lines) { throw new Stop(code, lines); }

function main() {
  // ---------- arguments ----------

  let mode = null;
  let bump = null;
  let dryRun = false;
  let noTest = false;
  let rootArg = null;
  const args = process.argv.slice(2);
  const usage = (why) => stop(2, `fermata release: ${why}`, ...USAGE);
  const setMode = (next) => { if (mode) usage("give one of patch, minor, major, X.Y.Z, --check or --publish"); mode = next; };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const [flag, inline] = arg.startsWith("--") ? arg.split(/=(.*)/s, 2) : [arg];
    if (flag === "--root") {
      rootArg = inline !== undefined ? inline : args[++i];
      if (!rootArg) usage("--root is missing its folder");
    } else if (inline !== undefined) usage(`${flag} takes no value`);
    else if (arg === "--dry-run") dryRun = true;
    else if (arg === "--no-test") noTest = true;
    else if (arg === "--check") setMode("check");
    else if (arg === "--publish") setMode("publish");
    else if (!arg.startsWith("-") && (["patch", "minor", "major"].includes(arg) || parseVersion(arg))) {
      setMode("bump");
      bump = arg;
    } else usage(`unknown argument ${arg}`);
  }
  if (!mode) usage("nothing to do");
  if (noTest && mode !== "bump") usage("--no-test goes with patch, minor, major or X.Y.Z");
  if (dryRun && mode === "check") usage("--check changes nothing, so it takes no --dry-run");

  const root = resolve(rootArg || join(dirname(fileURLToPath(import.meta.url)), ".."));
  if (!existsSync(join(root, MANIFESTS[0]))) stop(1, `fermata release: ${root} has no ${MANIFESTS[0]}`);
  const repo = makeRepo(root);
  if (mode === "check") return check(repo);
  if (mode === "publish") return publish(repo, dryRun);
  return raise(repo, bump, { dryRun, noTest });
}

// ---------- versions ----------

// X.Y.Z as three numbers, compared as numbers (0.10.0 is above 0.9.0); null for anything else.
function parseVersion(text) {
  const found = String(text).match(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  return found ? found.slice(1).map(Number) : null;
}

function compare(a, b) {
  const [x, y] = [parseVersion(a), parseVersion(b)];
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  return 0;
}

function nextVersion(current, bump) {
  const [major, minor, patch] = parseVersion(current);
  if (bump === "patch") return `${major}.${minor}.${patch + 1}`;
  if (bump === "minor") return `${major}.${minor + 1}.0`;
  if (bump === "major") return `${major + 1}.0.0`;
  if (compare(bump, current) <= 0) stop(1, `fermata release: ${bump} is not above the version now, ${current}`);
  return bump;
}

// Today's date where this runs, as YYYY-MM-DD.
function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// ---------- the repository's files ----------

function makeRepo(root) {
  const read = (path) => {
    try { return readFileSync(join(root, path), "utf8"); } catch (err) { stop(1, `fermata release: can't read ${path}: ${err.message}`); }
  };
  const write = (path, text) => {
    try { writeFileSync(join(root, path), text); } catch (err) { stop(1, `fermata release: can't write ${path}: ${err.message}`); }
  };
  // A program run from the repository's root: its exit code and output. Never through a shell.
  const run = (program, args, options = {}) => {
    const result = spawnSync(program, args, { cwd: root, encoding: "utf8", windowsHide: true, ...options });
    if (result.error && result.error.code === "ENOENT") stop(1, `fermata release: ${program} isn't installed, or isn't on PATH`);
    if (result.error) stop(1, `fermata release: ${program} ${args.join(" ")}: ${result.error.message}`);
    return { code: result.status, out: result.stdout || "", err: result.stderr || "" };
  };
  const git = (...args) => run("git", ["-c", "core.quotepath=false", ...args]);
  return { root, read, write, run, git };
}

// A text's lines and the line breaks between them, so a changed line keeps the file's own (CRLF
// in a Windows checkout): lines are at even indexes, breaks at odd ones.
const pieces = (text) => text.split(/(\r?\n)/);
const linesOf = (text) => text.split(/\r?\n/);

// The version in both manifests, which must agree.
function currentVersion(repo) {
  const [claude, codex] = MANIFESTS.map((path) => {
    let parsed;
    try { parsed = JSON.parse(repo.read(path)); } catch (err) { stop(1, `fermata release: ${path} isn't JSON: ${err.message}`); }
    return parsed && parsed.version;
  });
  if (claude !== codex) {
    stop(1, `fermata release: ${MANIFESTS[0]} says ${claude} and ${MANIFESTS[1]} says ${codex}: make them the same first`);
  }
  if (!parseVersion(claude)) stop(1, `fermata release: the version in ${MANIFESTS[0]}, ${claude}, is not X.Y.Z`);
  return claude;
}

// The "## " headings of CHANGELOG.md, with the lines under each up to the next.
function changelogSections(text) {
  const lines = linesOf(text);
  const sections = [];
  lines.forEach((line, index) => {
    if (line.startsWith("## ")) sections.push({ heading: line.trimEnd(), index, body: [] });
    else if (sections.length) sections[sections.length - 1].body.push(line);
  });
  return sections;
}

// ---------- <patch|minor|major|X.Y.Z> ----------

function raise(repo, bump, { dryRun, noTest }) {
  const current = currentVersion(repo);
  const next = nextVersion(current, bump);
  const date = today();
  const changes = [];

  // The manifests: only the value of "version" changes, the rest of the text stays as it is.
  for (const path of MANIFESTS) {
    const text = repo.read(path);
    const changed = text.replace(/("version"\s*:\s*")([^"]*)(")/, `$1${next}$3`);
    let parsed;
    try { parsed = JSON.parse(changed); } catch { parsed = null; }
    if (!parsed || parsed.version !== next) stop(1, `fermata release: can't find the "version" of ${path}`);
    changes.push({ path, text: changed, from: `"version": "${current}"`, to: `"version": "${next}"` });
  }

  // The runtime's first line.
  for (const path of RUNTIME) {
    const parts = pieces(repo.read(path));
    const found = parts[0].match(RUNTIME_LINE);
    if (!found) stop(1, `fermata release: ${path} doesn't start with /* fermata <version> */`);
    const from = parts[0];
    parts[0] = `/* fermata ${next} */`;
    changes.push({ path, text: parts.join(""), from, to: parts[0] });
  }

  // CHANGELOG.md: "## Unreleased", with something under it, becomes the version's heading.
  const log = "CHANGELOG.md";
  const logText = repo.read(log);
  const [first] = changelogSections(logText);
  if (!first || first.heading !== "## Unreleased") {
    stop(1, `fermata release: ${log} has no "## Unreleased" at the top${first ? ` (its first heading is "${first.heading}")` : ""}.`,
      `Add one above the newest version's heading, with a line under it for each change people will notice, then run this again.`);
  }
  if (!first.body.some((line) => line.trim())) {
    stop(1, `fermata release: "## Unreleased" in ${log} is empty.`,
      "Write a line under it for each change people will notice, then run this again.");
  }
  const logParts = pieces(logText);
  logParts[first.index * 2] = `## ${next} (${date})`;
  changes.push({ path: log, text: logParts.join(""), from: "## Unreleased", to: logParts[first.index * 2] });

  const examples = specsUnder(repo.root, "examples").map((dir) => relative(repo.root, dir).split("\\").join("/"));

  if (dryRun) {
    console.log(`fermata release: ${current} → ${next} (dry run: nothing is written or run)`);
    for (const { path, from, to } of changes) console.log(`  ${path}: ${from} → ${to}`);
    for (const dir of examples) console.log(`  ${dir}/runtime/: node ${INIT} ${dir}`);
    console.log(noTest ? "  node --test: not run (--no-test)" : "  then node --test");
    return 0;
  }

  for (const { path, text } of changes) repo.write(path, text);

  // The examples' runtime, made the skill's again by init.mjs.
  const runtimeOf = (dir) => ["fermata.js", "fermata.css"].map((name) => {
    try { return readFileSync(join(repo.root, dir, "runtime", name)); } catch { return null; }
  });
  const changed = changes.map(({ path }) => path);
  for (const dir of examples) {
    const before = runtimeOf(dir);
    const init = repo.run(process.execPath, [INIT, dir]);
    if (init.code !== 0) stop(1, `fermata release: node ${INIT} ${dir} failed:`, init.err.trim() || init.out.trim());
    runtimeOf(dir).forEach((bytes, i) => {
      const name = ["fermata.js", "fermata.css"][i];
      if (!before[i] || !bytes || !before[i].equals(bytes)) changed.push(`${dir}/runtime/${name}`);
    });
  }

  console.log(`fermata release: ${current} → ${next}, in:`);
  for (const path of changed) console.log(`  ${path}`);

  if (!noTest) {
    console.log("fermata release: node --test");
    const tests = spawnSync(process.execPath, ["--test"], { cwd: repo.root, stdio: "inherit", windowsHide: true });
    if (tests.status !== 0) {
      stop(1, "fermata release: the tests failed. The files above are changed: fix what failed, then run node --test again.");
    }
  }

  console.log(`Next: commit these on a branch and open a pull request. Once it merges, the release workflow tags v${next} and makes its GitHub release.`);
  return 0;
}

// Every folder under dir (examples/) that holds a runtime/fermata.js, sorted.
function specsUnder(root, dir) {
  const found = [];
  const walk = (path) => {
    let entries;
    try { entries = readdirSync(path, { withFileTypes: true }); } catch { return; }
    if (existsSync(join(path, "runtime", "fermata.js"))) found.push(path);
    for (const entry of entries) {
      if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules") walk(join(path, entry.name));
    }
  };
  walk(join(root, dir));
  // Folder by folder, so seat-booking/ comes before seat-booking-en/.
  const parts = (path) => path.split(/[\\/]/);
  return found.sort((a, b) => {
    const [x, y] = [parts(a), parts(b)];
    for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
    return x.length - y.length;
  });
}

// ---------- --check ----------

function check(repo) {
  const current = currentVersion(repo);
  if (repo.git("rev-parse", "--git-dir").code !== 0) stop(1, `fermata release: ${repo.root} is not a git repository`);
  const described = repo.git("describe", "--tags", "--abbrev=0", "--match", "v[0-9]*");
  const tag = described.code === 0 ? described.out.trim() : "";
  if (!tag) {
    console.log(`fermata release --check: no v* tag yet, so nothing to compare the version (${current}) with`);
    return 0;
  }
  const tagged = tag.slice(1);
  if (!parseVersion(tagged)) stop(1, `fermata release --check: the last tag, ${tag}, is not vX.Y.Z`);

  if (compare(current, tagged) < 0) {
    stop(1, `fermata release --check: the version, ${current}, is below the last tag, ${tag}.`,
      `Raise it above ${tagged} in ${MANIFESTS.join(" and ")} with node tools/release.mjs ${nextVersion(tagged, "patch")}.`);
  }

  // Changed since the tag, committed or not, and files git doesn't track yet.
  const diff = repo.git("diff", "--name-only", "--no-renames", tag, "--", ...RELEASED);
  if (diff.code !== 0) stop(1, `fermata release --check: git diff ${tag} failed: ${diff.err.trim()}`);
  const untracked = repo.git("ls-files", "--others", "--exclude-standard", "--", ...RELEASED);
  const files = [...new Set([...linesOf(diff.out), ...linesOf(untracked.out)].filter(Boolean))].sort();

  if (files.length && compare(current, tagged) === 0) {
    const shown = files.slice(0, 5).map((file) => `  ${file}`);
    if (files.length > shown.length) shown.push(`  and ${files.length - shown.length} more`);
    stop(1, `fermata release --check: ${files.length} file${files.length > 1 ? "s" : ""} under skills/, .claude-plugin/ or plugin.json changed since ${tag}, but the version is still ${current}:`,
      ...shown,
      "Plugin users get a change only when the version goes up. In this pull request, run",
      "node tools/release.mjs patch (or minor, for a new feature or a change in how fermata is used).");
  }

  console.log(files.length
    ? `fermata release --check: ${tag} against the working tree: ${files.length} released file${files.length > 1 ? "s" : ""} changed, and the version went up to ${current}`
    : `fermata release --check: ${tag} against the working tree: nothing under skills/, .claude-plugin/ or plugin.json changed (version ${current})`);
  return 0;
}

// ---------- --publish ----------

function publish(repo, dryRun) {
  const version = currentVersion(repo);
  const tag = `v${version}`;

  // Released when origin has the tag; with no origin, when this repository has it.
  const origin = repo.git("remote", "get-url", "origin").code === 0;
  let released;
  if (origin) {
    const remote = repo.git("ls-remote", "--tags", "origin", `refs/tags/${tag}`);
    if (remote.code !== 0) stop(1, `fermata release --publish: can't read origin's tags: ${remote.err.trim()}`);
    released = remote.out.trim() !== "";
  } else {
    released = repo.git("rev-parse", "-q", "--verify", `refs/tags/${tag}`).code === 0;
  }
  if (released) {
    console.log(`fermata release --publish: ${tag} is already released${origin ? " (origin has the tag)" : " (no origin; the tag is here)"}, so there is nothing to do`);
    return 0;
  }

  const section = changelogSections(repo.read("CHANGELOG.md"))
    .find(({ heading }) => heading === `## ${version}` || heading.startsWith(`## ${version} `));
  if (!section) stop(1, `fermata release --publish: CHANGELOG.md has no "## ${version}" heading for the notes of ${tag}`);
  const body = section.body;
  while (body.length && !body[0].trim()) body.shift();
  while (body.length && !body[body.length - 1].trim()) body.pop();
  if (!body.length) stop(1, `fermata release --publish: "${section.heading}" in CHANGELOG.md is empty, so ${tag} would have no notes`);
  const notes = `${body.join("\n")}\n`;

  const head = repo.git("rev-parse", "HEAD");
  if (head.code !== 0) stop(1, `fermata release --publish: can't read HEAD: ${head.err.trim()}`);
  const commit = head.out.trim();
  const title = `fermata ${version}`;

  if (dryRun) {
    console.log(`fermata release --publish: ${tag} isn't released yet. Without --dry-run, this runs`);
    console.log(`  gh release create ${tag} --target ${commit} --title "${title}" --notes-file <notes>`);
    console.log("with these notes:");
    process.stdout.write(notes);
    return 0;
  }

  const folder = mkdtempSync(join(tmpdir(), "fermata-release-"));
  try {
    const file = join(folder, "notes.md");
    writeFileSync(file, notes);
    console.log(`fermata release --publish: gh release create ${tag} --target ${commit} --title "${title}"`);
    const made = spawnSync("gh", ["release", "create", tag, "--target", commit, "--title", title, "--notes-file", file],
      { cwd: repo.root, stdio: "inherit", windowsHide: true });
    if (made.error) stop(1, `fermata release --publish: can't run gh: ${made.error.message}`);
    if (made.status !== 0) stop(1, `fermata release --publish: gh release create ${tag} failed`);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  console.log(`fermata release --publish: released ${tag}`);
  return 0;
}

// Run last, once every function and constant above is defined.
try {
  process.exitCode = main();
} catch (err) {
  if (!(err instanceof Stop)) throw err;
  for (const line of err.lines) console.error(line);
  process.exitCode = err.code;
}
