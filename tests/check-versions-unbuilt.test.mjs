// check.mjs and a spec's versions: versions.js in its form and its place in index.html, its snapshots
// not held to today's code, and a warning for a screen changed twice since the last snapshot or under
// the id of one taken out; and `unbuilt`, what is confirmed and still to be built: its form, how it
// is counted, and that it needs no `from`, as a `want` doesn't. And whether two versions say the same
// (sameSpecContent), by which version.mjs keeps a version and the page marks a change.

import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { SKILL, script, withProject } from "./helpers.mjs";
import { sameSpecContent } from "../skills/fermata/scripts/versions-file.mjs";

const VERSIONS = "fermata/versions.js";
const INDEX = "fermata/index.html";
const S01 = "fermata/screens/S-01.js";
const S02 = "fermata/screens/S-02.js";
const TAG = '  <script src="versions.js"></script>\n';
const TALLY = "existing screens: 3 (checked in the app 0, from code only 3) · planned changes 2 · to confirm 0";

function version(p) {
  const run = script("version.mjs", ["fermata"], p.root);
  assert.equal(run.code, 0, run.err);
}

// ---------- versions.js ----------

test("versions.js as version.mjs writes it, where it puts it: no findings, and the same lines as without it", () => {
  withProject("spec", (p) => {
    const before = p.check();
    assert.deepEqual(before.findings, [], before.out);
    version(p);
    assert.equal(p.check().out, before.out);
    p.edit(S01, 'name: "Start"', 'name: "Begin"');
    version(p);
    assert.equal(p.check().out, before.out);
  });
});

test("index.html loads versions.js once, after the runtime and flows.js and before the screens; else an error", () => {
  const cases = {
    "not at all": [(p) => p.edit(INDEX, TAG, ""), "doesn't load versions.js: version.mjs puts it there"],
    "in a comment only": [(p) => p.edit(INDEX, TAG, `  <!-- ${TAG.trim()} -->\n`), "doesn't load versions.js: version.mjs puts it there"],
    "with no such file": [(p) => rmSync(p.path(VERSIONS)), "loads versions.js, but there is no versions.js"],
    twice: [(p) => p.edit(INDEX, TAG, TAG + TAG), "loads versions.js more than once"],
    "before flows.js": [(p) => {
      p.edit(INDEX, TAG, "");
      p.edit(INDEX, '  <script src="flows.js"></script>\n', `${TAG}  <script src="flows.js"></script>\n`);
    }, "loads versions.js, but not after flows.js and before the screens"],
    "after a screen": [(p) => {
      p.edit(INDEX, TAG, "");
      p.edit(INDEX, '  <script src="screens/S-02.js"></script>\n', `${TAG}  <script src="screens/S-02.js"></script>\n`);
    }, "loads versions.js, but not after flows.js and before the screens"],
  };
  for (const [what, [change, text]] of Object.entries(cases)) {
    withProject("spec", (p) => {
      version(p);
      change(p);
      const run = p.check();
      assert.equal(run.code, 1, `${what}: ${run.out}`);
      assert.ok(run.errors.includes(`ERROR  index.html  ${text}`), `${what}: ${run.out}`);
      // Before flows.js, it is also between that and the runtime, which has a line of its own.
      assert.equal(run.errors.length, what === "before flows.js" ? 2 : 1, `${what}: ${run.out}`);
    });
  }
  // With no flows.js it follows the runtime.
  withProject("spec", (p) => {
    rmSync(p.path("fermata/flows.js"));
    p.edit(INDEX, '  <script src="flows.js"></script>\n', "");
    version(p);
    assert.deepEqual(p.check().errors, []);
    p.edit(INDEX, TAG, "");
    p.edit(INDEX, '  <script src="runtime/fermata.js"></script>\n', `${TAG}  <script src="runtime/fermata.js"></script>\n`);
    assert.deepEqual(p.check().errors, ["ERROR  index.html  loads versions.js, but not after runtime/fermata.js and before the screens"]);
  });
});

test("versions.js of another form: an error each, saying what is wrong", () => {
  const META = `fermata.versions({
  current: { version: 3, updated: "2026-12-26", note: "Third" },
  history: [
    { version: 1, updated: "2026-12-08", order: ["S-01", "S-02"] },
    { version: 2, updated: "2026-12-10" }
  ]
});
`;
  const SNAPSHOTS = `(() => {
  const v = fermata._snapshot(1);
  { const fermata = v; fermata.flows([]); }
  { const fermata = v; fermata.screen("S-02", { name: "Two" }); }
  { const fermata = v; fermata.screen("S-01", { name: "One" }); }
})();
(() => {
  const v = fermata._snapshot(2);
  v.reuse(1, ["S-01", "S-02"]);
})();
`;
  const cases = [
    // [what, the text changed, what it is changed to, the errors]
    ["it doesn't compile", "current: {", "current: [", [/^can't load: SyntaxError: .+ \(line 2\)$/]],
    ["no versions", META, "", ["doesn't call fermata.versions"]],
    ["versions twice", META, `${META}fermata.versions({});\n`, ["calls fermata.versions 2 times"]],
    ["versions of what isn't one", META, 'fermata.versions("3");\n', ["current must be { version, updated, note }, not nothing", "history must be a list of the earlier versions", "snapshot 1 isn't a version in history", "snapshot 2 isn't a version in history"]],
    ["a screen of its own", META, `${META}fermata.screen("S-01", {});\n`, ["registers a screen or flows of its own: only snapshots of earlier versions go here"]],
    ["a version that isn't a whole number", "version: 3,", 'version: "3",', ['current: version must be a whole number from 1, not "3"']],
    ["a version under 1", "{ version: 1,", "{ version: 0,", ["history 1: version must be a whole number from 1, not 0", "snapshot 1 isn't a version in history"]],
    ["versions that don't go up", "version: 3,", "version: 2,", ["version 2 comes after 2: versions go up, the current one last"]],
    ["a date that is none", 'updated: "2026-12-26"', 'updated: "26 Dec"', ['current: updated must be a date like 2026-12-26, not "26 Dec"']],
    ["no date", '{ version: 2, updated: "2026-12-10" }', "{ version: 2 }", ["history 2: updated must be a date like 2026-12-26, not nothing"]],
    ["an empty note", 'note: "Third"', 'note: " "', ["current: note must be a non-empty string"]],
    ["unbuilt as a text", 'note: "Third"', 'unbuilt: "S-09"', [/^current: unbuilt must be a list of \{ screen, text \}/]],
    ["unbuilt with no text", 'note: "Third"', 'unbuilt: [{ screen: "S-09" }]', [/^current: unbuilt must be a list of \{ screen, text \}/]],
    ["an order that leaves a screen out", 'order: ["S-01", "S-02"]', 'order: ["S-01"]', ["version 1: order must list each screen of its snapshot once"]],
    ["a snapshot of no version", "fermata._snapshot(2)", "fermata._snapshot(4)", ["version 2 has no snapshot", "snapshot 4 isn't a version in history"]],
    ["a reuse of a screen that isn't there", 'v.reuse(1, ["S-01", "S-02"])', 'v.reuse(1, ["S-01", "S-03"])', ['snapshot 2 reuses "S-03" of version 1, which has no such screen before it']],
    ["a reuse of a later version", 'v.reuse(1, ["S-01", "S-02"])', 'v.reuse(2, ["S-01"])', ['snapshot 2 reuses "S-01" of version 2, which has no such screen before it']],
    ["a screen twice", 'v.reuse(1, ["S-01", "S-02"])', 'v.reuse(1, ["S-01", "S-01"])', ["snapshot 2 has S-01 more than once"]],
    ["an id no screen can have", 'fermata.screen("S-02", { name: "Two" })', 'fermata.screen("../S-02", {})', [`snapshot 1: "../S-02" can't be a screen's id`, 'snapshot 2 reuses "S-02" of version 1, which has no such screen before it', "version 1: order must list each screen of its snapshot once"]],
    ["flows that aren't a list", "fermata.flows([])", "fermata.flows({})", ["snapshot 1: fermata.flows must be called once, with a list"]],
  ];
  withProject("spec", (p) => {
    p.edit(INDEX, '  <script src="flows.js"></script>\n', `  <script src="flows.js"></script>\n${TAG}`);
    p.write(VERSIONS, META + SNAPSHOTS);
    assert.deepEqual(p.check().findings, []);
    for (const [what, from, to, want] of cases) {
      const text = (META + SNAPSHOTS).replace(from, () => to);
      assert.notEqual(text, META + SNAPSHOTS, what);
      p.write(VERSIONS, text);
      const { errors, code, out } = p.check();
      assert.equal(code, 1, `${what}: ${out}`);
      const said = errors.map((line) => { assert.ok(line.startsWith("ERROR  versions.js  "), line); return line.slice(20); });
      assert.equal(said.length, want.length, `${what}: ${out}`);
      want.forEach((text, i) => (typeof text === "string" ? assert.equal(said[i], text, what) : assert.match(said[i], text, what)));
    }
  });
});

test("a snapshot isn't held to today's code: what the app said then may be gone", () => {
  withProject("spec", (p) => {
    version(p);
    p.write("app/saved.js", p.read("app/saved.js").replace("Couldn't save", "Not kept"));
    assert.equal(p.check().errors.length, 1, "the spec as it is now is");
    p.edit(S02, 'message: "Couldn\'t save"', 'message: "Not kept"');
    p.edit(S02, "version: 1", "version: 2");
    assert.deepEqual(p.check().findings, []);
    // Nor to today's screens: one it moves to may be gone, and one it had needs no file.
    rmSync(p.path("fermata/screens/S-05.js"));
    p.edit(INDEX, '  <script src="screens/S-05.js"></script>\n', "");
    p.edit("fermata/flows.js", ', "S-05"', "");
    assert.deepEqual(p.check().findings, []);
  });
});

test("a screen whose version went up by more than one since the last snapshot: a warning to run version.mjs before each change", () => {
  withProject("spec", (p) => {
    p.edit(S01, "version: 1", "version: 4");
    assert.deepEqual(p.check().findings, [], "with no versions.js, none");
    p.edit(S01, "version: 4", "version: 1");
    version(p);
    p.edit(S01, 'version: 1', "version: 2");
    assert.deepEqual(p.check().findings, []);
    p.edit(S01, "version: 2", "version: 4");
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, ["WARN   S-01  version is 4, but was 1 when v1 was kept: run version.mjs before each change, so that each is a version of its own"]);
    // Kept since: it counts from the last.
    p.edit(S01, 'name: "Start"', 'name: "Begin"');
    version(p);
    assert.deepEqual(p.check().findings, []);
  });
});

test("the id of a screen taken out, on a screen since: a warning; on the same screen back before a version without it was kept, none", () => {
  withProject("spec", (p) => {
    const text = p.read("fermata/screens/S-05.js");
    const flows = p.read("fermata/flows.js");
    const index = p.read(INDEX).replace('  <script src="flows.js"></script>\n', `  <script src="flows.js"></script>\n${TAG}`);
    const out = () => {
      rmSync(p.path("fermata/screens/S-05.js"));
      p.write(INDEX, index.replace('  <script src="screens/S-05.js"></script>\n', ""));
      p.edit("fermata/flows.js", ', "S-05"', "");
    };
    const back = () => {
      p.write("fermata/screens/S-05.js", text.replace("Nightly cleanup", "Weekly report"));
      p.write("fermata/flows.js", flows);
      p.write(INDEX, index);
    };
    version(p);
    out();
    back();
    assert.deepEqual(p.check().findings, []);
    out();
    version(p);
    assert.deepEqual(p.check().findings, []);
    back();
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, ["WARN   S-05  is the id of a screen of v1 that was taken out after it: give a new screen a new id (only the same screen brought back keeps it)"]);
  });
});

// ---------- unbuilt ----------

const ITEM = 'data: "The plans on offer", from: "app/start.js:5", want: "Show each plan\'s price"';
const OUTCOME = 'message: "Saved {name}", from: "app/saved.js:10"';
const SCREEN = '  route: "#/start",\n';

test("unbuilt is true, a text or a list of them, on a screen, a part or an outcome; each counts once, at the end of the last line", () => {
  withProject("spec", (p) => {
    assert.equal(p.check().lines.at(-1), TALLY, "with none, the line is as it was");
    p.edit(S01, SCREEN, `${SCREEN}  unbuilt: ["The price", "The note"],\n`);
    p.edit(S01, 'name: "Version", kind: "display"', 'name: "Version", kind: "display", unbuilt: "The app shows none yet"');
    p.edit(S02, OUTCOME, `${OUTCOME}, unbuilt: true`);
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, []);
    assert.equal(run.lines.at(-1), `${TALLY} · unbuilt 3`);
    // And what versions.js says is left of a screen taken out.
    version(p);
    p.edit(VERSIONS, 'version: 2, updated: "', 'version: 2, unbuilt: [{ screen: "S-09", text: "The app still opens it" }, { screen: "S-10", text: "This too" }], updated: "');
    assert.equal(p.check().lines.at(-1), `${TALLY} · unbuilt 5`);
  });
  // In a spec with no screen the app has, on a line of its own.
  withProject("versions", (p) => {
    assert.ok(!p.check().out.includes("unbuilt"));
    p.edit("fermata/screens/S-02.js", 'version: 1,', "version: 1, unbuilt: true,");
    const run = p.check();
    assert.equal(run.lines.at(-1), "unbuilt: 1");
    assert.equal(run.lines.filter((line) => line.includes("unbuilt")).length, 1);
  });
});

test("unbuilt of any other form is an error, on a screen, a part and an outcome", () => {
  const ERROR = "unbuilt must be true, or a non-empty string or a list of them: what is confirmed and still to build";
  for (const value of ["false", '""', '"  "', "[]", '["The price", ""]', "[true]", "1", "null", '{ text: "The price" }']) {
    withProject("spec", (p) => {
      p.edit(S01, SCREEN, `${SCREEN}  unbuilt: ${value},\n`);
      p.edit(S01, 'name: "Version", kind: "display"', `name: "Version", kind: "display", unbuilt: ${value}`);
      p.edit(S02, OUTCOME, `${OUTCOME}, unbuilt: ${value}`);
      const run = p.check();
      assert.equal(run.code, 1, `${value}: ${run.out}`);
      assert.deepEqual(run.errors, [`ERROR  S-01  ${ERROR}`, `ERROR  S-01  item 5: ${ERROR}`, `ERROR  S-02  outcome "saved": ${ERROR}`], value);
      assert.equal(run.lines.at(-1), TALLY, `${value} isn't counted`);
    });
  }
});

test("want and unbuilt on one screen, part or outcome: a warning; on a part and its outcome, none", () => {
  const WARN = "has both want and unbuilt: a change that is confirmed and still to build is unbuilt, one not confirmed yet a want";
  withProject("spec", (p) => {
    p.edit(S01, SCREEN, `${SCREEN}  want: "A price",\n  unbuilt: true,\n`);
    p.edit(S01, ITEM, `${ITEM}, unbuilt: "The price"`);
    p.edit(S02, OUTCOME, `${OUTCOME}, want: "Say when", unbuilt: true`);
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, [`WARN   S-01  ${WARN}`, `WARN   S-01  item 3: ${WARN}`, `WARN   S-02  outcome "saved": ${WARN}`]);
  });
  withProject("spec", (p) => {
    p.edit(S02, 'name: "Save again", kind: "button", from: "app/saved.js:4",', 'name: "Save again", kind: "button", from: "app/saved.js:4", want: "In another place",');
    p.edit(S02, OUTCOME, `${OUTCOME}, unbuilt: true`);
    assert.deepEqual(p.check().findings, []);
  });
});

test("what is unbuilt on a screen the app has needs no from: an outcome, a part's fields, a part's outcomes, and all of a screen", () => {
  const NONE = "no from, want or unsure: say where the code does it, mark it as planned (want), or ask";
  const outcome = `ERROR  S-02  outcome "saved" has ${NONE}`;
  const field = `ERROR  S-01  item 3 has rules, default, data or process but ${NONE}`;
  const own = `ERROR  S-01  outcome "signed-out" has ${NONE}`;
  // Each without its from, and what is said of it; then with an unbuilt where it covers it.
  const bare = (p) => {
    p.edit(S01, ITEM, 'data: "The plans on offer"');
    p.edit(S02, OUTCOME, 'message: "Saved {name}"');
    p.edit(S01, SCREEN, `${SCREEN}  outcomes: [{ id: "signed-out", type: "exception", when: "opened signed out", text: "The front page opens" }],\n`);
  };
  const cases = [
    ["nothing marked", () => {}, [own, field, outcome]],
    ["the outcome", (p) => p.edit(S02, 'message: "Saved {name}"', 'message: "Saved {name}", unbuilt: true'), [own, field]],
    ["the part the outcome is on", (p) => p.edit(S02, 'name: "Save again", kind: "button",', 'name: "Save again", kind: "button", unbuilt: "The message",'), [own, field]],
    ["the part with the field", (p) => p.edit(S01, 'data: "The plans on offer"', 'data: "The plans on offer", unbuilt: ["The data"]'), [own, outcome]],
    ["the screen's own outcome", (p) => p.edit(S01, 'text: "The front page opens"', 'text: "The front page opens", unbuilt: true'), [field, outcome]],
    ["the screen: its own outcomes, its parts' fields", (p) => p.edit(S01, SCREEN, `${SCREEN}  unbuilt: true,\n`), [outcome]],
    ["the screen: its parts' outcomes", (p) => p.edit(S02, '  route: "#/saved",\n', '  route: "#/saved",\n  unbuilt: true,\n'), [own, field]],
  ];
  for (const [what, mark, errors] of cases) {
    withProject("spec", (p) => {
      bare(p);
      mark(p);
      assert.deepEqual(p.check().errors, errors, what);
    });
  }
  // A from it has is still held to the code, and one for a message not in the code yet says why not.
  withProject("spec", (p) => {
    p.edit(S02, OUTCOME, 'message: "Kept {name}", from: "app/saved.js:10", unbuilt: true');
    assert.deepEqual(p.check().errors, ['ERROR  S-02  outcome "saved": message not found in app/saved.js: "Kept {name}" (a planned message takes no from: remove from, or write the code\'s message)']);
  });
});

// ---------- sameSpecContent ----------

// The function as a file writes it, its lines set back to the left (part-gaps.test.mjs).
function functionIn(file, name, args) {
  const text = readFileSync(join(SKILL, file), "utf8").replace(/\r\n/g, "\n");
  const m = text.match(new RegExp(`^( *)function ${name}\\(${args}\\) \\{\\n[\\s\\S]*?\\n\\1\\}$`, "m"));
  assert.ok(m, `${file} has no ${name}`);
  return m[0].split("\n").map((line) => line.slice(m[1].length)).join("\n");
}

test("version.mjs and the page's runtime tell whether two versions say the same with the same function", () => {
  assert.equal(functionIn("assets/runtime/fermata.js", "sameSpecContent", "a, b"), functionIn("scripts/versions-file.mjs", "sameSpecContent", "a, b"));
});

test("two versions say the same but for when they were written, where the app has it, what is still to build, and how the text is laid out", () => {
  const screen = {
    name: "Save", purpose: "Save the plan.", version: 1, updated: "2026-12-08",
    states: { ok: "As ever", none: "No plans" }, html: "<ul>\n  <li data-n=\"1\">One</li>\n</ul>",
    items: { 1: { name: "One", kind: "item", rules: ["Up to 20"], outcomes: [{ id: "a", type: "success", when: "pressed", show: 1 }] } },
    setup: "function setup(screen) { screen.outcome('a'); }",
  };
  const change = (fn) => { const copy = structuredClone(screen); fn(copy); return copy; };
  const same = {
    "itself": (s) => s,
    "another version and date": (s) => Object.assign(s, { version: 7, updated: "2026-12-26" }),
    "where the app has it": (s) => Object.assign(s, { source: ["app/save.js"], route: "/save", url: "/save?a=1", seen: "2026-12-26" }),
    "a from, a want and an unbuilt, anywhere": (s) => {
      Object.assign(s, { want: "A price", unbuilt: true });
      Object.assign(s.items[1], { from: "app/save.js:3", unbuilt: "The rule" });
      Object.assign(s.items[1].outcomes[0], { from: ["app/save.js:4"], want: "Say so" });
    },
    "other white space": (s) => { s.html = '<ul> <li data-n="1">One</li> </ul>'; s.purpose = " Save  the plan. "; },
    "a text as a list of one": (s) => { s.items[1].rules = "Up to 20"; s.purpose = ["Save the plan."]; },
    "empty values": (s) => { Object.assign(s, { pre: "", na: {}, outcomes: [] }); Object.assign(s.items[1], { desc: null, data: [" "] }); },
    "keys in another order": (s) => { s.items[1] = Object.fromEntries(Object.entries(s.items[1]).reverse()); },
  };
  const other = {
    "a name": (s) => { s.name = "Keep"; },
    "a rule": (s) => { s.items[1].rules = ["Up to 30"]; },
    "one more rule": (s) => { s.items[1].rules.push("Not empty"); },
    "a part's number": (s) => { s.items = { 2: s.items[1] }; },
    "where a message shows": (s) => { s.items[1].outcomes[0].show = 2; },
    "a question": (s) => { s.items[1].unsure = "Up to how many?"; },
    "the markup": (s) => { s.html = s.html.replace("One", "Two"); },
    "the setup": (s) => { s.setup = s.setup.replace("'a'", "'b'"); },
    "the device": (s) => { s.device = "desktop"; },
    "a state's name": (s) => { s.states.none = "Nothing"; },
    "the first of the states, the one it opens in": (s) => { s.states = { none: "No plans", ok: "As ever" }; },
    // The keys of these are names of their own, though a field elsewhere has the same.
    "a state called as a field that doesn't count": (s) => { s.states.version = "Another version"; },
    "a case that can't happen": (s) => { s.items[1].na = { from: "Nothing" }; },
  };
  for (const [what, fn] of Object.entries(same)) assert.equal(sameSpecContent(screen, change(fn)), true, what);
  for (const [what, fn] of Object.entries(other)) assert.equal(sameSpecContent(screen, change(fn)), false, what);
  // A setup as the page has it, a function, and as the scripts do, its text; and the flows, a list.
  const setup = function setup(screen) { screen.outcome("a"); };
  assert.equal(sameSpecContent({ setup }, { setup: String(setup) }), true);
  const flows = [{ name: "Home", features: [{ name: "Save", status: "flow", screens: ["S-01", "S-02"] }] }];
  assert.equal(sameSpecContent(flows, structuredClone(flows)), true);
  assert.equal(sameSpecContent(flows, [{ ...flows[0], features: [{ ...flows[0].features[0], screens: ["S-02", "S-01"] }] }]), false);
  assert.equal(sameSpecContent(undefined, null), true);
  assert.equal(sameSpecContent(undefined, flows), false);
});
