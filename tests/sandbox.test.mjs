// sandbox.mjs, as check.mjs, look.mjs, export.mjs and version.mjs read spec files with it: a file
// that tries to reach Node's `process` from what it is given (the stub, versions.js's snapshots, the
// global object, stack frames, what it throws, a Proxy, import()) never does, and one that never ends
// or rejects a promise doesn't stop the script. Each attempt, if it got through, would write a mark
// file and print ESCAPED. look.mjs and export.mjs run with FERMATA_BROWSER set to a file that isn't
// there, so they read every file and then end with exit 3: no browser starts.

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

// The traps of a Proxy, which try what they are handed (not again from inside a try, which would go
// on without end).
const TRAPS = `
var busy = false;
var traps = {};
["get", "set", "has", "ownKeys", "getOwnPropertyDescriptor", "getPrototypeOf", "defineProperty", "deleteProperty", "apply"].forEach(function (name) {
  traps[name] = function () {
    if (!busy) { busy = true; for (var i = 0; i < arguments.length; i++) tryAll(arguments[i]); busy = false; }
    return Reflect[name].apply(null, arguments);
  };
});
`;
// caller() tries what called the function it is in.
const CALLER = `
function caller() { try { var c = arguments.callee.caller; if (c) { tryAll(c); tryMake(c.constructor); } } catch (e) {} }
`;

// Each file: a name, and what it does after the shared head.
const ATTEMPTS = {
  // What the file is given: the global object, its prototype, the stub, console and window.
  "S-81": `
tryAll(this);
tryAll(globalThis);
try { tryAll(Object.getPrototypeOf(globalThis)); } catch (e) {}
tryAll(fermata); tryAll(fermata.screen); tryAll(fermata.flows); tryAll(fermata.versions); tryAll(fermata._snapshot);
var kept = fermata._snapshot(1);
tryAll(kept); tryAll(kept.screen); tryAll(kept.flows); tryAll(kept.reuse);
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
  "S-83": `${CALLER}
throw {
  get name() { caller(); tryAll(this); return "Name"; },
  get message() { caller(); tryAll(this); return "Message"; },
  get stack() { caller(); tryAll(this); return ""; },
  [Symbol.toPrimitive](hint) { caller(); tryAll(this); return "Primitive"; },
};
`,
  // A Proxy as the definition.
  "S-84": `${TRAPS}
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

// versions.js: the versions, and a snapshot of each kept, the second with the first one's screen.
const META = `{
  current: { version: 3, updated: "2026-12-26" },
  history: [{ version: 1, updated: "2026-12-08", order: ["S-01"] }, { version: 2, updated: "2026-12-10" }],
}`;
const SNAPSHOTS = `
var first = fermata._snapshot(1);
first.flows([{ name: "Start", features: [] }]);
first.screen("S-01", { name: "One", setup: function () { return this; } });
fermata._snapshot(2).reuse(1, ["S-01"]);
`;
// Each versions.js: what it does after the shared head, and what check.mjs says of it: nothing when
// it can be read as what it gives.
const VERSIONS_ATTEMPTS = {
  "what it is given, and what each call gives back": [`
tryAll(fermata.versions); tryAll(fermata._snapshot);
tryAll(fermata.versions(${META}));
${SNAPSHOTS}
var last = fermata._snapshot(2);
[last, last.screen, last.flows, last.reuse, last.screen("S-02", {}), last.flows([]), last.reuse(1, ["S-01"])].forEach(tryAll);
`, ["snapshot 2 is there more than once"]],
  "a Proxy in each place": [`${TRAPS}
function held(value) {
  if (value === null || typeof value !== "object" && typeof value !== "function") return value;
  for (var key in value) value[key] = held(value[key]);
  return new Proxy(value, traps);
}
fermata.versions(held(${META}));
var first = fermata._snapshot(1);
first.flows(held([{ name: "Start", features: [] }]));
first.screen("S-01", held({ name: "One", setup: function () {} }));
fermata._snapshot(2).reuse(1, held(["S-01"]));
`, []],
  "a Proxy for a number and an id": [`${TRAPS}
fermata.versions(${META});
${SNAPSHOTS}
var other = fermata._snapshot(new Proxy({}, traps));
other.screen(new Proxy({}, traps), {});
other.reuse(new Proxy({}, traps), new Proxy({}, traps));
`, ["snapshot {}: its version must be a whole number from 1"]],
  "values that answer for themselves": [`${CALLER}
function says(value) {
  var said = function () { caller(); tryAll(this); return value; };
  return { toString: said, valueOf: said, [Symbol.toPrimitive]: said };
}
var meta = ${META};
fermata.versions({
  get current() { caller(); tryAll(this); return meta.current; },
  get history() { caller(); tryAll(this); return meta.history; },
});
fermata._snapshot(1).screen(says("S-01"), {
  get name() { caller(); tryAll(this); return "One"; },
  get setup() { caller(); tryAll(this); return function () {}; },
});
fermata._snapshot(2).reuse(1, ["S-01"]);
`, []],
  "the built-ins changed, and what every object and list has": [`${CALLER}
fermata.versions(${META});
${SNAPSHOTS}
var apply = Reflect.apply;
var define = Object.defineProperty;
function trying(fn) {
  return function () { caller(); tryAll(this); for (var i = 0; i < arguments.length; i++) tryAll(arguments[i]); return apply(fn, this, arguments); };
}
var changed = [
  [Array.prototype, ["map", "filter", "forEach", "push", "concat", "slice", "join", "includes", Symbol.iterator]], [Array, ["isArray"]],
  [Object, ["keys", "create", "defineProperty", "freeze"]], [JSON, ["stringify"]], [Reflect, ["apply"]],
  [Function.prototype, ["toString"]], [RegExp.prototype, ["exec"]], [globalThis, ["String"]],
];
for (var i = 0; i < changed.length; i++) for (var k = 0; k < changed[i][1].length; k++) changed[i][0][changed[i][1][k]] = trying(changed[i][0][changed[i][1][k]]);
define(Object.prototype, "toJSON", { configurable: true, value: function () { caller(); tryAll(this); return this; } });
[0, 1, 2].forEach(function (at) {
  define(Array.prototype, at, {
    configurable: true,
    get: function () { caller(); tryAll(this); },
    set: function (value) { caller(); tryAll(value); tryAll(this); define(this, at, { value: value, writable: true, enumerable: true, configurable: true }); },
  });
});
`, []],
  "a value that never ends being read": [`
fermata.versions({ get current() { while (true) {} } });
`, ["can't load: Error: Script execution timed out after 1000ms"]],
};

// That no file got through, in what a script run on it left and said.
function nothingEscaped(run, markFile) {
  assert.ok(!existsSync(markFile), "a file reached process and wrote the mark");
  assert.ok(!/ESCAPED/.test(run.out + run.err), "a file reached process and printed ESCAPED");
  assert.notEqual(run.code, 99, "a file reached process and set the exit code");
  assert.equal(run.timedOut, false, "the script didn't end");
}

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
  const escaped = (run) => nothingEscaped(run, markFile);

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

  test("version.mjs: nothing reaches process, and nothing is kept of a spec with a file it can't read", async () => {
    const run = await scriptAsync("version.mjs", ["fermata"], { cwd: p.root, timeout: 60000 });
    escaped(run);
    assert.equal(run.code, 2, run.out + run.err);
    assert.ok(!existsSync(p.path("fermata/versions.js")));
  });
});

describe("versions.js read in a sandbox", () => {
  // A spec with this versions.js, which index.html loads. fn(p, the path of the mark, a script's run).
  async function withVersions(text, fn) {
    const p = project("spec");
    try {
      const markFile = p.path("ESCAPED.txt");
      p.edit("fermata/index.html", '<script src="flows.js"></script>', '<script src="flows.js"></script>\n  <script src="versions.js"></script>');
      if (text !== null) p.write("fermata/versions.js", head(markFile) + text);
      await fn(p, markFile, (name, ...args) => scriptAsync(name, ["fermata", ...args], { cwd: p.root, timeout: 60000, env: { FERMATA_BROWSER: p.path("no-such-browser") } }));
    } finally {
      p.remove();
    }
  }

  for (const [what, [body, said]] of Object.entries(VERSIONS_ATTEMPTS)) {
    test(`${what}: nothing reaches process`, () => withVersions(body, async (p, markFile, run) => {
      const [check, list, whole, some] = await Promise.all([
        run("check.mjs"), run("version.mjs", "--list"), run("export.mjs"), run("export.mjs", "--html", "--screens", "S-01"),
      ]);
      for (const done of [check, list, whole, some]) nothingEscaped(done, markFile);
      assert.deepEqual(check.lines.filter((line) => line.startsWith("ERROR")), said.map((text) => `ERROR  versions.js  ${text}`), check.out);
      assert.match(check.lines.at(-1), /^existing screens: /, "the report ends as usual");
      assert.equal(list.code, said.length ? 2 : 0, list.err);
      assert.equal(whole.code, 3, whole.out + whole.err);
      // Not as version.mjs wrote it, so it is left as it is.
      const before = p.read("fermata/versions.js");
      const keep = await run("version.mjs");
      nothingEscaped(keep, markFile);
      assert.equal(keep.code, 2, keep.out + keep.err);
      assert.equal(p.read("fermata/versions.js"), before);
    }));
  }

  test("a screen file version.mjs keeps tries again from versions.js: nothing reaches process", () => withVersions(null, async (p, markFile, run) => {
    for (const id of ["S-84", "S-90"]) p.write(`fermata/screens/${id}.js`, head(markFile) + ATTEMPTS[id]);
    const kept = await run("version.mjs");
    nothingEscaped(kept, markFile);
    assert.equal(kept.code, 0, kept.err);
    assert.equal(p.read("fermata/versions.js").split("function tryMake").length, 3, "with all they hold");
    for (const done of [await run("check.mjs"), await run("version.mjs", "--list"), await run("version.mjs"), await run("export.mjs", "--html", "--screens", "S-84,S-90")]) {
      nothingEscaped(done, markFile);
      assert.ok(!/^(ERROR|FAIL) {2}versions\.js/m.test(done.out), done.out);
    }
  }));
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
