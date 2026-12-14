#!/usr/bin/env node
// fermata serve: the spec page on a local server, beside the running app.
//   node <skill>/scripts/serve.mjs [dir] [--app http://localhost:5173 [--run "npm run dev"]] [--port 4747] [--background]
//   node <skill>/scripts/serve.mjs --show http://localhost:4747/#S-04 [--n 3]
//   node <skill>/scripts/serve.mjs --stop [dir]
//   node <skill>/scripts/serve.mjs --notes [dir]
//   node <skill>/scripts/serve.mjs --wait [dir] [--for 1500]
//   node <skill>/scripts/serve.mjs --done [dir]
//   node <skill>/scripts/serve.mjs --reply 4 "answer" [dir]
// dir defaults to ./fermata. It serves only the files in dir, and none whose name or folder's name
// starts with a dot (.serve/, .look/), on 127.0.0.1, at port 4747 or the next free one, prints
// the page's address and runs until Ctrl+C. index.html goes out with a meta
// tag that lets the page follow --show and send notes, and with --app another that holds the
// app's address (the file itself stays as it is): screens the app has today then get Spec | Live
// above the device, and Live shows the app at the screen's `url` (or its `route`, when it starts
// with / and has no parameters). With an app on localhost or 127.0.0.1 the page's address uses
// the same name, so the app in the frame is on the page's site and keeps its login cookies.
// --run starts the app with that shell command, from this folder, when nothing answers at --app,
// waits up to 60 s for it to answer, and stops it when the server stops; an app that already
// answers is never started or stopped, and it says so, with that page's title, since it may be
// another project's app. The app's output goes to dir/.serve/app.log.
// --background starts the server apart from this command and the tool that ran it, prints what it
// would print, and returns. The server's own output goes to dir/.serve/serve.log, and it stops,
// with the app it started, once no page has been open for 30 minutes. A server already serving
// dir beside the same app, with the app answering, is used as it is; one started with
// --background for another app, or whose app is down, is stopped first.
// --show moves every open page to a screen (the printed address plus #S-04), and a page opened
// later starts there; --n makes a numbered part stand out.
// --stop stops every server serving dir, with the apps they started, and waits for their
// processes to end, so the folder is free once it returns.
// Finding the servers serving dir (--stop, --wait, --done, and --background before it starts
// one): each server notes its port and pid in dir/.serve/servers/<port>.json once it listens, and
// removes the note when it stops. A note counts only when that port's /__fermata/info names the
// same folder; one that doesn't answer, or names another, is removed. With no note at all (a
// server an earlier version started), they are looked for from port 4747 on, as they start.
// Notes: on a page opened at the server's address, the user can change the description table's
// text and answer the questions written there (`unsure`), by picking a choice or writing an
// answer, and Send posts them to /__fermata/notes (with the header X-Fermata: notes, from the
// page's own address only); the page's talk box posts a memo the same way as it is sent: a
// question or request about a part, the screen, or an element to give a number to (`add`). The
// server adds an id and the time to each and keeps them in dir/.serve/notes.json until the agent
// is done with them, with a copy in dir/notes.md while there are any, so an agent looking in the
// folder sees them, and a notes.md line in dir/.gitignore (made if there is none, never taken
// out), so git leaves the copy out; GET /__fermata/notes lists them, and with ?wait=60 waits up to
// 60 s for one.
// The page never changes a spec file.
// Talk: each memo is also kept in dir/.serve/talk.json, which --done keeps, marking the memos it
// clears done (with the time), with the answers --reply gives it; GET /__fermata/talk lists them,
// for the page's talk box. --reply adds an answer through each server serving dir (POST
// /__fermata/reply, with the header X-Fermata: reply and no Origin, which a browser sends with
// every POST, so no page can answer), which tells its open pages; with none, in the file itself.
// --notes prints the notes in that file, one line each, with or without a server. --wait waits on
// the server serving dir until there is one, for at most --for seconds (1500 by default), then
// prints them as --notes does, or says there are none yet. --done clears the notes --notes or
// --wait printed last (all of them when neither ran since the last --done), keeping any that
// came in after (notes.md is written again with those, or removed), and tells the open pages to
// reload, so they show the spec as now written.
// How far the agent has read: the id of the last note --notes or --wait printed, which they keep
// in dir/.serve/notes-read and --done removes (0 without it: every note there came in after).
// GET /__fermata/notes says it ({ notes, folder, read }), and so does the answer to the page's
// POST, with the talk. Once --notes or --wait printed notes, each server its notes in
// .serve/servers/ name is told (POST /__fermata/read, with the header X-Fermata: read and no
// Origin, as --reply's) and tells its open pages ({ read }), so a page tells a memo the agent has
// read from one it hasn't.
// --reply 4 "answer" answers memo 4 (the id --notes prints): the open pages show it in the talk
// box of its part or screen.
// Exit codes: 0 done, 1 no free port (each port tried is in use or, from 1024 up, not allowed), or
// a port can't be listened on for another reason (under 1024, not allowed), or the background
// server didn't start, or --show found no server, or --stop left one running, or --wait found no
// server serving dir, or lost it, or found one that takes no notes, or the notes file can't be
// read, or --reply found no memo of that id, or can't read or write the talk,
// 2 bad arguments, or the folder's index.html can't be read, or --show names
// a screen it doesn't have, or its address isn't a fermata server.
// Node 18+, no dependencies.

import { spawn, spawnSync } from "node:child_process";
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { connect } from "node:net";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = [
  "usage: node <skill>/scripts/serve.mjs [dir] [--app http://localhost:5173 [--run \"npm run dev\"]] [--port 4747] [--background]",
  "       node <skill>/scripts/serve.mjs --show http://localhost:4747/#S-04 [--n 3]",
  "       node <skill>/scripts/serve.mjs --stop [dir]",
  "       node <skill>/scripts/serve.mjs --notes [dir]",
  "       node <skill>/scripts/serve.mjs --wait [dir] [--for 1500]",
  "       node <skill>/scripts/serve.mjs --done [dir]",
  "       node <skill>/scripts/serve.mjs --reply 4 \"answer\" [dir]",
].join("\n");
const SCRIPT = fileURLToPath(import.meta.url);
const SKILL = resolve(dirname(SCRIPT), "..");
const PORT = 4747;
const PORT_TRIES = 30;
const PING_MS = 20000; // a comment line now and then keeps each page's stream open
const IDLE_MS = 30 * 60 * 1000; // a background server stops once no page has been open this long
const IDLE_TEXT = IDLE_MS % 60000 ? `${IDLE_MS / 1000} s` : `${IDLE_MS / 60000} minutes`;
const APP_WAIT_MS = 60000; // for the app --run started; --background as a whole fits a tool's 2 minutes
const START_WAIT_MS = 90000; // for the server --background started
const EVENTS = "/__fermata/events";
const SHOW = "/__fermata/show";
const INFO = "/__fermata/info";
const STOP = "/__fermata/stop";
const NOTES = "/__fermata/notes";
const DONE = "/__fermata/done";
const TALK = "/__fermata/talk";
const REPLY = "/__fermata/reply";
const READ = "/__fermata/read";
const NOTES_BYTES = 64 * 1024; // the most a page may send at once
const REPLY_BYTES = 16 * 1024; // the most --reply sends
const NOTES_MAX = 500; // notes in one send
const NOTE_CHARS = 2000; // the most characters in one note's text, and in an answer
const ADD_CHARS = 200; // the most characters of an element's class and text, in a memo's add
const WAIT_S = 1500; // --wait's default: under a background server's 30 minutes without a page
const WAIT_MOST_S = 86400;
const WAIT_STEP_S = 60; // --wait asks in steps, each well inside fetch's own time limits
// What a note may change, and where: a screen's, a line of a screen's or a part's, a part's, a
// line of a part's, an outcome's (a part's, or the screen's own: no part).
const FIELDS = {
  name: "screen or part", purpose: "screen", pre: "screen or part line",
  desc: "line", rules: "line", default: "line", data: "line", process: "line", example: "line",
  when: "outcome", text: "outcome", message: "outcome",
};
const SCREEN_ID = /^[\w.-]{1,40}$/; // as --show reads a screen
const PART = /^\d{1,4}$/; // as --n reads a part
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};
// Only this machine's names for the server, so a site can't reach it under a name of its own.
const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
// This run is the server --background started: it reports back over IPC, not to a terminal.
const BACKGROUND = process.env.FERMATA_SERVE_BACKGROUND === "1" && typeof process.send === "function";
delete process.env.FERMATA_SERVE_BACKGROUND; // not passed on to the app

// Ends the run with an exit code, as the other scripts do (main() returns, exitCode is set).
class Stop { constructor(code, lines) { this.code = code; this.lines = lines; } }
function stop(code, ...lines) { throw new Stop(code, lines); }

const shown = (path) => relative(process.cwd(), path) || ".";
const read = (file) => { try { return readFileSync(file); } catch { return null; } };
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

try {
  process.exitCode = await main();
} catch (err) {
  if (!(err instanceof Stop)) throw err;
  for (const line of err.lines) console.error(line);
  process.exitCode = err.code;
  // The command waiting for this background server prints why it didn't start.
  if (BACKGROUND && process.connected) {
    process.send({ code: err.code, lines: err.lines.map((text) => ({ text, err: true })) }, () => { if (process.connected) process.disconnect(); });
  }
}

async function main() {
  // ---------- arguments ----------

  let dirArg = null;
  let app = null;
  let run = null;
  let portArg = null;
  let background = false;
  let stopping = false;
  let show = null;
  let n = null;
  let noting = null; // "notes", "wait", "done" or "reply"
  let forArg = null;
  let reply = null; // --reply's memo id and answer
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    const [flag, inline] = arg.startsWith("--") ? arg.split(/=(.*)/s, 2) : [arg];
    const value = () => (inline !== undefined ? inline : args[++i]);
    if (flag === "--app") app = value();
    else if (flag === "--run") run = value();
    else if (flag === "--port") portArg = value();
    else if (arg === "--background") background = true;
    else if (arg === "--stop") stopping = true;
    else if (flag === "--show") show = value();
    else if (flag === "--n") n = value();
    else if (arg === "--notes" || arg === "--wait" || arg === "--done" || flag === "--reply") {
      if (noting !== null && noting !== flag.slice(2)) stop(2, "fermata serve: use one of --notes, --wait, --done and --reply", USAGE);
      noting = flag.slice(2);
      if (noting === "reply") reply = [value(), args[++i]];
    } else if (flag === "--for") forArg = value();
    else if (arg.startsWith("--") || dirArg !== null) stop(2, `fermata serve: unknown argument ${arg}`, USAGE);
    else dirArg = arg;
  }
  if ([app, run, portArg, show, n, forArg, ...(reply || [])].some((v) => v === undefined || v === "") || (run !== null && !run.trim())) stop(2, "fermata serve: an option is missing its value", USAGE);
  if (reply && !/^\d{1,9}$/.test(reply[0])) stop(2, `fermata serve: --reply takes a memo's id, as --notes prints it, then the answer, not ${JSON.stringify(reply[0])}`, USAGE);
  if (reply && (!plainText(reply[1]).trim() || chars(plainText(reply[1]).trim()) > NOTE_CHARS)) stop(2, `fermata serve: --reply's answer takes 1 to ${NOTE_CHARS} characters`, USAGE);
  if (n !== null && show === null) stop(2, "fermata serve: --n needs --show", USAGE);
  if (n !== null && !/^\d{1,4}$/.test(n)) stop(2, `fermata serve: --n takes a part's number, such as 3, not ${JSON.stringify(n)}`, USAGE);
  if (forArg !== null && noting !== "wait") stop(2, "fermata serve: --for needs --wait", USAGE);
  if (forArg !== null && (!/^\d{1,5}$/.test(forArg) || Number(forArg) > WAIT_MOST_S)) stop(2, `fermata serve: --for takes seconds, from 0 to ${WAIT_MOST_S}, not ${JSON.stringify(forArg)}`, USAGE);
  if (noting !== null) {
    if (app !== null || run !== null || portArg !== null || background || stopping || show !== null) {
      stop(2, `fermata serve: use --${noting} with the folder only${noting === "wait" ? " and --for" : ""}`, USAGE);
    }
    const dir = resolve(dirArg || "fermata");
    if (read(join(dir, "index.html")) == null) stop(2, `fermata serve: can't read ${shown(dir)}/index.html`, USAGE);
    if (noting === "notes") return printNotes(dir);
    if (noting === "wait") return waitForNotes(dir, forArg === null ? WAIT_S : Number(forArg));
    if (noting === "reply") return replyToMemo(dir, Number(reply[0]), plainText(reply[1]).trim());
    return doneWithNotes(dir);
  }
  if (show !== null) {
    if (dirArg !== null || app !== null || run !== null || portArg !== null || background || stopping) stop(2, "fermata serve: use --show with --n only", USAGE);
    return showScreen(show, n);
  }
  if (stopping) {
    if (app !== null || run !== null || portArg !== null || background) stop(2, "fermata serve: use --stop with the folder only", USAGE);
    return stopServers(resolve(dirArg || "fermata"));
  }
  if (run !== null && app === null) stop(2, "fermata serve: --run needs --app, the address the app answers at", USAGE);
  if (app !== null && !/^https?:\/\/[^/\s]/i.test(app)) stop(2, `fermata serve: --app takes the app's address, such as http://localhost:5173, not ${JSON.stringify(app)}`, USAGE);
  let appUrl = null;
  try { appUrl = app === null ? null : new URL(app); } catch { stop(2, `fermata serve: can't read --app ${JSON.stringify(app)}`, USAGE); }
  const port = portArg === null ? PORT : Number(portArg);
  if (!/^\d+$/.test(portArg ?? "0") || port < 1 || port > 65535) stop(2, `fermata serve: --port takes a number from 1 to 65535, not ${JSON.stringify(portArg)}`, USAGE);

  const dir = resolve(dirArg || "fermata");
  if (read(join(dir, "index.html")) == null) stop(2, `fermata serve: can't read ${shown(dir)}/index.html`, USAGE);
  const root = realpathSync(dir);
  const index = realpathSync(join(dir, "index.html"));
  const appBase = app === null ? "" : app.replace(/\/+$/, "");

  if (background) return startBackground({ dir, root, app, appBase, run, portArg, port });

  // index.html as sent: the meta tags right after <head>.
  const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const metas = [
    `<meta name="fermata-events" content="${EVENTS}">`,
    appBase && `<meta name="fermata-app" content="${escape(appBase)}">`,
  ].filter(Boolean).join("\n  ");
  const withMetas = (html) => {
    const head = html.match(/<head\b[^>]*>/i);
    if (!head) return `${metas}\n${html}`;
    const at = head.index + head[0].length;
    return `${html.slice(0, at)}\n  ${metas}${html.slice(at)}`;
  };

  // ---------- requests ----------

  // The file in dir for a path, or null: outside dir (.., %2e%2e, a link out of it), hidden (a
  // name that starts with a dot, as .serve/ and .look/ do, or a folder of such a name on the way),
  // or no such file.
  const hidden = (path) => relative(root, path).split(sep).some((name) => name.startsWith("."));
  function fileFor(pathname) {
    let path;
    try { path = decodeURIComponent(pathname); } catch { return null; }
    if (path.includes("\0")) return null;
    path = join(root, path);
    if (path !== root && !path.startsWith(root + sep)) return null;
    if (hidden(path)) return null;
    try {
      if (statSync(path).isDirectory()) path = join(path, "index.html");
      const real = realpathSync(path);
      if (!real.startsWith(root + sep) || hidden(real) || !statSync(real).isFile()) return null;
      return real;
    } catch {
      return null;
    }
  }

  function send(req, res, status, type, body) {
    res.writeHead(status, {
      "Content-Type": type,
      "Content-Length": Buffer.byteLength(body),
      "Cache-Control": "no-store", // a reload shows the screens as last written
      "X-Content-Type-Options": "nosniff",
    });
    res.end(req.method === "HEAD" ? undefined : body);
  }
  const sendJson = (req, res, status, value) => send(req, res, status, "application/json; charset=utf-8", `${JSON.stringify(value)}\n`);
  const sendText = (req, res, status, text) => send(req, res, status, "text/plain; charset=utf-8", `${text}\n`);

  // Open pages, each holding a stream of events: { screen, n }, each with a rising id. The ids
  // start at the clock, so a page that saw ids from an earlier run of the server can't match one.
  const pages = new Set();
  let lastId = Date.now();
  let lastEvent = null; // for pages that open later

  // A background server stops once no page has been open for IDLE_MS: the clock starts with the
  // server and each time the last page closes, and again on a --show or a look for servers
  // (/__fermata/info) while no page is open.
  let idle = null;
  let closing = null;
  const idleFromNow = () => {
    clearTimeout(idle);
    idle = BACKGROUND && !closing && !pages.size ? setTimeout(() => close(`no page was open for ${IDLE_TEXT}`), IDLE_MS) : null;
  };

  // A page that opens gets the last event at once; a page coming back after a break (its
  // Last-Event-ID) gets it only if it missed it, so a screen the user moved to since stays.
  function follow(req, res) {
    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive" });
    res.write("retry: 2000\n\n");
    if (lastEvent && req.headers["last-event-id"] !== String(lastEvent.id)) res.write(lastEvent.text);
    pages.add(res);
    idleFromNow();
    res.on("close", () => { pages.delete(res); idleFromNow(); });
  }

  // /__fermata/show?screen=S-04&n=3: tells every open page, keeps it for pages opened later, and
  // answers how many are open.
  function showOnPages(req, res, url) {
    const screen = url.searchParams.get("screen") || "";
    const part = url.searchParams.get("n");
    if (!/^[\w.-]{1,40}$/.test(screen) || !existsSync(join(root, "screens", `${screen}.js`))) {
      return sendJson(req, res, 404, { error: `no screen ${JSON.stringify(screen)} in ${shown(dir)}/screens/` });
    }
    if (part !== null && !/^\d{1,4}$/.test(part)) return sendJson(req, res, 400, { error: `n takes a part's number, not ${JSON.stringify(part)}` });
    const data = JSON.stringify(part === null ? { screen } : { screen, n: part });
    lastId += 1;
    lastEvent = { id: lastId, text: `id: ${lastId}\ndata: ${data}\n\n` };
    for (const page of pages) page.write(lastEvent.text);
    return sendJson(req, res, 200, { pages: pages.size });
  }

  // /__fermata/stop: answers, then stops the server and the app it started.
  function stopOnRequest(req, res) {
    res.once("finish", () => close("asked to stop"));
    sendJson(req, res, 200, { stopping: true, app: appRunning() ? appBase : null });
  }

  // ---------- notes from the page ----------

  const folder = `${basename(dir)}/`; // the page names the spec by it in the text it copies
  // GETs waiting with ?wait= for a note. They aren't pages: they keep no background server running.
  const waiters = new Set();

  // Answers a waiting GET with the notes there are now.
  function answerWaiter(waiter) {
    if (!waiters.delete(waiter)) return;
    clearTimeout(waiter.timer);
    let notes = [];
    try { notes = loadNotes(dir); } catch { /* answered as none; --notes says what is wrong */ }
    sendJson(waiter.req, waiter.res, 200, { notes, folder, read: readMark(dir) });
  }

  // GET /__fermata/notes: the notes kept now, and how far the agent has read them; with
  // ?wait=60, once there is one, or after 60 s.
  function listNotes(req, res, url) {
    const wait = url.searchParams.get("wait");
    if (wait !== null && (!/^\d{1,5}$/.test(wait) || Number(wait) > WAIT_MOST_S)) {
      return sendJson(req, res, 400, { error: `wait takes seconds, from 0 to ${WAIT_MOST_S}, not ${JSON.stringify(wait)}` });
    }
    let notes;
    try { notes = loadNotes(dir); } catch (err) { return sendJson(req, res, 500, { error: err.message }); }
    if (wait === null || Number(wait) === 0 || notes.length || req.method === "HEAD") return sendJson(req, res, 200, { notes, folder, read: readMark(dir) });
    const waiter = { req, res, timer: null };
    waiter.timer = setTimeout(() => answerWaiter(waiter), Number(wait) * 1000);
    waiters.add(waiter);
    // The one waiting went away: nothing to answer.
    res.once("close", () => { clearTimeout(waiter.timer); waiters.delete(waiter); });
  }

  // A POST refused: what is left of its body isn't read.
  function refuse(req, res, status, error) {
    res.setHeader("Connection", "close");
    sendJson(req, res, status, { error });
    req.resume();
  }

  // A POST's body as JSON, of at most `most` bytes, to `then`; refused when it is more, or isn't JSON.
  function readJson(req, res, most, what, then) {
    if (Number(req.headers["content-length"]) > most) return refuse(req, res, 413, `${what} take at most ${most} bytes`);
    const chunks = [];
    let size = 0;
    let over = false;
    req.on("data", (chunk) => {
      if (over) return;
      size += chunk.length;
      if (size > most) { over = true; refuse(req, res, 413, `${what} take at most ${most} bytes`); return; }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (over) return;
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch { return refuse(req, res, 400, `${what} come as JSON`); }
      then(body);
    });
  }

  // An entry of the talk, to every open page: a memo the user sent, or an answer --reply gave it.
  const tellTalk = (entry) => { const text = `data: ${JSON.stringify({ talk: entry })}\n\n`; for (const page of pages) page.write(text); };

  // POST /__fermata/notes from the page. Only the page itself gets here: a web page elsewhere
  // can't add the header, and a browser says where a request comes from (Origin). Nothing is
  // written unless every note in it is whole. Its memos go in the talk too. Answered with the
  // notes, the talk and how far the agent has read.
  function takeNotes(req, res) {
    if (req.headers["x-fermata"] !== "notes") return refuse(req, res, 403, "send notes from the page");
    const origin = req.headers.origin;
    if (origin !== undefined && !new RegExp(`^http://(localhost|127\\.0\\.0\\.1|\\[::1\\]):${at}$`, "i").test(origin)) {
      return refuse(req, res, 403, "send notes from the page at this server's address");
    }
    readJson(req, res, NOTES_BYTES, "notes", (body) => {
      const list = body && typeof body === "object" && !Array.isArray(body) && Object.keys(body).length === 1 ? body.notes : null;
      if (!Array.isArray(list) || !list.length || list.length > NOTES_MAX) return refuse(req, res, 400, `notes come as { "notes": [...] }, 1 to ${NOTES_MAX} of them`);
      const taken = [];
      for (const [i, value] of list.entries()) {
        const checked = checkNote(value, root);
        if (checked.error) return refuse(req, res, 400, `note ${i + 1}: ${checked.error}`);
        taken.push(checked.note);
      }
      let notes;
      let talk;
      let memos;
      try {
        notes = loadNotes(dir);
        try { talk = loadTalk(dir); } catch { talk = []; } // a talk that can't be read starts again
        // Ids rise past the talk's too, which --done keeps: a memo's id is never another's.
        let id = [...notes, ...talk].reduce((most, note) => Math.max(most, Number(note.id) || 0), 0);
        const now = new Date().toISOString();
        const added = taken.map((note) => ({ id: (id += 1), at: now, ...note }));
        notes = notes.concat(added);
        saveNotes(dir, notes);
        memos = added.filter((note) => note.memo != null).map((note) => ({ ...note, replies: [] }));
        if (memos.length) saveTalk(dir, (talk = talk.concat(memos)));
      } catch (err) {
        return sendJson(req, res, 500, { error: err.message });
      }
      for (const waiter of [...waiters]) answerWaiter(waiter);
      for (const memo of memos) tellTalk(memo);
      sendJson(req, res, 200, { notes, folder, talk, read: readMark(dir) });
    });
  }

  // POST /__fermata/read from --notes and --wait, once they printed notes: tells every open page
  // how far the agent has read, as dir/.serve/notes-read says, with no id, as the talk's and the
  // reload are sent. Never from a page, as --reply's. Answers what it told, and to how many.
  function readOnRequest(req, res) {
    if (req.headers["x-fermata"] !== "read") return refuse(req, res, 403, "what the agent read comes from serve.mjs --notes and --wait");
    if (req.headers.origin !== undefined) return refuse(req, res, 403, "what the agent read comes from serve.mjs --notes and --wait, not from a page");
    req.resume();
    const through = readMark(dir);
    const text = `data: ${JSON.stringify({ read: through })}\n\n`;
    for (const page of pages) page.write(text);
    sendJson(req, res, 200, { read: through, pages: pages.size });
  }

  // GET /__fermata/talk: every memo sent from the page, with its answers, for the talk box.
  function listTalk(req, res) {
    try { return sendJson(req, res, 200, { talk: loadTalk(dir) }); } catch (err) { return sendJson(req, res, 500, { error: err.message }); }
  }

  // POST /__fermata/reply from --reply: { id, text, at }, an answer to a memo. Never from a page:
  // a browser sends Origin with every POST. The same answer again (its time and text) is kept
  // once, so --reply can send it to each server serving dir.
  function takeReply(req, res) {
    if (req.headers["x-fermata"] !== "reply") return refuse(req, res, 403, "answers come from serve.mjs --reply");
    if (req.headers.origin !== undefined) return refuse(req, res, 403, "answers come from serve.mjs --reply, not from a page");
    readJson(req, res, REPLY_BYTES, "answers", (body) => {
      const keys = body && typeof body === "object" && !Array.isArray(body) ? Object.keys(body).sort().join() : "";
      const text = body && typeof body.text === "string" ? plainText(body.text).trim() : "";
      if (keys !== "at,id,text" || !Number.isInteger(body.id) || body.id < 1 || !text || chars(text) > NOTE_CHARS
        || typeof body.at !== "string" || body.at.length > 40 || Number.isNaN(Date.parse(body.at))) {
        return refuse(req, res, 400, `an answer comes as { "id": 4, "text": "…", "at": "<time>" }, its text 1 to ${NOTE_CHARS} characters`);
      }
      let entry;
      try { entry = addReply(dir, body.id, text, body.at); } catch (err) { return sendJson(req, res, err.code === "NO_MEMO" ? 404 : 500, { error: err.message }); }
      tellTalk(entry);
      sendJson(req, res, 200, { talk: entry, pages: pages.size });
    });
  }

  // POST /__fermata/done?through=7, from --done: clears the notes up to that id (all, without
  // one), and tells every open page to reload. The reload isn't kept for pages opened later.
  function doneOnRequest(req, res, url) {
    const through = url.searchParams.get("through");
    if (through !== null && !/^\d{1,9}$/.test(through)) return sendJson(req, res, 400, { error: `through takes a note's id, not ${JSON.stringify(through)}` });
    let cleared;
    try { cleared = clearNotes(dir, through === null ? null : Number(through)); } catch (err) { return sendJson(req, res, 500, { error: err.message }); }
    const text = `data: ${JSON.stringify({ reload: true })}\n\n`;
    for (const page of pages) page.write(text);
    return sendJson(req, res, 200, { ...cleared, pages: pages.size });
  }

  function onRequest(req, res) {
    if (!LOCAL_HOST.test(req.headers.host || "")) return sendText(req, res, 403, "fermata serve: open the page at the address it printed");
    // POSTs from --stop and --background, and from --done, --reply, --notes and --wait. A web page
    // can't add these headers here: the browser would ask the server first, and the server never
    // says yes.
    if (req.method === "POST" && req.url === STOP && req.headers["x-fermata"] === "stop") return stopOnRequest(req, res);
    const path = req.url.split("?", 1)[0];
    if (req.method === "POST" && path === NOTES) return takeNotes(req, res);
    if (req.method === "POST" && path === REPLY) return takeReply(req, res);
    if (req.method === "POST" && path === READ) return readOnRequest(req, res);
    if (req.method === "POST" && path === DONE && req.headers["x-fermata"] === "done") {
      let url;
      try { url = new URL(req.url, "http://localhost"); } catch { return sendText(req, res, 400, "fermata serve: can't read that address"); }
      return doneOnRequest(req, res, url);
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("Allow", "GET, HEAD");
      return sendText(req, res, 405, "fermata serve: only GET and HEAD");
    }
    let url;
    try { url = new URL(req.url, "http://localhost"); } catch { return sendText(req, res, 400, "fermata serve: can't read that address"); }
    if (url.pathname === SHOW || url.pathname === INFO) idleFromNow();
    if (url.pathname === EVENTS) return req.method === "GET" ? follow(req, res) : send(req, res, 200, "text/event-stream", "");
    if (url.pathname === SHOW) return showOnPages(req, res, url);
    if (url.pathname === NOTES) return listNotes(req, res, url);
    if (url.pathname === TALK) return listTalk(req, res);
    if (url.pathname === INFO) return sendJson(req, res, 200, { dir: root, app: appBase || null, address, background: BACKGROUND, pid: process.pid });
    const file = fileFor(url.pathname);
    if (!file) return sendText(req, res, 404, `fermata serve: no such file in ${shown(dir)}/`);
    const body = read(file);
    if (body == null) return sendText(req, res, 404, `fermata serve: can't read that file in ${shown(dir)}/`);
    if (file === index) return send(req, res, 200, TYPES[".html"], withMetas(body.toString("utf8")));
    return send(req, res, 200, TYPES[extname(file).toLowerCase()] || "application/octet-stream", body);
  }

  // ---------- the app --run started ----------

  let appChild = null;
  let appExit = null;
  const appLog = join(dir, ".serve", "app.log");

  // In its own process group (on Windows, its own tree), so the server can stop all of it.
  function startApp() {
    logFolder(dir);
    const out = openSync(appLog, "w");
    appChild = spawn(run, { shell: true, cwd: process.cwd(), detached: true, windowsHide: true, stdio: ["ignore", out, out] });
    closeSync(out);
    appChild.unref();
    appChild.once("exit", (code, signal) => { appExit = signal ? `ended by ${signal}` : `exit code ${code}`; });
    appChild.once("error", (err) => { appExit = err.message; });
  }

  // Something the command started still runs: a process in its group (on Windows, the command).
  function appRunning() {
    if (!appChild || appChild.pid === undefined) return false;
    if (process.platform === "win32") return appExit === null;
    try { process.kill(-appChild.pid, 0); return true; } catch { return false; }
  }

  // SIGTERM to the group, then SIGKILL to what is left after 3 s; on Windows, the whole tree at
  // once, then up to 3 s for the command to end, as its processes hold the folder they run in.
  // True when there was an app to stop.
  async function stopApp() {
    if (!appRunning()) return false;
    const pid = appChild.pid;
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
      for (const until = Date.now() + 3000; appRunning() && Date.now() < until;) await sleep(100);
      return true;
    }
    try { process.kill(-pid, "SIGTERM"); } catch { /* gone already */ }
    for (const until = Date.now() + 3000; appRunning() && Date.now() < until;) await sleep(100);
    if (appRunning()) {
      try { process.kill(-pid, "SIGKILL"); } catch { /* gone already */ }
      for (const until = Date.now() + 1000; appRunning() && Date.now() < until;) await sleep(100);
    }
    return true;
  }

  // ---------- listen: on 127.0.0.1, at the first free port ----------

  // The page's host name: the app's, when it is this machine's, so both are one site.
  const host = appUrl && /^(localhost|127\.0\.0\.1)$/i.test(appUrl.hostname) ? appUrl.hostname.toLowerCase() : "127.0.0.1";
  const listen = (server, at) => new Promise((done) => {
    server.once("error", done);
    server.listen(at, "127.0.0.1", () => { server.off("error", done); done(null); });
  });

  let server = null;
  let at = port;
  let blocked = null; // the last port from 1024 up that the system wouldn't let this listen on
  const last = Math.min(port + PORT_TRIES - 1, 65535);
  for (; at <= last; at++) {
    if (await answers("127.0.0.1", at) || (host === "localhost" && await answers("::1", at))) continue;
    const candidate = createServer(onRequest);
    const err = await listen(candidate, at);
    if (!err) { server = candidate; break; }
    // From 1024 up, a port the system won't allow is passed over as one in use: Windows can answer
    // EACCES, not EADDRINUSE, for a port another program holds for itself or one it keeps
    // reserved. Under 1024 it most likely needs rights this process hasn't (on macOS and Linux),
    // so it stops here, as any other error does.
    if (err.code === "EACCES" && at >= 1024) { blocked = err; continue; }
    if (err.code !== "EADDRINUSE") stop(1, `fermata serve: can't listen on 127.0.0.1:${at}: ${err.message}`);
  }
  if (!server) stop(1, `fermata serve: ports ${port}–${last} are all in use${blocked ? ` or blocked (${blocked.message})` : ""}; pass another --port`);
  const address = `http://${host}:${at}/`;
  // The note that this server serves dir, at this port, so --stop, --wait and --done find it.
  noteServer(dir, at);
  process.once("exit", () => forgetServer(dir, at));

  // Stopping: the app first, then the port, so a port that no longer answers means both are gone.
  const ping = setInterval(() => { for (const page of pages) page.write(": ping\n\n"); }, PING_MS);
  function close(why) {
    closing ??= (async () => {
      clearInterval(ping);
      clearTimeout(idle);
      for (const page of pages) page.end();
      pages.clear();
      // Waiting GETs end with their connections below; their timers mustn't keep this process.
      for (const waiter of waiters) clearTimeout(waiter.timer);
      waiters.clear();
      const appStopped = await stopApp();
      forgetServer(dir, at);
      server.close();
      if (server.closeAllConnections) server.closeAllConnections();
      console.log(`fermata serve: stopped${why ? ` (${why})` : ""}${appStopped ? ", with the app it started" : ""}`);
    })();
    return closing;
  }
  process.once("SIGINT", () => close(BACKGROUND ? "on SIGINT" : null));
  process.once("SIGTERM", () => close(BACKGROUND ? "on SIGTERM" : null));
  idleFromNow();

  // What a run at a terminal prints; a background server also keeps it for the command that started it.
  const told = [];
  const say = (text, err = false) => { (err ? console.error : console.log)(text); told.push({ text, err }); };

  say(`fermata serve: ${address} serves ${shown(dir)}/${appBase ? ` beside the app at ${appBase}` : ""}`);

  // Warnings, after the address: a page with another runtime can't follow --show or show Live,
  // and an app that doesn't answer leaves Live blank.
  const own = read(join(dir, "runtime", "fermata.js"));
  const skill = read(join(SKILL, "assets", "runtime", "fermata.js"));
  if (!own || !skill || !own.equals(skill)) {
    say(`fermata serve: ${shown(dir)}/runtime/ differs from the skill's; run node ${join(SKILL, "scripts", "init.mjs")} ${shown(dir)}`, true);
  }
  const answering = appBase ? await reaches(appBase, 5000) : false;
  // What answers there may not be this project's app: another project's on the same port.
  if (answering && run !== null) {
    const title = await titleAt(appBase, 5000);
    say(`fermata serve: ${appBase} already answers${title ? ` ("${title}")` : ""}, so --run started nothing; make sure it is this project's app`, true);
  } else if (appBase && !answering) {
    if (run === null) say(`fermata serve: can't reach ${appBase} yet; Live stays blank until the app runs`, true);
    else {
      startApp();
      let up = false;
      for (const until = Date.now() + APP_WAIT_MS; !up && !closing && appExit === null && Date.now() < until;) {
        up = await reaches(appBase, 2000);
        if (!up) await sleep(500);
      }
      if (!up && !closing && appExit !== null) {
        say(`fermata serve: the app's command ended (${appExit}) before ${appBase} answered; its output is in ${shown(appLog)}`, true);
      } else if (!up && !closing) {
        say(`fermata serve: ${appBase} doesn't answer after ${APP_WAIT_MS / 1000} s; the app's command still runs, writing to ${shown(appLog)}`, true);
      }
    }
  }

  if (BACKGROUND && process.connected) {
    process.send({ code: 0, lines: told, app: appRunning() }, () => { if (process.connected) process.disconnect(); });
  }
  return 0;
}

// ---------- --background: the server apart from this command, then back ----------

async function startBackground({ dir, root, app, appBase, run, portArg, port }) {
  // A server serving dir beside this app, with the app answering: use it as it is.
  const found = await findServers(root, port);
  const same = found.find((info) => (info.app || "") === appBase);
  if (same && (!appBase || await reaches(appBase, 5000))) {
    console.log(`fermata serve: ${same.address} serves ${shown(dir)}/${appBase ? ` beside the app at ${appBase}` : ""} (already running)`);
    return 0;
  }
  // Else a new one, in place of those started this way; one started at a terminal stays.
  await Promise.all(found.filter((info) => info.background).map(stopServer));

  // This script again, in a process of its own: its output to a file, never this command's
  // stdout or stderr, which a tool waits on until every process holding them ends.
  const log = join(logFolder(dir), "serve.log");
  const out = openSync(log, "w");
  const child = spawn(process.execPath, [
    SCRIPT, dir,
    ...(app === null ? [] : [`--app=${app}`]), ...(run === null ? [] : [`--run=${run}`]), ...(portArg === null ? [] : [`--port=${portArg}`]),
  ], {
    cwd: process.cwd(),
    detached: true,
    windowsHide: true,
    stdio: ["ignore", out, out, "ipc"],
    env: { ...process.env, FERMATA_SERVE_BACKGROUND: "1" },
  });
  closeSync(out);

  return new Promise((done) => {
    let over = false;
    const end = (code, lines, withApp = false) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      lines.forEach(({ text, err }, i) => {
        (err ? console.error : console.log)(text);
        if (i === 0 && code === 0) {
          console.log(`fermata serve: runs on its own${withApp ? ", with the app it started; both stop" : "; stops"} ${IDLE_TEXT} after the last page closes, or with node ${SCRIPT} --stop ${shown(dir)}`);
        }
      });
      if (child.connected) child.disconnect();
      child.unref();
      done(code);
    };
    // The log's last lines, a crash's stack frames left out so its message shows.
    const fromLog = () => String(read(log) || "").split("\n").filter((line) => line.trim() && !/^\s+at |^Node\.js v/.test(line)).slice(-5).map((text) => ({ text, err: true }));
    const timer = setTimeout(() => {
      child.kill();
      end(1, [{ text: `fermata serve: the server didn't start in ${START_WAIT_MS / 1000} s; see ${shown(log)}`, err: true }]);
    }, START_WAIT_MS);
    child.once("message", (message) => end(message.code, message.lines, message.app));
    child.once("exit", (code) => {
      const lines = fromLog();
      end(code || 1, lines.length ? lines : [{ text: "fermata serve: the server didn't start", err: true }]);
    });
    child.once("error", (err) => end(1, [{ text: `fermata serve: can't start the server: ${err.message}`, err: true }]));
  });
}

// ---------- --stop: every server serving a folder ----------

async function stopServers(dir) {
  let root = dir;
  try { root = realpathSync(dir); } catch { /* gone: as written */ }
  const found = await findServers(root, PORT);
  if (!found.length) {
    console.log(`fermata serve: nothing serves ${shown(dir)}/`);
    return 0;
  }
  let code = 0;
  for (const result of await Promise.all(found.map(stopServer))) {
    if (result.gone) {
      console.log(`fermata serve: stopped ${result.address}${result.stoppedApp ? `, with the app it started at ${result.stoppedApp}` : ""}`);
    } else {
      console.error(`fermata serve: ${result.address} still answers; it runs as process ${result.pid}`);
      code = 1;
    }
  }
  return code;
}

// The fermata servers serving the folder at root, each with its /__fermata/info and port: those
// its notes in .serve/servers/ name, or with no note there, those on the ports a server starting
// at `from` would try.
async function findServers(root, from) {
  const notes = serverNotes(root);
  if (notes.length) {
    const infos = await Promise.all(notes.map(async ({ file, port }) => {
      const info = await infoAt(port, 2000);
      if (info && info.dir === root) return { ...info, port };
      rmSync(file, { force: true }); // gone, or another folder's now
      return null;
    }));
    return infos.filter(Boolean);
  }
  const last = Math.min(from + PORT_TRIES - 1, 65535);
  const infos = await Promise.all(Array.from({ length: last - from + 1 }, async (_, i) => {
    const info = await infoAt(from + i, 1000);
    return info && info.dir === root ? { ...info, port: from + i } : null;
  }));
  return infos.filter(Boolean);
}

// What a fermata server at a port says of itself, or null.
async function infoAt(port, ms) {
  try {
    const reply = await fetch(`http://127.0.0.1:${port}${INFO}`, { signal: AbortSignal.timeout(ms) });
    if (!reply.ok) { await reply.body?.cancel(); return null; }
    const info = await reply.json();
    return info && typeof info === "object" ? info : null;
  } catch {
    return null;
  }
}

// dir/.serve/servers/<port>.json, for each server serving dir: { port, pid }.
function serversFolder(dir) { return join(dir, ".serve", "servers"); }
// Written whole to a temporary file, then moved over it, so a note is never read half written.
function noteServer(dir, port) {
  try {
    const folder = join(logFolder(dir), "servers");
    mkdirSync(folder, { recursive: true });
    const temp = join(folder, `${port}.${process.pid}.tmp`);
    writeFileSync(temp, `${JSON.stringify({ port, pid: process.pid })}\n`);
    renameSync(temp, join(folder, `${port}.json`));
  } catch { /* unnoted: found as an earlier version's server is */ }
}
function forgetServer(dir, port) {
  try { rmSync(join(serversFolder(dir), `${port}.json`), { force: true }); } catch { /* gone already */ }
}
// The notes there, each with its file and port. A file that isn't one doesn't count.
function serverNotes(dir) {
  let names = [];
  try { names = readdirSync(serversFolder(dir)); } catch { return []; }
  const notes = [];
  for (const name of names) {
    const file = join(serversFolder(dir), name);
    let port = null;
    try { port = JSON.parse(String(readFileSync(file))).port; } catch { /* not a note */ }
    if (Number.isInteger(port) && port >= 1 && port <= 65535 && name === `${port}.json`) notes.push({ file, port });
  }
  return notes;
}

// Asks a server to stop and waits up to 5 s for its port to go quiet (it stops its app first),
// then up to 5 s more for its process to end: the port closes before the process does, and until
// then the process holds the folder (on Windows a folder can't be removed while a process runs in
// it or has a file in it open, as the server has its log).
async function stopServer(info) {
  let stoppedApp = null;
  try {
    const reply = await fetch(`http://127.0.0.1:${info.port}${STOP}`, { method: "POST", headers: { "X-Fermata": "stop" }, signal: AbortSignal.timeout(2000) });
    stoppedApp = (await reply.json()).app || null;
  } catch { /* stopping already */ }
  for (const until = Date.now() + 5000; await answers("127.0.0.1", info.port);) {
    if (Date.now() > until) return { ...info, stoppedApp, gone: false };
    await sleep(200);
  }
  for (const until = Date.now() + 5000; running(info.pid) && Date.now() < until;) await sleep(100);
  return { ...info, stoppedApp, gone: true };
}

// A process with that pid still runs: the same check on every system. One the system won't let
// this process signal still runs. A server too old to give its pid counts as ended.
function running(pid) {
  if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return false;
  try { process.kill(pid, 0); return true; } catch (err) { return err.code === "EPERM"; }
}

// ---------- shared ----------

// Something already answers there. listen() alone misses a server on all addresses on some
// systems, and a server on ::1 that a browser would reach first for "localhost".
function answers(address, at) {
  return new Promise((done) => {
    const socket = connect({ host: address, port: at });
    socket.setTimeout(500);
    socket.once("connect", () => { socket.destroy(); done(true); });
    socket.once("timeout", () => { socket.destroy(); done(false); });
    socket.once("error", () => done(false));
  });
}

// The app gives any HTTP answer at all (a redirect counts, unfollowed).
async function reaches(address, ms) {
  try {
    const reply = await fetch(address, { redirect: "manual", signal: AbortSignal.timeout(ms) });
    await reply.body?.cancel();
    return true;
  } catch {
    return false;
  }
}

// The <title> of the page at an address, on one line and at most 60 characters, or null. Reads
// only as far as the title: a page may be long, or never end.
async function titleAt(address, ms) {
  const entities = { quot: '"', amp: "&", lt: "<", gt: ">", "#39": "'", nbsp: "\u00a0" };
  try {
    const reply = await fetch(address, { signal: AbortSignal.timeout(ms) });
    const reader = reply.body.getReader();
    const decoder = new TextDecoder();
    let head = "";
    for (let part; !/<\/title\s*>/i.test(head) && head.length < 200000 && !(part = await reader.read()).done;) {
      head += decoder.decode(part.value, { stream: true });
    }
    reader.cancel().catch(() => {});
    const m = head.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
    const text = m ? m[1].replace(/&(quot|amp|lt|gt|#39|nbsp);/g, (_, entity) => entities[entity]).replace(/\s+/g, " ").trim() : "";
    return !text ? null : text.length > 60 ? `${text.slice(0, 59)}…` : text;
  } catch {
    return null;
  }
}

// dir/.serve/, for the logs, kept out of the user's repository as Look keeps .look/.
function logFolder(dir) {
  const folder = join(dir, ".serve");
  mkdirSync(folder, { recursive: true });
  const ignore = join(folder, ".gitignore");
  if (String(read(ignore) || "").trim() !== "*") writeFileSync(ignore, "*\n");
  return folder;
}

// ---------- notes: dir/.serve/notes.json, and --notes, --wait and --done ----------

// Function declarations, not consts: main() runs before the module's later lines do.
function notesFile(dir) { return join(dir, ".serve", "notes.json"); }
// The id of the last note --notes or --wait printed, so --done keeps what came in after.
function readMarkFile(dir) { return join(dir, ".serve", "notes-read"); }
function chars(text) { return Array.from(text).length; }
// A note's text as kept and printed: its line breaks and tabs, and no other control character
// (ESC and the like act on the terminal that prints them). A break is \n.
function plainText(text) {
  // eslint-disable-next-line no-control-regex
  return String(text).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g, "");
}
// On one line: each run of spaces and breaks one space.
function oneLine(text) { return plainText(text).replace(/\s+/g, " ").trim(); }

// The notes kept for dir, in the order they came; none without the file. Throws on a file that
// isn't { "notes": [...] }.
function loadNotes(dir) {
  const bytes = read(notesFile(dir));
  if (bytes == null) return [];
  let value;
  try { value = JSON.parse(bytes.toString("utf8")); } catch (err) { throw new Error(`can't read ${shown(notesFile(dir))}: ${err.message}`); }
  if (!value || !Array.isArray(value.notes)) throw new Error(`can't read ${shown(notesFile(dir))}: it should hold { "notes": [...] }`);
  return value.notes;
}

// The notes, and while there are any, dir/notes.md: a copy in the spec folder itself, where an
// agent that lists the folder sees that notes wait, and what to do. Each file is written whole
// to a file in dir/.serve/, then moved over it: a write cut short leaves the old file.
function saveNotes(dir, notes) {
  const folder = logFolder(dir);
  const put = (name, to, text) => {
    const temp = join(folder, `${name}.${process.pid}.tmp`);
    writeFileSync(temp, text);
    renameSync(temp, to);
  };
  put("notes.json", join(folder, "notes.json"), `${JSON.stringify({ notes }, null, 2)}\n`);
  if (!notes.length) { rmSync(join(dir, "notes.md"), { force: true }); return; }
  // The notes in a block of their own: its fence longer than any run of backticks in them, so no
  // note ends it, and no line in it reads as a heading or as anything else.
  const lines = noteLines(notes, `${basename(dir)}/`).slice(1);
  const fence = "`".repeat(Math.max(3, ...lines.flatMap((line) => (line.match(/`+/g) || []).map((run) => run.length + 1))));
  ignoreNotesFile(dir);
  put("notes.md", join(dir, "notes.md"), [
    `# ${notes.length} note${notes.length === 1 ? "" : "s"} from the spec page, waiting`,
    "",
    `${fence}text`,
    ...lines,
    fence,
    "",
    "The user left these on the spec page: they are requests already made. Before any other work,",
    "apply them as \"Notes from the page\" in the fermata skill's SKILL.md says, then run",
    `\`${projectCommand(dir, `--done ${basename(dir)}`)}\`, which removes this file.`,
    "",
  ].join("\n"));
}

// notes.md holds what the user wrote on the page, so git leaves it out: dir/.gitignore gets a
// notes.md line, made if there is none. The file is only added to, with its own line breaks, and
// left as it is when it has the line already (notes.md or /notes.md) or can't be read. One that
// can't be written leaves the notes kept all the same.
function ignoreNotesFile(dir) {
  const file = join(dir, ".gitignore");
  let text = "";
  try {
    text = readFileSync(file, "utf8");
  } catch (err) {
    if (err.code !== "ENOENT") return;
  }
  if (text.split(/\r?\n/).some((line) => line.trim() === "notes.md" || line.trim() === "/notes.md")) return;
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  try {
    appendFileSync(file, `${text === "" || text.endsWith("\n") ? "" : eol}notes.md${eol}`);
  } catch { /* the notes are kept all the same */ }
}

// This script's command as run from the folder that holds dir (the project root), for a file
// written there: the path inside that folder, or a placeholder when the skill is outside it, so
// no file in the project names the user's own folders.
function projectCommand(dir, args) {
  let root = dirname(dir);
  let script = SCRIPT;
  try { root = realpathSync(root); script = realpathSync(SCRIPT); } catch { /* as written */ }
  const rel = relative(root, script);
  const inside = rel !== "" && rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
  const path = inside ? rel.split(sep).join("/") : "<path to the fermata skill>/scripts/serve.mjs";
  return `node ${/\s/.test(path) && inside ? `"${path}"` : path} ${args}`;
}

// ---------- talk: dir/.serve/talk.json, and --reply ----------

function talkFile(dir) { return join(dir, ".serve", "talk.json"); }

// Every memo sent from the page, in the order they came, each with the answers --reply gave it
// ({ at, text }); none without the file. Throws on a file that isn't { "talk": [...] }.
function loadTalk(dir) {
  const bytes = read(talkFile(dir));
  if (bytes == null) return [];
  let value;
  try { value = JSON.parse(bytes.toString("utf8")); } catch (err) { throw new Error(`can't read ${shown(talkFile(dir))}: ${err.message}`); }
  if (!value || !Array.isArray(value.talk)) throw new Error(`can't read ${shown(talkFile(dir))}: it should hold { "talk": [...] }`);
  return value.talk;
}

// Written whole to a file beside it, then moved over it.
function saveTalk(dir, talk) {
  const folder = logFolder(dir);
  const temp = join(folder, `talk.json.${process.pid}.tmp`);
  writeFileSync(temp, `${JSON.stringify({ talk }, null, 2)}\n`);
  renameSync(temp, talkFile(dir));
}

// Adds an answer to memo `id` and returns its entry. A memo still among the notes but not in the
// talk (a talk file removed) goes in it first. The same answer, at the same time, is kept once.
function addReply(dir, id, text, at) {
  let talk = loadTalk(dir);
  let entry = talk.find((e) => e && Number(e.id) === id);
  if (!entry) {
    const note = loadNotes(dir).find((n) => n && Number(n.id) === id);
    if (!note || note.memo == null) {
      const err = new Error(note ? `note ${id} isn't a memo; --reply answers memos` : `no memo ${id} from the page`);
      err.code = "NO_MEMO";
      throw err;
    }
    entry = { ...note, replies: [] };
    talk = talk.concat(entry).sort((a, b) => (Number(a && a.id) || 0) - (Number(b && b.id) || 0));
  }
  if (!Array.isArray(entry.replies)) entry.replies = [];
  if (!entry.replies.some((r) => r && r.at === at && r.text === text)) {
    entry.replies.push({ at, text });
    saveTalk(dir, talk);
  }
  return entry;
}

// Where a memo is, for a line: "S-01 part 2", "S-01", "S-01, add number 5".
function memoPlace(entry) {
  const add = entry.add && typeof entry.add === "object" ? entry.add : null;
  return `${oneLine(entry.screen)}${entry.part != null ? ` part ${oneLine(entry.part)}` : ""}${add ? `, add${add.n != null ? ` number ${oneLine(add.n)}` : ""}` : ""}`;
}

// --reply: through each server serving dir, so its pages show the answer; with none (or one too
// old to take answers), in the file itself.
async function replyToMemo(dir, id, text) {
  const root = realpathSync(dir);
  const at = new Date().toISOString();
  let entry = null;
  let pages = 0;
  let missing = null;
  for (const info of await findServers(root, PORT)) {
    try {
      const reply = await fetch(`http://127.0.0.1:${info.port}${REPLY}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Fermata": "reply" },
        body: JSON.stringify({ id, text, at }),
        signal: AbortSignal.timeout(5000),
      });
      const body = await reply.json().catch(() => null);
      if (reply.ok && body && body.talk) { entry = body.talk; pages += body.pages || 0; } else if (reply.status === 404 && body && body.error) missing = body.error;
    } catch { /* stopped: the file, below */ }
  }
  if (!entry && missing) stop(1, `fermata reply: ${missing}`);
  const told = Boolean(entry);
  if (!entry) {
    try { entry = addReply(dir, id, text, at); } catch (err) { stop(1, `fermata reply: ${err.message}`); }
  }
  console.log(`fermata reply: answered memo ${id} (${memoPlace(entry)})${told ? `; ${pages ? `${pages} open page${pages === 1 ? " shows" : "s show"} it` : "no page is open"}` : ""}`);
  return 0;
}

// Takes out the notes up to an id (every one, with null): { cleared, kept }. The memos taken out
// are marked done in the talk, answered or not.
function clearNotes(dir, through) {
  const notes = loadNotes(dir);
  const kept = through === null ? [] : notes.filter((note) => !(Number(note.id) <= through));
  if (kept.length !== notes.length || existsSync(notesFile(dir)) || existsSync(join(dir, "notes.md"))) saveNotes(dir, kept);
  const done = new Set(notes.filter((note) => note.memo != null && !kept.includes(note)).map((note) => Number(note.id)));
  if (done.size) markDone(dir, done);
  return { cleared: notes.length - kept.length, kept: kept.length };
}

// The talk's memos of those ids marked done, with the time, so the page shows the agent is done
// with them. A talk that can't be read or written stays as it is: the notes are cleared all the same.
function markDone(dir, ids) {
  try {
    const talk = loadTalk(dir);
    const at = new Date().toISOString();
    let marked = false;
    for (const entry of talk) {
      if (entry && typeof entry === "object" && ids.has(Number(entry.id)) && !entry.done) { entry.done = at; marked = true; }
    }
    if (marked) saveTalk(dir, talk);
  } catch { /* as it was */ }
}

// A memo's `add`, as it will be kept, or why it can't be: { add } or { error }. An element to give
// a number to: n, its new number; path, where it is in the screen's html (each element's place
// among its parent's elements, from 0, from the html's top, ">" between); its tag, class and text;
// inside, the number of the part it is in, if any; rect, its box on the screen [x, y, width,
// height]; setup: true when the screen's setup drew it; state, a state other than the first. A
// place pressed where there is no such element: at, the point on the screen [x, y]; path, the
// element it is in, if not the screen itself; state.
function checkAdd(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "add is an object" };
  const unknown = Object.keys(value).find((key) => !["n", "path", "tag", "class", "text", "inside", "rect", "setup", "state", "at"].includes(key));
  if (unknown) return { error: `add has no key ${JSON.stringify(unknown)}` };
  const short = (v, most) => typeof v === "string" && chars(v) <= most;
  const numbers = (v, count) => Array.isArray(v) && v.length === count && v.every((x) => typeof x === "number" && Number.isFinite(x) && Math.abs(x) <= 100000);
  const { path, state } = value;
  if (path !== undefined && (typeof path !== "string" || !/^(\d{1,4}(>\d{1,4}){0,63})?$/.test(path))) return { error: "add's path takes child places, such as 0>2>1" };
  if (state !== undefined && !(short(state, 100) && oneLine(state))) return { error: "add's state takes a state's key" };
  const kept = (more) => ({ add: { ...more, ...(state === undefined ? {} : { state: oneLine(state) }) } });
  if (value.n !== undefined) {
    const n = typeof value.n === "number" ? String(value.n) : value.n;
    if (typeof n !== "string" || !PART.test(n)) return { error: "add's n takes the new number" };
    if (value.at !== undefined) return { error: "add takes n, a new number, or at, a place pressed, not both" };
    if (!path) return { error: "add's path names the element" };
    if (typeof value.tag !== "string" || !/^[a-z][a-z0-9-]{0,39}$/i.test(value.tag)) return { error: "add's tag takes the element's tag" };
    if (value.class !== undefined && !short(value.class, ADD_CHARS)) return { error: `add's class takes at most ${ADD_CHARS} characters` };
    if (value.text !== undefined && !short(value.text, ADD_CHARS)) return { error: `add's text takes at most ${ADD_CHARS} characters` };
    const inside = typeof value.inside === "number" ? String(value.inside) : value.inside;
    if (inside !== undefined && (typeof inside !== "string" || !PART.test(inside))) return { error: "add's inside takes the number of the part it is in" };
    if (!numbers(value.rect, 4)) return { error: "add's rect takes [x, y, width, height]" };
    if (value.setup !== undefined && value.setup !== true) return { error: "add's setup is true, or left out" };
    const cls = value.class === undefined ? "" : oneLine(value.class);
    const text = value.text === undefined ? "" : oneLine(value.text);
    return kept({
      n, path, tag: value.tag.toLowerCase(), ...(cls ? { class: cls } : {}), ...(text ? { text } : {}),
      ...(inside === undefined ? {} : { inside }), rect: value.rect.map(Math.round), ...(value.setup ? { setup: true } : {}),
    });
  }
  if (!numbers(value.at, 2)) return { error: "add takes n, a new number, or at, a place pressed" };
  if (["tag", "class", "text", "inside", "rect", "setup"].some((key) => value[key] !== undefined)) return { error: "a place pressed has only at, path and state" };
  return kept({ at: value.at.map(Math.round), ...(path ? { path } : {}) });
}

// One note from the page, as it will be kept, or why it can't be: { note } or { error }. A screen
// is named as --show names one, and must have its file; text is 1 to NOTE_CHARS characters. An
// answer names its question (an `unsure`) by its text. A memo on the screen may have an `add`.
function checkNote(value, root) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "a note is an object" };
  const known = ["screen", "part", "outcome", "field", "line", "from", "to", "memo", "question", "answer", "add"];
  const unknown = Object.keys(value).find((key) => !known.includes(key));
  if (unknown) return { error: `no such key ${JSON.stringify(unknown)}` };
  const { screen, field, line } = value;
  const [outcome, from, to, memo, question, answer] = [value.outcome, value.from, value.to, value.memo, value.question, value.answer].map((v) => (typeof v === "string" ? plainText(v) : v));
  if (typeof screen !== "string" || !SCREEN_ID.test(screen) || !existsSync(join(root, "screens", `${screen}.js`))) {
    return { error: `no screen ${JSON.stringify(screen)} in screens/` };
  }
  const part = typeof value.part === "number" ? String(value.part) : value.part;
  if (part !== undefined && (typeof part !== "string" || !PART.test(part))) return { error: `part takes a part's number, not ${JSON.stringify(value.part)}` };
  const text = (v) => typeof v === "string" && v.trim() !== "" && chars(v) <= NOTE_CHARS;
  const at = { screen, ...(part === undefined ? {} : { part }) };
  if (value.add !== undefined && memo === undefined) return { error: "add comes with a memo" };
  if (question !== undefined || answer !== undefined) {
    if ([field, line, from, to, memo].some((v) => v !== undefined)) return { error: "an answer has only screen, part, outcome, question and answer" };
    if (outcome !== undefined && (typeof outcome !== "string" || outcome === "" || chars(outcome) > 200)) return { error: "outcome takes the outcome's id" };
    if (!text(question)) return { error: `question takes the question's text, 1 to ${NOTE_CHARS} characters` };
    if (!text(answer)) return { error: `answer takes text of 1 to ${NOTE_CHARS} characters` };
    return { note: { ...at, ...(outcome === undefined ? {} : { outcome }), question, answer } };
  }
  if (memo !== undefined) {
    if ([outcome, field, line, from, to].some((v) => v !== undefined)) return { error: "a memo has only screen, part or add, and memo" };
    if (!text(memo)) return { error: `memo takes text of 1 to ${NOTE_CHARS} characters` };
    if (value.add === undefined) return { note: { ...at, memo } };
    if (part !== undefined) return { error: "a memo with add is the screen's: no part" };
    const checked = checkAdd(value.add);
    return checked.error ? checked : { note: { screen, add: checked.add, memo } };
  }
  if (!Object.prototype.hasOwnProperty.call(FIELDS, field)) return { error: `field takes one of ${Object.keys(FIELDS).join(", ")}, not ${JSON.stringify(field)}` };
  const where = FIELDS[field];
  if (where === "screen" && part !== undefined) return { error: `${field} is the screen's: no part` };
  if (where === "line" && part === undefined) return { error: `${field} needs a part` };
  if (where === "outcome") {
    if (typeof outcome !== "string" || outcome === "" || chars(outcome) > 200) return { error: `${field} needs the outcome's id` };
  } else if (outcome !== undefined) return { error: `${field} has no outcome` };
  if (where.endsWith("line")) {
    if (!Number.isInteger(line) || line < 1 || line > 999) return { error: `${field} needs its line, from 1` };
  } else if (line !== undefined) return { error: `${field} has no line` };
  if (typeof from !== "string" || chars(from) > NOTE_CHARS) return { error: `from takes the text as it was, at most ${NOTE_CHARS} characters` };
  if (!text(to)) return { error: `to takes the new text, 1 to ${NOTE_CHARS} characters` };
  if (from === to) return { error: "to is the same as from" };
  return {
    note: {
      ...at,
      ...(outcome === undefined ? {} : { outcome }),
      field,
      ...(line === undefined ? {} : { line }),
      from,
      to,
    },
  };
}

// The notes as the agent reads them, one line each after a first line that counts them. The page
// copies its own notes in the same form (fermata.js), numbered from 1. Each note stays on its one
// line, with no control character, whatever its file holds.
function noteLines(notes, folder) {
  const quoted = (text) => JSON.stringify(plainText(text));
  const ids = notes.map((note) => oneLine(note.id));
  const width = Math.max(...ids.map((id) => id.length));
  return [
    `fermata notes: ${notes.length} from the page (${folder})`,
    ...notes.map((note, i) => {
      const place = `${oneLine(note.screen)}${note.part != null ? ` part ${oneLine(note.part)}` : ""}${note.outcome != null ? `, outcome ${quoted(note.outcome)}` : ""}`
        + (note.add && typeof note.add === "object" ? `, ${addLine(note.add)}` : "");
      const what = note.memo != null
        ? `memo: ${oneLine(note.memo)}`
        : note.question != null
          ? `answer: ${quoted(note.question)} → ${quoted(note.answer)}`
          : `${oneLine(note.field)}${note.line != null ? ` line ${oneLine(note.line)}` : ""}: ${quoted(note.from)} → ${quoted(note.to)}`;
      return `${ids[i].padEnd(width)}  ${place}, ${what}`;
    }),
  ];
}

// A memo's add, on its line: `add number 5 to button.wf-button "Save" (html 0>2>1, box 16,120,343,40)`,
// with `inside 2` before the brackets when it is in part 2, "drawn by setup" after the html place,
// or a state before it; or, a place pressed, `add at 120,340 (html 0>2)`. The page copies the same
// (fermata.js).
function addLine(add) {
  const quoted = (text) => JSON.stringify(oneLine(text));
  const list = (v) => [].concat(v == null ? [] : v).map(oneLine).join(",");
  const state = add.state != null ? [`state ${quoted(add.state)}`] : [];
  if (add.n != null) {
    const what = `${oneLine(add.tag)}${add.class != null ? oneLine(add.class).split(" ").filter(Boolean).map((c) => `.${c}`).join("") : ""}`;
    const where = [...state, `html ${oneLine(add.path)}${add.setup ? " drawn by setup" : ""}`, `box ${list(add.rect)}`];
    const inside = add.inside != null && oneLine(add.inside) ? ` inside ${oneLine(add.inside)}` : "";
    return `add number ${oneLine(add.n)} to ${what}${add.text != null && oneLine(add.text) ? ` ${quoted(add.text)}` : ""}${inside} (${where.join(", ")})`;
  }
  const where = [...state, ...(add.path ? [`html ${oneLine(add.path)}`] : [])];
  return `add at ${list(add.at)}${where.length ? ` (${where.join(", ")})` : ""}`;
}

// Notes printed: --done then clears up to the last of them. With no dir/.serve/, no server ever
// kept a note there, and a read makes no folder.
function markRead(dir, notes) {
  if (!notes.length && !existsSync(join(dir, ".serve"))) return;
  const last = notes.reduce((most, note) => Math.max(most, Number(note.id) || 0), 0);
  logFolder(dir);
  writeFileSync(readMarkFile(dir), `${last}\n`);
}

// How far the agent has read the notes: the id markRead wrote, or 0 with none (no --notes or
// --wait since the last --done, so every note there came in after).
function readMark(dir) {
  const mark = String(read(readMarkFile(dir)) || "").trim();
  return /^\d{1,15}$/.test(mark) ? Number(mark) : 0;
}

// Notes printed: each server its notes in .serve/servers/ name is told, so its open pages show
// them read. Only those: --notes runs first at every request and must stay quick, and a server
// too old to leave a note there wouldn't know the request. One that doesn't answer is left be;
// its pages learn it at their next look at the notes.
async function tellRead(dir) {
  await Promise.all(serverNotes(dir).map(async ({ port }) => {
    try {
      const reply = await fetch(`http://127.0.0.1:${port}${READ}`, { method: "POST", headers: { "X-Fermata": "read" }, signal: AbortSignal.timeout(1000) });
      await reply.body?.cancel();
    } catch { /* stopped, or not answering */ }
  }));
}

async function showNotes(dir, notes) {
  if (!notes.length) console.log(`fermata notes: none from the page (${shown(dir)}/)`);
  else for (const line of noteLines(notes, `${shown(dir)}/`)) console.log(line);
  markRead(dir, notes);
  if (notes.length) await tellRead(dir);
  return 0;
}

// --notes: from the file, with or without a server.
function printNotes(dir) {
  let notes;
  try { notes = loadNotes(dir); } catch (err) { stop(1, `fermata notes: ${err.message}`); }
  return showNotes(dir, notes);
}

// --wait: on the server serving dir, in steps of at most WAIT_STEP_S, until a note is there.
async function waitForNotes(dir, seconds) {
  const root = realpathSync(dir);
  const [server] = await findServers(root, PORT);
  if (!server) stop(1, `fermata notes: nothing serves ${shown(dir)}/; start it with node ${SCRIPT} ${shown(dir)} --background`);
  const base = `http://127.0.0.1:${server.port}${NOTES}`;
  for (const until = Date.now() + seconds * 1000; ;) {
    const step = Math.min(WAIT_STEP_S, Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    let body = null;
    try {
      const reply = await fetch(`${base}?wait=${step}`, { signal: AbortSignal.timeout((step + 15) * 1000) });
      if (reply.ok) body = await reply.json().catch(() => null);
      else await reply.body?.cancel();
    } catch {
      stop(1, `fermata notes: ${server.address} stopped answering before a note came`);
    }
    if (!body || !Array.isArray(body.notes)) stop(1, `fermata notes: ${server.address} doesn't take notes; start it again with node ${SCRIPT} ${shown(dir)} --background`);
    if (body.notes.length) return showNotes(dir, body.notes);
    if (Date.now() >= until) break;
  }
  console.log(`fermata notes: none yet after ${seconds} s (${shown(dir)}/)`);
  markRead(dir, []);
  return 0;
}

// --done: clears the notes printed last (or all), through each server serving dir so it can tell
// its pages to reload; with none, in the file itself.
async function doneWithNotes(dir) {
  const root = realpathSync(dir);
  const mark = String(read(readMarkFile(dir)) || "").trim();
  const through = /^\d+$/.test(mark) ? Number(mark) : null;
  const servers = await findServers(root, PORT);
  const answers = await Promise.all(servers.map(async (info) => {
    try {
      const reply = await fetch(`http://127.0.0.1:${info.port}${DONE}${through === null ? "" : `?through=${through}`}`, {
        method: "POST", headers: { "X-Fermata": "done" }, signal: AbortSignal.timeout(5000),
      });
      return reply.ok ? await reply.json() : (await reply.body?.cancel(), null);
    } catch {
      return null;
    }
  }));
  const done = answers.filter((answer) => answer && Number.isInteger(answer.cleared));
  let cleared = done.reduce((sum, answer) => sum + answer.cleared, 0);
  let kept = done.length ? done[done.length - 1].kept : 0;
  if (!done.length) {
    try { ({ cleared, kept } = clearNotes(dir, through)); } catch (err) { stop(1, `fermata notes: ${err.message}`); }
  }
  rmSync(readMarkFile(dir), { force: true });
  const pages = done.reduce((sum, answer) => sum + (answer.pages || 0), 0);
  console.log(`fermata notes: cleared ${cleared} from ${shown(dir)}/`
    + (kept ? `, kept ${kept} that came in after the last --notes` : "")
    + (done.length ? `; ${pages ? `${pages} open page${pages === 1 ? "" : "s"} reload${pages === 1 ? "s" : ""}` : "no page is open"}` : ""));
  return 0;
}

// ---------- --show: move the open pages, and pages opened later, to a screen ----------

async function showScreen(address, n) {
  let page = null;
  try { page = new URL(address); } catch { /* not an address */ }
  if (!page || !/^https?:$/.test(page.protocol)) {
    stop(2, `fermata serve: --show takes the page's address with a screen, such as http://localhost:4747/#S-04, not ${JSON.stringify(address)}`, USAGE);
  }
  const home = `${page.origin}/`;
  let screen = page.hash.slice(1).split("/")[0];
  try { screen = decodeURIComponent(screen); } catch { /* as written */ }
  if (!screen) stop(2, `fermata serve: add the screen to the address, as in ${home}#S-04`, USAGE);

  const ask = new URL(SHOW, page);
  ask.searchParams.set("screen", screen);
  if (n !== null) ask.searchParams.set("n", n);
  let reply;
  try {
    reply = await fetch(ask, { signal: AbortSignal.timeout(5000) });
  } catch {
    stop(1, `fermata serve: nothing answers at ${home}; start it again with node <skill>/scripts/serve.mjs --background and the folder and options it had`);
  }
  let body = null;
  try { body = await reply.json(); } catch { /* not this server */ }
  if (!body) stop(2, `fermata serve: ${home} isn't fermata serve`);
  if (!reply.ok) stop(2, `fermata serve: ${body.error || `the server answered ${reply.status}`}`);
  const what = `${screen}${n !== null ? ` (part ${n})` : ""}`;
  console.log(body.pages
    ? `fermata serve: showed ${what} on ${body.pages} open page${body.pages === 1 ? "" : "s"}`
    : `fermata serve: no page is open yet; opening ${home} starts at ${what}`);
  return 0;
}
