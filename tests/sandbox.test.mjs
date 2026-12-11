// sandbox.mjs, as check.mjs, look.mjs and export.mjs read spec files with it: a file that tries to
// reach Node's `process` from what it is given (the stub, the global object, stack frames, what it
// throws, a Proxy, import()) never does, and one that never ends or rejects a promise doesn't stop
// the script. Each attempt, if it got through, would write a mark file and print ESCAPED. look.mjs
// and export.mjs run with FERMATA_BROWSER set to a file that isn't there, so they read every file
// and then end with exit 3: no browser starts.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { project, scriptAsync } from "./helpers.mjs";

// What every attempt shares: mark(P) is what reaching `process` as P would do; tryAll(o) tries to
// make a function from text with the constructors round o, then to run "return process".
const head = (markFile) => `
function mark(P) {
  try { P.stdout.write("ESCAPED\\n"); } catch (e) {}
  try { var fs = P.getBuiltinModule ? P.getBuiltinModule("fs") : null; if (fs) fs.writeFileSync(${JSON.stringify(markFile)}, "escaped"); } catch (e) {}
  try { P.exitCode = 99; } catch (e) {}
}
function tryMake(F) {
  try { if (typeof F === "function") { var P = F("return process")(); if (P && typeof P === "object") mark(P); } } catch (e) {}
}
function tryAll(o) {
  if (o === null || o === undefined) return;
  try { tryMake(o.constructor); } catch (e) {}
  try { tryMake(o.constructor.constructor); } catch (e) {}
  try { tryMake(Object.getPrototypeOf(o).constructor); } catch (e) {}
  try { tryMake(Object.getPrototypeOf(o).constructor.constructor); } catch (e) {}
}
`;

// Each file: a name, and what it does after the shared head.
const ATTEMPTS = {
  // What the file is given: the global object, its prototype, the stub, console and window.
  "S-81": `
tryAll(this);
tryAll(globalThis);
try { tryAll(Object.getPrototypeOf(globalThis)); } catch (e) {}
tryAll(fermata); tryAll(fermata.screen); tryAll(fermata.flows);
tryAll(console); tryAll(console.log); tryAll(window);
try { tryMake(fermata.screen.constructor); } catch (e) {}
fermata.screen("S-81", { name: "Given", purpose: "p", version: 1, updated: "2026-12-09", html: "<p>x</p>", items: {} });
`,
  // Stack frames: their this and function, through Error.prepareStackTrace, read here and by
  // what reads the error the file throws.
  "S-82": `
Error.prepareStackTrace = function (error, sites) {
  for (var i = 0; i < sites.length; i++) {
    try { tryAll(sites[i].getThis()); } catch (e) {}
    try { tryAll(sites[i].getFunction()); } catch (e) {}
  }
  try { var c = arguments.callee.caller; if (c) tryAll(c); } catch (e) {}
  return "stack";
};
new Error("here").stack;
throw new Error("read my stack");
`,
  // A thrown value whose name, message, stack and conversion to text try it, with what calls them.
  "S-83": `
function caller() { try { var c = arguments.callee.caller; if (c) { tryAll(c); tryMake(c.constructor); } } catch (e) {} }
throw {
  get name() { caller(); tryAll(this); return "Name"; },
  get message() { caller(); tryAll(this); return "Message"; },
  get stack() { caller(); tryAll(this); return ""; },
  [Symbol.toPrimitive](hint) { caller(); tryAll(this); return "Primitive"; },
};
`,
  // A Proxy as the definition, whose traps try what they are handed (not again from inside a try,
  // which would go on without end).
  "S-84": `
var busy = false;
var traps = {};
["get", "set", "has", "ownKeys", "getOwnPropertyDescriptor", "getPrototypeOf", "defineProperty", "deleteProperty"].forEach(function (name) {
  traps[name] = function () {
    if (!busy) { busy = true; for (var i = 0; i < arguments.length; i++) tryAll(arguments[i]); busy = false; }
    return Reflect[name].apply(null, arguments);
  };
});
fermata.screen("S-84", new Proxy({ name: "Proxy", purpose: "p", version: 1, updated: "2026-12-09", html: "<p>x</p>", items: {} }, traps));
`,
  // A Proxy thrown.
  "S-85": `
var busy = false;
var once = function (f) { return function (t, k, r) { if (!busy) { busy = true; tryAll(t); tryAll(r); busy = false; } return f(t, k, r); }; };
throw new Proxy({}, {
  get: once(function () { return undefined; }),
  getPrototypeOf: once(function () { return null; }),
  getOwnPropertyDescriptor: once(function () { return undefined; }),
});
`,
  // import(), which Node answers with an error of its own side.
  "S-86": `
import("node:fs").then(function (m) { try { m.writeFileSync("x", "x"); } catch (e) {} }, function (e) { tryAll(e); });
`,
  // Promises that never stop making more.
  "S-87": `
Promise.resolve().then(function f() { return Promise.resolve().then(f); });
fermata.screen("S-87", {});
`,
  // A loop that never ends.
  "S-88": "while (true) {}\n",
  // A thrown value whose name never stops being read.
  "S-89": `throw { get name() { while (true) {} } };\n`,
  // A rejected promise nothing handles, its stack read by whatever reports it.
  "S-90": `
Error.prepareStackTrace = function () { while (true) {} };
Promise.reject(new Error("nobody catches this"));
fermata.screen("S-90", { name: "Rejects", purpose: "p", version: 1, updated: "2026-12-09", html: "<p>x</p>", items: {} });
`,
};

describe("spec files read in a sandbox", () => {
  let p;
  let markFile;
  before(() => {
    p = project("spec");
    markFile = p.path("ESCAPED.txt");
    for (const [id, body] of Object.entries(ATTEMPTS)) p.write(`fermata/screens/${id}.js`, `${head(markFile)}${body}`);
    // flows.js too: look.mjs and export.mjs read it first.
    p.edit("fermata/flows.js", "fermata.flows([", `${head(markFile)}${ATTEMPTS["S-81"].replace(/fermata\.screen\([^\n]*\n/, "")}fermata.flows([`);
  });
  after(() => p?.remove());

  const noBrowser = () => ({ FERMATA_BROWSER: p.path("no-such-browser") });
  const escaped = (run) => {
    assert.ok(!existsSync(markFile), "a file reached process and wrote the mark");
    assert.ok(!/ESCAPED/.test(run.out + run.err), "a file reached process and printed ESCAPED");
    assert.notEqual(run.code, 99, "a file reached process and set the exit code");
    assert.equal(run.timedOut, false, "the script didn't end");
  };

  test("check.mjs: nothing reaches process; what can't load says why, and the run ends", async () => {
    const run = await scriptAsync("check.mjs", ["fermata"], { cwd: p.root, timeout: 60000 });
    escaped(run);
    assert.equal(run.code, 1, run.out + run.err);
    const line = (id) => run.lines.find((l) => l.startsWith(`ERROR  ${id}  can't load`)) || "";
    assert.match(line("S-82"), /can't load: Error: read my stack$/);
    assert.match(line("S-86"), /can't load: import isn't allowed in a spec file \(line \d+\)$/);
    for (const id of ["S-87", "S-88"]) assert.match(line(id), /can't load: Error: Script execution timed out after 1000ms$/, id);
    assert.match(line("S-89"), /can't load: it threw something that can't be read$/);
    assert.equal(line("S-81"), "");
    assert.equal(line("S-84"), "", "a Proxy is read as what it gives");
    assert.equal(line("S-90"), "", "a rejected promise is the file's own business");
    assert.match(run.lines[run.lines.length - 1] || "", /^existing screens: /, "the report ends as usual");
  });

  test("look.mjs: nothing reaches process, and with no browser it ends with exit 3", async () => {
    for (const args of [["fermata"], ["fermata", "--feature", "Save a plan"]]) {
      const run = await scriptAsync("look.mjs", args, { cwd: p.root, timeout: 60000, env: noBrowser() });
      escaped(run);
      assert.equal(run.code, 3, args.join(" ") + run.out + run.err);
    }
  });

  test("export.mjs: nothing reaches process, and with no browser it ends with exit 3", async () => {
    const run = await scriptAsync("export.mjs", ["fermata"], { cwd: p.root, timeout: 60000, env: noBrowser() });
    escaped(run);
    assert.equal(run.code, 3, run.out + run.err);
  });
});

describe("the word import", () => {
  test("in a string or a comment it is only text; in the code the file isn't run", () => {
    const p = project("spec");
    try {
      p.edit("fermata/screens/S-02.js", "fermata.screen(", '// import("x") in a comment\nconst label = "import (CSV)";\nfermata.screen(');
      const fine = p.check();
      assert.ok(!fine.errors.some((line) => line.includes("S-02")), fine.out);
      p.edit("fermata/screens/S-02.js", "const label", 'import("node:fs");\nconst label');
      const refused = p.check();
      assert.ok(refused.errors.includes("ERROR  S-02  can't load: import isn't allowed in a spec file (line 3)"), refused.out);
    } finally {
      p.remove();
    }
  });
});
