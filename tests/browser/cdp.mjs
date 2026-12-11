// A browser for the tests that read a page's DOM, driven as look.mjs drives its own: started with
// --remote-debugging-pipe, each message JSON ended by "\0", written to its fd 3 and read from its
// fd 4, so no WebSocket and no dependency. It is found as look.mjs finds it, FERMATA_BROWSER first.

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";
import { removeDir, tempDir } from "../helpers.mjs";

// The same places, in the same order, as findBrowser() in look.mjs; null when there is none.
export function findBrowser() {
  const custom = process.env.FERMATA_BROWSER;
  if (custom) return existsSync(custom) ? custom : null;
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
  return candidates.find((path) => existsSync(path)) || null;
}

const CALL_MS = 15000;
// The most opening a tab or a page may take: on Windows a new tab took over 15 s to open.
const OPEN_MS = 60000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Starts the browser. open() gives a tab at an address; close() ends the browser and removes its
// temporary profile.
export async function launch() {
  const program = findBrowser();
  if (!program) {
    throw new Error(process.env.FERMATA_BROWSER
      ? `FERMATA_BROWSER points to nothing: ${process.env.FERMATA_BROWSER}`
      : "no Chrome, Chromium, Edge or Brave found; set FERMATA_BROWSER to one");
  }
  const profile = tempDir("fermata-cdp-");
  // The flags look.mjs starts its browser with: no --allow-file-access-from-files, so the tests
  // see a page opened as a file as look.mjs and export.mjs do.
  const child = spawn(program, [
    "--headless=new", "--disable-gpu", "--hide-scrollbars",
    "--no-first-run", "--no-default-browser-check", `--user-data-dir=${profile}`, "--remote-debugging-pipe", "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"], windowsHide: true });
  const [, , , toBrowser, fromBrowser] = child.stdio;
  // The end of what the browser writes to stderr, read all along so the pipe never fills.
  let said = "";
  child.stderr.setEncoding("utf8").on("data", (chunk) => { said = (said + chunk).slice(-2000); }).on("error", () => {});
  const waiting = new Map();
  let nextId = 1;
  // Once the browser is gone, a promise of why, with how it ended (given a moment to) and the last
  // lines it wrote.
  let gone = null;
  const closed = new Promise((done) => { child.once("close", done); child.once("error", done); });
  // "close" waits for stderr to end, and a process the browser left behind (Chrome's updater) can
  // hold stderr open long after the browser is gone; "exit" doesn't wait for it.
  const exited = new Promise((done) => { child.once("exit", done); child.once("error", done); });
  const end = (why) => {
    if (gone) return;
    gone = Promise.race([closed, sleep(1000)]).then(() => {
      const code = child.signalCode || child.exitCode;
      const last = said.split(/\r?\n/).filter((line) => line.trim()).slice(-5);
      return `${why} (${code ?? "still running after 1 s"})${last.length ? `; the last it wrote:\n  ${last.join("\n  ")}` : ""}`;
    });
    for (const call of waiting.values()) gone.then((message) => call.fail(new Error(message)));
    waiting.clear();
  };
  child.once("error", (err) => end(`can't start the browser: ${err.message}`));
  child.once("exit", () => end("the browser ended"));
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
      const call = message && message.id !== undefined && waiting.get(message.id);
      if (!call) continue;
      waiting.delete(message.id);
      if (message.error) call.fail(new Error(`${call.method}: ${message.error.message}`));
      else call.done(message.result || {});
    }
    pending += chunk.slice(start);
  });

  function call(method, params = {}, sessionId = null, ms = CALL_MS) {
    if (gone) return gone.then((message) => { throw new Error(message); });
    return new Promise((done, fail) => {
      const id = nextId++;
      const timer = setTimeout(() => { waiting.delete(id); fail(new Error(`no answer to ${method} in ${ms / 1000} s`)); }, ms);
      waiting.set(id, {
        method,
        done: (result) => { clearTimeout(timer); done(result); },
        fail: (err) => { clearTimeout(timer); fail(err); },
      });
      toBrowser.write(`${JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params })}\0`);
    });
  }

  // A tab in a window of the given size, at url once its document has loaded.
  async function open(url, { width = 1280, height = 900 } = {}) {
    const { targetId } = await call("Target.createTarget", { url: "about:blank" }, null, OPEN_MS);
    const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true }, null, OPEN_MS);
    const send = (method, params, ms) => call(method, params, sessionId, ms);
    await send("Page.enable", {}, OPEN_MS);
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, OPEN_MS);
    const tab = {
      // The value of an expression in the page, awaited when it is a promise.
      async eval(expression) {
        const { result, exceptionDetails } = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        if (exceptionDetails) throw new Error(`${expression}: ${exceptionDetails.exception?.description || exceptionDetails.text}`);
        return result.value;
      },
      // Waits for an expression to be truthy, and returns its value.
      async until(expression, ms = 10000) {
        for (const stop = Date.now() + ms; ;) {
          const value = await tab.eval(expression).catch(() => null);
          if (value) return value;
          if (Date.now() > stop) throw new Error(`still not true after ${ms / 1000} s: ${expression}`);
          await sleep(50);
        }
      },
      // A new document at url, through about:blank, so a new hash alone still loads it afresh.
      async goto(next) {
        await send("Page.navigate", { url: "about:blank" }, OPEN_MS);
        await tab.until(`location.href === "about:blank"`, OPEN_MS);
        await send("Page.navigate", { url: next }, OPEN_MS);
        await tab.until(`location.href !== "about:blank" && document.readyState === "complete"`, OPEN_MS);
      },
      close: () => call("Target.closeTarget", { targetId }).catch(() => {}),
      // Any other call to the tab, such as typing (Input.insertText) or a key (Input.dispatchKeyEvent).
      send,
    };
    if (url !== "about:blank") await tab.goto(url);
    return tab;
  }

  async function close() {
    if (!gone) await call("Browser.close", {}, null, 3000).catch(() => {});
    const ended = await Promise.race([exited.then(() => true), sleep(5000).then(() => false)]);
    if (!ended) {
      child.kill();
      await Promise.race([exited, sleep(3000)]);
    }
    // Let go of stderr, so a process still holding its other end doesn't keep this one running.
    child.stderr.destroy();
    removeDir(profile);
  }

  return { program, open, close };
}
