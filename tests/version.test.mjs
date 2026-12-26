// version.mjs: the spec as it is kept in versions.js before it is changed, a screen whose file is
// the same as in an earlier version kept once, no new version when nothing changed, the files kept
// so that they run as they did, index.html made to load versions.js, and nothing written when any
// file is wrong.

import assert from "node:assert/strict";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { runVersions, script, withProject } from "./helpers.mjs";
import { readVersions } from "../skills/fermata/scripts/versions-file.mjs";

const VERSIONS = "fermata/versions.js";
const TAG = '<script src="versions.js"></script>';
const version = (p, ...args) => script("version.mjs", ["fermata", ...args], p.root);
const kept = (p) => {
  const read = readVersions(p.path(VERSIONS));
  assert.deepEqual(read.problems, []);
  return read;
};
const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};
const times = (text, part) => text.split(part).length - 1;

// Every file under fermata/, relative, with its text.
function files(p, at = "fermata") {
  return Object.assign({}, ...readdirSync(p.path(at), { withFileTypes: true }).map((entry) => {
    const path = join(at, entry.name);
    return entry.isDirectory() ? files(p, path) : { [path]: readFileSync(p.path(path), "utf8") };
  }));
}

test("the first run keeps the spec as v1, makes it v2 and has index.html load versions.js", () => {
  withProject("spec", (p) => {
    p.edit("fermata/screens/S-03.js", 'updated: "2026-12-08"', 'updated: "2026-12-15"');
    const before = files(p);
    const done = version(p, "--note", "  A price on\n each plan ");
    assert.equal(done.code, 0, done.err);
    assert.deepEqual(done.lines, [
      "fermata version: kept fermata/ as v1 (5 screens); it is v2 from now on · A price on each plan",
      "fermata version: fermata/index.html loads versions.js now",
    ]);
    const text = p.read(VERSIONS);
    assert.ok(text.startsWith(`fermata.versions({
  current: { version: 2, updated: "${today()}", note: "A price on each plan" },
  history: [
    { version: 1, updated: "2026-12-15", order: ["S-01", "S-02", "S-03", "S-04", "S-05"] }
  ]
});
/* @fermata-snapshot 1 start */
(() => {
  const v = fermata._snapshot(1);
  /* @fermata-flows 1 start */
  { const fermata = v;
${p.read("fermata/flows.js")}  }
  /* @fermata-flows 1 end */
  /* @fermata-screen 1 S-01 start */
  { const fermata = v;
${p.read("fermata/screens/S-01.js")}  }
  /* @fermata-screen 1 S-01 end */
`), text.slice(0, 1200));
    assert.ok(text.endsWith("  /* @fermata-screen 1 S-05 end */\n})();\n/* @fermata-snapshot 1 end */\n"));

    const { snapshots } = kept(p);
    assert.deepEqual([...snapshots.get(1).screens.keys()], ["S-01", "S-02", "S-03", "S-04", "S-05"]);
    assert.deepEqual(snapshots.get(1).flows.map((entry) => entry.name), ["Start", "Desk"]);

    assert.equal(p.read("fermata/index.html"), before[join("fermata", "index.html")]
      .replace('<script src="flows.js"></script>\n', `<script src="flows.js"></script>\n  ${TAG}\n`));
    const after = files(p);
    delete after[join("fermata", "versions.js")];
    assert.deepEqual({ ...after, [join("fermata", "index.html")]: null }, { ...before, [join("fermata", "index.html")]: null }, "nothing else is written");
  });
});

test("each later version keeps only the files that changed, and reuses the others where they were first kept", () => {
  withProject("spec", (p) => {
    version(p);
    p.edit("fermata/screens/S-01.js", 'name: "Start"', 'name: "Begin"');
    const first = p.read(VERSIONS);
    const second = version(p, "--note", "Second");
    assert.equal(second.lines[0], "fermata version: kept fermata/ as v2 (5 screens); it is v3 from now on · Second");
    assert.equal(second.lines.length, 1, "index.html loads it already");
    const at = "/* @fermata-snapshot 1 start */";
    assert.ok(p.read(VERSIONS).slice(p.read(VERSIONS).indexOf(at)).startsWith(first.slice(first.indexOf(at))), "the first snapshot stays as it was");
    assert.match(p.read(VERSIONS), /\/\* @fermata-flows 2 end \*\/\n {2}v\.reuse\(1, \["S-02", "S-03", "S-04", "S-05"\]\);\n {2}\/\* @fermata-screen 2 S-01 start \*\//);

    // S-01 back to what v1 had, S-02 changed: S-01 is v1's again, and nothing points at a reuse.
    p.edit("fermata/screens/S-01.js", 'name: "Begin"', 'name: "Start"');
    p.edit("fermata/screens/S-02.js", 'name: "Saved"', 'name: "Kept"');
    assert.equal(version(p, "--note=Third").lines[0], "fermata version: kept fermata/ as v3 (5 screens); it is v4 from now on · Third");
    const text = p.read(VERSIONS);
    assert.match(text, /\/\* @fermata-flows 3 end \*\/\n {2}v\.reuse\(1, \["S-01", "S-03", "S-04", "S-05"\]\);\n {2}\/\* @fermata-screen 3 S-02 start \*\//);
    for (const [id, n] of [["S-01", 2], ["S-02", 2], ["S-03", 1], ["S-04", 1], ["S-05", 1]]) {
      assert.equal(times(text, `fermata.screen("${id}"`), n, `${id} is written ${n} times`);
    }

    const { current, history, snapshots } = kept(p);
    assert.deepEqual(current, { version: 4, updated: today(), note: "Third" });
    assert.deepEqual(history.map(({ version: n, note }) => [n, note]), [[1, undefined], [2, undefined], [3, "Second"]]);
    const names = (n) => [...snapshots.get(n).screens].map(([id, { def }]) => `${id} ${def.name}`);
    assert.deepEqual(names(1), ["S-01 Start", "S-02 Saved", "S-03 Compare", "S-04 Desk", "S-05 Nightly cleanup"]);
    assert.deepEqual(names(2), ["S-01 Begin", "S-02 Saved", "S-03 Compare", "S-04 Desk", "S-05 Nightly cleanup"]);
    assert.deepEqual(names(3), ["S-01 Start", "S-02 Kept", "S-03 Compare", "S-04 Desk", "S-05 Nightly cleanup"]);
  });
});

test("with nothing changed there is no new version; a note is then the current version's", () => {
  withProject("spec", (p) => {
    version(p, "--note", "One");
    const text = p.read(VERSIONS);
    const again = version(p);
    assert.equal(again.code, 0, again.err);
    assert.deepEqual(again.lines, ["fermata version: nothing changed since v1, so fermata/ is still v2"]);
    assert.equal(p.read(VERSIONS), text);
    assert.deepEqual(version(p, "--note", "Two").lines, ["fermata version: nothing changed since v1, so fermata/ is still v2 · Two"]);
    assert.equal(p.read(VERSIONS), text.replace('note: "One"', 'note: "Two"'));

    // Only when it was written, where the app has it and what is still to build.
    p.edit("fermata/screens/S-01.js", 'version: 1,\n  updated: "2026-12-08",\n  source: ["app/start.js"],\n  route: "#/start",',
      'version: 3,\n  updated: "2026-12-20",\n  source: ["app/other.js"],\n  route: "#/other",\n  url: "/#/other",\n  seen: "2026-12-20",\n  want: "Now",\n  unbuilt: true,');
    p.edit("fermata/screens/S-01.js", 'from: "app/start.js:3" }', 'from: "app/start.js:30", unbuilt: "Later" }');
    p.edit("fermata/screens/S-01.js", ', want: "Show each plan\'s price"', "");
    p.edit("fermata/screens/S-01.js", 'want: "Opens the new compare screen"', 'from: "app/start.js:12"');
    p.write("fermata/screens/S-03.js", p.read("fermata/screens/S-03.js").replace(/\n {2}/g, "\n    "));
    assert.match(version(p).lines[0], /^fermata version: nothing changed since v1, /);
  });
});

test("a change of the spec, the markup, setup, a state or the flows makes a version, and so does a screen added or taken out", () => {
  const changes = {
    "a field": (p) => p.edit("fermata/screens/S-01.js", 'data: "The plans on offer"', 'data: "The plans on offer today"'),
    "an outcome": (p) => p.edit("fermata/screens/S-02.js", 'message: "Couldn\'t save"', 'message: "Not saved"'),
    "a question": (p) => p.edit("fermata/screens/S-02.js", 'name: "Title", kind: "display",', 'name: "Title", kind: "display", unsure: "Which one?",'),
    "the markup": (p) => p.edit("fermata/screens/S-03.js", "wf-title", "wf-text"),
    setup: (p) => p.edit("fermata/screens/S-03.js", 'screen.outcome("back")', 'screen.outcome("back", {})'),
    "the order of the states": (p) => p.edit("fermata/screens/S-02.js", 'ok: "Saved", same: "Saved again"', 'same: "Saved again", ok: "Saved"'),
    "the flows": (p) => p.edit("fermata/flows.js", '"S-01", "S-03", "S-05"', '"S-01", "S-05", "S-03"'),
    "a screen out": (p) => {
      rmSync(p.path("fermata/screens/S-05.js"));
      p.edit("fermata/index.html", '  <script src="screens/S-05.js"></script>\n', "");
    },
    "a screen in": (p) => p.write("fermata/screens/S-06.js", 'fermata.screen("S-06", { name: "New" });\n'),
  };
  for (const [what, change] of Object.entries(changes)) {
    withProject("spec", (p) => {
      version(p);
      change(p);
      assert.match(version(p).lines[0], /^fermata version: kept fermata\/ as v2 /, what);
    });
  }
});

test("what is confirmed and still to build stays with the current version", () => {
  withProject("spec", (p) => {
    version(p);
    p.edit(VERSIONS, 'version: 2, updated: "', 'version: 2, unbuilt: [{ screen: "S-09", text: "Take it out of the app" }], updated: "');
    p.edit("fermata/screens/S-01.js", 'name: "Start"', 'name: "Begin"');
    assert.equal(version(p).code, 0);
    const { current, history } = kept(p);
    assert.deepEqual(current.unbuilt, [{ screen: "S-09", text: "Take it out of the app" }]);
    assert.equal(history[1].unbuilt, undefined);
  });
});

// S-05 taken out of the spec, once v1 has it.
function takeOut(p) {
  assert.equal(version(p, "--note", "No S-05").code, 0);
  rmSync(p.path("fermata/screens/S-05.js"));
  p.edit("fermata/index.html", '  <script src="screens/S-05.js"></script>\n', "");
}

test("--unbuilt records what is left to do about a screen taken out, and --built takes it away: no new version", () => {
  withProject("spec", (p) => {
    takeOut(p);
    const before = files(p);
    const marked = version(p, "--unbuilt", "S-05", "  Take it out\n of the app ");
    assert.equal(marked.code, 0, marked.err);
    assert.deepEqual(marked.lines, ["fermata version: S-05 is unbuilt · Take it out of the app"]);
    const { current, history, snapshots } = kept(p);
    assert.deepEqual(current, { version: 2, updated: today(), note: "No S-05", unbuilt: [{ screen: "S-05", text: "Take it out of the app" }] });
    assert.deepEqual(history.map((entry) => entry.version), [1]);
    assert.equal(snapshots.get(1).screens.size, 5);
    assert.deepEqual(files(p), { ...before, [join("fermata", "versions.js")]: p.read(VERSIONS) }, "only versions.js is written");
    assert.match(p.check().out, /unbuilt 1$/m);

    assert.equal(version(p, "--unbuilt", "S-05", "Only its button is left").code, 0);
    assert.deepEqual(kept(p).current.unbuilt, [{ screen: "S-05", text: "Only its button is left" }]);

    const built = version(p, "--built", "S-05");
    assert.equal(built.code, 0, built.err);
    assert.deepEqual(built.lines, ["fermata version: S-05 is no longer unbuilt"]);
    assert.ok(!("unbuilt" in kept(p).current));
    assert.deepEqual(files(p), before, "as it was before the two");
  });
});

test("--unbuilt and --built more than once in a run, and of a screen only an older version has", () => {
  withProject("spec", (p) => {
    takeOut(p);
    assert.equal(version(p).code, 0);
    rmSync(p.path("fermata/screens/S-04.js"));
    p.edit("fermata/index.html", '  <script src="screens/S-04.js"></script>\n', "");
    assert.equal(version(p, "--unbuilt", "S-05", "Five", "--unbuilt", "S-04", "Four").code, 0);
    assert.deepEqual(kept(p).current.unbuilt, [{ screen: "S-05", text: "Five" }, { screen: "S-04", text: "Four" }]);
    assert.equal(version(p, "--built", "S-05", "--unbuilt", "S-04", "Four, later").code, 0);
    assert.deepEqual(kept(p).current.unbuilt, [{ screen: "S-04", text: "Four, later" }]);
    assert.equal(version(p, "--unbuilt", "S-05", "Five").code, 0);
    assert.equal(version(p, "--built", "S-04", "--built", "S-05").code, 0);
    const { current } = kept(p);
    assert.equal(current.version, 3);
    assert.ok(!("unbuilt" in current));
  });
});

test("--unbuilt and --built of a screen they can't be for: exit 2, why, and nothing written", () => {
  withProject("spec", (p) => {
    const refused = (args, why) => {
      const before = files(p);
      const done = version(p, ...args);
      assert.equal(done.code, 2, args.join(" "));
      assert.match(done.err, why, args.join(" "));
      assert.match(done.err, /^nothing was written$/m, args.join(" "));
      assert.deepEqual(files(p), before, args.join(" "));
    };
    refused(["--unbuilt", "S-05", "x"], /has kept no version yet/);
    refused(["--built", "S-05"], /has kept no version yet/);
    takeOut(p);
    refused(["--unbuilt", "S-04", "x"], /S-04 is still in the spec: write its unbuilt in fermata\/screens\/S-04\.js/);
    refused(["--unbuilt", "S-99", "x"], /no version kept before has a screen S-99/);
    refused(["--built", "S-05"], /S-05 isn't recorded as unbuilt in fermata\/versions\.js/);
    refused(["--unbuilt", "S-05", "x", "--unbuilt", "S-04", "x"], /S-04 is still in the spec/);
  });
});

test("the files run as they did: top-level names, helpers and each way to write setup", () => {
  const screen = (id, setup, before = "", after = "") => `${before}fermata.screen("${id}", {
  name: "${id}", purpose: "p", version: 1, updated: "2026-12-08",
  html: \`<button data-n="1">\${"one"}</button>\`,
  items: { 1: { name: "One" } },
  ${setup}
});${after}`;
  withProject("spec", (p) => {
    // The same top-level names in each file, and v and _v, the names versions.js would use itself.
    p.write("fermata/screens/S-06.js", screen("S-06", "setup(screen) { screen.say(label(LIMIT)); },", 'const LIMIT = 5;\nfunction label(n) { return `up to ${n}`; }\n'));
    p.write("fermata/screens/S-07.js", screen("S-07", "setup: function (screen) { screen.say(label(LIMIT)); },", '"use strict";\nconst LIMIT = 7;\nconst label = (n) => `at most ${n}`;\n', " // no line end"));
    p.write("fermata/screens/S-08.js", screen("S-08", "setup: (screen) => { screen.say(v + _v); },", 'const v = "a";\nlet _v = "b";\n'));
    p.write("fermata/screens/S-09.js", screen("S-09", 'setup(screen) { /* @fermata-screen 1 S-09 end */ screen.say("/* @fermata-snapshot 1 end */"); },'));
    p.write("fermata/screens/S-10.js", screen("S-10", "setup(screen) { screen.say(`a\nb`); },").replace(/\n/g, "\r\n"));
    const done = version(p);
    assert.equal(done.code, 0, done.err);

    const says = (n) => {
      const { snapshots } = runVersions(p.read(VERSIONS));
      return Object.fromEntries(["S-06", "S-07", "S-08", "S-09", "S-10"].map((id) => {
        const said = [];
        snapshots.get(n).screens.get(id)?.setup({ say: (text) => said.push(text) });
        return [id, said.join()];
      }));
    };
    const want = { "S-06": "up to 5", "S-07": "at most 7", "S-08": "ab", "S-09": "/* @fermata-snapshot 1 end */", "S-10": "a\nb" };
    assert.deepEqual(says(1), want);
    const { snapshots } = kept(p);
    assert.match(snapshots.get(1).screens.get("S-07").setup, /^function \(screen\)/);
    assert.match(snapshots.get(1).screens.get("S-08").setup, /^\(screen\) =>/);

    // Taken apart and written again, and those files reused.
    p.edit("fermata/screens/S-01.js", 'name: "Start"', 'name: "Begin"');
    const next = version(p);
    assert.equal(next.code, 0, next.err);
    assert.deepEqual(says(1), want);
    assert.match(p.read(VERSIONS), /\w\.reuse\(1, \["S-02", "S-03", "S-04", "S-05", "S-06", "S-07", "S-08", "S-09", "S-10"\]\);/);
  });
});

test("a screen's files only count in the order index.html loads them, those it leaves out after them by name", () => {
  withProject("spec", (p) => {
    p.edit("fermata/index.html", '  <script src="screens/S-01.js"></script>\n', "  <!-- <script src=\"screens/S-05.js\"></script> -->\n");
    p.edit("fermata/index.html", '  <script src="screens/S-02.js"></script>\n', "");
    p.edit("fermata/index.html", '<script src="screens/S-05.js"></script>\n</body>', '<script src="./screens/S-05.js"></script>\n  <script src="screens/S-02.js"></script>\n</body>');
    assert.equal(version(p).code, 0);
    assert.deepEqual(kept(p).history[0].order, ["S-03", "S-04", "S-05", "S-02", "S-01"]);
  });
});

test("index.html: a tag in a comment doesn't count, a missing one is put back, and with no flows.js it follows the runtime", () => {
  withProject("spec", (p) => {
    p.edit("fermata/index.html", '  <script src="flows.js"></script>\n', `  <!-- <script src="flows.js"></script>\n  ${TAG} -->\n  <script src="flows.js"></script>\n`);
    const index = p.read("fermata/index.html");
    assert.equal(version(p).code, 0);
    const loads = index.replace('-->\n  <script src="flows.js"></script>\n', `-->\n  <script src="flows.js"></script>\n  ${TAG}\n`);
    assert.equal(p.read("fermata/index.html"), loads);

    // The tag gone, versions.js there: put back, though nothing changed.
    p.write("fermata/index.html", index);
    const text = p.read(VERSIONS);
    assert.deepEqual(version(p).lines, [
      "fermata version: nothing changed since v1, so fermata/ is still v2",
      "fermata version: fermata/index.html loads versions.js now",
    ]);
    assert.equal(p.read("fermata/index.html"), loads);
    assert.equal(p.read(VERSIONS), text);
    assert.equal(version(p).lines.length, 1);
    assert.equal(p.read("fermata/index.html"), loads, "never twice");
  });
  withProject("spec", (p) => {
    rmSync(p.path("fermata/flows.js"));
    p.write("fermata/index.html", p.read("fermata/index.html").replace('  <script src="flows.js"></script>\n', "").replace(/\n/g, "\r\n"));
    const index = p.read("fermata/index.html");
    assert.equal(version(p).code, 0);
    assert.equal(p.read("fermata/index.html"), index.replace('<script src="runtime/fermata.js"></script>\r\n', `<script src="runtime/fermata.js"></script>\r\n  ${TAG}\r\n`));
    assert.equal(kept(p).snapshots.get(1).flows, undefined);
    assert.ok(!p.read(VERSIONS).includes("@fermata-flows"));
  });
});

test("with any file wrong: exit 2, which and why, and nothing is written", () => {
  const screen = (text) => (p) => p.write("fermata/screens/S-02.js", text);
  const cases = {
    "a screen that doesn't compile": [screen('fermata.screen("S-02", {'), /fermata[\\/]screens[\\/]S-02\.js: can't load: SyntaxError: .+ \(line \d+\)/],
    "a screen that throws": [screen('fermata.screen("S-02", missing);'), /S-02\.js: can't load: ReferenceError: missing is not defined \(line 1\)/],
    "no call": [screen("// nothing\n"), /S-02\.js: it must call fermata\.screen once, and nothing else of fermata's/],
    "two calls": [screen('fermata.screen("S-02", {});\nfermata.screen("S-02", {});'), /S-02\.js: it must call fermata\.screen once/],
    "another call beside it": [screen('fermata.screen("S-02", {});\nfermata.flows([]);'), /S-02\.js: it must call fermata\.screen once/],
    "another screen's id": [screen('fermata.screen("S-03", {});'), /S-02\.js: registers "S-03", but the file is S-02\.js/],
    "no definition": [screen('fermata.screen("S-02", ["no"]);'), /S-02\.js: fermata\.screen needs a definition object/],
    "a file name that can't be an id": [(p) => p.write("fermata/screens/S 06.js", 'fermata.screen("S 06", {});'), /"S 06" can't be a screen's id/],
    "an id that is a prototype's name": [(p) => p.write("fermata/screens/__proto__.js", 'fermata.screen("__proto__", {});'), /"__proto__" can't be a screen's id/],
    "a key that is a prototype's name": [screen('fermata.screen("S-02", { items: { constructor: { name: "x" } } });'), /S-02\.js: has the key constructor, which can't be kept/],
    "__proto__ as a key of its own": [screen('fermata.screen("S-02", { items: { ["__proto__"]: { name: "x" } } });'), /S-02\.js: has the key __proto__/],
    "__proto__ as a literal's prototype": [screen('fermata.screen("S-02", { items: { __proto__: { name: "x" } } });'), /S-02\.js: has the key __proto__/],
    "flows.js that doesn't load": [(p) => p.write("fermata/flows.js", "fermata.flows(["), /fermata[\\/]flows\.js: can't load: SyntaxError/],
    "flows.js with no list": [(p) => p.write("fermata/flows.js", "fermata.flows({});"), /flows\.js: fermata\.flows needs a list of entry pages/],
    "a screen file that is missing": [(p) => rmSync(p.path("fermata/screens/S-02.js")), /index\.html: loads screens\/S-02\.js, but the file is missing/],
    "no runtime to put it after": [(p) => {
      p.edit("fermata/index.html", '  <script src="runtime/fermata.js"></script>\n', "");
      p.edit("fermata/index.html", '  <script src="flows.js"></script>\n', "");
    }, /index\.html: doesn't load runtime\/fermata\.js/],
  };
  for (const [what, [change, why]] of Object.entries(cases)) {
    withProject("spec", (p) => {
      change(p);
      const before = files(p);
      const done = version(p, "--note", "A note");
      assert.equal(done.code, 2, `${what}: ${done.out}${done.err}`);
      assert.match(done.err, why, what);
      assert.match(done.err, /^nothing was written$/m, what);
      assert.equal(done.out, "", what);
      assert.deepEqual(files(p), before, what);
    });
  }
});

test("a versions.js that is damaged or was edited by hand is left as it is: exit 2", () => {
  const cases = {
    "cut short": [(text) => text.slice(0, text.length / 2), /versions\.js: can't load: SyntaxError/],
    "with no versions": [(text) => text.replace("fermata.versions(", "(() => {})("), /versions\.js: doesn't call fermata\.versions/],
    "versions that go down": [(text) => text.replace("current: { version: 2", "current: { version: 1"), /version 1 comes after 1/],
    "a date that is none": [(text) => text.replace('updated: "2026-12-08", order', 'updated: "soon", order'), /history 1: updated must be a date like 2026-12-26, not "soon"/],
    "a snapshot gone": [(text) => text.slice(0, text.indexOf("/* @fermata-snapshot")), /version 1 has no snapshot/],
    "a screen gone from a snapshot": [(text) => text.replace(/ {2}\/\* @fermata-screen 1 S-02 start[\s\S]*?S-02 end \*\/\n/, ""), /version 1: order must list each screen of its snapshot once/],
    "a mark gone": [(text) => text.replace("  /* @fermata-screen 1 S-02 end */\n", ""), /its snapshots aren't as version\.mjs wrote them/],
    "something added in a snapshot": [(text) => text.replace("  /* @fermata-flows 1 end */\n", "  /* @fermata-flows 1 end */\n  // mine\n"), /its snapshots aren't as version\.mjs wrote them/],
    "every mark gone": [(text) => text.replace(/ *\/\* @fermata-[^*]*\*\/\n/g, ""), /its snapshots aren't as version\.mjs wrote them/],
  };
  for (const [what, [damage, why]] of Object.entries(cases)) {
    withProject("spec", (p) => {
      version(p);
      p.write(VERSIONS, damage(p.read(VERSIONS)));
      p.edit("fermata/screens/S-01.js", 'name: "Start"', 'name: "Begin"');
      const before = files(p);
      const done = version(p);
      assert.equal(done.code, 2, `${what}: ${done.out}${done.err}`);
      assert.match(done.err, why, what);
      assert.deepEqual(files(p), before, what);
    });
  }
});

test("versions.js checked out with \\r\\n line ends is still read, and a file that only differs so is the same", () => {
  withProject("spec", (p) => {
    version(p);
    for (const path of [VERSIONS, "fermata/screens/S-02.js", "fermata/screens/S-03.js"]) p.write(path, p.read(path).replace(/\n/g, "\r\n"));
    p.edit("fermata/screens/S-01.js", 'name: "Start"', 'name: "Begin"');
    const done = version(p);
    assert.equal(done.code, 0, done.err);
    assert.match(p.read(VERSIONS), /v\.reuse\(1, \["S-02", "S-03", "S-04", "S-05"\]\);/);
    assert.equal(kept(p).snapshots.get(2).screens.get("S-01").def.name, "Begin");
  });
});

test("--list prints the versions and writes nothing; a spec with no screens has nothing to keep", () => {
  withProject("spec", (p) => {
    const bare = files(p);
    assert.deepEqual(version(p, "--list").lines, ["fermata version: fermata/ has kept no version yet"]);
    assert.deepEqual(files(p), bare);
    version(p, "--note", "A price on each plan");
    const before = files(p);
    const list = version(p, "--list");
    assert.equal(list.code, 0, list.err);
    assert.deepEqual(list.lines, ["v1  2026-12-08  5 screens", `v2  ${today()}  current  A price on each plan`]);
    assert.deepEqual(files(p), before);
  });
  withProject(null, (p) => {
    const done = version(p);
    assert.equal(done.code, 0, done.err);
    assert.deepEqual(done.lines, ["fermata version: fermata/ has no screens yet, so there is nothing to keep"]);
    assert.ok(!files(p)[join("fermata", "versions.js")]);
  }, { "fermata/index.html": '<!doctype html>\n<script src="runtime/fermata.js"></script>\n' });
});

test("bad arguments, or no spec there: exit 2 and the usage", () => {
  withProject("spec", (p) => {
    const before = files(p);
    for (const [args, message] of [
      [["fermata", "--note"], /an option is missing its value/],
      [["fermata", "--note", "  "], /an option is missing its value/],
      [["fermata", "--note="], /an option is missing its value/],
      [["fermata", "--force"], /unknown argument --force/],
      [["fermata", "other"], /unknown argument other/],
      [["fermata", "--list", "--note", "x"], /--list changes nothing, so it takes no --note/],
      [["fermata", "--unbuilt"], /an option is missing its value/],
      [["fermata", "--unbuilt", "S-05"], /an option is missing its value/],
      [["fermata", "--unbuilt", "S-05", " "], /an option is missing its value/],
      [["fermata", "--unbuilt", "S-05", "--built", "S-05"], /an option is missing its value/],
      [["fermata", "--built"], /an option is missing its value/],
      [["fermata", "--unbuilt", "S-05", "x", "--note", "y"], /they take no --note or --list/],
      [["fermata", "--built", "S-05", "--note", "y"], /they take no --note or --list/],
      [["fermata", "--unbuilt", "S-05", "x", "--list"], /they take no --note or --list/],
      [["fermata", "--list", "--built", "S-05"], /they take no --note or --list/],
      [["nowhere"], /can't read nowhere\/index\.html/],
    ]) {
      const done = script("version.mjs", args, p.root);
      assert.equal(done.code, 2, args.join(" "));
      assert.match(done.err, message, args.join(" "));
      assert.match(done.err, /^usage: /m, args.join(" "));
    }
    assert.deepEqual(files(p), before);
    assert.equal(script("version.mjs", [], p.root).code, 0, "without a folder it is ./fermata");
  });
});
