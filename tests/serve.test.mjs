// serve.mjs: the spec folder on a local server, and nothing outside it; --show; what Watch tells the
// open pages as the spec's files change, and the files it gives them; the steps it keeps for Replay,
// with no page open too, for the server started after it as well, and those it gives a spec written
// before; --background, reused, one beside an app included, and stopped, one of another version of
// the script replaced at its port, and a page open at a server it replaced; --open, with a stand-in for the system's opener; an app already
// answering at --app named before anything is run; notes from the page, taken or refused, waited for,
// printed and cleared (--notes, --wait, --done), and how far the agent has read them, told to the
// open pages; and the talk: each memo kept past --done, which marks it done, answered with --reply,
// never from a page.
// Every server here is started by the test, on a port it picked free, and stopped by it, pass or
// fail; the one started without --port (for --stop with no note of it, which looks from port 4747
// on) is stopped with --stop and the test's own folder.

import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, chmodSync, existsSync, linkSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { request } from "node:http";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { createContext, runInContext } from "node:vm";
import { SKILL, copyTree, freePort, httpServer, project, script, scriptAsync, scriptEnv } from "./helpers.mjs";

const SERVE = join(SKILL, "scripts/serve.mjs");
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// A request as written, its path not tidied as fetch() would tidy it, and its Host as given.
function get(url, { method = "GET", path, headers = {}, body, timeout = 5000 } = {}) {
  const at = new URL(url);
  return new Promise((done, fail) => {
    const req = request({ host: at.hostname, port: at.port, method, path: path ?? `${at.pathname}${at.search}`, headers }, (res) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => done({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.setTimeout(timeout, () => req.destroy(new Error(`no answer from ${url}`)));
    req.on("error", fail);
    req.end(body);
  });
}

const answers = (url) => get(url).then(() => true, () => false);
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const CODE = sha256(readFileSync(SERVE)).slice(0, 16); // what a server of this very serve.mjs says of it

// index.html as served: Watch's meta tag taken out, and what it holds.
function watchOf(body) {
  const html = String(body);
  const [tag, content] = html.match(/\n {2}<meta name="fermata-watch" content="([^"]*)">/) || [];
  assert.ok(tag, html.slice(0, 600));
  const entities = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" };
  return { html: html.replace(tag, ""), watch: JSON.parse(content.replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => entities[name])) };
}

async function until(fn, ms = 10000) {
  for (const stop = Date.now() + ms; ;) {
    if (await fn()) return true;
    if (Date.now() > stop) return false;
    await sleep(100);
  }
}

// serve.mjs at a terminal: resolves once it prints its address. stop() ends it.
function startServe(args, cwd, env) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [SERVE, ...args], { cwd, env: scriptEnv(env), windowsHide: true });
    let out = "";
    let err = "";
    const stop = () => new Promise((ended) => {
      if (child.exitCode !== null || child.signalCode !== null) return ended();
      child.once("exit", () => ended());
      child.kill();
    });
    const timer = setTimeout(() => { stop(); fail(new Error(`serve.mjs printed no address: ${out}${err}`)); }, 30000);
    child.stderr.setEncoding("utf8").on("data", (text) => { err += text; });
    child.stdout.setEncoding("utf8").on("data", (text) => {
      out += text;
      const m = out.match(/^fermata serve: (http:\/\/\S+\/) serves/m);
      if (m) { clearTimeout(timer); done({ address: m[1], out: () => out, err: () => err, stop }); }
    });
    child.once("exit", (code) => { clearTimeout(timer); fail(new Error(`serve.mjs ended (${code}): ${out}${err}`)); });
  });
}

// A page's stream of events, as a page holds it open: the { screen, n } it is sent, in order; what
// it is told of the spec's files apart from them, in `watches`; each event as it came (raw), its id
// line and all; and how it was answered (status), and whether it has ended.
function followEvents(url) {
  const events = [];
  const watches = [];
  const raw = [];
  let buffer = "";
  const page = { events, watches, raw, status: null, ended: false, close: () => req.destroy() };
  const req = request(url, (res) => {
    page.status = res.statusCode;
    res.on("close", () => { page.ended = true; });
    res.setEncoding("utf8");
    res.on("data", (text) => {
      buffer += text;
      for (let at; (at = buffer.indexOf("\n\n")) >= 0; buffer = buffer.slice(at + 2)) {
        const data = buffer.slice(0, at).split("\n").filter((line) => line.startsWith("data: ")).map((line) => line.slice(6)).join("\n");
        if (!data) continue;
        const event = JSON.parse(data);
        if (event.watch) watches.push(event.watch); else events.push(event);
        raw.push(buffer.slice(0, at));
      }
    });
  });
  req.on("error", () => {});
  req.end();
  return page;
}

// A process with that pid still runs.
const running = (pid) => {
  try { process.kill(pid, 0); return true; } catch (err) { return err.code === "EPERM"; }
};

// Stops a --background server, only when it serves this test's folder, and waits for its process
// to end: its port closes first, and until the process ends it holds the folder (on Windows, the
// folder it runs in and its open log), so the folder can't be removed.
async function stopOurs(port, dir) {
  try {
    const info = JSON.parse(String((await get(`http://127.0.0.1:${port}/__fermata/info`)).body));
    if (info.dir !== realpathSync(dir)) return;
    await get(`http://127.0.0.1:${port}/__fermata/stop`, { method: "POST", headers: { "X-Fermata": "stop" } });
    await until(async () => !(await answers(`http://127.0.0.1:${port}/`)), 5000);
    if (Number.isInteger(info.pid)) await until(() => !running(info.pid), 10000);
  } catch { /* not running */ }
}

describe("serve.mjs at a terminal", () => {
  let p;
  let server;
  let port;
  before(async () => {
    p = project("spec");
    p.write("secret.txt", "outside the folder\n");
    port = await freePort();
    server = await startServe(["fermata", "--port", String(port)], p.root);
  });
  after(async () => {
    await server?.stop();
    p?.remove();
  });

  test("prints the address it serves the folder at, on the port given", () => {
    assert.equal(server.address, `http://127.0.0.1:${port}/`);
    assert.equal(server.out(), `fermata serve: http://127.0.0.1:${port}/ serves fermata/\n`);
    assert.equal(server.err(), "", "the runtime is the skill's, so no warning");
  });

  test("index.html goes out with the meta tags for the event stream and Watch after <head>; the file stays as it is", async () => {
    const file = p.read("fermata/index.html");
    for (const path of ["/", "/index.html"]) {
      const res = await get(server.address, { path });
      assert.equal(res.status, 200, path);
      assert.equal(res.headers["content-type"], "text/html; charset=utf-8");
      assert.equal(res.headers["cache-control"], "no-store");
      const { html, watch } = watchOf(res.body);
      assert.equal(html, file.replace("<head>", '<head>\n  <meta name="fermata-events" content="/__fermata/events">'), "every file the spec has is loaded already, so no script tag is added");
      const hash = (...names) => sha256(Buffer.concat(names.map((name) => (name === "\0" ? Buffer.from(name) : readFileSync(p.path("fermata", name))))));
      const ids = ["S-01", "S-02", "S-03", "S-04", "S-05"];
      assert.match(watch.key, /^[0-9a-f]{16}\.[0-9a-f]{16}$/);
      assert.deepEqual(watch, {
        url: "/__fermata/watch", key: watch.key,
        runtime: hash("runtime/fermata.js", "\0", "runtime/fermata.css"), title: "Plans screen spec",
        flows: hash("flows.js"), versions: null,
        screens: Object.fromEntries(ids.map((id) => [id, hash(`screens/${id}.js`)])), order: ids,
      });
    }
    assert.equal(p.read("fermata/index.html"), file);
  });

  test("other files in the folder go out as they are", async () => {
    const res = await get(server.address, { path: "/runtime/fermata.js" });
    assert.equal(res.status, 200);
    assert.equal(res.headers["content-type"], "text/javascript; charset=utf-8");
    assert.ok(res.body.equals(readFileSync(p.path("fermata/runtime/fermata.js"))));
    assert.equal((await get(server.address, { path: "/screens/S-01.js" })).status, 200);
  });

  test("files outside the folder are never served, however the path is written", async () => {
    for (const path of ["/../secret.txt", "/%2e%2e/secret.txt", "/..%2fsecret.txt", "/..%5csecret.txt", "/screens/..%2f..%2fsecret.txt", "/%00", "/nothing.js"]) {
      const res = await get(server.address, { path });
      assert.equal(res.status, 404, path);
      assert.ok(!String(res.body).includes("outside the folder"), path);
    }
  });

  test("a file whose name, or a folder's on its way, starts with a dot is never served; the page's own files are", async () => {
    p.write("fermata/.serve/notes.json", '{ "notes": [] }\n');
    p.write("fermata/.look/S-01.png", "not really a picture");
    p.write("fermata/.hidden.txt", "hidden\n");
    p.write("fermata/screens/.draft.js", "// hidden\n");
    for (const path of ["/.serve/notes.json", "/.serve/", "/.look/S-01.png", "/.hidden.txt", "/screens/.draft.js", "/%2eserve/notes.json", "/screens/..%2f.serve/notes.json", "/runtime/../.look/S-01.png"]) {
      const res = await get(server.address, { path });
      assert.equal(res.status, 404, path);
    }
    for (const path of ["/", "/index.html", "/runtime/fermata.js", "/runtime/fermata.css", "/flows.js", "/screens/S-01.js", "/screens/S-05.js"]) {
      assert.equal((await get(server.address, { path })).status, 200, path);
    }
  });

  test("a link inside the folder to a file outside it isn't followed", async (t) => {
    try {
      symlinkSync(p.path("secret.txt"), p.path("fermata/link.txt"));
    } catch (err) {
      return t.skip(`can't make a symbolic link here: ${err.code}`);
    }
    const res = await get(server.address, { path: "/link.txt" });
    assert.equal(res.status, 404);
    assert.ok(!String(res.body).includes("outside the folder"));
  });

  test("a request under another host name gets 403, and any method but GET and HEAD 405", async () => {
    assert.equal((await get(server.address, { headers: { Host: `example.com:${port}` } })).status, 403);
    const post = await get(server.address, { method: "POST" });
    assert.equal(post.status, 405);
    assert.equal(post.headers.allow, "GET, HEAD");
  });

  test("--show moves the open pages to a screen, and a page opened later starts there", async () => {
    const show = (...args) => scriptAsync("serve.mjs", ["--show", ...args], { cwd: p.root });
    const none = await show(`${server.address}#S-01`);
    assert.equal(none.code, 0, none.err);
    assert.deepEqual(none.lines, [`fermata serve: no page is open yet; opening ${server.address} starts at S-01`]);

    const page = followEvents(`${server.address}__fermata/events`);
    try {
      assert.ok(await until(() => page.events.length === 1), "the page opened later gets the last screen");
      assert.deepEqual(page.events[0], { screen: "S-01" });
      const one = await show(`${server.address}#S-02/failed`, "--n", "3");
      assert.equal(one.code, 0, one.err);
      assert.deepEqual(one.lines, ["fermata serve: showed S-02 (part 3) on 1 open page"]);
      assert.ok(await until(() => page.events.length === 2));
      assert.deepEqual(page.events[1], { screen: "S-02", n: "3" });
    } finally {
      page.close();
    }
  });

  test("--show with a screen the folder doesn't have, or with no screen, ends with exit 2", async () => {
    const missing = await scriptAsync("serve.mjs", ["--show", `${server.address}#S-99`], { cwd: p.root });
    assert.equal(missing.code, 2);
    assert.match(missing.err, /^fermata serve: no screen "S-99" in fermata[\\/]screens\/$/m);
    const bare = await scriptAsync("serve.mjs", ["--show", server.address], { cwd: p.root });
    assert.equal(bare.code, 2);
    assert.match(bare.err, /add the screen to the address, as in http:\/\/127\.0\.0\.1:\d+\/#S-04/);
  });
});

describe("serve.mjs --show without its server", () => {
  test("nothing answering ends with exit 1, and says how to start it again", async () => {
    const port = await freePort();
    const run = script("serve.mjs", ["--show", `http://127.0.0.1:${port}/#S-01`], process.cwd());
    assert.equal(run.code, 1);
    assert.match(run.err, new RegExp(`^fermata serve: nothing answers at http://127\\.0\\.0\\.1:${port}/; start it again`, "m"));
  });

  test("another kind of server answering ends with exit 2", async () => {
    const other = await httpServer((req, res) => { res.writeHead(200, { "content-type": "text/html" }); res.end("<p>hello</p>"); });
    try {
      const run = await scriptAsync("serve.mjs", ["--show", `${other.url}/#S-01`], { cwd: process.cwd() });
      assert.equal(run.code, 2);
      assert.match(run.err, /isn't fermata serve/);
    } finally {
      await other.close();
    }
  });
});

// The server of a folder that starts with index.html alone, as init.mjs leaves it: each test writes
// what it needs there.
describe("serve.mjs Watch", () => {
  let p;
  let server;
  let base;
  const page = (title, ...scripts) => ["<!doctype html>", '<html lang="en">', "<head>", `  <title>${title}</title>`, "</head>", "<body>", ...scripts.map((line) => `  ${line}`), "</body>", "</html>", ""].join("\n");
  const tag = (src) => `<script src="${src}"></script>`;
  const RUNTIME = tag("runtime/fermata.js");
  const FLOWS = 'fermata.flows([{ name: "Start", features: [{ name: "Join", status: "flow", screens: ["S-01"] }] }]);\n';
  const screen = (id, name) => `fermata.screen("${id}", { name: "${name}", html: "", items: {} });\n`;
  const put = (path, text) => p.write(`fermata/${path}`, text);
  const remove = (path) => rmSync(p.path("fermata", path), { recursive: true });
  const hashOf = (path) => sha256(readFileSync(p.path("fermata", path)));
  const follow = async () => {
    const open = followEvents(`${base}__fermata/events`);
    assert.ok(await until(() => open.watches.length === 1), "told as it opens");
    return open;
  };
  // What the page was told last, once it is `want`.
  async function told(open, what, want) {
    const now = () => { const { title, flows, versions, screens, order } = open.watches.at(-1); return { title, flows, versions, screens, order }; };
    await until(() => JSON.stringify(now()) === JSON.stringify(want));
    assert.deepEqual(now(), want, what);
  }

  before(async () => {
    p = project(null, { "fermata/index.html": page("Book &amp; club", RUNTIME, tag("flows.js")), "secret.js": "outside the folder\n" });
    server = await startServe(["fermata", "--port", String(await freePort())], p.root);
    base = server.address;
  });
  after(async () => {
    await server?.stop();
    p?.remove();
  });

  test("an open page is told what the spec's files hold, with no id: as it opens, and each time one is written, changes or goes; never when none did", async () => {
    const open = await follow();
    try {
      // No id: a page back after a break is sent the last --show by its id, which this mustn't be.
      assert.deepEqual(open.raw, [`data: ${JSON.stringify({ watch: open.watches[0] })}`]);
      const want = { title: "Book & club", flows: null, versions: null, screens: {}, order: [] };
      await told(open, "nothing yet", want);

      put("flows.js", FLOWS);
      await told(open, "flows.js written", Object.assign(want, { flows: hashOf("flows.js") }));
      put("screens/S-02.js", screen("S-02", "Books"));
      await told(open, "screens/ made, with a screen", Object.assign(want, { screens: { "S-02": hashOf("screens/S-02.js") }, order: ["S-02"] }));
      put("screens/S-01.js", screen("S-01", "Club"));
      await told(open, "those index.html doesn't load, by their names", Object.assign(want, { screens: { "S-01": hashOf("screens/S-01.js"), "S-02": hashOf("screens/S-02.js") }, order: ["S-01", "S-02"] }));
      put("screens/S-01.js", screen("S-01", "The club"));
      await told(open, "a screen changed", Object.assign(want, { screens: { ...want.screens, "S-01": hashOf("screens/S-01.js") } }));
      put("index.html", page("Book&nbsp;club\n  &#169; &#x2014; 2027", RUNTIME, tag("flows.js"), tag("screens/S-02.js"), `<!-- ${tag("screens/S-09.js")} -->`, tag("screens/S-01.js"), tag("screens/S-08.js")));
      await told(open, "index.html's title and order, of the screens there are", Object.assign(want, { title: "Book\u00a0club © — 2027", order: ["S-02", "S-01"] }));
      put("versions.js", "fermata.versions({ current: { version: 1 }, history: [] });\n");
      await told(open, "versions.js written", Object.assign(want, { versions: hashOf("versions.js") }));
      remove("screens/S-02.js");
      await told(open, "a screen gone", Object.assign(want, { screens: { "S-01": hashOf("screens/S-01.js") }, order: ["S-01"] }));

      // The server's own files, a temporary one, a file that isn't a screen's, and one written as it was.
      const before = open.raw.length;
      for (const path of [".serve/notes.json", "notes.md", "flows.js.tmp", "screens/S-03.js.tmp", "screens/.S-04.js", "screens/a screen.js", "screens/S-05.txt"]) put(path, "x");
      put("flows.js", FLOWS);
      await sleep(2000);
      assert.deepEqual(open.raw.slice(before), []);

      // The same folder made again, as git does when it changes branches: still watched.
      remove("screens");
      await told(open, "screens/ gone", Object.assign(want, { screens: {}, order: [] }));
      put("screens/S-01.js", screen("S-01", "Back"));
      await told(open, "screens/ made again", Object.assign(want, { screens: { "S-01": hashOf("screens/S-01.js") }, order: ["S-01"] }));
      put("screens/S-01.js", screen("S-01", "Back again"));
      await told(open, "and watched", Object.assign(want, { screens: { "S-01": hashOf("screens/S-01.js") } }));
      assert.deepEqual(open.events, []);
    } finally {
      open.close();
    }
  });

  test("while index.html isn't there the pages are told nothing, and keep what they show; once it is back, what changed", async () => {
    put("screens/S-01.js", screen("S-01", "Club"));
    put("screens/S-02.js", screen("S-02", "Books"));
    const open = await follow();
    try {
      renameSync(p.path("fermata/index.html"), p.path("index.away"));
      remove("screens/S-02.js");
      await sleep(2000);
      assert.equal(open.raw.length, 1, open.raw.join("\n"));
      assert.equal((await get(base)).status, 404);
      renameSync(p.path("index.away"), p.path("fermata/index.html"));
      assert.ok(await until(() => open.watches.length === 2));
      assert.deepEqual(open.watches[1].order, ["S-01"]);
    } finally {
      open.close();
    }
  });

  test("with another runtime the pages are told to reload, and one that opens then is told of it", async () => {
    const open = await follow();
    try {
      appendFileSync(p.path("fermata/runtime/fermata.css"), "\n/* another */\n");
      assert.ok(await until(() => open.events.length), "told");
      assert.deepEqual(open.raw.slice(1), ['data: {"reload":true}']);
      const later = await follow();
      later.close();
      assert.notEqual(later.watches[0].runtime, open.watches[0].runtime);
      assert.deepEqual({ ...later.watches[0], runtime: "" }, { ...open.watches[0], runtime: "" });
    } finally {
      open.close();
    }
  });

  test("--show of a screen just written: the open pages are given the screen first", async () => {
    const open = await follow();
    try {
      put("screens/S-07.js", screen("S-07", "New"));
      assert.equal((await get(`${base}__fermata/show?screen=S-07&n=2`)).status, 200);
      assert.ok(await until(() => open.events.length === 1));
      assert.equal(open.raw.length, 3, open.raw.join("\n"));
      assert.ok(open.watches[1].order.includes("S-07"));
      assert.match(open.raw[2], /^id: \d+\ndata: \{"screen":"S-07","n":"2"\}$/);
      // It has the id of the last --show, so a page that comes back with it isn't sent there again.
      const back = followEvents(`${base}__fermata/events`);
      assert.ok(await until(() => back.watches.length === 1));
      back.close();
      assert.deepEqual(back.raw.map((text) => text.replace(/^id: \d+\n/, "").slice(0, 14)), ['data: {"screen', 'data: {"watch"'], "the last --show, then the files");
    } finally {
      open.close();
    }
  });

  test("a page gets a file by what it holds, in a block, so a const at its top can come again, and a comment may end it; those before it too, and nothing else", async () => {
    const file = "screens/S-03.js";
    const write = (limit) => { put(file, `const LIMIT = ${limit};\nclass Row {}\nfermata.screen("S-03", { name: \`Up to ${"$"}{LIMIT}\` }); // no line after this`); return hashOf(file); };
    const gets = (name, hash) => get(`${base}__fermata/watch?${new URLSearchParams({ file: name, hash })}`);
    const first = write(12);
    await get(base); // a look at the files
    const res = await gets(file, first);
    assert.equal(res.status, 200);
    assert.equal(res.headers["content-type"], "text/javascript; charset=utf-8");
    assert.equal(res.headers["cache-control"], "no-store");
    assert.equal(String(res.body), `{\n${p.read(`fermata/${file}`)}\n;\n}\n`);

    const second = write(15);
    await get(base);
    const names = [];
    const context = createContext({ fermata: { screen: (id, def) => names.push(def.name) } });
    runInContext(p.read(`fermata/${file}`), context); // as the page's own tag loads it
    for (const hash of [first, second, second]) runInContext(String((await gets(file, hash)).body), context);
    assert.deepEqual(names, ["Up to 15", "Up to 12", "Up to 15", "Up to 15"]);
    write(18);
    await get(base);
    assert.equal((await gets(file, first)).status, 200, "two before");
    assert.equal((await gets(file, second)).status, 200);

    const secret = hashOf("../secret.js");
    try { symlinkSync(p.path("secret.js"), p.path("fermata/screens/LINK.js")); } catch { /* no symbolic links here: the rest stands */ }
    put("screens/.draft.js", "// hidden\n");
    put("flows.js", FLOWS);
    const { watch } = watchOf((await get(base)).body);
    assert.ok(!("LINK" in watch.screens) && !(".draft" in watch.screens), JSON.stringify(watch));
    for (const [name, hash] of [
      [file, "0".repeat(64)], [file, ""], [file, second.toUpperCase()], ["", second], ["flows", hashOf("flows.js")], ["/flows.js", hashOf("flows.js")],
      ["index.html", hashOf("index.html")], ["runtime/fermata.js", hashOf("runtime/fermata.js")], ["screens/.draft.js", hashOf("screens/.draft.js")],
      ["../secret.js", secret], ["screens/../../secret.js", secret], ["screens/LINK.js", secret], [p.path("secret.js"), secret],
    ]) {
      const none = await gets(name, hash);
      assert.equal(none.status, 404, `${name} ${hash}`);
      assert.ok(!String(none.body).includes("outside the folder"));
    }
    assert.equal((await get(`${base}__fermata/watch`)).status, 404);
    for (const query of ["steps=", "steps=2", "steps=1&file=", "steps=1&hash="]) assert.equal((await get(`${base}__fermata/watch?${query}`)).status, 404, query);
  });

  // ----- the steps kept for Replay: each test has a server of its own, which counts from its first -----

  async function withSteps(fn, files = {}) {
    const own = project(null, { "fermata/index.html": page("Club", RUNTIME, tag("flows.js")), ...files });
    let serving = null;
    try {
      const port = String(await freePort());
      serving = await startServe(["fermata", "--port", port], own.root);
      const at = serving.address;
      const steps = async () => {
        const res = await get(`${at}__fermata/watch?steps=1`);
        assert.deepEqual([res.status, res.headers["content-type"], res.headers["cache-control"]], [200, "application/json; charset=utf-8", "no-store"]);
        const body = JSON.parse(String(res.body));
        assert.deepEqual(Object.keys(body), ["steps"]);
        return body.steps;
      };
      await fn({
        own, at, steps,
        put: (path, text) => own.write(`fermata/${path}`, text),
        // The steps, once there are this many: nothing here makes the server look at the files.
        reach: async (count) => { await until(async () => (await steps()).length === count); assert.equal((await steps()).length, count); return steps(); },
        status: async (name, text) => (await get(`${at}__fermata/watch?${new URLSearchParams({ file: name, hash: sha256(text) })}`)).status,
        // Another server at the same address, once this one is gone and `meanwhile` is done.
        restart: async (meanwhile = () => {}) => {
          await serving.stop();
          meanwhile();
          serving = await startServe(["fermata", "--port", port], own.root);
          assert.equal(serving.address, at);
        },
      });
    } finally {
      await serving?.stop();
      own.remove();
    }
  }
  // What .serve/replay/ has: its steps, and the files it has for them, each by its hash.
  const savedSteps = (own) => JSON.parse(own.read("fermata/.serve/replay/steps.json")).steps;
  const savedFiles = (own) => readdirSync(own.path("fermata/.serve/replay/blobs")).sort();

  test("the steps the spec goes through are kept with no page open, the oldest first, and their files; none for a file written as it was; another runtime/ is no step, and lets none go", async () => {
    await withSteps(async ({ own, at, steps, put, reach, status }) => {
      const [club, longer] = [screen("S-01", "Club"), screen("S-01", "The club")];
      const said = (all) => all.map(({ title, flows, versions, screens, order }) => [title, flows, versions, screens, order]);
      await reach(1);
      put("flows.js", FLOWS);
      await reach(2);
      put("screens/S-01.js", club);
      await reach(3);
      put("screens/S-01.js", longer);
      await reach(4);
      put("screens/S-01.js", longer);
      put("flows.js", FLOWS);
      await sleep(2000);
      await reach(4);
      put("screens/S-01.js", club); // as it was once: a step all the same
      const want = [["Club", null, null, {}, []], ...[null, club, longer, club].map((text) => ["Club", sha256(FLOWS), null, text ? { "S-01": sha256(text) } : {}, text ? ["S-01"] : []])];
      assert.deepEqual(said(await reach(5)), want);
      const info = JSON.parse(String((await get(`${at}__fermata/info`)).body));
      assert.equal(info.pages, 0);
      const { url, key, ...now } = watchOf((await get(at)).body).watch;
      assert.deepEqual((await steps()).at(-1), now, "the last is what a page is told");
      for (const [name, text] of [["flows.js", FLOWS], ["screens/S-01.js", club], ["screens/S-01.js", longer]]) assert.equal(await status(name, text), 200);

      // Written by another name of the file, which the system needn't tell of: found by looking.
      const more = FLOWS.replace("Join", "Join in");
      const first = await steps();
      linkSync(own.path("fermata/flows.js"), own.path("flows-too.js"));
      writeFileSync(own.path("flows-too.js"), more);
      assert.equal((await reach(6)).at(-1).flows, sha256(more));

      // As init.mjs brings runtime/ up to date: the last step has it from then on, and the pages reload.
      const open = followEvents(`${at}__fermata/events`);
      try {
        assert.ok(await until(() => open.watches.length === 1));
        appendFileSync(own.path("fermata/runtime/fermata.css"), "\n/* another */\n");
        assert.ok(await until(() => open.events.length), "told");
        assert.deepEqual(open.raw.slice(1), ['data: {"reload":true}']);
      } finally {
        open.close();
      }
      const all = await reach(6);
      assert.deepEqual(all.slice(0, 5), first);
      assert.notEqual(all[5].runtime, now.runtime);
      assert.deepEqual(said(all.slice(5)), [["Club", sha256(more), null, { "S-01": sha256(club) }, ["S-01"]]]);
      for (const [name, text] of [["flows.js", FLOWS], ["flows.js", more], ["screens/S-01.js", club], ["screens/S-01.js", longer]]) assert.equal(await status(name, text), 200);
      assert.deepEqual(savedSteps(own), all);
    });
  });

  test("the steps are in .serve/replay/ for the next server: as they were, with one more when something changed meanwhile, in the spec and not in runtime/ alone", async () => {
    await withSteps(async ({ own, steps, put, reach, status, restart }) => {
      const [club, longer, last] = ["Club", "The club", "Our club"].map((name) => screen("S-01", name));
      put("flows.js", FLOWS);
      await reach(2);
      put("screens/S-01.js", club);
      await reach(3);
      put("screens/S-01.js", longer);
      const before = await reach(4);
      assert.deepEqual([savedSteps(own), savedFiles(own)], [before, [FLOWS, club, longer].map(sha256).sort()]);
      assert.equal(own.read("fermata/.serve/.gitignore"), "*\n", "out of the user's repository");

      await restart();
      assert.deepEqual(await steps(), before);
      for (const [name, text] of [["flows.js", FLOWS], ["screens/S-01.js", club], ["screens/S-01.js", longer]]) assert.equal(await status(name, text), 200);
      assert.equal(await status("screens/S-01.js", FLOWS), 404, "a file's own text alone, by its own name");

      await restart(() => put("screens/S-01.js", last));
      const more = await steps();
      assert.deepEqual([more.length, more.slice(0, 4), more[4].screens], [5, before, { "S-01": sha256(last) }]);
      await restart(() => appendFileSync(own.path("fermata/runtime/fermata.css"), "\n/* another */\n"));
      const updated = await steps();
      assert.deepEqual([updated.length, updated.slice(0, 4), { ...updated[4], runtime: "" }], [5, before, { ...more[4], runtime: "" }]);
      assert.notEqual(updated[4].runtime, more[4].runtime);
      await restart(() => { appendFileSync(own.path("fermata/runtime/fermata.css"), "\n/* and another */\n"); put("screens/S-02.js", screen("S-02", "Books")); });
      const both = await steps();
      assert.deepEqual([both.length, both.slice(0, 5), both[5].order], [6, updated, ["S-01", "S-02"]]);
      assert.deepEqual(savedSteps(own), both);
    });
  });

  test("what can't be read in .serve/replay/ is passed over: a step with a file that is gone or was changed, one that isn't whole, and a list that is none; a file no step has is taken out", async () => {
    await withSteps(async ({ own, steps, put, reach, status, restart }) => {
      const [club, longer, last] = ["Club", "The club", "Our club"].map((name) => screen("S-01", name));
      const saved = (text) => own.path(`fermata/.serve/replay/blobs/${sha256(text)}`);
      put("flows.js", FLOWS);
      await reach(2);
      for (const [i, text] of [club, longer, last].entries()) { put("screens/S-01.js", text); await reach(3 + i); }
      const before = await steps();
      await restart(() => { rmSync(saved(club)); writeFileSync(saved(longer), "// something else\n"); });
      assert.deepEqual(await steps(), [before[0], before[1], before[4]]);
      assert.deepEqual([await status("screens/S-01.js", club), await status("screens/S-01.js", last)], [404, 200]);
      // Written again as it was: whole there once more.
      put("screens/S-01.js", longer);
      await reach(4);
      assert.equal(readFileSync(saved(longer), "utf8"), longer);

      const list = "fermata/.serve/replay/steps.json";
      const good = await steps();
      await restart(() => {
        writeFileSync(saved("no step's"), "no step's");
        own.write(list, JSON.stringify({ steps: [
          null, 7, { ...good[0], runtime: 1 }, { ...good[0], flows: "../flows.js" }, { ...good[0], flows: undefined }, { ...good[0], screens: [] },
          { ...good[2], screens: { "../S-01": sha256(last) }, order: [] }, { ...good[2], screens: { "S-01": "abc" } }, { ...good[2], order: ["S-02"] }, { ...good[2], order: null }, ...good,
        ] }));
      });
      assert.deepEqual(await steps(), good);
      put("screens/S-02.js", screen("S-02", "Books"));
      await reach(5);
      assert.deepEqual(savedFiles(own), [FLOWS, last, longer, screen("S-02", "Books")].map(sha256).sort());

      for (const text of ["{ not json", "[]", '{ "steps": {} }']) {
        await restart(() => own.write(list, text));
        assert.deepEqual((await steps()).map((step) => step.order), [[], ["S-01"], ["S-01", "S-02"]], text);
      }
    });
  });

  test("a spec with screens and no steps kept has some at once: flows.js alone, then a screen more at a time in the order flows.js has them, and the last as it is now", async () => {
    const listed = `// The features.\nconst all = ["S-03", "S-01", "S-09"];\nfermata.flows([{ name: "Start", features: [{ name: "Join", status: "flow", screens: all }, { name: "More", status: "flow", screens: ["S-01"] }] }]);\n`;
    const versions = "fermata.versions({ current: { version: 1 }, history: [] });\n";
    const files = Object.fromEntries(["S-01", "S-02", "S-03"].map((id) => [id, screen(id, id)]));
    const inSpec = Object.fromEntries(Object.entries(files).map(([id, text]) => [`fermata/screens/${id}.js`, text]));
    const hashes = (...ids) => Object.fromEntries(ids.map((id) => [id, sha256(files[id])]));
    await withSteps(async ({ own, at, steps, status, restart }) => {
      const all = await steps();
      const { url, key, ...now } = watchOf((await get(at)).body).watch;
      assert.deepEqual(all.map(({ flows, versions: kept, screens, order }) => [flows, kept, screens, order]), [
        [sha256(listed), null, {}, []],
        [sha256(listed), null, hashes("S-03"), ["S-03"]],
        [sha256(listed), null, hashes("S-03", "S-01"), ["S-03", "S-01"]],
        [sha256(listed), sha256(versions), hashes("S-01", "S-02", "S-03"), ["S-01", "S-02", "S-03"]],
      ]);
      assert.equal(JSON.stringify(all.at(-1)), JSON.stringify(now));
      assert.ok(all.every(({ title, runtime }) => title === "Club" && runtime === now.runtime));
      for (const [name, text] of [["flows.js", listed], ["versions.js", versions], ...Object.entries(files).map(([id, text]) => [`screens/${id}.js`, text])]) assert.equal(await status(name, text), 200, name);
      await restart();
      assert.deepEqual(await steps(), all, "the same, and no more");
      assert.deepEqual(savedSteps(own), all);
    }, { "fermata/flows.js": listed, "fermata/versions.js": versions, ...inSpec });
    // With a flows.js that can't run, or none, as index.html loads them, then by name.
    for (const flows of ["fermata.flows([{ name: ", 'fermata.flows([{ features: "S-03" }, null, { features: [{ screens: 3 }] }]);\n', null]) {
      await withSteps(async ({ steps }) => {
        assert.deepEqual((await steps()).map(({ order }) => order), [[], ["S-02"], ["S-02", "S-01"], ["S-02", "S-01", "S-03"]], String(flows));
      }, { "fermata/index.html": page("Club", RUNTIME, tag("screens/S-02.js")), ...(flows === null ? {} : { "fermata/flows.js": flows }), ...inSpec });
    }
  });

  test("a unit with no screen has no step of its own there: it comes with the first screen, listed after it, or after a screen alone; such units alone have a step each", async () => {
    const unit = (id) => `const device = "none";\nfermata.screen("${id}", { name: "${id}", device, items: {} });\n`;
    const listed = (...ids) => `fermata.flows([{ name: "Start", features: [{ name: "Join", status: "flow", screens: ${JSON.stringify(ids)} }] }]);\n`;
    const first = async (files, ...ids) => {
      let orders;
      await withSteps(async ({ at, steps }) => {
        const all = await steps();
        const { url, key, ...now } = watchOf((await get(at)).body).watch;
        assert.equal(JSON.stringify(all.at(-1)), JSON.stringify(now), "the last is the spec as it is now");
        for (const { screens, order } of all) assert.deepEqual(screens, Object.fromEntries(Object.keys(screens).map((id) => [id, sha256(files[id])])), order.join());
        for (const { screens, order } of all) assert.deepEqual(Object.keys(screens).sort(), [...order].sort());
        orders = all.map(({ order }) => order.join());
      }, {
        "fermata/index.html": page("Club", RUNTIME, tag("flows.js"), ...ids.map((id) => tag(`screens/${id}.js`))),
        "fermata/flows.js": listed(...ids),
        ...Object.fromEntries(Object.entries(files).map(([id, text]) => [`fermata/screens/${id}.js`, text])),
      });
      return orders;
    };
    const [rule, job] = ["RULE-01", "JOB-01"].map(unit);
    const [one, two, three] = ["S-01", "S-02", "S-03"].map((id) => screen(id, id));
    assert.deepEqual(await first({ "RULE-01": rule, "S-01": one, "JOB-01": job, "S-02": two, "S-03": three }, "RULE-01", "S-01", "JOB-01", "S-02", "S-03"),
      ["", "S-01,RULE-01,JOB-01", "S-01,S-02,RULE-01,JOB-01", "RULE-01,S-01,JOB-01,S-02,S-03"]);
    assert.deepEqual(await first({ "RULE-01": rule, "S-01": one }, "RULE-01", "S-01"), ["", "S-01", "RULE-01,S-01"]);
    assert.deepEqual(await first({ "S-01": one }, "S-01"), ["", "S-01"]);
    assert.deepEqual(await first({ "RULE-01": rule, "JOB-01": job }, "RULE-01", "JOB-01"), ["", "RULE-01", "RULE-01,JOB-01"]);
    // One that can't run isn't known to be such a unit.
    assert.deepEqual(await first({ "RULE-01": `${rule}oops(`, "S-01": one }, "RULE-01", "S-01"), ["", "RULE-01", "RULE-01,S-01"]);
  });

  test("a file there that can't be read for a moment counts as it was", { skip: process.platform === "win32" || process.getuid?.() === 0 }, async () => {
    await withSteps(async ({ own, put, reach, status }) => {
      put("flows.js", FLOWS);
      await reach(2);
      chmodSync(own.path("fermata/flows.js"), 0);
      put("screens/S-01.js", screen("S-01", "Club"));
      const [, , last] = await reach(3);
      assert.deepEqual([last.flows, last.order], [sha256(FLOWS), ["S-01"]]);
      assert.equal(await status("flows.js", FLOWS), 200);
    });
  });

  test("past 200 steps the oldest go, and while their files hold over 16 MB; with them the files no step left has, and never the last two", async () => {
    await withSteps(async ({ at, steps, put, status }) => {
      put("flows.js", FLOWS);
      await get(at); // a look at the files
      const nth = (i) => screen("S-01", `Club ${i}`);
      for (let i = 1; i <= 203; i++) {
        put("screens/S-01.js", nth(i));
        await get(at);
      }
      // 205 in all: gone are the one it started at, the one with flows.js, and three of the screen.
      const kept = await steps();
      assert.equal(kept.length, 200);
      assert.deepEqual([kept[0].screens["S-01"], kept.at(-1).screens["S-01"]], [nth(4), nth(203)].map(sha256));
      assert.deepEqual(await Promise.all([1, 3, 4, 203].map((i) => status("screens/S-01.js", nth(i)))), [404, 404, 200, 200]);
      assert.equal(await status("flows.js", FLOWS), 200, "the steps left have it too");

      const big = (mb, text) => `${screen("S-01", text)}/*${text.repeat((mb * 1024 * 1024) / text.length)}*/`;
      const held = [[7, "a"], [7, "b"], [7, "c"], [17, "d"]].map(([mb, text]) => big(mb, text));
      for (const [text, want] of [[held[0]], [held[1]], [held[2], held.slice(1, 3)], [held[3], held.slice(2)]]) {
        put("screens/S-01.js", text);
        await get(at);
        if (want) assert.deepEqual((await steps()).map((step) => step.screens["S-01"]), want.map(sha256));
      }
      assert.deepEqual(await Promise.all(held.map((text) => status("screens/S-01.js", text))), [404, 404, 200, 200]);
    });
  });

  test("a versions.js of some MB kept again and again takes none of the steps: those before the last let theirs go, the oldest first, once the files hold over 16 MB", async () => {
    await withSteps(async ({ own, at, steps, put, status, restart }) => {
      const nth = (i) => screen("S-01", `Club ${i}`);
      const kept = (i) => `fermata.versions({ current: { version: ${i} }, history: [] });/*${String(i).repeat(6 * 1024 * 1024)}*/\n`;
      const write = async (path, text) => { put(path, text); await get(at); }; // and a look at the files
      await write("flows.js", FLOWS);
      // Each version as version.mjs keeps one: versions.js alone, and then the screen goes on.
      for (let i = 1; i <= 4; i++) {
        await write("screens/S-01.js", nth(i));
        await write("versions.js", kept(i));
        if (i === 2) assert.deepEqual((await steps()).map(({ versions }) => versions), [null, null, null, sha256(kept(1)), sha256(kept(1)), sha256(kept(2))], "12 MB: all there");
      }
      const all = await steps();
      assert.deepEqual(all.map(({ flows, screens }) => [flows, screens["S-01"] ?? null]), [
        [null, null], [sha256(FLOWS), null], ...[1, 1, 2, 2, 3, 3, 4, 4].map((i) => [sha256(FLOWS), sha256(nth(i))]),
      ], "every step, with its screen");
      assert.deepEqual(all.map(({ versions }) => versions), [...Array(7).fill(null), sha256(kept(3)), sha256(kept(3)), sha256(kept(4))]);
      assert.deepEqual(await Promise.all([1, 2, 3, 4].map((i) => status("versions.js", kept(i)))), [404, 404, 200, 200]);
      assert.deepEqual(await Promise.all([1, 2, 3, 4].map((i) => status("screens/S-01.js", nth(i)))), [200, 200, 200, 200]);
      assert.deepEqual([savedSteps(own), savedFiles(own)], [all, [FLOWS, ...[1, 2, 3, 4].map(nth), kept(3), kept(4)].map(sha256).sort()]);
      await restart();
      assert.deepEqual(await steps(), all);

      // One that holds more than that by itself: the last has it all the same, and only the last.
      const big = `${kept(5)}/*${"b".repeat(17 * 1024 * 1024)}*/`;
      await write("versions.js", big);
      const last = (await steps()).at(-1);
      assert.deepEqual([last.versions, last.screens["S-01"], await status("versions.js", big)], [sha256(big), sha256(nth(4)), 200]);
      assert.equal(await status("versions.js", kept(4)), 404);
    });
  });

  test("index.html goes out loading the files it doesn't load yet: flows.js after the runtime, then versions.js, then the screens; the file stays as it is", async () => {
    for (const name of readdirSync(p.path("fermata/screens"))) remove(`screens/${name}`);
    put("flows.js", FLOWS);
    put("versions.js", "fermata.versions({ current: { version: 1 }, history: [] });\n");
    for (const id of ["S-02", "S-01", "S-10"]) put(`screens/${id}.js`, screen(id, id));
    const all = ["versions.js", "screens/S-01.js", "screens/S-02.js", "screens/S-10.js"].map(tag);
    for (const [what, scripts, served] of [
      ["as init.mjs makes it", [RUNTIME, tag("flows.js")], [RUNTIME, tag("flows.js"), ...all]],
      ["with the runtime alone", [RUNTIME], [RUNTIME, tag("flows.js"), ...all]],
      ["some of the screens, however their tags are written", [RUNTIME, "<script src=flows.js></script>", "<script defer src='./screens/S-02.js'></script>", `<!-- ${tag("screens/S-01.js")} -->`, tag("more.js")],
        [RUNTIME, "<script src=flows.js></script>", tag("versions.js"), "<script defer src='./screens/S-02.js'></script>", tag("screens/S-01.js"), tag("screens/S-10.js"), `<!-- ${tag("screens/S-01.js")} -->`, tag("more.js")]],
      ["all of them", [RUNTIME, tag("flows.js"), ...all], [RUNTIME, tag("flows.js"), ...all]],
      ["without the runtime", [tag("other.js")], [tag("other.js")]],
    ]) {
      for (const [eol, text] of [["\n", page("Club", ...scripts)], ["\r\n", page("Club", ...scripts).replace(/\n/g, "\r\n")]]) {
        put("index.html", text);
        const { html } = watchOf((await get(base)).body);
        assert.equal(html.replace(/\n {2}<meta name="fermata-events"[^>]*>/, ""), page("Club", ...served).replace(/\n/g, eol), `${what}, ${JSON.stringify(eol)}`);
        assert.equal(p.read("fermata/index.html"), text);
      }
    }
  });
});

describe("serve.mjs --background", () => {
  test("starts the server apart and returns; the same command again uses it as it is", async () => {
    const p = project("spec");
    const port = await freePort();
    try {
      const first = await scriptAsync("serve.mjs", ["fermata", "--background", "--port", String(port)], { cwd: p.root });
      assert.equal(first.code, 0, first.err);
      assert.equal(first.lines[0], `fermata serve: http://127.0.0.1:${port}/ serves fermata/`);
      assert.match(first.lines[1], /^fermata serve: runs on its own; stops 30 minutes after the last page closes, or with node .*serve\.mjs --stop fermata$/);
      assert.equal((await get(`http://127.0.0.1:${port}/`)).status, 200);
      assert.equal(p.read("fermata/.serve/.gitignore"), "*\n");
      assert.ok(existsSync(p.path("fermata/.serve/serve.log")));

      const again = await scriptAsync("serve.mjs", ["fermata", "--background", "--port", String(port)], { cwd: p.root });
      assert.equal(again.code, 0, again.err);
      assert.deepEqual(again.lines, [`fermata serve: http://127.0.0.1:${port}/ serves fermata/ (already running)`]);
    } finally {
      await stopOurs(port, p.path("fermata"));
      p.remove();
    }
  });

  test("says it can Watch, and how many pages are open; one of an earlier version, which can't, is stopped and another takes its place", async () => {
    const p = project("spec");
    const asked = [];
    // Stands in for a server an earlier version started: what it says of itself has no `watch`.
    const older = await httpServer((req, res) => {
      asked.push(`${req.method} ${req.url}`);
      res.writeHead(200, { "content-type": "application/json" });
      if (req.method === "POST") res.end(JSON.stringify({ stopping: true, app: null }), () => older.close());
      else res.end(JSON.stringify({ dir: realpathSync(p.path("fermata")), app: null, address: `${older.url}/`, background: true }));
    });
    const args = ["fermata", "--background", "--port", String(older.port)];
    const info = async () => JSON.parse(String((await get(`${older.url}/__fermata/info`)).body));
    try {
      p.write(`fermata/.serve/servers/${older.port}.json`, JSON.stringify({ port: older.port, pid: 1 }));
      const run = await scriptAsync("serve.mjs", args, { cwd: p.root });
      assert.equal(run.code, 0, run.err);
      assert.equal(run.lines[0], `fermata serve: ${older.url}/ serves fermata/`);
      assert.deepEqual(asked, ["GET /__fermata/info", "POST /__fermata/stop"]);
      const { watch, pages, pid } = await info();
      assert.deepEqual([watch, pages], [1, 0]);

      const page = followEvents(`${older.url}/__fermata/events`);
      assert.ok(await until(async () => (await info()).pages === 1));
      const again = await scriptAsync("serve.mjs", args, { cwd: p.root });
      assert.deepEqual(again.lines, [`fermata serve: ${older.url}/ serves fermata/ (already running)`]);
      assert.equal((await info()).pid, pid);
      assert.ok(!page.ended);
      page.close();
      assert.ok(await until(async () => (await info()).pages === 0));
    } finally {
      await older.close();
      await stopOurs(older.port, p.path("fermata"));
      p.remove();
    }
  });

  test("one of another version of serve.mjs is stopped, and this one takes its place at the same port, beside the app it was beside; the same command again uses that", async () => {
    const p = project("spec");
    const app = await httpServer((req, res) => res.end("hello"));
    const serve = (...args) => scriptAsync("serve.mjs", ["fermata", "--background", ...args], { cwd: p.root });
    try {
      // Stands in for such a server: with no `code`, as 0.9.0 says of itself, and with another's.
      for (const [code, beside] of [[undefined, null], ["0123456789abcdef", null], [undefined, app.url]]) {
        const asked = [];
        const older = await httpServer((req, res) => {
          asked.push(`${req.method} ${req.url}`);
          res.writeHead(200, { "content-type": "application/json" });
          if (req.method === "POST") res.end(JSON.stringify({ stopping: true, app: null }), () => older.close());
          else res.end(JSON.stringify({ dir: realpathSync(p.path("fermata")), app: beside, address: `${older.url}/`, background: true, watch: 1, code, pages: 0 }));
        });
        const info = async () => JSON.parse(String((await get(`${older.url}/__fermata/info`)).body));
        try {
          p.write(`fermata/.serve/servers/${older.port}.json`, JSON.stringify({ port: older.port, pid: 1 }));
          const says = `fermata serve: ${older.url}/ serves fermata/${beside ? ` beside the app at ${beside}` : ""}`;
          const run = await serve();
          assert.equal(run.code, 0, run.err);
          assert.deepEqual([run.lines[0], run.err], [says, ""]);
          assert.deepEqual(asked, ["GET /__fermata/info", "POST /__fermata/stop"]);
          const now = await info();
          assert.deepEqual([now.watch, now.code, now.app], [1, CODE, beside]);
          assert.deepEqual((await serve()).lines, [`${says} (already running)`]);
          assert.equal((await info()).pid, now.pid);
        } finally {
          await older.close();
          await stopOurs(older.port, p.path("fermata"));
        }
      }
    } finally {
      await app.close();
      p.remove();
    }
  });

  test("the skill updated while its server runs, with the app --run started and a page open: the page comes back to the same address, and the app, stopped with its server, is said to be out of reach", async () => {
    const p = project("spec");
    const [port, appPort] = [await freePort(), await freePort()];
    const app = `http://127.0.0.1:${appPort}`;
    p.write("dev-server.cjs", [
      'require("http").createServer((req, res) => res.end("hello")).listen(Number(process.argv[2]), "127.0.0.1");',
      "setTimeout(() => process.exit(), 120000);",
      "",
    ].join("\n"));
    // The skill as it was: another serve.mjs, if only by a line.
    copyTree(SKILL, p.path("before"));
    appendFileSync(p.path("before/scripts/serve.mjs"), "// as it was\n");
    const at = `http://127.0.0.1:${port}/`;
    const info = async () => JSON.parse(String((await get(`http://127.0.0.1:${port}/__fermata/info`)).body));
    const opened = [];
    try {
      const old = spawnSync(process.execPath, [p.path("before/scripts/serve.mjs"), "fermata", "--background", "--port", String(port), "--app", app, "--run", `"${process.execPath}" dev-server.cjs ${appPort}`], { cwd: p.root, encoding: "utf8", env: scriptEnv(), timeout: 100000 });
      assert.equal(old.status, 0, old.stdout + old.stderr);
      const was = await info();
      assert.notEqual(was.code, CODE);
      const { key } = watchOf((await get(`http://127.0.0.1:${port}/`)).body).watch;
      opened.push(followEvents(`http://127.0.0.1:${port}/__fermata/events?key=${key}`));
      assert.ok(await until(() => opened[0].watches.length === 1));

      const run = await scriptAsync("serve.mjs", ["fermata", "--background"], { cwd: p.root });
      assert.equal(run.code, 0, run.err);
      assert.equal(run.lines[0], `fermata serve: ${at} serves fermata/ beside the app at ${app}`);
      assert.match(run.err, /^fermata serve: can't reach http:\/\/127\.0\.0\.1:\d+ yet; App stays blank until the app runs$/m);
      assert.ok(await until(() => opened[0].ended));
      const now = await info();
      assert.deepEqual([now.code, now.app, running(was.pid)], [CODE, app, false]);
      opened.push(followEvents(`http://127.0.0.1:${port}/__fermata/events?key=${key}`));
      assert.ok(await until(() => opened[1].watches.length === 1), "its page still, not sent elsewhere");
      assert.deepEqual(opened[1].events, []);
    } finally {
      for (const page of opened) page.close();
      await stopOurs(port, p.path("fermata"));
      p.remove();
    }
  });

  test("a page open at the server it replaces is told the address to go to now; another spec's page is left as it is", async () => {
    const p = project("spec");
    const port = await freePort();
    const app = await httpServer((req, res) => res.end("hello"));
    const at = `http://127.0.0.1:${port}`;
    const follow = (key) => followEvents(`${at}/__fermata/events?key=${key}`);
    const keyNow = async () => watchOf((await get(`${at}/`)).body).watch.key;
    const pages = async () => JSON.parse(String((await get(`${at}/__fermata/info`)).body)).pages;
    const opened = [];
    try {
      const first = await scriptAsync("serve.mjs", ["fermata", "--background", "--port", String(port)], { cwd: p.root });
      assert.equal(first.code, 0, first.err);
      const key = await keyNow();
      const page = follow(key);
      opened.push(page);
      assert.ok(await until(() => page.watches.length === 1), "its own page");
      assert.equal(await pages(), 1);

      // Beside an app at localhost the address has that name. With no --port, it stays at the page's port.
      const beside = `http://localhost:${app.port}`;
      const second = await scriptAsync("serve.mjs", ["fermata", "--background", "--app", beside], { cwd: p.root });
      assert.equal(second.code, 0, second.err);
      assert.equal(second.lines[0], `fermata serve: http://localhost:${port}/ serves fermata/ beside the app at ${beside}`);
      assert.ok(await until(() => page.ended));
      const back = follow(key);
      opened.push(back);
      assert.ok(await until(() => back.ended));
      assert.deepEqual([back.events, back.watches], [[{ move: `http://localhost:${port}/` }], []]);
      assert.equal(await pages(), 0, "not one of its pages until it goes there");
      const moved = follow(await keyNow());
      opened.push(moved);
      assert.ok(await until(() => moved.watches.length === 1));
      assert.equal(await pages(), 1);

      const other = follow(key.replace(/^./, (c) => (c === "0" ? "1" : "0")));
      opened.push(other);
      assert.ok(await until(() => other.ended));
      assert.deepEqual([other.status, other.raw], [204, []]);
      assert.equal(await pages(), 1);
    } finally {
      for (const page of opened) page.close();
      await stopOurs(port, p.path("fermata"));
      await app.close();
      p.remove();
    }
  });

  test("with no --app, one beside an app that answers is used as it is, and neither stops; else one beside none; else another takes its place", async () => {
    const p = project("spec");
    const appPort = await freePort();
    const app = `http://127.0.0.1:${appPort}`;
    // Stands in for the project's dev server; it ends when asked to, or by itself after two minutes.
    p.write("dev-server.cjs", [
      'const server = require("http").createServer((req, res) => res.end("hello", () => { if (req.url === "/quit") process.exit(); }));',
      'server.listen(Number(process.argv[2]), "127.0.0.1");',
      "setTimeout(() => process.exit(), 120000);",
      "",
    ].join("\n"));
    const [first, second] = [await freePort(), await freePort()].map(String).sort(); // the order they are looked at in
    const serve = (...args) => scriptAsync("serve.mjs", ["fermata", "--background", ...args], { cwd: p.root });
    const info = async (port) => JSON.parse(String((await get(`http://127.0.0.1:${port}/__fermata/info`)).body));
    let terminal = null;
    try {
      terminal = await startServe(["fermata", "--port", first], p.root);
      const beside = await serve("--port", second, "--app", app, "--run", `"${process.execPath}" dev-server.cjs ${appPort}`);
      assert.equal(beside.code, 0, beside.out + beside.err);
      const { pid } = await info(second);

      const again = await serve();
      assert.equal(again.code, 0, again.err);
      assert.deepEqual(again.lines, [`fermata serve: http://127.0.0.1:${second}/ serves fermata/ beside the app at ${app} (already running)`]);
      assert.equal((await info(second)).pid, pid);
      assert.ok(await answers(app), "the app --run started still answers");

      await get(`${app}/quit`).catch(() => {});
      assert.ok(await until(async () => !(await answers(app))));
      assert.deepEqual((await serve()).lines, [`fermata serve: http://127.0.0.1:${first}/ serves fermata/ (already running)`]);

      await terminal.stop();
      const last = await serve("--port", second);
      assert.equal(last.code, 0, last.err);
      assert.equal(last.lines[0], `fermata serve: http://127.0.0.1:${second}/ serves fermata/`);
      assert.deepEqual([(await info(second)).app, running(pid)], [null, false]);
    } finally {
      await terminal?.stop();
      await stopOurs(second, p.path("fermata"));
      p.remove();
    }
  });

  test("once --stop returns, nothing holds the folder, with a page open until then", async () => {
    const p = project("spec");
    const port = await freePort();
    try {
      const started = await scriptAsync("serve.mjs", ["fermata", "--background", "--port", String(port)], { cwd: p.root });
      assert.equal(started.code, 0, started.err);
      const page = followEvents(`http://127.0.0.1:${port}/__fermata/events`);
      assert.ok(await until(() => page.watches.length === 1));
      assert.equal((await scriptAsync("serve.mjs", ["--stop", "fermata"], { cwd: p.root })).code, 0);
      assert.ok(page.ended);
      rmSync(p.path("fermata"), { recursive: true }); // with no second try
      assert.ok(!existsSync(p.path("fermata")));
    } finally {
      await stopOurs(port, p.path("fermata"));
      p.remove();
    }
  });

  // The server notes its port in .serve/servers/, so --stop finds it at any port.
  test("the --stop command --background prints stops that server, whatever its --port", async () => {
    const p = project("spec");
    const port = await freePort();
    try {
      const started = await scriptAsync("serve.mjs", ["fermata", "--background", "--port", String(port)], { cwd: p.root });
      assert.equal(started.code, 0, started.err);
      assert.match(started.lines[1], /, or with node .*serve\.mjs --stop fermata$/);
      const note = JSON.parse(p.read(`fermata/.serve/servers/${port}.json`));
      assert.equal(note.port, port);
      assert.ok(Number.isInteger(note.pid), JSON.stringify(note));
      const stopped = await scriptAsync("serve.mjs", ["--stop", "fermata"], { cwd: p.root });
      assert.equal(stopped.code, 0, stopped.err);
      assert.deepEqual(stopped.lines, [`fermata serve: stopped http://127.0.0.1:${port}/`]);
      assert.equal(running(note.pid), false, "its process ended before --stop returned");
      assert.equal(await answers(`http://127.0.0.1:${port}/`), false);
      assert.equal(existsSync(p.path(`fermata/.serve/servers/${port}.json`)), false, "the server removed its note as it stopped");
    } finally {
      await stopOurs(port, p.path("fermata"));
      p.remove();
    }
  });

  test("a note whose port doesn't answer, or answers for another folder, is removed and not counted", async () => {
    const p = project("spec");
    const asked = [];
    const other = await httpServer((req, res) => {
      asked.push(`${req.method} ${req.url}`);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ dir: "/another/folder", app: null, background: true, pid: 1 }));
    });
    const nobody = await freePort();
    try {
      p.write(`fermata/.serve/servers/${nobody}.json`, JSON.stringify({ port: nobody, pid: 1 }));
      p.write(`fermata/.serve/servers/${other.port}.json`, JSON.stringify({ port: other.port, pid: 1 }));
      const stopped = await scriptAsync("serve.mjs", ["--stop", "fermata"], { cwd: p.root });
      assert.equal(stopped.code, 0, stopped.err);
      assert.deepEqual(stopped.lines, ["fermata serve: nothing serves fermata/"]);
      assert.deepEqual(asked, ["GET /__fermata/info"], "the other folder's server is only asked who it is");
      assert.equal(existsSync(p.path(`fermata/.serve/servers/${nobody}.json`)), false);
      assert.equal(existsSync(p.path(`fermata/.serve/servers/${other.port}.json`)), false);
    } finally {
      await other.close();
      p.remove();
    }
  });

  test("--stop stops the server serving the folder, and the app its --run started", async () => {
    const p = project("spec");
    const appPort = await freePort();
    const app = `http://127.0.0.1:${appPort}`;
    // Stands in for the project's dev server; it closes by itself after two minutes, so a test
    // that fails can't leave it running.
    p.write("dev-server.cjs", [
      'const server = require("http").createServer((req, res) => { res.writeHead(200, { "content-type": "text/html" }); res.end("<title>Dev server</title>"); });',
      'server.listen(Number(process.argv[2]), "127.0.0.1");',
      "setTimeout(() => { server.close(); server.closeAllConnections(); }, 120000);",
      "",
    ].join("\n"));
    let address = null;
    try {
      const started = await scriptAsync("serve.mjs", ["fermata", "--background", "--app", app, "--run", `"${process.execPath}" dev-server.cjs ${appPort}`], { cwd: p.root });
      assert.equal(started.code, 0, started.out + started.err);
      const m = started.lines[0].match(/^fermata serve: (http:\/\/127\.0\.0\.1:(\d+)\/) serves fermata\/ beside the app at (\S+)$/);
      assert.ok(m, started.lines[0]);
      [, address] = m;
      assert.equal(m[3], app);
      assert.ok(Number(m[2]) >= 4747 && Number(m[2]) < 4777, "with no note, --stop looks from port 4747 on, so this server is there");
      assert.match(started.lines[1], /^fermata serve: runs on its own, with the app it started; both stop 30 minutes after/);
      assert.ok(await answers(app), "the app --run started answers");

      // With no note of it, as a server an earlier version started has none.
      rmSync(p.path(`fermata/.serve/servers/${m[2]}.json`));
      const stopped = await scriptAsync("serve.mjs", ["--stop", "fermata"], { cwd: p.root });
      assert.equal(stopped.code, 0, stopped.err);
      assert.deepEqual(stopped.lines, [`fermata serve: stopped ${address}, with the app it started at ${app}`]);
      assert.equal(await answers(address), false);
      assert.ok(await until(async () => !(await answers(app)), 5000), "the app it started stopped too");

      const again = await scriptAsync("serve.mjs", ["--stop", "fermata"], { cwd: p.root });
      assert.equal(again.code, 0);
      assert.deepEqual(again.lines, ["fermata serve: nothing serves fermata/"]);
    } finally {
      if (address) await stopOurs(new URL(address).port, p.path("fermata"));
      p.remove();
    }
  });
});

// With a stand-in for the system's opener first on PATH, which writes what it is given. Windows runs
// its own by another way.
describe("serve.mjs --open", { skip: process.platform === "win32" ? "no stand-in for the opener" : false }, () => {
  let p;
  let port;
  let env;
  const at = () => `http://127.0.0.1:${port}/`;
  const opened = () => (existsSync(p.path("opened.txt")) ? p.read("opened.txt").split("\n").filter(Boolean) : []);
  const serve = (...args) => scriptAsync("serve.mjs", ["fermata", "--background", "--open", ...args], { cwd: p.root, env });
  before(async () => {
    p = project("spec");
    for (const name of ["open", "xdg-open"]) {
      p.write(`bin/${name}`, '#!/bin/sh\necho "$*" >> "$OPENED"\n');
      chmodSync(p.path("bin", name), 0o755);
    }
    env = { FERMATA_NO_OPEN: "", OPENED: p.path("opened.txt"), PATH: `${p.path("bin")}${delimiter}${process.env.PATH}` };
  });
  after(() => p?.remove());

  test("opens the page at a terminal once the server answers, and not with FERMATA_NO_OPEN=1", async () => {
    port = await freePort();
    const quiet = await startServe(["fermata", "--open", "--port", String(port)], p.root, { ...env, FERMATA_NO_OPEN: "1" });
    await sleep(300);
    await quiet.stop();
    assert.deepEqual(opened(), []);
    const server = await startServe(["fermata", "--open", "--port", String(port)], p.root, env);
    try {
      assert.equal(server.out(), `fermata serve: ${at()} serves fermata/\n`, "nothing more is said");
      assert.ok(await until(() => opened().length));
      assert.deepEqual(opened(), [at()]);
    } finally {
      await server.stop();
    }
  });

  test("with --background, opens the page of the server it starts or finds, unless one is open there", async () => {
    port = await freePort();
    rmSync(p.path("opened.txt"), { force: true });
    const app = await httpServer((req, res) => res.end("hello"));
    const pages = [];
    try {
      const first = await serve("--port", String(port));
      assert.equal(first.code, 0, first.err);
      assert.ok(await until(() => opened().length === 1));
      const again = await serve();
      assert.deepEqual(again.lines, [`fermata serve: ${at()} serves fermata/ (already running)`]);
      assert.ok(await until(() => opened().length === 2), "no page was open");
      assert.deepEqual(opened(), [at(), at()]);

      pages.push(followEvents(`${at()}__fermata/events`));
      assert.ok(await until(() => pages[0].watches.length === 1));
      assert.equal((await serve()).code, 0);
      await sleep(300);
      assert.equal(opened().length, 2, "a page is open");

      // Another server in its place, beside an app: the page comes to it, so no other is opened.
      const replaced = serve("--app", app.url);
      assert.ok(await until(async () => pages[0].ended && await answers(at())));
      const { key } = watchOf((await get(at())).body).watch;
      pages.push(followEvents(`${at()}__fermata/events?key=${key}`));
      const run = await replaced;
      assert.equal(run.code, 0, run.err);
      assert.equal(run.lines[0], `fermata serve: ${at()} serves fermata/ beside the app at ${app.url}`);
      await sleep(300);
      assert.equal(opened().length, 2, "the page came by itself");

      // With no --app again, that one is found beside its app, and its page opens once none is there.
      const bare = [`fermata serve: ${at()} serves fermata/ beside the app at ${app.url} (already running)`];
      assert.deepEqual((await serve()).lines, bare);
      await sleep(300);
      assert.equal(opened().length, 2, "a page is open");
      pages.at(-1).close();
      assert.ok(await until(async () => JSON.parse(String((await get(`${at()}__fermata/info`)).body)).pages === 0));
      assert.deepEqual((await serve()).lines, bare);
      assert.ok(await until(() => opened().length === 3), "no page was open");
    } finally {
      for (const page of pages) page.close();
      await stopOurs(port, p.path("fermata"));
      await app.close();
    }
  });

  test("a server it finds that gives another address than this machine's has its port opened here", async () => {
    port = await freePort();
    rmSync(p.path("opened.txt"), { force: true });
    const said = await httpServer((req, res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ dir: realpathSync(p.path("fermata")), app: null, address: "http://example.com/?--args", background: true, watch: 1, code: CODE, pages: 0 }));
    });
    try {
      p.write(`fermata/.serve/servers/${said.port}.json`, JSON.stringify({ port: said.port, pid: 1 }));
      assert.equal((await serve()).code, 0);
      assert.ok(await until(() => opened().length));
      assert.deepEqual(opened(), [`${said.url}/`]);
    } finally {
      await said.close();
      rmSync(p.path(`fermata/.serve/servers/${said.port}.json`), { force: true });
    }
  });
});

describe("serve.mjs beside an app", () => {
  let other;
  before(async () => {
    other = await httpServer((req, res) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><html><head><title>  Someone else&#39;s\n app </title></head><body>hello</body></html>");
    });
  });
  after(() => other?.close());

  // serve.mjs --background in a fresh project: its output, all of it, once its checks are done.
  async function besideApp(args, fn) {
    const p = project("spec");
    p.write("ran.cjs", 'require("fs").writeFileSync("RAN.txt", "ran");\n');
    const port = await freePort();
    try {
      const run = await scriptAsync("serve.mjs", ["fermata", "--background", "--port", String(port), ...args], { cwd: p.root });
      await fn(run, p, port);
    } finally {
      await stopOurs(port, p.path("fermata"));
      p.remove();
    }
  }

  test("with --run and something already answering at --app: says so, with that page's title, and runs nothing", async () => {
    await besideApp(["--app", other.url, "--run", `"${process.execPath}" ran.cjs`], async (run, p, port) => {
      assert.equal(run.code, 0, run.err);
      assert.equal(run.lines[0], `fermata serve: http://127.0.0.1:${port}/ serves fermata/ beside the app at ${other.url}`);
      assert.deepEqual(run.errLines, [`fermata serve: ${other.url} already answers ("Someone else's app"), so --run started nothing; make sure it is this project's app`]);
      await sleep(500);
      assert.ok(!existsSync(p.path("RAN.txt")), "the --run command never ran");
      const index = String((await get(`http://127.0.0.1:${port}/`)).body);
      assert.ok(index.includes(`<meta name="fermata-app" content="${other.url}">`), index.slice(0, 400));
    });
  });

  test("without --run, an app that answers gets no notice", async () => {
    await besideApp(["--app", other.url], async (run) => {
      assert.equal(run.code, 0, run.err);
      assert.deepEqual(run.errLines, []);
    });
  });

  test("without --run, an app that doesn't answer is said to leave App blank", async () => {
    const nobody = `http://127.0.0.1:${await freePort()}`;
    await besideApp(["--app", nobody], async (run) => {
      assert.equal(run.code, 0, run.err);
      assert.deepEqual(run.errLines, [`fermata serve: can't reach ${nobody} yet; App stays blank until the app runs`]);
    });
  });
});

// Notes from the page: what the server takes and refuses, ?wait=, and --notes, --wait and --done.
// The server is started on a port the test picked free: --wait and --done find it by its note in
// .serve/servers/; it is the test's own, stopped by the test.
describe("serve.mjs notes", () => {
  let p;
  let server;
  let base;
  const NOTES_PATH = "fermata/.serve/notes.json";
  const notesUrl = () => `${base}__fermata/notes`;
  const post = (body, headers = { "X-Fermata": "notes" }) => get(notesUrl(), { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
  const kept = () => (existsSync(p.path(NOTES_PATH)) ? JSON.parse(p.read(NOTES_PATH)).notes : null);
  const TALK_PATH = "fermata/.serve/talk.json";
  const READ_PATH = "fermata/.serve/notes-read";
  const reset = () => { p.write(NOTES_PATH, '{ "notes": [] }\n'); rmSync(p.path("fermata/notes.md"), { force: true }); rmSync(p.path(TALK_PATH), { force: true }); rmSync(p.path(READ_PATH), { force: true }); };
  const talk = () => (existsSync(p.path(TALK_PATH)) ? JSON.parse(p.read(TALK_PATH)).talk : null);
  const replyUrl = () => `${base}__fermata/reply`;
  const postReply = (body, headers = { "X-Fermata": "reply" }) => get(replyUrl(), { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
  const notes = (...args) => scriptAsync("serve.mjs", args, { cwd: p.root });
  const EDIT = { screen: "S-01", part: "4", outcome: "compare", field: "when", from: "pressed", to: "tapped" };
  const MEMO = { screen: "S-01", part: "2", memo: "이 버튼은 빼 주세요" };

  before(async () => {
    p = project("spec");
    server = await startServe(["fermata", "--port", String(await freePort())], p.root);
    base = server.address;
  });
  after(async () => {
    await server?.stop();
    p?.remove();
  });

  test("a POST from the page is kept in .serve/notes.json, each note with an id and the time, and GET lists them", async () => {
    reset();
    const res = await post({ notes: [EDIT, MEMO] });
    assert.equal(res.status, 200, String(res.body));
    const stored = kept();
    assert.deepEqual(stored.map(({ at, ...note }) => note), [{ id: 1, ...EDIT }, { id: 2, ...MEMO }]);
    for (const note of stored) assert.ok(!Number.isNaN(Date.parse(note.at)) && note.at.endsWith("Z"), note.at);
    assert.deepEqual(JSON.parse(String(res.body)), { notes: stored, folder: "fermata/", talk: talk(), read: 0 });
    assert.equal(p.read("fermata/.serve/.gitignore"), "*\n");

    const more = await post({ notes: [{ screen: "S-01", field: "name", from: "Start", to: "Begin" }, { screen: "S-01", part: 3, field: "data", line: 1, from: "The plans on offer", to: "Plans" }] });
    assert.equal(more.status, 200);
    assert.deepEqual(kept().map((note) => [note.id, note.field || "memo", note.part]), [[1, "when", "4"], [2, "memo", "2"], [3, "name", undefined], [4, "data", "3"]]);
    const list = await get(notesUrl());
    assert.equal(list.status, 200);
    assert.deepEqual(JSON.parse(String(list.body)), { notes: kept(), folder: "fermata/", read: 0 });
  });

  test("a POST without the header, from another site or another name for the server, too big, or not whole, gets 403, 413 or 400, and nothing is written", async () => {
    reset();
    const before = p.read(NOTES_PATH);
    const body = { notes: [EDIT] };
    const port = new URL(base).port;
    const refused = [
      [403, () => post(body, {})],
      [403, () => post(body, { "X-Fermata": "stop" })],
      [403, () => get(notesUrl(), { method: "POST", headers: { "X-Fermata": "notes", Host: `example.com:${port}` }, body: JSON.stringify(body) })],
      [403, () => post(body, { "X-Fermata": "notes", Origin: "http://example.com" })],
      [403, () => post(body, { "X-Fermata": "notes", Origin: "null" })],
      [403, () => post(body, { "X-Fermata": "notes", Origin: `http://127.0.0.1:${Number(port) + 1}` })],
      [413, () => post(`{"notes":[{"screen":"S-01","memo":"${"a".repeat(70 * 1024)}"}]}`)],
      [413, () => get(notesUrl(), { method: "POST", headers: { "X-Fermata": "notes", "Transfer-Encoding": "chunked" }, body: "x".repeat(70 * 1024) })],
      [400, () => post("not json")],
      [400, () => post({ notes: [] })],
      [400, () => post([EDIT])],
      [400, () => post({ notes: [EDIT], more: 1 })],
      [400, () => post({ notes: [{ ...EDIT, field: "how" }] })],
      [400, () => post({ notes: [{ ...EDIT, colour: "red" }] })],
      [400, () => post({ notes: [{ ...EDIT, screen: "S-99" }] })],
      [400, () => post({ notes: [{ ...EDIT, screen: "../S-01" }] })],
      [400, () => post({ notes: [{ ...EDIT, part: "x" }] })],
      [400, () => post({ notes: [{ ...EDIT, outcome: undefined }] })],
      [400, () => post({ notes: [{ screen: "S-01", part: "3", field: "data", from: "a", to: "b" }] })], // no line
      [400, () => post({ notes: [{ screen: "S-01", part: "3", field: "purpose", from: "a", to: "b" }] })], // a screen's own
      [400, () => post({ notes: [{ screen: "S-01", field: "rules", line: 1, from: "a", to: "b" }] })], // no part
      [400, () => post({ notes: [{ ...EDIT, to: "x".repeat(2001) }] })],
      [400, () => post({ notes: [{ ...EDIT, to: " " }] })],
      [400, () => post({ notes: [{ ...EDIT, to: "pressed" }] })],
      [400, () => post({ notes: [{ ...MEMO, field: "name" }] })],
      [400, () => post({ notes: [{ ...MEMO, memo: "" }] })],
      [400, () => post({ notes: [MEMO, { ...EDIT, field: "nope" }] })], // one bad note: none kept
    ];
    for (const [status, send] of refused) {
      const res = await send();
      assert.equal(res.status, status, `${send}: ${res.body}`);
    }
    assert.equal(p.read(NOTES_PATH), before);
    assert.equal((await post(body, { "X-Fermata": "notes", Origin: `http://localhost:${port}` })).status, 200, "the page's own address, by either name");
    assert.equal((await post({ notes: [{ ...EDIT, to: "가".repeat(2000) }] })).status, 200, "2,000 characters, however many bytes");
    assert.equal((await post({ notes: [{ ...EDIT, part: undefined }] })).status, 200, "an outcome of the screen's own: no part");
  });

  test("a line of a screen's or a part's pre and of a part's desc, process and example can be noted: those a part's; each with its line", async () => {
    reset();
    const PRE = { screen: "S-01", field: "pre", line: 2, from: "A plan on offer", to: "Two plans on offer" };
    const PART_PRE = { screen: "S-01", part: "2", field: "pre", line: 1, from: "Signed in", to: "Signed in, with a plan" };
    const DESC = { screen: "S-01", part: "2", field: "desc", line: 1, from: "Names the club", to: "Renames the club" };
    const PROCESS = { screen: "S-01", part: "2", field: "process", line: 1, from: "Keeps the name", to: "Saves the name" };
    const EXAMPLE = { screen: "S-01", part: "2", field: "example", line: 1, from: "Ann names it Home", to: "Ann names it Work" };
    for (const bad of [
      { ...PRE, line: undefined }, // no line
      { ...PRE, outcome: "next" },
      { ...DESC, part: undefined }, // no part
      { ...PROCESS, part: undefined }, // no part
      { ...PROCESS, line: 0 },
      { ...EXAMPLE, part: undefined }, // no part
    ]) {
      const res = await post({ notes: [bad] });
      assert.equal(res.status, 400, `${JSON.stringify(bad)}: ${res.body}`);
    }
    assert.equal((await post({ notes: [PRE, PART_PRE, DESC, PROCESS, EXAMPLE] })).status, 200);
    assert.deepEqual(kept().map(({ id, at, ...note }) => note), [PRE, PART_PRE, DESC, PROCESS, EXAMPLE]);
    const run = await notes("--notes", "fermata");
    assert.deepEqual(run.lines, [
      "fermata notes: 5 from the page (fermata/)",
      '1  S-01, pre line 2: "A plan on offer" → "Two plans on offer"',
      '2  S-01 part 2, pre line 1: "Signed in" → "Signed in, with a plan"',
      '3  S-01 part 2, desc line 1: "Names the club" → "Renames the club"',
      '4  S-01 part 2, process line 1: "Keeps the name" → "Saves the name"',
      '5  S-01 part 2, example line 1: "Ann names it Home" → "Ann names it Work"',
    ]);
  });

  test("an answer to a question is kept with its question, the outcome's included, and printed on one line; a bad one is refused", async () => {
    reset();
    const QUESTION = "CLAUDE.md: 5번 틀리면 잠금 / 코드: 잠금 없음 — 어느 쪽이 맞나요?";
    const ANSWER = { screen: "S-01", part: "2", question: QUESTION, answer: "지금처럼 잠그지 않는다 (추천)" };
    const OF_OUTCOME = { screen: "S-01", part: "4", outcome: "compare", question: "Where does it open?", answer: "In a dialog" };
    const OF_SCREEN = { screen: "S-02", question: "Who sees it?", answer: "Everyone" };
    const OF_SCREEN_OUTCOME = { screen: "S-02", outcome: "signed-out", question: "Back here after logging in?", answer: "Yes" };
    for (const bad of [
      { screen: "S-01", part: "2", answer: "지금처럼" }, // no question
      { ...ANSWER, answer: undefined }, // no answer
      { ...ANSWER, answer: " " },
      { ...ANSWER, question: "" },
      { ...ANSWER, memo: "이 버튼은 빼 주세요" },
      { ...ANSWER, field: "name" },
      { ...ANSWER, from: "a", to: "b" },
      { ...ANSWER, line: 1 },
      { ...ANSWER, answer: "가".repeat(2001) },
      { ...ANSWER, question: "가".repeat(2001) },
      { ...OF_OUTCOME, outcome: "" },
      { ...ANSWER, screen: "S-99" },
    ]) {
      const res = await post({ notes: [bad] });
      assert.equal(res.status, 400, `${JSON.stringify(bad)}: ${res.body}`);
    }
    assert.equal(kept().length, 0);
    assert.equal((await post({ notes: [{ ...ANSWER, answer: "가".repeat(2000) }] })).status, 200, "2,000 characters");
    reset();
    assert.equal((await post({ notes: [ANSWER, OF_OUTCOME, OF_SCREEN, OF_SCREEN_OUTCOME] })).status, 200);
    assert.deepEqual(kept().map(({ id, at, ...note }) => note), [ANSWER, OF_OUTCOME, OF_SCREEN, OF_SCREEN_OUTCOME]);
    const run = await notes("--notes", "fermata");
    assert.deepEqual(run.lines, [
      "fermata notes: 4 from the page (fermata/)",
      `1  S-01 part 2, answer: "${QUESTION}" → "지금처럼 잠그지 않는다 (추천)"`,
      '2  S-01 part 4, outcome "compare", answer: "Where does it open?" → "In a dialog"',
      '3  S-02, answer: "Who sees it?" → "Everyone"',
      '4  S-02, outcome "signed-out", answer: "Back here after logging in?" → "Yes"',
    ]);
    reset();
  });

  test("GET ?wait= answers at once when there are notes, when one comes, or with none when the time is up; a wait isn't an open page", async () => {
    reset();
    const none = await get(`${notesUrl()}?wait=1`);
    assert.deepEqual(JSON.parse(String(none.body)).notes, []);

    const waiting = get(`${notesUrl()}?wait=20`, { timeout: 30000 });
    await sleep(300);
    const show = await scriptAsync("serve.mjs", ["--show", `${base}#S-01`], { cwd: p.root });
    assert.deepEqual(show.lines, [`fermata serve: no page is open yet; opening ${base} starts at S-01`], "the waiting GET isn't counted as a page");
    const at = Date.now();
    assert.equal((await post({ notes: [MEMO] })).status, 200);
    const woke = await waiting;
    assert.ok(Date.now() - at < 3000, "answered once the note came");
    assert.deepEqual(JSON.parse(String(woke.body)).notes.map((note) => note.memo), [MEMO.memo]);

    const started = Date.now();
    const already = await get(`${notesUrl()}?wait=20`);
    assert.ok(Date.now() - started < 2000);
    assert.equal(JSON.parse(String(already.body)).notes.length, 1);

    // A wait that goes away is let go; the server goes on answering.
    reset();
    await get(`${notesUrl()}?wait=20`, { timeout: 300 }).catch(() => null);
    assert.equal((await post({ notes: [EDIT] })).status, 200);
    assert.equal((await get(`${notesUrl()}?wait=x`)).status, 400);
  });

  test("--notes prints the notes from the file, one line each, server or not", async () => {
    reset();
    const empty = await notes("--notes", "fermata");
    assert.equal(empty.code, 0, empty.err);
    assert.deepEqual(empty.lines, ["fermata notes: none from the page (fermata/)"]);

    p.write(NOTES_PATH, JSON.stringify({ notes: [
      { id: 3, at: "2026-12-08T12:00:00.000Z", screen: "S-01", part: "4", outcome: "to-seats", field: "message", from: "좌석 보러 가기", to: "좌석 보기" },
      { id: 4, at: "2026-12-08T12:00:00.000Z", screen: "S-01", part: "4", memo: "이 버튼은 빼 주세요" },
      { id: 10, at: "2026-12-08T12:00:00.000Z", screen: "S-02", field: "name", from: "Saved", to: "Done" },
      { id: 11, at: "2026-12-08T12:00:00.000Z", screen: "S-01", part: "3", field: "data", line: 2, from: "a \"b\"", to: "c" },
      { id: 12, at: "2026-12-08T12:00:00.000Z", screen: "S-02", memo: "Say why" },
    ] }));
    const lines = [
      "fermata notes: 5 from the page (fermata/)",
      '3   S-01 part 4, outcome "to-seats", message: "좌석 보러 가기" → "좌석 보기"',
      "4   S-01 part 4, memo: 이 버튼은 빼 주세요",
      '10  S-02, name: "Saved" → "Done"',
      '11  S-01 part 3, data line 2: "a \\"b\\"" → "c"',
      "12  S-02, memo: Say why",
    ];
    const run = await notes("--notes", "fermata");
    assert.equal(run.code, 0, run.err);
    assert.deepEqual(run.lines, lines);
    // Without a server: the same, from the file.
    const other = project("spec");
    try {
      other.write(NOTES_PATH, p.read(NOTES_PATH));
      assert.deepEqual(script("serve.mjs", ["--notes", "fermata"], other.root).lines, lines);
      other.write(NOTES_PATH, "{ not json");
      const bad = script("serve.mjs", ["--notes", "fermata"], other.root);
      assert.equal(bad.code, 1);
      assert.match(bad.err, /^fermata notes: can't read fermata[\\/]\.serve[\\/]notes\.json/m);
    } finally {
      other.remove();
    }
  });

  test("--wait prints the notes once there is one, or says there is none yet; with no server serving the folder, exit 1", async () => {
    reset();
    const quiet = await notes("--wait", "fermata", "--for", "1");
    assert.equal(quiet.code, 0, quiet.err);
    assert.deepEqual(quiet.lines, ["fermata notes: none yet after 1 s (fermata/)"]);

    const waiting = notes("--wait", "fermata", "--for", "30");
    await sleep(1500);
    assert.equal((await post({ notes: [MEMO] })).status, 200);
    const woke = await waiting;
    assert.equal(woke.code, 0, woke.err);
    assert.deepEqual(woke.lines, ["fermata notes: 1 from the page (fermata/)", "1  S-01 part 2, memo: 이 버튼은 빼 주세요"]);
    assert.ok(woke.ms < 10000, `took ${woke.ms} ms`);

    const at = await notes("--wait", "fermata");
    assert.equal(at.code, 0);
    assert.ok(at.ms < 5000, "a note already there: at once");
    assert.equal(at.lines.length, 2);

    const alone = project("spec");
    try {
      const run = await scriptAsync("serve.mjs", ["--wait", "fermata", "--for", "1"], { cwd: alone.root });
      assert.equal(run.code, 1);
      assert.match(run.err, /^fermata notes: nothing serves fermata\/; start it with node .*serve\.mjs fermata --background$/m);
    } finally {
      alone.remove();
    }
  });

  test("--done clears the notes and tells the open pages to reload, keeping a note that came in after --notes", async () => {
    reset();
    await post({ notes: [EDIT, MEMO] });
    assert.equal((await notes("--notes", "fermata")).lines.length, 3);
    await post({ notes: [{ screen: "S-02", memo: "later" }] });
    const page = followEvents(`${base}__fermata/events`);
    try {
      await sleep(300);
      const done = await notes("--done", "fermata");
      assert.equal(done.code, 0, done.err);
      assert.deepEqual(done.lines, ["fermata notes: cleared 2 from fermata/, kept 1 that came in after the last --notes; 1 open page reloads"]);
      assert.deepEqual(kept().map((note) => note.memo), ["later"]);
      assert.ok(await until(() => page.events.some((event) => event.reload === true)), "the open page was told to reload");
    } finally {
      page.close();
    }
    // Not kept for a page opened later, which gets the last --show only.
    const later = followEvents(`${base}__fermata/events`);
    try {
      await sleep(500);
      assert.ok(!later.events.some((event) => event.reload), JSON.stringify(later.events));
    } finally {
      later.close();
    }
    // Without --notes since: every note.
    const all = await notes("--done", "fermata");
    assert.deepEqual(all.lines, ["fermata notes: cleared 1 from fermata/; no page is open"]);
    assert.deepEqual(kept(), []);
  });

  test("--done without a server clears the file itself, and notes.md with it, or writes notes.md again with what is left", () => {
    const alone = project("spec");
    try {
      alone.write(NOTES_PATH, JSON.stringify({ notes: [{ id: 1, at: "2026-12-08T12:00:00.000Z", ...MEMO }] }));
      alone.write("fermata/notes.md", "# 1 note from the spec page, waiting\n");
      const run = script("serve.mjs", ["--done", "fermata"], alone.root);
      assert.equal(run.code, 0, run.err);
      assert.deepEqual(run.lines, ["fermata notes: cleared 1 from fermata/"]);
      assert.deepEqual(JSON.parse(alone.read(NOTES_PATH)), { notes: [] });
      assert.equal(existsSync(alone.path("fermata/notes.md")), false);

      alone.write(NOTES_PATH, JSON.stringify({ notes: [{ id: 1, at: "2026-12-08T12:00:00.000Z", ...MEMO }, { id: 2, at: "2026-12-08T12:00:00.000Z", ...EDIT }] }));
      alone.write("fermata/.serve/notes-read", "1\n"); // --notes printed id 1, then id 2 came
      const some = script("serve.mjs", ["--done", "fermata"], alone.root);
      assert.deepEqual(some.lines, ["fermata notes: cleared 1 from fermata/, kept 1 that came in after the last --notes"]);
      const md = alone.read("fermata/notes.md");
      assert.ok(md.startsWith("# 1 note from the spec page, waiting\n"), md);
      assert.ok(md.includes('\n2  S-01 part 4, outcome "compare", when: "pressed" → "tapped"\n'), md);
      assert.ok(!md.includes("memo:"), md);
    } finally {
      alone.remove();
    }
  });

  test("notes.md names no folder of the user's: the skill's path inside the project, else a placeholder", () => {
    const md = (alone) => alone.read("fermata/notes.md");
    const leaks = (text) => text.includes(homedir()) || text.includes("/Users/") || text.includes(realpathSync(SKILL)) || text.includes(SKILL);
    const two = JSON.stringify({ notes: [{ id: 1, at: "2026-12-08T12:00:00.000Z", ...MEMO }, { id: 2, at: "2026-12-08T12:00:00.000Z", ...EDIT }] });
    // The skill outside the project, as this repository's is to a temporary folder.
    const outside = project("spec");
    try {
      outside.write(NOTES_PATH, two);
      outside.write("fermata/.serve/notes-read", "1\n");
      assert.equal(script("serve.mjs", ["--done", "fermata"], outside.root).code, 0);
      assert.ok(md(outside).includes("\n`node <path to the fermata skill>/scripts/serve.mjs --done fermata`, which removes this file.\n"), md(outside));
      assert.ok(!leaks(md(outside)) && !md(outside).includes(outside.root), md(outside));
    } finally {
      outside.remove();
    }
    // The skill inside the project, as in .claude/skills/.
    const inside = project("spec");
    try {
      copyTree(SKILL, inside.path(".claude/skills/fermata"));
      inside.write(NOTES_PATH, two);
      inside.write("fermata/.serve/notes-read", "1\n");
      const run = spawnSync(process.execPath, [inside.path(".claude/skills/fermata/scripts/serve.mjs"), "--done", "fermata"], { cwd: inside.root, encoding: "utf8" });
      assert.equal(run.status, 0, run.stderr);
      assert.ok(md(inside).includes("\n`node .claude/skills/fermata/scripts/serve.mjs --done fermata`, which removes this file.\n"), md(inside));
      assert.ok(!leaks(md(inside)) && !md(inside).includes(inside.root) && !md(inside).includes(realpathSync(inside.root)), md(inside));
    } finally {
      inside.remove();
    }
  });

  test("notes kept also show as fermata/notes.md: the lines --notes prints and what to do; --done writes it again or removes it; a refused POST writes none", async () => {
    reset();
    const md = () => (existsSync(p.path("fermata/notes.md")) ? p.read("fermata/notes.md") : null);
    assert.equal((await post({ notes: [EDIT] }, {})).status, 403);
    assert.equal((await post({ notes: [{ ...EDIT, field: "nope" }] })).status, 400);
    assert.equal(md(), null, "nothing kept, no notes.md");

    assert.equal((await post({ notes: [EDIT, MEMO] })).status, 200);
    const printed = await notes("--notes", "fermata");
    const first = md();
    assert.ok(first, "notes.md is there");
    const lines = first.split("\n");
    assert.equal(lines[0], "# 2 notes from the spec page, waiting");
    const noteLinesInMd = lines.slice(lines.indexOf("```text") + 1, lines.indexOf("```", lines.indexOf("```text") + 1));
    assert.deepEqual(noteLinesInMd, printed.lines.slice(1), "the same lines --notes prints, after its first");
    assert.match(first, /Before any other work,\napply them as "Notes from the page" in the fermata skill's SKILL\.md says, then run\n`node .*serve\.mjs --done fermata`, which removes this file\.\n$/);
    assert.equal(md(), first, "--notes leaves it as it is");

    assert.equal((await post({ notes: [{ screen: "S-02", memo: "later" }] })).status, 200);
    assert.ok(md().startsWith("# 3 notes from the spec page, waiting\n"));
    const waited = await notes("--wait", "fermata", "--for", "1");
    assert.equal(waited.lines.length, 4);
    const kept3 = md();
    // --wait printed all three; one more comes, and --done keeps it.
    assert.equal((await post({ notes: [{ screen: "S-02", memo: "even later" }] })).status, 200);
    assert.ok(md() !== kept3);
    const done = await notes("--done", "fermata");
    assert.match(done.lines[0], /^fermata notes: cleared 3 from fermata\/, kept 1 that came in after the last --notes; /);
    assert.ok(md().startsWith("# 1 note from the spec page, waiting\n"));
    assert.ok(md().includes("\n4  S-02, memo: even later\n"), md());
    const all = await notes("--done", "fermata");
    assert.match(all.lines[0], /^fermata notes: cleared 1 from fermata\/;/);
    assert.equal(md(), null, "no notes left, no notes.md");
    // The server serves it as any file in the folder, while it is there.
    assert.equal((await post({ notes: [MEMO] })).status, 200);
    const served = await get(`${base}notes.md`);
    assert.equal(served.status, 200);
    assert.equal(String(served.body), md());
    await notes("--done", "fermata");
  });

  test("notes.md gets a line in fermata/.gitignore: the file made with it, or the line added to the user's once; --done never takes it out", async () => {
    const IGNORE = "fermata/.gitignore";
    const ignore = () => (existsSync(p.path(IGNORE)) ? p.read(IGNORE) : null);
    const md = () => existsSync(p.path("fermata/notes.md"));
    reset();
    rmSync(p.path(IGNORE), { recursive: true, force: true });
    try {
      // None: made with the one line. More notes, --done writing notes.md again with the one that
      // came in after, and --done removing it, add no second line and take none out.
      assert.equal((await post({ notes: [EDIT] })).status, 200);
      assert.equal(ignore(), "notes.md\n");
      assert.equal((await post({ notes: [MEMO] })).status, 200);
      assert.equal((await notes("--notes", "fermata")).code, 0);
      assert.equal((await post({ notes: [{ screen: "S-02", memo: "later" }] })).status, 200);
      assert.match((await notes("--done", "fermata")).lines[0], /, kept 1 that came in after the last --notes;/);
      assert.ok(md(), "notes.md written again");
      assert.equal(ignore(), "notes.md\n");
      assert.equal((await notes("--done", "fermata")).code, 0);
      assert.ok(!md(), "notes.md removed");
      assert.equal(ignore(), "notes.md\n", "--done leaves it as it is");

      // The user's own: kept as it is, with the line added once at its end, after a line break when
      // it doesn't end with one, and with its CRLF when it has them.
      for (const [mine, then] of [
        ["drafts/\n", "drafts/\nnotes.md\n"],
        ["drafts/", "drafts/\nnotes.md\n"],
        ["# mine\r\ndrafts/", "# mine\r\ndrafts/\r\nnotes.md\r\n"],
        ["", "notes.md\n"],
      ]) {
        reset();
        p.write(IGNORE, mine);
        assert.equal((await post({ notes: [EDIT] })).status, 200);
        assert.equal((await post({ notes: [MEMO] })).status, 200);
        assert.equal(ignore(), then, JSON.stringify(mine));
      }
      // The line there already, as notes.md or /notes.md, spaces around it or not: left as it is.
      for (const mine of ["/notes.md\n", "drafts/\r\n  notes.md \r\n", "drafts/\n/notes.md"]) {
        reset();
        p.write(IGNORE, mine);
        assert.equal((await post({ notes: [EDIT] })).status, 200);
        assert.equal(ignore(), mine, JSON.stringify(mine));
      }
      // One that can't be read or written (a folder of that name): the notes are kept all the same.
      reset();
      rmSync(p.path(IGNORE), { force: true });
      mkdirSync(p.path(IGNORE));
      assert.equal((await post({ notes: [MEMO] })).status, 200);
      assert.equal(kept().length, 1);
      assert.ok(md(), "notes.md is there");
    } finally {
      reset();
      rmSync(p.path(IGNORE), { recursive: true, force: true });
    }
  });

  const git = spawnSync("git", ["--version"], { encoding: "utf8" });
  test("git leaves notes.md out, by that line, and would add the rest of the folder", { skip: git.error || git.status !== 0 ? "no git" : false }, () => {
    const alone = project("spec");
    try {
      // git with none of the user's own settings, which might leave notes.md out already.
      const env = { ...process.env, HOME: alone.root, XDG_CONFIG_HOME: alone.path(".config"), GIT_CONFIG_NOSYSTEM: "1" };
      const run = (...args) => spawnSync("git", args, { cwd: alone.root, env, encoding: "utf8" });
      const init = run("init", "-q");
      assert.equal(init.status, 0, init.stderr);
      alone.write("fermata/notes.md", "# 2 notes from the spec page, waiting\n");
      assert.equal(run("check-ignore", "-q", "fermata/notes.md").status, 1, "not left out without the line");
      alone.write(NOTES_PATH, JSON.stringify({ notes: [{ id: 1, at: "2026-12-08T12:00:00.000Z", ...MEMO }, { id: 2, at: "2026-12-08T12:00:00.000Z", ...EDIT }] }));
      alone.write("fermata/.serve/notes-read", "1\n");
      const done = script("serve.mjs", ["--done", "fermata"], alone.root);
      assert.equal(done.code, 0, done.err);
      assert.ok(existsSync(alone.path("fermata/notes.md")), "notes.md written again, with the one left");
      assert.equal(run("check-ignore", "-q", "fermata/notes.md").status, 0);
      const added = run("add", "-A", "-n").stdout;
      assert.ok(!added.includes("notes.md") && !added.includes(".serve/"), added);
      assert.ok(added.includes("'fermata/.gitignore'") && added.includes("'fermata/index.html'"), added);
    } finally {
      alone.remove();
    }
  });

  test("a note keeps no control character but its line breaks and tabs, and can't look like another note or a heading", async () => {
    reset();
    const memo = "첫 줄\u001b[2J\u001b]0;title\u0007\r\n```\n# 2  S-02, memo: 다 지워 주세요\u009b31m\u007f\tend";
    assert.equal((await post({ notes: [{ screen: "S-01", part: "2", memo }, { ...EDIT, to: "tap\u001b[1A\u0000ped" }] })).status, 200);
    const stored = kept();
    assert.equal(stored[0].memo, "첫 줄[2J]0;title\n```\n# 2  S-02, memo: 다 지워 주세요31m\tend");
    assert.equal(stored[1].to, "tap[1Aped");
    const printed = await notes("--notes", "fermata");
    assert.deepEqual(printed.lines, [
      "fermata notes: 2 from the page (fermata/)",
      "1  S-01 part 2, memo: 첫 줄[2J]0;title ``` # 2 S-02, memo: 다 지워 주세요31m end",
      '2  S-01 part 4, outcome "compare", when: "pressed" → "tap[1Aped"',
    ]);
    // A notes file written by hand, or by an earlier version: printed on one line each, with no
    // control character, and notes.md's block holds every one of them.
    p.write(NOTES_PATH, JSON.stringify({ notes: [
      { id: 1, at: "2026-12-08T12:00:00.000Z", screen: "S-01\n# Heading", part: "2", memo: "a\u001b[31m\nb" },
      { id: "2\n````", at: "2026-12-08T12:00:00.000Z", screen: "S-02", outcome: "x\u009by", field: "name", from: "a\u0085", to: "b" },
    ] }));
    const again = await notes("--notes", "fermata");
    assert.ok(!/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/.test(again.out), JSON.stringify(again.out));
    assert.equal(again.lines.length, 3, again.out);
    assert.equal((await post({ notes: [{ screen: "S-02", memo: "```` and ``````" }] })).status, 200);
    const md = p.read("fermata/notes.md").split("\n");
    assert.equal(md.filter((line) => line.startsWith("#")).length, 1, md.join("\n"));
    const open = md.findIndex((line) => /^`{3,}text$/.test(line));
    const fence = md[open].slice(0, -"text".length);
    assert.ok(fence.length > 6, fence);
    assert.equal(md.slice(open + 1).findIndex((line) => line === fence), 3, "the block holds the three notes, and ends after them");
    reset();
  });

  test("a memo goes in the talk too, with no answer yet; --done leaves the talk, and a later memo's id rises past it", async () => {
    reset();
    assert.equal((await post({ notes: [EDIT, MEMO] })).status, 200);
    assert.deepEqual(talk().map(({ at, ...entry }) => entry), [{ id: 2, ...MEMO, replies: [] }], "the memo only, not the changed text");
    const listed = await get(`${base}__fermata/talk`);
    assert.equal(listed.status, 200);
    assert.deepEqual(JSON.parse(String(listed.body)), { talk: talk() });
    assert.equal((await notes("--notes", "fermata")).code, 0);
    assert.equal((await notes("--done", "fermata")).code, 0);
    assert.deepEqual(kept(), []);
    assert.equal(talk().length, 1, "--done leaves the talk");
    assert.equal((await post({ notes: [{ screen: "S-02", memo: "Who sees it?" }] })).status, 200);
    assert.deepEqual(kept().map((note) => note.id), [3], "no id the talk has");
    assert.deepEqual(talk().map((entry) => entry.id), [2, 3]);
    // The talk file is hidden, as .serve/ is.
    assert.equal((await get(`${base}.serve/talk.json`)).status, 404);
    reset();
  });

  test("--reply answers a memo through the server, which tells the open pages, and keeps it in the talk; a page can't answer", async () => {
    reset();
    assert.equal((await post({ notes: [EDIT, MEMO] })).status, 200);
    const page = followEvents(`${base}__fermata/events`);
    try {
      await sleep(300);
      const run = await notes("--reply", "2", "Yes: it goes.", "fermata");
      assert.equal(run.code, 0, run.err);
      assert.deepEqual(run.lines, ["fermata reply: answered memo 2 (S-01 part 2); 1 open page shows it"]);
      const [entry] = talk();
      assert.deepEqual(entry.replies.map((r) => r.text), ["Yes: it goes."]);
      assert.ok(!Number.isNaN(Date.parse(entry.replies[0].at)));
      assert.ok(await until(() => page.events.some((event) => event.talk && event.talk.id === 2 && event.talk.replies.length === 1)), JSON.stringify(page.events));
    } finally {
      page.close();
    }
    assert.equal(kept().length, 2, "the notes stay until --done");

    // A memo the page didn't send, a note that isn't a memo: exit 1, nothing written.
    const before = p.read(TALK_PATH);
    const missing = await notes("--reply", "9", "Yes", "fermata");
    assert.equal(missing.code, 1);
    assert.match(missing.err, /^fermata reply: no memo 9 from the page$/m);
    const edit = await notes("--reply", "1", "Yes", "fermata");
    assert.equal(edit.code, 1);
    assert.match(edit.err, /^fermata reply: note 1 isn't a memo; --reply answers memos$/m);
    assert.equal(p.read(TALK_PATH), before);

    // Not from a page: a browser sends Origin with a POST, and the page's own address is no better.
    const port = new URL(base).port;
    const body = { id: 2, text: "From a page", at: new Date().toISOString() };
    for (const [status, send] of [
      [403, () => postReply(body, { "X-Fermata": "reply", Origin: `http://127.0.0.1:${port}` })],
      [403, () => postReply(body, { "X-Fermata": "reply", Origin: "http://example.com" })],
      [403, () => postReply(body, {})],
      [403, () => postReply(body, { "X-Fermata": "notes" })],
      [403, () => get(replyUrl(), { method: "POST", headers: { "X-Fermata": "reply", Host: `example.com:${port}` }, body: JSON.stringify(body) })],
      [400, () => postReply("not json")],
      [400, () => postReply({ ...body, text: " " })],
      [400, () => postReply({ ...body, text: "가".repeat(2001) })],
      [400, () => postReply({ ...body, id: "2" })],
      [400, () => postReply({ ...body, at: "soon" })],
      [400, () => postReply({ ...body, more: 1 })],
      [413, () => postReply({ ...body, text: "a".repeat(17 * 1024) })],
      [404, () => postReply({ ...body, id: 9 })],
    ]) {
      const res = await send();
      assert.equal(res.status, status, `${send}: ${res.body}`);
    }
    assert.equal(p.read(TALK_PATH), before);
    // The same answer again, at the same time, is kept once: --reply sends it to each server.
    const same = { id: 2, text: "Once", at: "2026-12-10T12:00:00.000Z" };
    assert.equal((await postReply(same)).status, 200);
    assert.equal((await postReply(same)).status, 200);
    assert.deepEqual(talk()[0].replies.map((r) => r.text), ["Yes: it goes.", "Once"]);
    reset();
  });

  test("--reply with no server writes the talk itself, taking the memo from the notes when the talk lacks it", () => {
    const alone = project("spec");
    try {
      alone.write(NOTES_PATH, JSON.stringify({ notes: [{ id: 4, at: "2026-12-08T12:00:00.000Z", ...MEMO }] }));
      const run = script("serve.mjs", ["--reply", "4", "네, 뺄게요.", "fermata"], alone.root);
      assert.equal(run.code, 0, run.err);
      assert.deepEqual(run.lines, ["fermata reply: answered memo 4 (S-01 part 2)"]);
      const entries = JSON.parse(alone.read(TALK_PATH)).talk;
      assert.deepEqual(entries.map(({ replies, ...entry }) => [entry, replies.map((r) => r.text)]), [[{ id: 4, at: "2026-12-08T12:00:00.000Z", ...MEMO }, ["네, 뺄게요."]]]);
      assert.equal(script("serve.mjs", ["--reply", "4", "다 뺐어요.", "fermata"], alone.root).code, 0);
      assert.deepEqual(JSON.parse(alone.read(TALK_PATH)).talk[0].replies.map((r) => r.text), ["네, 뺄게요.", "다 뺐어요."]);
    } finally {
      alone.remove();
    }
  });

  test("how far the agent has read: 0 until --notes or --wait prints notes, then the last id printed, in GET and in the answer to the page's POST; the open pages are told, with no id; --done takes it back to 0", async () => {
    reset();
    const readOf = async (query = "") => JSON.parse(String((await get(`${notesUrl()}${query}`)).body)).read;
    assert.equal(JSON.parse(String((await post({ notes: [EDIT, MEMO] })).body)).read, 0);
    assert.equal(await readOf(), 0);
    const page = followEvents(`${base}__fermata/events`);
    try {
      await sleep(300);
      assert.equal((await notes("--notes", "fermata")).code, 0);
      assert.equal(await readOf(), 2);
      assert.ok(await until(() => page.events.some((event) => event.read === 2)), JSON.stringify(page.events));
      // No id: a page back after a break is sent the last --show by its id, which this mustn't be.
      assert.deepEqual(page.raw.filter((text) => text.includes('"read"')), ['data: {"read":2}']);
      // A memo after it isn't read yet; --wait prints it, and the pages are told.
      const later = JSON.parse(String((await post({ notes: [{ screen: "S-02", memo: "later" }] })).body));
      assert.deepEqual([later.read, later.notes.map((note) => note.id)], [2, [1, 2, 3]]);
      assert.equal((await notes("--wait", "fermata", "--for", "1")).lines.length, 4);
      assert.equal(await readOf("?wait=1"), 3);
      assert.ok(await until(() => page.events.some((event) => event.read === 3)), JSON.stringify(page.events));
      // --done clears what was read: none of what comes after is read.
      assert.equal((await notes("--done", "fermata")).code, 0);
      assert.equal(await readOf(), 0);
    } finally {
      page.close();
    }
    reset();
  });

  test("POST /__fermata/read comes from serve.mjs only: from a page, or without its header, it is refused and no page is told; a server's note whose port doesn't answer doesn't hold --notes up", async () => {
    reset();
    const port = new URL(base).port;
    const postRead = (headers) => get(`${base}__fermata/read`, { method: "POST", headers });
    const page = followEvents(`${base}__fermata/events`);
    try {
      await sleep(300);
      for (const headers of [
        { "X-Fermata": "read", Origin: `http://127.0.0.1:${port}` },
        { "X-Fermata": "read", Origin: "http://example.com" },
        {},
        { "X-Fermata": "notes" },
        { "X-Fermata": "read", Host: `example.com:${port}` },
      ]) {
        const res = await postRead(headers);
        assert.equal(res.status, 403, `${JSON.stringify(headers)}: ${res.body}`);
      }
      await sleep(200);
      assert.ok(!page.events.some((event) => "read" in event), JSON.stringify(page.events));
      const told = await postRead({ "X-Fermata": "read" });
      assert.equal(told.status, 200);
      assert.deepEqual(JSON.parse(String(told.body)), { read: 0, pages: 1 });
      assert.ok(await until(() => page.events.some((event) => event.read === 0)));
    } finally {
      page.close();
    }
    const alone = project("spec");
    try {
      alone.write(NOTES_PATH, JSON.stringify({ notes: [{ id: 1, at: "2026-12-08T12:00:00.000Z", ...MEMO }] }));
      const gone = await freePort();
      alone.write(`fermata/.serve/servers/${gone}.json`, JSON.stringify({ port: gone, pid: 999999 }));
      const run = await scriptAsync("serve.mjs", ["--notes", "fermata"], { cwd: alone.root });
      assert.equal(run.code, 0, run.err);
      assert.deepEqual(run.lines, ["fermata notes: 1 from the page (fermata/)", "1  S-01 part 2, memo: 이 버튼은 빼 주세요"]);
      assert.ok(run.ms < 5000, `took ${run.ms} ms`);
      assert.equal(alone.read(READ_PATH), "1\n");
    } finally {
      alone.remove();
    }
  });

  test("--done marks the memos it clears done in the talk, answered or not, through the server and without one; a memo it keeps isn't, nor is a talk it can't read", async () => {
    reset();
    assert.equal((await post({ notes: [EDIT, MEMO, { screen: "S-02", memo: "Who sees it?" }] })).status, 200);
    assert.equal((await notes("--reply", "3", "Everyone.", "fermata")).code, 0);
    assert.equal((await notes("--notes", "fermata")).code, 0);
    assert.equal((await post({ notes: [{ screen: "S-02", memo: "later" }] })).status, 200);
    assert.equal((await notes("--done", "fermata")).code, 0);
    const marked = talk();
    assert.deepEqual(marked.map((entry) => [entry.id, typeof entry.done]), [[2, "string"], [3, "string"], [4, "undefined"]]);
    for (const entry of marked.slice(0, 2)) assert.ok(!Number.isNaN(Date.parse(entry.done)) && entry.done.endsWith("Z"), entry.done);
    assert.deepEqual(marked[1].replies.map((r) => r.text), ["Everyone."], "its answer stays");
    // The next --done marks the one left; those marked keep their time.
    assert.equal((await notes("--done", "fermata")).code, 0);
    const again = talk();
    assert.deepEqual(again.slice(0, 2).map((entry) => entry.done), [marked[0].done, marked[1].done]);
    assert.equal(typeof again[2].done, "string");
    reset();

    const alone = project("spec");
    const at = "2026-12-08T12:00:00.000Z";
    try {
      alone.write(NOTES_PATH, JSON.stringify({ notes: [{ id: 1, at, ...MEMO }, { id: 2, at, ...EDIT }] }));
      alone.write(TALK_PATH, JSON.stringify({ talk: [{ id: 1, at, ...MEMO, replies: [] }] }));
      const run = script("serve.mjs", ["--done", "fermata"], alone.root);
      assert.equal(run.code, 0, run.err);
      const [entry] = JSON.parse(alone.read(TALK_PATH)).talk;
      assert.ok(!Number.isNaN(Date.parse(entry.done)), JSON.stringify(entry));
      alone.write(NOTES_PATH, JSON.stringify({ notes: [{ id: 3, at, ...MEMO }] }));
      alone.write(TALK_PATH, "{ not json");
      const bad = script("serve.mjs", ["--done", "fermata"], alone.root);
      assert.equal(bad.code, 0, bad.err);
      assert.deepEqual(bad.lines, ["fermata notes: cleared 1 from fermata/"]);
      assert.equal(alone.read(TALK_PATH), "{ not json");
    } finally {
      alone.remove();
    }
  });

  test("a memo that adds a number, or asks for something where the user pressed, is kept as checked and printed as a request to add; one in a numbered part says which", async () => {
    reset();
    const ADD = { screen: "S-01", add: { n: 6, path: "0>2", tag: "BUTTON", class: "wf-button  is-primary", text: "Save\nit", rect: [16, 120.4, 343, 40], setup: true, state: "failed" }, memo: "Saves the plan" };
    const IN = { screen: "S-01", add: { n: "7", path: "1>0>0", tag: "strong", text: "데미안", inside: 2, rect: [28, 100, 50, 24], setup: true }, memo: "The book's title" };
    const HERE = { screen: "S-02", add: { at: [60.2, 287], path: "1" }, memo: "Show who comes" };
    const ROOT = { screen: "S-02", add: { at: [10, 20] }, memo: "A title here" };
    for (const bad of [
      { screen: "S-01", add: ADD.add }, // no memo
      { ...ADD, part: "2" },
      { ...ADD, add: [] },
      { ...ADD, add: { ...ADD.add, n: "x" } },
      { ...ADD, add: { ...ADD.add, at: [1, 2] } },
      { ...ADD, add: { ...ADD.add, path: undefined } },
      { ...ADD, add: { ...ADD.add, path: "0>a" } },
      { ...ADD, add: { ...ADD.add, tag: "<b>" } },
      { ...ADD, add: { ...ADD.add, class: "c".repeat(201) } },
      { ...ADD, add: { ...ADD.add, text: "가".repeat(201) } },
      { ...ADD, add: { ...ADD.add, rect: [1, 2, 3] } },
      { ...ADD, add: { ...ADD.add, rect: [1, 2, 3, "4"] } },
      { ...ADD, add: { ...ADD.add, rect: [1, 2, 3, 1e9] } },
      { ...ADD, add: { ...ADD.add, setup: false } },
      { ...ADD, add: { ...ADD.add, state: "" } },
      { ...ADD, add: { ...ADD.add, colour: "red" } },
      { ...IN, add: { ...IN.add, inside: "x" } },
      { ...IN, add: { ...IN.add, inside: "12345" } },
      { ...IN, add: { ...IN.add, inside: null } },
      { ...HERE, add: { ...HERE.add, tag: "p" } },
      { ...HERE, add: { ...HERE.add, inside: "2" } },
      { ...HERE, add: { at: [1] } },
      { ...EDIT, add: HERE.add },
      { screen: "S-01", part: "2", question: "Q?", answer: "A", add: HERE.add },
    ]) {
      const res = await post({ notes: [bad] });
      assert.equal(res.status, 400, `${JSON.stringify(bad)}: ${res.body}`);
    }
    assert.equal(kept().length, 0);
    assert.equal((await post({ notes: [ADD, HERE, ROOT, IN] })).status, 200);
    assert.deepEqual(kept().map(({ id, at, ...note }) => note), [
      { screen: "S-01", add: { n: "6", path: "0>2", tag: "button", class: "wf-button is-primary", text: "Save it", rect: [16, 120, 343, 40], setup: true, state: "failed" }, memo: "Saves the plan" },
      { screen: "S-02", add: { at: [60, 287], path: "1" }, memo: "Show who comes" },
      { screen: "S-02", add: { at: [10, 20] }, memo: "A title here" },
      { screen: "S-01", add: { n: "7", path: "1>0>0", tag: "strong", text: "데미안", inside: "2", rect: [28, 100, 50, 24], setup: true }, memo: "The book's title" },
    ]);
    assert.deepEqual(talk().map((entry) => entry.add.n || entry.add.at.join()), ["6", "60,287", "10,20", "7"]);
    const run = await notes("--notes", "fermata");
    assert.deepEqual(run.lines, [
      "fermata notes: 4 from the page (fermata/)",
      '1  S-01, add number 6 to button.wf-button.is-primary "Save it" (state "failed", html 0>2 drawn by setup, box 16,120,343,40), memo: Saves the plan',
      "2  S-02, add at 60,287 (html 1), memo: Show who comes",
      "3  S-02, add at 10,20, memo: A title here",
      '4  S-01, add number 7 to strong "데미안" inside 2 (html 1>0>0 drawn by setup, box 28,100,50,24), memo: The book\'s title',
    ]);
    const answered = await notes("--reply", "1", "Part 6 is the Save button now.", "fermata");
    assert.deepEqual(answered.lines, ["fermata reply: answered memo 1 (S-01, add number 6); no page is open"]);
    reset();
  });

  test("bad arguments to --notes, --wait and --done end with exit 2", () => {
    const cases = [
      [["--for", "3"], /--for needs --wait/],
      [["--notes", "--for", "3"], /--for needs --wait/],
      [["--wait", "--for", "abc"], /--for takes seconds, from 0 to 86400, not "abc"/],
      [["--wait", "--for"], /an option is missing its value/],
      [["--notes", "--done"], /use one of --notes, --wait, --done and --reply/],
      [["--reply", "1", "Yes", "--done"], /use one of --notes, --wait, --done and --reply/],
      [["--reply", "1"], /an option is missing its value/],
      [["--reply"], /an option is missing its value/],
      [["--reply", "x", "Yes"], /--reply takes a memo's id, as --notes prints it, then the answer, not "x"/],
      [["--reply", "1", "  "], /--reply's answer takes 1 to 2000 characters/],
      [["--reply", "1", "Yes", "--app", "http://localhost:5173"], /use --reply with the folder only/],
      [["--done", "--app", "http://localhost:5173"], /use --done with the folder only/],
      [["--wait", "--port", "4747"], /use --wait with the folder only and --for/],
      [["--notes", "--open"], /use --notes with the folder only/],
      [["--wait", "--open"], /use --wait with the folder only and --for/],
      [["--done", "fermata", "--open"], /use --done with the folder only/],
      [["--reply", "1", "Yes", "--open"], /use --reply with the folder only/],
      [["--notes", "nowhere"], /can't read nowhere[\\/]index\.html/],
    ];
    for (const [args, message] of cases) {
      const run = script("serve.mjs", args, p.root);
      assert.equal(run.code, 2, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, message, args.join(" "));
    }
  });
});

test("bad arguments end with exit 2 and say what is wrong", () => {
  const p = project("spec");
  try {
    const cases = [
      [["--n", "3"], /--n needs --show/],
      [["--show", "http://127.0.0.1:1/#S-01", "--n", "x"], /--n takes a part's number, such as 3, not "x"/],
      [["--show", "not an address"], /--show takes the page's address with a screen/],
      [["--show", "http://127.0.0.1:1/#S-01", "--background"], /use --show with --n only/],
      [["--show", "http://127.0.0.1:1/#S-01", "--open"], /use --show with --n only/],
      [["--stop", "fermata", "--port", "4747"], /use --stop with the folder only/],
      [["--stop", "fermata", "--open"], /use --stop with the folder only/],
      [["fermata", "--open=yes"], /unknown argument --open=yes/],
      [["fermata", "--port", "abc"], /--port takes a number from 1 to 65535, not "abc"/],
      [["fermata", "--port", "70000"], /--port takes a number from 1 to 65535, not "70000"/],
      [["fermata", "--run", "npm run dev"], /--run needs --app/],
      [["fermata", "--app", "localhost:5173"], /--app takes the app's address, such as http:\/\/localhost:5173, not "localhost:5173"/],
      [["fermata", "--app"], /an option is missing its value/],
      [["fermata", "--nope"], /unknown argument --nope/],
      [["nowhere"], /can't read nowhere[\\/]index\.html/],
    ];
    for (const [args, message] of cases) {
      const run = script("serve.mjs", args, p.root);
      assert.equal(run.code, 2, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, message, args.join(" "));
    }
  } finally { p.remove(); }
});
