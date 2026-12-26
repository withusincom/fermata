// fermata's spec files (screens/*.js, flows.js and versions.js) as check.mjs, look.mjs, export.mjs
// and version.mjs read them: each runs in a context of its own, with a stub `fermata`, and what it
// registered comes back as plain data. Not a command: those scripts import it.
//   loadSpecFile(file) → { calls: { screen: [{ id, def, setup }], flows: [list], versions: [entry] }, failed, line }
//   loadSpecFile(file, text): the same, of this text in place of what the file holds.
// A screen's id is its first argument as text; def is its definition as JSON keeps it (functions
// and cycles left out), except that a `setup` function is its source text there too; setup is
// that source text, or null when def has no setup function. failed says why the file couldn't be
// read ("ReferenceError: x is not defined"), line the line it names, when it does.
// An entry of versions is one call of fermata.versions(meta), with the snapshots after it:
//   { meta, snapshots: [{ version, flows: [list], reuse: [{ from, ids }], screens: [{ id, def, setup }] }] }
// Snapshots taken before any call are in an entry of their own, with no meta.
// The context is given nothing from here: no object of this side, so no way back to it (a vm
// context isn't a wall, but an object from this side is a door through it). Its global object is
// made with no prototype; fermata, console and window are made by code that runs inside it, and
// the file, then the code that reads what it registered, run there with a time limit that holds
// for their promises too. That code turns what was registered into one string of JSON, read here
// with JSON.parse only. What the file throws is read inside too, with the same limit; nothing
// here reads a property of anything the context made. The context can't compile code from text
// (eval, new Function) or WebAssembly, and a file that uses the keyword import in its code
// (import(), which Node answers with an object of this side) isn't run at all.
// Node 18+, no dependencies.

import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { types } from "node:util";
import vm from "node:vm";

const TIMEOUT_MS = 1000;
const CONTEXT = { codeGeneration: { strings: false, wasm: false }, microtaskMode: "afterEvaluate" };
// displayErrors: false, or Node reads the stack of what the file throws, here, with no time limit.
const RUN = { timeout: TIMEOUT_MS, displayErrors: false };

// Runs inside the context, before the file: the stub, and what reads what the file registered.
// Every built-in it uses is taken now, before the file can change it.
const BOOT = (key, fileRe) => `(() => {
  "use strict";
  const apply = Reflect.apply;
  const toSource = Function.prototype.toString;
  const exec = RegExp.prototype.exec;
  const define = Object.defineProperty;
  const create = Object.create;
  const freeze = Object.freeze;
  const keysOf = Object.keys;
  const isArray = Array.isArray;
  const stringify = JSON.stringify;
  const text = String;
  const fileRe = new RegExp(${JSON.stringify(fileRe)});
  const screens = [];
  const flows = [];
  const versions = [];
  const noop = function () {};
  globalThis.fermata = {
    screen: function (id, def) { screens[screens.length] = { id, def }; },
    flows: function (list) { flows[flows.length] = list; },
    versions: function (meta) { versions[versions.length] = { called: true, meta, snapshots: [] }; },
    _snapshot: function (version) {
      if (!versions.length) versions[0] = { called: false, meta: null, snapshots: [] };
      const into = versions[versions.length - 1].snapshots;
      const taken = { version, flows: [], reuse: [], screens: [] };
      into[into.length] = taken;
      return {
        screen: function (id, def) { taken.screens[taken.screens.length] = { id, def }; },
        flows: function (list) { taken.flows[taken.flows.length] = list; },
        reuse: function (from, ids) { taken.reuse[taken.reuse.length] = { from, ids }; },
      };
    },
  };
  globalThis.console = { log: noop, info: noop, warn: noop, error: noop };
  globalThis.window = globalThis;
  // Its callbacks would run later, with no time limit.
  delete globalThis.FinalizationRegistry;

  // A value as JSON keeps it: no functions, no cycles, at most 100 deep.
  const plain = (value, path) => {
    if (value === null) return null;
    const type = typeof value;
    if (type === "string" || type === "boolean") return value;
    if (type === "number") return value === value && value !== Infinity && value !== -Infinity ? value : null;
    if (type !== "object" || path.length > 100) return undefined;
    for (let i = 0; i < path.length; i++) if (path[i] === value) return undefined;
    path[path.length] = value;
    let out;
    if (isArray(value)) {
      out = [];
      const n = value.length;
      for (let i = 0; i < n; i++) {
        const item = plain(value[i], path);
        out[i] = item === undefined ? null : item;
      }
    } else {
      out = create(null);
      const keys = keysOf(value);
      for (let i = 0; i < keys.length; i++) {
        const item = plain(value[keys[i]], path);
        if (item !== undefined) define(out, keys[i], { value: item, enumerable: true, writable: true, configurable: true });
      }
    }
    path.length -= 1;
    return out;
  };
  const asText = (value) => { try { return text(value); } catch (e) { return null; } };
  const orNull = (value) => (value === undefined ? null : value);
  // The calls of screen(id, def), and values such as the lists of flows, as plain data.
  const screensOut = (calls) => {
    const out = [];
    for (let i = 0; i < calls.length; i++) {
      const call = calls[i];
      let setup = null;
      try {
        const def = call.def;
        const fn = def !== null && typeof def === "object" ? def.setup : undefined;
        if (typeof fn === "function") setup = apply(toSource, fn, []);
      } catch (e) { /* no setup to read */ }
      const def = plain(call.def, []);
      if (setup !== null && def !== null && typeof def === "object" && !isArray(def)) def.setup = setup;
      out[i] = { id: asText(call.id), def: orNull(def), setup };
    }
    return out;
  };
  const valuesOut = (values) => {
    const out = [];
    for (let i = 0; i < values.length; i++) out[i] = orNull(plain(values[i], []));
    return out;
  };

  define(globalThis, ${JSON.stringify(key)}, {
    value: freeze({
      finish() {
        const out = { screen: screensOut(screens), flows: valuesOut(flows), versions: [] };
        for (let i = 0; i < versions.length; i++) {
          const entry = versions[i];
          const snapshots = [];
          for (let k = 0; k < entry.snapshots.length; k++) {
            const taken = entry.snapshots[k];
            snapshots[k] = {
              version: orNull(plain(taken.version, [])), flows: valuesOut(taken.flows),
              reuse: valuesOut(taken.reuse), screens: screensOut(taken.screens),
            };
          }
          out.versions[i] = { called: entry.called, meta: orNull(plain(entry.meta, [])), snapshots };
        }
        return stringify(out);
      },
      describe(error) {
        let what = null;
        let line = null;
        try {
          what = error !== null && (typeof error === "object" || typeof error === "function") && error.name
            ? text(error.name) + ": " + text(error.message) : text(error);
        } catch (e) { what = null; }
        try {
          const stack = error !== null && (typeof error === "object" || typeof error === "function") ? error.stack : undefined;
          const m = typeof stack === "string" ? apply(exec, fileRe, [stack]) : null;
          if (m) line = text(m[1]);
        } catch (e) { line = null; }
        return stringify({ what: typeof what === "string" ? what : null, line: typeof line === "string" ? line : null });
      },
    }),
  });
})();`;

// Whether a value was made on this side: its prototypes lead to this side's Object.prototype.
// A Proxy is never looked into (that would run its traps), and isn't.
function ofThisSide(value) {
  for (let at = value, i = 0; at !== null && i < 1000; i++) {
    if ((typeof at !== "object" && typeof at !== "function") || types.isProxy(at)) return false;
    if (at === Object.prototype || at === Function.prototype) return true;
    at = Object.getPrototypeOf(at);
  }
  return false;
}

// An own data property of a value from the context, read without running anything of its: a
// Proxy or an accessor gives undefined.
function ownData(value, name) {
  if (value === null || (typeof value !== "object" && typeof value !== "function") || types.isProxy(value)) return undefined;
  const d = Object.getOwnPropertyDescriptor(value, name);
  return d && Object.prototype.hasOwnProperty.call(d, "value") ? d.value : undefined;
}

const TIMED_OUT = "ERR_SCRIPT_EXECUTION_TIMEOUT";
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const lineAt = (source, index) => source.slice(0, index).split(/\r\n|\r|\n|\u2028|\u2029/).length;

// The line of the first keyword import in the file's code, or 0. Each word "import" is put out
// of the file's code: if the file no longer compiles, it was code; in a string, a comment or a
// regular expression it was only text.
function importIn(source, file) {
  for (const m of source.matchAll(/import/g)) {
    const at = m.index;
    if (/[\w$]/.test(source[at - 1] || "") || /[\w$]/.test(source[at + 6] || "")) continue;
    try {
      new vm.Script(`${source.slice(0, at)}${"\u0001".repeat(6)}${source.slice(at + 6)}`, { filename: file });
    } catch {
      return lineAt(source, at);
    }
  }
  return 0;
}

// Not when a spec file's own promise is rejected and nothing handles it: that is the file's
// business, and reading its error here would run its code. Others, as Node does with none.
let guarded = false;
function guardRejections() {
  if (guarded) return;
  guarded = true;
  process.on("unhandledRejection", (reason, promise) => {
    if (Object.getPrototypeOf(promise) !== Promise.prototype) return;
    throw reason;
  });
}

// The calls of screen(id, def) the context gave as text, read here.
const readScreens = (list) => (Array.isArray(list) ? list : []).filter((call) => call && typeof call === "object")
  .map((call) => ({ id: typeof call.id === "string" ? call.id : null, def: call.def ?? undefined, setup: typeof call.setup === "string" ? call.setup : null }));

export function loadSpecFile(file, text) {
  const calls = { screen: [], flows: [], versions: [] };
  let source = text ?? "";
  if (text === undefined) {
    try { source = readFileSync(file, "utf8"); } catch { /* read as empty, as before */ }
  }

  // A file that doesn't compile: this side's SyntaxError, read here.
  let script;
  try {
    script = new vm.Script(source, { filename: file });
  } catch (err) {
    const stack = String((err && err.stack) || "");
    const line = (stack.match(new RegExp(`${escapeRe(file)}:(\\d+)`)) || [])[1];
    return { calls, failed: err && err.name ? `${err.name}: ${err.message}` : String(err), line: line ? Number(line) : null };
  }
  const importLine = importIn(source, file);
  if (importLine) return { calls, failed: "import isn't allowed in a spec file", line: importLine };

  guardRejections();
  const sandbox = Object.create(null);
  const context = vm.createContext(sandbox, CONTEXT);
  const key = `__fermata_${randomBytes(8).toString("hex")}`;
  const run = (code) => new vm.Script(code).runInContext(context, RUN);
  const timedOut = (thrown) => ownData(thrown, "code") === TIMED_OUT;
  const timeoutText = (thrown) => {
    const message = ownData(thrown, "message");
    return `Error: ${typeof message === "string" ? message : `Script execution timed out after ${TIMEOUT_MS}ms`}`;
  };
  run(BOOT(key, `${escapeRe(file)}:(\\d+)`));

  try {
    script.runInContext(context, RUN);
  } catch (thrown) {
    // Ran out of time: nothing more runs there, as what was left may still be running.
    if (timedOut(thrown)) return { calls, failed: timeoutText(thrown), line: null };
    if (thrown === null || (typeof thrown !== "object" && typeof thrown !== "function")) {
      return { calls, failed: String(thrown), line: null };
    }
    if (ofThisSide(thrown)) {
      const line = (String(thrown.stack || "").match(new RegExp(`${escapeRe(file)}:(\\d+)`)) || [])[1];
      return { calls, failed: thrown.name ? `${thrown.name}: ${thrown.message}` : String(thrown), line: line ? Number(line) : null };
    }
    // The context's own: read there, with the time limit. Put there under a name the file
    // couldn't know, and defined rather than set, so nothing of the file's runs here.
    const errorKey = `__fermata_${randomBytes(8).toString("hex")}`;
    let said = null;
    try {
      Object.defineProperty(sandbox, errorKey, { value: thrown, configurable: true });
      said = run(`globalThis[${JSON.stringify(key)}].describe(globalThis[${JSON.stringify(errorKey)}])`);
    } catch { /* it couldn't be read */ }
    let what = null;
    let line = null;
    try {
      const parsed = typeof said === "string" ? JSON.parse(said) : null;
      if (parsed && typeof parsed.what === "string") what = parsed.what;
      if (parsed && typeof parsed.line === "string" && /^\d+$/.test(parsed.line)) line = Number(parsed.line);
    } catch { /* not JSON */ }
    return { calls, failed: what ?? "it threw something that can't be read", line };
  }

  let result;
  try {
    result = run(`globalThis[${JSON.stringify(key)}].finish()`);
  } catch (thrown) {
    return { calls, failed: timedOut(thrown) ? timeoutText(thrown) : "what it registered can't be read", line: null };
  }
  let parsed = null;
  try { parsed = typeof result === "string" ? JSON.parse(result) : null; } catch { /* not JSON */ }
  if (!parsed || !Array.isArray(parsed.screen) || !Array.isArray(parsed.flows) || !Array.isArray(parsed.versions)) {
    return { calls, failed: "what it registered can't be read", line: null };
  }
  const readLists = (lists) => (Array.isArray(lists) ? lists : []).map((list) => list ?? undefined);
  calls.screen = readScreens(parsed.screen);
  calls.flows = readLists(parsed.flows);
  calls.versions = parsed.versions.filter((entry) => entry && Array.isArray(entry.snapshots)).map((entry) => ({
    ...(entry.called === true && { meta: entry.meta ?? null }),
    snapshots: entry.snapshots.filter((taken) => taken && typeof taken === "object").map((taken) => ({
      version: taken.version ?? null, flows: readLists(taken.flows), reuse: readLists(taken.reuse), screens: readScreens(taken.screens),
    })),
  }));
  return { calls, failed: null, line: null };
}
