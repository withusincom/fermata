// Shared by the tests: a fixture copied to a temporary folder, the skill's runtime put in with
// init.mjs (a spec must have the skill's runtime, so fixtures keep no copy), the skill's scripts
// run on it, and small local servers for the scripts to talk to.
// Node 18+, no dependencies. Run from the repo root: node --test (Node 22+ reads an argument as a
// file pattern, so `node --test tests/` works only on 18 and 20; `node --test tests/*.test.mjs` on all).

import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const REPO = join(dirname(fileURLToPath(import.meta.url)), "..");
export const SKILL = join(REPO, "skills/fermata");
const SCRIPTS = join(SKILL, "scripts");

// The version on the skill's runtime's first line, as init.mjs reads it.
export const RUNTIME_VERSION = (readFileSync(join(SKILL, "assets/runtime/fermata.js"), "utf8").split(/\r?\n/, 1)[0]
  .match(/^\/\*\s*fermata\s+(\S+)\s*\*\/\s*$/) || [])[1];

export function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    if (entry.isDirectory()) copyTree(join(from, entry.name), join(to, entry.name));
    else copyFileSync(join(from, entry.name), join(to, entry.name));
  }
}

// A fresh folder in the system's temporary folder. The caller removes it, with removeDir.
export const tempDir = (prefix = "fermata-test-") => mkdtempSync(join(tmpdir(), prefix));

// Removes a folder and all in it, trying again for up to 10 s while something holds it: on
// Windows a folder can't be removed while a process runs in it or has a file in it open, and a
// process that just ended can hold it a moment longer. rmSync's own retries don't cover all of
// it: on Node 18 to 22 a first try at the folder itself that fails with EBUSY is never retried.
export function removeDir(path) {
  for (const until = Date.now() + 10000; ;) {
    try {
      return rmSync(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch (err) {
      if (!["EBUSY", "EPERM", "ENOTEMPTY"].includes(err.code) || Date.now() > until) throw err;
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200); // a pause, without returning
  }
}

// FERMATA_TEST_KEEP=<folder>: as a project is removed, the images in its spec's .look/ are copied
// there, to a folder named after the test file and the project's own, so a run that fails in CI
// can keep them. The name has no leading dot: a CI upload leaves out hidden files.
function keepImages(root) {
  const keep = process.env.FERMATA_TEST_KEEP;
  const look = join(root, "fermata", ".look");
  if (!keep || !existsSync(look)) return;
  const file = relative(join(REPO, "tests"), process.argv[1] || "test").replace(/\.test\.mjs$/, "").split(/[\\/]/).join("-");
  try { copyTree(look, join(keep, `${file}-${basename(root)}`)); } catch { /* an aid only: never a test's failure */ }
}

const linesOf = (text) => String(text || "").split(/\r?\n/).filter(Boolean);

// The environment the skill's scripts run in here: serve.mjs --open opens no page in the browser of
// whoever runs the tests, unless a test says otherwise.
export const scriptEnv = (env) => ({ ...process.env, FERMATA_NO_OPEN: "1", ...env });

// Runs a script of the skill from `cwd`: its exit code and output, split into lines. A run that
// takes longer than `timeout` ms is killed, so a stuck script fails its test instead of hanging.
// Synchronous: the test's own servers can't answer while it waits, so use scriptAsync beside them.
export function script(name, args, cwd, { env, timeout = 60000 } = {}) {
  const run = spawnSync(process.execPath, [join(SCRIPTS, name), ...args], {
    cwd, encoding: "utf8", timeout, env: scriptEnv(env),
  });
  return { code: run.status, out: run.stdout || "", err: run.stderr || "", lines: linesOf(run.stdout) };
}

// The same, without blocking the test's event loop. `child` is called with the process, for a
// test that needs it while it runs.
export function scriptAsync(name, args, { cwd, env, timeout = 120000, child: started } = {}) {
  return new Promise((done) => {
    const at = Date.now();
    const child = spawn(process.execPath, [join(SCRIPTS, name), ...args], {
      cwd, env: scriptEnv(env), windowsHide: true,
    });
    let out = "";
    let err = "";
    let timedOut = false;
    child.stdout.setEncoding("utf8").on("data", (text) => { out += text; });
    child.stderr.setEncoding("utf8").on("data", (text) => { err += text; });
    const timer = setTimeout(() => { timedOut = true; child.kill(); }, timeout);
    child.once("close", (code) => {
      clearTimeout(timer);
      done({ code, out, err, lines: linesOf(out), errLines: linesOf(err), ms: Date.now() - at, timedOut });
    });
    if (started) started(child);
  });
}

// A project in a temporary folder: a fixture's copy, or the files given ({ "path": text }). Without
// fermata/index.html, `options` are init.mjs's for a new spec (--lang, --title). Call remove() when
// done.
export function project(fixture, files = {}, options = []) {
  const root = tempDir();
  if (fixture) copyTree(join(REPO, "tests/fixtures", fixture), root);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  const init = script("init.mjs", ["fermata", ...options], root);
  if (init.code !== 0) throw new Error(`init.mjs failed: ${init.err}`);
  return {
    root,
    path: (...parts) => join(root, ...parts),
    read: (path) => readFileSync(join(root, path), "utf8"),
    write: (path, text) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    },
    // Replaces text that must be in the file, so a changed fixture fails loudly.
    edit(path, from, to) {
      const text = readFileSync(join(root, path), "utf8");
      if (!text.includes(from)) throw new Error(`${path} doesn't have ${JSON.stringify(from)}`);
      writeFileSync(join(root, path), text.replace(from, to));
    },
    check() {
      const run = script("check.mjs", ["fermata"], root);
      return {
        ...run,
        errors: run.lines.filter((line) => line.startsWith("ERROR")),
        warnings: run.lines.filter((line) => line.startsWith("WARN")),
        findings: run.lines.filter((line) => /^(ERROR|WARN)/.test(line)),
      };
    },
    // Retried: on Windows a server or browser that just ended can hold the folder for a moment.
    remove: () => {
      keepImages(root);
      removeDir(root);
    },
  };
}

// The fixture "versions" once it is changed: kept as v1 by version.mjs, then v2/'s files over it and
// S-03's gone. So it is v2, noted "A note on each plan", which adds, changes and takes out a screen,
// and parts, lines and outcomes of S-01. Its date is fixed: version.mjs writes today's.
export function versionsProject() {
  const p = project("versions");
  const kept = script("version.mjs", ["fermata", "--note", "A note on each plan"], p.root);
  if (kept.code !== 0) throw new Error(`version.mjs failed: ${kept.err}`);
  p.write("fermata/versions.js", p.read("fermata/versions.js").replace(/(current: \{ version: 2, updated: )"[^"]*"/, '$1"2026-12-26"'));
  copyTree(p.path("v2"), p.path("fermata"));
  rmSync(p.path("fermata/screens/S-03.js"));
  return p;
}

// What versions.js does as it runs in the page: what it says of the versions, and what each snapshot
// was given, its screens' setup the functions they were.
export function runVersions(text) {
  const snapshots = new Map();
  let meta = null;
  const fermata = {
    versions: (value) => { meta = value; },
    _snapshot: (version) => {
      const held = { screens: new Map(), flows: [], reuse: [] };
      snapshots.set(version, held);
      return { screen: (id, def) => held.screens.set(id, def), flows: (list) => held.flows.push(list), reuse: (from, ids) => held.reuse.push([from, ids]) };
    },
  };
  new Function("fermata", text)(fermata);
  return { meta, snapshots };
}

// Runs fn on a fresh project and removes it after, pass or fail.
export function withProject(fixture, fn, files) {
  const p = project(fixture, files);
  try { return fn(p); } finally { p.remove(); }
}

// ---------- local servers ----------

// A port nothing listens on right now, picked by the system: never a fixed one, which another
// program on the machine may hold.
export function freePort() {
  return new Promise((done, fail) => {
    const server = createServer();
    server.once("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => done(port));
    });
  });
}

// An HTTP server on 127.0.0.1 at a free port. close() also ends the requests still open (a
// stream that never ends would keep it from closing).
export function httpServer(handler) {
  return new Promise((done, fail) => {
    const server = createServer(handler);
    server.once("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      done({
        port,
        url: `http://127.0.0.1:${port}`,
        close: () => new Promise((closed) => {
          server.close(() => closed());
          server.closeAllConnections();
        }),
      });
    });
  });
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
};

// A handler that serves the files under root, as a static app's dev server would; / is index.html.
export function staticFiles(root) {
  const base = resolve(root);
  return (req, res) => {
    let path;
    try { path = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { path = ""; }
    const file = resolve(base, `.${path.endsWith("/") ? `${path}index.html` : path}`);
    let body = null;
    if (file.startsWith(base + sep)) {
      try { if (statSync(file).isFile()) body = readFileSync(file); } catch { /* no such file */ }
    }
    if (!body) {
      res.writeHead(404, { "content-type": "text/plain" });
      return res.end("not found");
    }
    res.writeHead(200, { "content-type": TYPES[extname(file).toLowerCase()] || "application/octet-stream" });
    res.end(body);
  };
}

// ---------- reading what the scripts made ----------

// A PNG's size, from its IHDR chunk; null when there is no such file.
export function pngSize(file) {
  let bytes;
  try { bytes = readFileSync(file); } catch { return null; }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

export const pngsIn = (folder) => {
  try { return readdirSync(folder).filter((name) => name.endsWith(".png")).sort(); } catch { return []; }
};
