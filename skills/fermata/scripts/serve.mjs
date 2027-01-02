#!/usr/bin/env node
// fermata serve: the spec page on a local server, beside the running app.
//   node <skill>/scripts/serve.mjs [dir] [--app http://localhost:5173 [--run "npm run dev"]] [--port 4747] [--background] [--open]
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
// app's address (the file itself stays as it is): screens the app has today then get Spec | App
// above the device, and App shows the app at the screen's `url` (or its `route`, when it starts
// with / and has no parameters). With an app on localhost or 127.0.0.1 the page's address uses
// the same name, so the app in the frame is on the page's site and keeps its login cookies.
// --run starts the app with that shell command, from this folder, when nothing answers at --app,
// waits up to 60 s for it to answer, and stops it when the server stops; an app that already
// answers is never started or stopped, and it says so, with that page's title, since it may be
// another project's app. The app's output goes to dir/.serve/app.log.
// --background starts the server apart from this command and the tool that ran it, prints what it
// would print, and returns. The server's own output goes to dir/.serve/serve.log, and it stops,
// with the app it started, once no page has been open for 30 minutes. A server already serving
// dir beside the same app, with the app answering, is used as it is; with no --app, so is one beside
// any app that answers, else one beside none. One started with --background for another app than the
// --app given, or whose app is down, or by another version of this script (as after the skill is
// updated), is stopped first, and the new one starts at its port; with no --app, beside its app too,
// when that answered.
// --open opens the page in the browser once the server answers, with --background too, unless a
// page is open at that server already. A page open at a server --background stopped goes to the
// new one by itself, so that one isn't opened again. FERMATA_NO_OPEN=1 in the environment opens
// nothing.
// Watch: the open pages show the spec's files as they are written, with no reload. The server looks
// at flows.js, versions.js, screens/ and index.html when the system says something changed there,
// and every 1.5 s, and tells the pages what is there now: each file by the
// SHA-256 of what it holds, the title, and the screens in their order ({ watch }). A page asks for
// the files that changed at /__fermata/watch?file=screens/S-04.js&hash=<sha256>, which gives the
// file in a block of its own, so a const at its top can be declared again. index.html goes out
// with the same list in a meta tag, and with a script tag for each of those files it doesn't load
// yet (the file itself stays as it is). Another runtime/ makes the pages reload.
// Replay: the server keeps each step the spec went through, with a page open or not: what it told the
// pages, at most 200 of them, and what each file held then, once each and at most 16 MB in all: past
// that, the versions.js of the steps before go first, then the oldest steps. They are in
// dir/.serve/replay/ too (steps.json, and blobs/ with a file for each, by the SHA-256 of what it
// holds), so a server started later goes on from them, whatever runtime/ there is by then. A spec
// with screens and no steps there gets some: flows.js alone, then a screen more at a time, in the
// order flows.js has them, the units with no screen (device "none") along with the first. A page
// gets the steps, the oldest first, at /__fermata/watch?steps=1 ({ steps }), and their files as
// Watch's.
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
import { createHash } from "node:crypto";
import { appendFileSync, closeSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, watch, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { connect } from "node:net";
import { basename, dirname, extname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadSpecFile } from "./sandbox.mjs";

const USAGE = [
  "usage: node <skill>/scripts/serve.mjs [dir] [--app http://localhost:5173 [--run \"npm run dev\"]] [--port 4747] [--background] [--open]",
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
const PAGE_WAIT_MS = 5000; // for the page of a server --background stopped, which tries again every 2 s
const WATCH_MS = 80; // from the last write to the look: one file is a few events, and files come in a row
const WATCH_POLL_MS = 1500; // the look where the system tells nothing (WSL, Docker, a network drive)
const REPLAY_MOST = 200; // the steps of the spec kept, for Replay
const REPLAY_BYTES = 16 * 1024 * 1024; // and the most their files hold, each kept once
const WATCH_AGAIN_MS = 1000; // before watching a folder again that the system stopped watching
const EVENTS = "/__fermata/events";
const WATCH = "/__fermata/watch";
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
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const SCRIPT_CODE = sha256(readFileSync(SCRIPT)).slice(0, 16); // tells a server another version of this script started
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
  let open = false;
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
    else if (arg === "--open") open = true;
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
    if (app !== null || run !== null || portArg !== null || background || open || stopping || show !== null) {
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
    if (dirArg !== null || app !== null || run !== null || portArg !== null || background || open || stopping) stop(2, "fermata serve: use --show with --n only", USAGE);
    return showScreen(show, n);
  }
  if (stopping) {
    if (app !== null || run !== null || portArg !== null || background || open) stop(2, "fermata serve: use --stop with the folder only", USAGE);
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
  if (process.env.FERMATA_NO_OPEN === "1") open = false;

  if (background) return startBackground({ dir, root, app, appBase, run, portArg, port, open });

  // index.html as sent: the meta tags right after <head>. Watch's has what was there when this was
  // sent, so the page knows what it loaded.
  const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const withMetas = (html) => {
    const metas = [
      `<meta name="fermata-events" content="${EVENTS}">`,
      appBase && `<meta name="fermata-app" content="${escape(appBase)}">`,
      `<meta name="fermata-watch" content="${escape(JSON.stringify({ url: WATCH, key, ...steps.at(-1) }))}">`,
    ].filter(Boolean).join("\n  ");
    const head = html.match(/<head\b[^>]*>/i);
    if (!head) return `${metas}\n${html}`;
    const at = head.index + head[0].length;
    return `${html.slice(0, at)}\n  ${metas}${html.slice(at)}`;
  };
  // And a script tag for each of the spec's files it doesn't load yet: flows.js after the runtime,
  // versions.js after that, then the screens, each on a line indented as the one before it. A
  // screen's file may be there a while before its line is.
  const withScripts = (html) => {
    const { flows, versions, order } = steps.at(-1);
    const put = (names, ...places) => {
      const scripts = scriptsIn(html);
      const after = places.map((place) => scripts.filter(({ src }) => src.startsWith(place)).at(-1)).find(Boolean);
      if (!after) return;
      const indent = html.slice(html.lastIndexOf("\n", after.start - 1) + 1, after.start).match(/^[ \t]*/)[0];
      const eol = html.includes("\r\n") ? "\r\n" : "\n";
      const tags = names.filter((name) => !scripts.some(({ src }) => src === name)).map((name) => `${eol}${indent}<script src="${name}"></script>`);
      html = `${html.slice(0, after.end)}${tags.join("")}${html.slice(after.end)}`;
    };
    put(flows ? ["flows.js"] : [], "runtime/fermata.js");
    put(versions ? ["versions.js"] : [], "flows.js", "runtime/fermata.js");
    put(order.map((id) => `screens/${id}.js`), "screens/", "versions.js", "flows.js", "runtime/fermata.js");
    return html;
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
  // Last-Event-ID) gets it only if it missed it, so a screen the user moved to since stays. Then
  // what the spec's files hold now, with no id, which is the last event's alone.
  // A page that was open at another server on this port says so by its key. Another spec's stays
  // as it is: no content, and a browser asks no more. This spec's, at another address or beside
  // another app, goes to the address to use now.
  function follow(req, res, url) {
    const from = url.searchParams.get("key");
    if (from && from.split(".")[0] !== key.split(".")[0]) { res.writeHead(204); return res.end(); }
    res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive" });
    res.write("retry: 2000\n\n");
    if (from && from !== key) return res.end(`data: ${JSON.stringify({ move: address })}\n\n`);
    if (lastEvent && req.headers["last-event-id"] !== String(lastEvent.id)) res.write(lastEvent.text);
    scanWatch();
    if (steps.length) res.write(watchText());
    pages.add(res);
    idleFromNow();
    res.on("close", () => { pages.delete(res); idleFromNow(); });
  }

  // /__fermata/show?screen=S-04&n=3: tells every open page, keeps it for pages opened later, and
  // answers how many are open. A screen just written goes to them first.
  function showOnPages(req, res, url) {
    scanWatch();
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

  // ---------- Watch: the spec's files as they are written ----------

  // The steps the spec went through, the oldest first and the last as it is now: each the manifest the
  // pages were told. And what the files in them hold, for a page to ask for: each once, by its name and
  // hash (blobKey).
  let steps = [];
  const blobs = new Map();
  let seen = null; // what stat said of the files at the last look
  const watchText = () => `data: ${JSON.stringify({ watch: steps.at(-1) })}\n\n`;
  const blobKey = (name, hash) => `${name}\0${hash}`;
  const filesIn = ({ flows, versions, screens }) => [["flows.js", flows], ["versions.js", versions], ...Object.entries(screens).map(([id, hash]) => [`screens/${id}.js`, hash])].filter(([, hash]) => hash);

  // The screens with a file, by the ids --show takes.
  function screenIds() {
    let names = [];
    try { names = readdirSync(join(root, "screens")); } catch { /* no screen yet */ }
    return names.filter((name) => name.endsWith(".js")).map((name) => name.slice(0, -3)).filter((id) => SCREEN_ID.test(id)).sort();
  }

  // What stat says of the files, to tell that one changed without reading them.
  function stamp() {
    const names = ["index.html", "flows.js", "versions.js", "runtime/fermata.js", "runtime/fermata.css", ...screenIds().map((id) => `screens/${id}.js`)];
    return names.map((name) => {
      try { const { mtimeMs, size } = statSync(join(root, name)); return `${name} ${mtimeMs} ${size}`; } catch { return name; }
    }).join("\n");
  }

  // The manifest of the files as they are now, none from outside dir (fileFor), what they hold kept
  // in `blobs`: runtime, flows and versions, and screens by id, the SHA-256 of what each holds
  // (runtime's two files as one; null with no flows.js or versions.js); title, index.html's; order,
  // the screens as index.html loads them, then those it doesn't yet. A file that is there but can't
  // be read just now, and an index.html empty for a moment as it is written, count as they were.
  function readSpec(html, was) {
    const had = new Map(was ? filesIn(was) : []);
    const take = (name) => {
      const file = fileFor(`/${name}`);
      const bytes = file && read(file);
      if (!bytes) return file && blobs.has(blobKey(name, had.get(name))) ? had.get(name) : null;
      const hash = sha256(bytes);
      blobs.set(blobKey(name, hash), bytes);
      return hash;
    };
    const [js, css] = ["js", "css"].map((kind) => fileFor(`/runtime/fermata.${kind}`)).map((file) => file && read(file));
    const screens = new Map(screenIds().map((id) => [id, take(`screens/${id}.js`)]).filter(([, hash]) => hash));
    const empty = was && !html.trim();
    const loaded = empty ? was.order : scriptsIn(html).map(({ src }) => src.match(/^screens\/(.+)\.js$/)?.[1]);
    return {
      runtime: js && css ? sha256(Buffer.concat([js, Buffer.from("\0"), css])) : was ? was.runtime : "",
      title: empty ? was.title : titleIn(html),
      flows: take("flows.js"),
      versions: take("versions.js"),
      screens: Object.fromEntries(screens),
      order: [...new Set([...loaded, ...screens.keys()])].filter((id) => screens.has(id)),
    };
  }

  // Lets the oldest steps go, past REPLAY_MOST, or while the files hold more than REPLAY_BYTES, and
  // with them the files no step left has. Before a step goes for what the files hold, the steps before
  // the last let go of their versions.js, the oldest first: it has every version whole, so a few of
  // them can hold more than all the screens. The last two steps stay whatever they hold, for a page
  // still asking for a file of the one before.
  function pruneSteps() {
    const dropFiles = () => {
      const used = new Set(steps.flatMap(filesIn).map(([name, hash]) => blobKey(name, hash)));
      for (const key of blobs.keys()) if (!used.has(key)) blobs.delete(key);
    };
    const held = () => [...blobs.values()].reduce((sum, bytes) => sum + bytes.length, 0);
    steps = steps.slice(-REPLAY_MOST);
    dropFiles();
    for (let i = 0; i < steps.length - 1 && held() > REPLAY_BYTES; i++) {
      if (steps[i].versions === null || steps[i].versions === steps.at(-1).versions) continue;
      steps[i] = { ...steps[i], versions: null };
      dropFiles();
    }
    while (steps.length > 2 && held() > REPLAY_BYTES) { steps.shift(); dropFiles(); }
  }

  // The steps in dir/.serve/replay/, as the last server there left them. One that isn't whole, or with a
  // file that is gone or holds something else, is passed over, and such a file let go, to be written
  // again if it is needed.
  const replayFolder = join(dir, ".serve", "replay");
  const replayFile = join(replayFolder, "steps.json");
  const blobFile = (hash) => join(replayFolder, "blobs", hash);
  function loadReplay() {
    let kept = null;
    try { kept = JSON.parse(readFileSync(replayFile, "utf8")).steps; } catch { /* none, or none that can be read */ }
    const isHash = (value) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value);
    const isStep = (step) => ["runtime", "title"].every((name) => typeof step?.[name] === "string")
      && ["flows", "versions"].every((name) => step[name] === null || isHash(step[name]))
      && step.screens !== null && typeof step.screens === "object" && !Array.isArray(step.screens)
      && Object.entries(step.screens).every(([id, hash]) => SCREEN_ID.test(id) && isHash(hash))
      && Array.isArray(step.order) && step.order.every((id) => Object.hasOwn(step.screens, id));
    const isThere = ([name, hash]) => {
      if (blobs.has(blobKey(name, hash))) return true;
      const bytes = read(blobFile(hash));
      if (bytes && sha256(bytes) === hash) { blobs.set(blobKey(name, hash), bytes); return true; }
      try { rmSync(blobFile(hash), { force: true }); } catch { /* not a file: no step has it */ }
      return false;
    };
    for (const step of Array.isArray(kept) ? kept.slice(-REPLAY_MOST).filter(isStep) : []) {
      const { runtime, title, flows, versions, screens, order } = step;
      if (filesIn(step).every(isThere)) steps.push({ runtime, title, flows, versions, screens, order }); // as readSpec gives one
    }
    pruneSteps();
  }

  // The steps as they are now, in dir/.serve/replay/: first the files it doesn't have yet, then the steps,
  // then the files no step left has are taken out. Each is written whole beside them and moved there, so
  // a write cut short leaves what was there.
  function saveReplay() {
    try {
      const temp = join(logFolder(dir), `replay.${process.pid}.tmp`);
      const put = (file, what) => { writeFileSync(temp, what); renameSync(temp, file); };
      mkdirSync(join(replayFolder, "blobs"), { recursive: true });
      const there = new Set(readdirSync(join(replayFolder, "blobs")));
      const used = new Map(steps.flatMap(filesIn).map(([name, hash]) => [hash, blobs.get(blobKey(name, hash))]));
      for (const [hash, bytes] of used) if (!there.has(hash)) put(blobFile(hash), bytes);
      put(replayFile, `${JSON.stringify({ steps })}\n`);
      for (const name of there) if (!used.has(name)) rmSync(blobFile(name), { recursive: true, force: true });
    } catch { /* it can't be written there: this server has them, and the next one starts anew */ }
  }

  // Whether two steps say the same but for their runtime/.
  const sameSpecStep = (a, b) => JSON.stringify({ ...a, runtime: "" }) === JSON.stringify({ ...b, runtime: "" });

  // The steps of a spec with none kept: how it is now, and, where it has screens already, before it
  // flows.js alone, then one screen more at a time. A unit with no screen has nothing to draw on the
  // device, so it takes no step: those units come with the first screen, after it in the order, as a
  // page goes to the first that is new. With one screen alone, they come after it, in the last step. A
  // spec of such units alone has a step for each.
  function firstSteps(now) {
    if (!now.order.length) return [now];
    const ids = walkOrder(now);
    const unscreened = ids.filter((id) => isUnscreened(id, now.screens[id]));
    const visual = ids.filter((id) => !unscreened.includes(id));
    const [drawn, along] = visual.length ? [visual, unscreened] : [unscreened, []];
    const upTo = (some) => ({ ...now, versions: null, screens: Object.fromEntries(some.map((id) => [id, now.screens[id]])), order: some });
    const between = drawn.slice(0, -1).map((_, i) => upTo([...drawn.slice(0, i + 1), ...along]));
    if (drawn.length === 1 && along.length) between.push(upTo(drawn));
    return [upTo([]), ...between, now];
  }

  // Whether a screen's file is of a unit with no screen (device "none"); not one that can't run.
  function isUnscreened(id, hash) {
    const { calls, failed } = loadSpecFile(join(root, "screens", `${id}.js`), blobs.get(blobKey(`screens/${id}.js`, hash)).toString("utf8"));
    return !failed && calls.screen[0]?.def?.device === "none";
  }

  // A step's screens in the order a user goes through them: as flows.js has them, then those it doesn't
  // have, or with none that can be read all of them, as index.html does.
  function walkOrder({ flows, order }) {
    const { calls, failed } = flows ? loadSpecFile(join(root, "flows.js"), blobs.get(blobKey("flows.js", flows)).toString("utf8")) : { failed: true };
    const list = (value) => (Array.isArray(value) ? value : []);
    const listed = failed ? [] : list(calls.flows[0]).flatMap((entry) => list(entry?.features)).flatMap((feature) => list(feature?.screens));
    return [...new Set([...listed.filter((id) => order.includes(id)), ...order])];
  }

  // Looks at the files and, when one changed, keeps the step and tells every open page: what is there
  // now or, with another runtime/, to reload. Another runtime/ alone is no step of the spec: the last one
  // then has it. Gives index.html's text; null when it isn't there, as while git changes branches, and
  // then the pages keep what they show.
  function scanWatch() {
    clearTimeout(soon);
    watchFolders();
    seen = stamp();
    const bytes = read(index);
    if (bytes == null) return null;
    const html = bytes.toString("utf8");
    const was = steps.at(-1) ?? null;
    const now = readSpec(html, was);
    if (was && JSON.stringify(now) === JSON.stringify(was)) return html;
    const reload = was !== null && was.runtime !== now.runtime;
    if (!was) steps = firstSteps(now);
    else steps = [...(reload && sameSpecStep(was, now) ? steps.slice(0, -1) : steps), now];
    pruneSteps();
    saveReplay();
    const text = reload ? `data: ${JSON.stringify({ reload })}\n\n` : watchText();
    for (const page of pages) page.write(text);
    return html;
  }

  // GET /__fermata/watch?steps=1: the steps kept. ?file=screens/S-04.js&hash=<sha256>: one of their
  // files (no other name or hash is there to find), in a block: a const, let or class at its top is
  // then the block's, so it can be declared again at the next change. The block ends on a line of its
  // own, as the file's last may be a comment.
  function sendWatched(req, res, url) {
    const [name, hash] = ["file", "hash"].map((key) => url.searchParams.get(key));
    if (url.searchParams.get("steps") === "1" && name === null && hash === null) return sendJson(req, res, 200, { steps });
    const bytes = name && hash ? blobs.get(blobKey(name, hash)) : null;
    if (!bytes) return sendText(req, res, 404, "fermata serve: no such file with that hash");
    return send(req, res, 200, TYPES[".js"], `{\n${bytes.toString("utf8")}\n;\n}\n`);
  }

  // When to look: once the system says something was written in dir or screens/ and, with a page open
  // or not, whenever stat says a file changed, as the system may not.
  const watchers = new Map(); // by the folder's place in dir: "" or "screens"
  let soon = null;
  let again = null;
  let poll = null;

  function watchFolders() {
    for (const place of closing ? [] : ["", "screens"]) {
      if (watchers.has(place)) continue;
      try {
        const folder = realpathSync(join(root, place));
        if (folder !== root && (!folder.startsWith(root + sep) || hidden(folder))) continue;
        const watcher = watch(folder, { persistent: false }, (_, name) => onWritten(place, name));
        watchers.set(place, watcher);
        watcher.on("error", () => {
          unwatch(place);
          clearTimeout(again);
          if (!closing) again = setTimeout(scanWatch, WATCH_AGAIN_MS);
        });
      } catch { /* not there yet, or the system can't watch it */ }
    }
  }
  function unwatch(place) {
    watchers.get(place)?.close();
    watchers.delete(place);
  }

  // A look once the writes pause. The server's own files (.serve/, notes.md, .gitignore) and
  // temporary ones don't count, and a screens/ that was made again is watched anew.
  function onWritten(place, name) {
    if (!place && (name == null || name === "screens")) unwatch("screens");
    if (name != null && (name.startsWith(".") || name.endsWith(".tmp") || (!place && name === "notes.md"))) return;
    clearTimeout(soon);
    soon = setTimeout(scanWatch, WATCH_MS);
  }

  // No folder stays open: on Windows one that is can't be removed.
  function stopWatching() {
    for (const place of [...watchers.keys()]) unwatch(place);
    clearTimeout(soon);
    clearTimeout(again);
    clearInterval(poll);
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
    if (url.pathname === EVENTS) return req.method === "GET" ? follow(req, res, url) : send(req, res, 200, "text/event-stream", "");
    if (url.pathname === WATCH) return sendWatched(req, res, url);
    if (url.pathname === SHOW) return showOnPages(req, res, url);
    if (url.pathname === NOTES) return listNotes(req, res, url);
    if (url.pathname === TALK) return listTalk(req, res);
    if (url.pathname === INFO) return sendJson(req, res, 200, { dir: root, app: appBase || null, address, background: BACKGROUND, pid: process.pid, watch: 1, code: SCRIPT_CODE, pages: pages.size });
    const file = fileFor(url.pathname);
    if (!file) return sendText(req, res, 404, `fermata serve: no such file in ${shown(dir)}/`);
    const body = file === index ? scanWatch() : read(file);
    if (body == null) return sendText(req, res, 404, `fermata serve: can't read that file in ${shown(dir)}/`);
    if (file === index) return send(req, res, 200, TYPES[".html"], withMetas(withScripts(body)));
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
  // What an open page is of: the folder, then the address and the app beside it. A page sends it
  // as it comes back, since another server may have this port by then.
  const key = `${sha256(root).slice(0, 16)}.${sha256(`${address} ${appBase}`).slice(0, 16)}`;
  // The note that this server serves dir, at this port, so --stop, --wait and --done find it.
  noteServer(dir, at);
  process.once("exit", () => forgetServer(dir, at));
  loadReplay();
  scanWatch();
  poll = setInterval(() => { if (stamp() !== seen) scanWatch(); }, WATCH_POLL_MS);

  // Stopping: the app first, then the port, so a port that no longer answers means both are gone.
  const ping = setInterval(() => { for (const page of pages) page.write(": ping\n\n"); }, PING_MS);
  function close(why) {
    closing ??= (async () => {
      stopWatching();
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
  if (open && !pages.size) openPage(address, at);

  // Warnings, after the address: a page with another runtime can't follow --show or show App,
  // and an app that doesn't answer leaves App blank.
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
    if (run === null) say(`fermata serve: can't reach ${appBase} yet; App stays blank until the app runs`, true);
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
    process.send({ code: 0, lines: told, app: appRunning(), address, port: at }, () => { if (process.connected) process.disconnect(); });
  }
  return 0;
}

// ---------- --background: the server apart from this command, then back ----------

async function startBackground({ dir, root, app, appBase, run, portArg, port, open }) {
  // A server serving dir beside this app, with the app answering, that this same script started: use
  // it as it is. With no --app, one beside whichever app answers, so neither it nor the app it started
  // stops; else one beside none.
  const isCurrent = (it) => it.watch === 1 && it.code === SCRIPT_CODE;
  const found = await findServers(root, port);
  let same = null;
  for (const info of found.filter((it) => isCurrent(it) && it.app && (app === null || it.app === appBase))) {
    if (await reaches(info.app, 5000)) { same = info; break; }
  }
  if (!same && app === null) same = found.find((info) => isCurrent(info) && !info.app);
  if (same) {
    console.log(`fermata serve: ${same.address} serves ${shown(dir)}/${same.app ? ` beside the app at ${same.app}` : ""} (already running)`);
    if (open && !same.pages) openPage(same.address, same.port);
    return 0;
  }
  // Else a new one, in place of those started this way; one started at a terminal stays. With no
  // --app, it is beside the app one of those was, when that answers: asked before they stop, as an
  // app --run started stops with its server, and the new one then says it can't reach it.
  const replaced = found.filter((info) => info.background);
  for (const info of app === null ? replaced.filter((it) => it.app) : []) {
    if (await reaches(info.app, 5000)) { app = info.app; break; }
  }
  await Promise.all(replaced.map(stopServer));
  // A page open at one of those looks for it at the same port, so the new one starts there; with no
  // page open, at the port one of those had all the same.
  const left = replaced.find((info) => info.watch === 1 && info.pages > 0) || replaced.find((info) => info.watch === 1);
  const from = portArg ?? (left ? left.port : null);

  // This script again, in a process of its own: its output to a file, never this command's
  // stdout or stderr, which a tool waits on until every process holding them ends.
  const log = join(logFolder(dir), "serve.log");
  const out = openSync(log, "w");
  const child = spawn(process.execPath, [
    SCRIPT, dir,
    ...(app === null ? [] : [`--app=${app}`]), ...(run === null ? [] : [`--run=${run}`]), ...(from === null ? [] : [`--port=${from}`]),
  ], {
    cwd: process.cwd(),
    detached: true,
    windowsHide: true,
    stdio: ["ignore", out, out, "ipc"],
    env: { ...process.env, FERMATA_SERVE_BACKGROUND: "1" },
  });
  closeSync(out);

  let started = null; // where the server answers
  const code = await new Promise((done) => {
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
    child.once("message", (message) => { started = message; end(message.code, message.lines, message.app); });
    child.once("exit", (code) => {
      const lines = fromLog();
      end(code || 1, lines.length ? lines : [{ text: "fermata serve: the server didn't start", err: true }]);
    });
    child.once("error", (err) => end(1, [{ text: `fermata serve: can't start the server: ${err.message}`, err: true }]));
  });
  if (open && code === 0 && !(left && left.pages > 0 && left.port === started.port && await pageComes(started.port, PAGE_WAIT_MS))) {
    openPage(started.address, started.port);
  }
  return code;
}

// A page is open at the server on that port, now or within `ms`.
async function pageComes(port, ms) {
  for (const until = Date.now() + ms; ;) {
    const info = await infoAt(port, 1000);
    if (info && info.pages > 0) return true;
    if (Date.now() >= until) return false;
    await sleep(200);
  }
}

// --open: the page in the browser this system opens addresses with, not waited for; without one,
// nothing opens, and the address is printed all the same. What the system is given is made here,
// of a name for this machine and a port, whatever a server says of itself.
function openPage(address, port) {
  const host = /^https?:\/\/(localhost|127\.0\.0\.1):\d+\/$/i.exec(String(address))?.[1].toLowerCase() ?? "127.0.0.1";
  const url = `http://${host}:${Number(port)}/`;
  const [command, args] = process.platform === "darwin" ? ["open", [url]]
    : process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", url]]
      : ["xdg-open", [url]];
  try {
    const child = spawn(command, args, { detached: true, stdio: "ignore", windowsHide: true });
    child.on("error", () => { /* no such command here */ });
    child.unref();
  } catch { /* nothing opens */ }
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
  try {
    const reply = await fetch(address, { signal: AbortSignal.timeout(ms) });
    const reader = reply.body.getReader();
    const decoder = new TextDecoder();
    let head = "";
    for (let part; !/<\/title\s*>/i.test(head) && head.length < 200000 && !(part = await reader.read()).done;) {
      head += decoder.decode(part.value, { stream: true });
    }
    reader.cancel().catch(() => {});
    const text = titleIn(head).replace(/\s+/g, " ");
    return !text ? null : text.length > 60 ? `${text.slice(0, 59)}…` : text;
  } catch {
    return null;
  }
}

// A page's html with its comments blanked, each place in it where it was.
function withoutComments(html) { return html.replace(/<!--[\s\S]*?(?:-->|$)/g, (comment) => " ".repeat(comment.length)); }

// The title in a page's html, as document.title gives it (with the entities a title is likely to
// have), or "".
function titleIn(html) {
  const named = { quot: '"', amp: "&", lt: "<", gt: ">", apos: "'", nbsp: "\u00a0" };
  const m = withoutComments(html).match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i);
  return !m ? "" : m[1].replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(quot|amp|lt|gt|apos|nbsp));/gi, (all, tens, hex, name) => {
    if (name) return named[name.toLowerCase()];
    const code = tens ? Number(tens) : parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : all;
  }).replace(/[\t\n\f\r ]+/g, " ").trim();
}

// The scripts a page's html loads: each one's src, without ./ or / before it or a ? or # after it,
// and where its tag starts and ends.
function scriptsIn(html) {
  return [...withoutComments(html).matchAll(/<script\b[^>]*?\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))[^>]*>\s*<\/script\s*>/gi)]
    .map((m) => ({ src: (m[1] ?? m[2] ?? m[3]).trim().replace(/^\.?\//, "").replace(/[?#].*$/, ""), start: m.index, end: m.index + m[0].length }));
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
