// version.mjs: the spec as it is kept in versions.js before it is changed, a screen whose file is
// the same as in an earlier version kept once, no new version when nothing changed, the files kept
// so that they run as they did, the latest 20 versions and no more, index.html made to load
// versions.js, and nothing written when any file is wrong.

import assert from "node:assert/strict";
import { readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { runVersions, script, withProject } from "./helpers.mjs";
import { blockSource, readVersions, snapshotsIn } from "../skills/fermata/scripts/versions-file.mjs";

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

test("versions.js keeps the latest 20 versions: a file of a dropped one is written in the oldest left", () => {
  withProject("spec", (p) => {
    // S-01 never changes, nor S-05, whose own top-level name is the one a snapshot has at first. S-06 is
    // only in v1.
    p.write("fermata/screens/S-05.js", `const v = "Nightly cleanup";\n${p.read("fermata/screens/S-05.js").replace('name: "Nightly cleanup"', "name: v")}`);
    p.write("fermata/screens/S-06.js", p.read("fermata/screens/S-05.js").replace('"S-05"', '"S-06"'));
    const index = p.read("fermata/index.html");
    p.edit("fermata/index.html", '<script src="screens/S-05.js"></script>', '<script src="screens/S-05.js"></script>\n  <script src="screens/S-06.js"></script>');
    const unchanged = p.read("fermata/screens/S-01.js");
    const name = (n) => `name: "Saved${n > 1 ? ` ${n}` : ""}"`;
    for (let n = 1; n <= 22; n++) {
      const done = version(p, "--note", `Change ${n}`);
      assert.equal(done.code, 0, done.err);
      const dropped = `fermata version: v${n - 19} dropped: fermata/versions.js keeps the latest 20 versions`;
      assert.deepEqual(done.lines.slice(1).filter((line) => !/loads versions\.js now/.test(line)), n > 19 ? [dropped] : [], `v${n} kept`);
      if (n === 1) {
        rmSync(p.path("fermata/screens/S-06.js"));
        p.write("fermata/index.html", index.replace('<script src="flows.js"></script>\n', `<script src="flows.js"></script>\n  ${TAG}\n`));
        assert.equal(version(p, "--unbuilt", "S-06", "Take it out of the app").code, 0);
      }
      p.edit("fermata/screens/S-02.js", name(n), name(n + 1));
    }

    const { current, history, snapshots } = kept(p);
    assert.deepEqual(current, { version: 23, updated: today(), note: "Change 22", unbuilt: [{ screen: "S-06", text: "Take it out of the app" }] });
    const left = Array.from({ length: 19 }, (_, i) => i + 4); // v4 to v22
    assert.deepEqual(history.map((entry) => entry.version), left);
    assert.deepEqual([...snapshots.keys()], left);
    for (const [n, { flows, screens }] of snapshots) {
      assert.deepEqual(flows.map((entry) => entry.name), ["Start", "Desk"]);
      assert.deepEqual([...screens].map(([id, { def }]) => `${id} ${def.name}`), ["S-01 Start", `S-02 Saved ${n}`, "S-03 Compare", "S-04 Desk", "S-05 Nightly cleanup"]);
    }

    const text = p.read(VERSIONS);
    const held = snapshotsIn(text);
    assert.deepEqual(held[0].screens.map(({ id }) => id), ["S-01", "S-02", "S-03", "S-04", "S-05"]);
    assert.equal(held[0].screens[0].source, blockSource(unchanged));
    assert.deepEqual(held[0].reuse, []);
    assert.equal(held[0].name, "_v");
    for (const { version: n, reuse, screens } of held.slice(1)) {
      assert.deepEqual([n, reuse, screens.map(({ id }) => id)], [n, [{ from: 4, ids: ["S-01", "S-03", "S-04", "S-05"] }], ["S-02"]]);
    }
    assert.equal(times(text, 'fermata.screen("S-01"'), 1);
    assert.equal(times(text, 'fermata.screen("S-06"'), 0);
    assert.equal(runVersions(text).snapshots.size, 19);
    const { code, findings } = p.check();
    assert.deepEqual([code, findings], [0, []]);

    // What is left to do about S-06 can still be put in other words, and taken away.
    assert.equal(version(p, "--unbuilt", "S-06", "Only its button is left").code, 0);
    assert.deepEqual(kept(p).current.unbuilt, [{ screen: "S-06", text: "Only its button is left" }]);
    assert.equal(version(p, "--built", "S-06").code, 0);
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

// ---------- --rename ----------

// The spec with an id in each place it can be: the parts of S-01 below, context.md, the page's talk,
// S-09 in flows.js and a go with no file yet, two versions kept (S-01 changed in v2, the others
// reused) and S-05 taken out of the spec, still to take out of the app.
function everywhere(p) {
  p.edit("fermata/screens/S-01.js", "\n  html: `\n", `
  // S-03 in a comment
  html: \`
    <div class="wf-rough is-wide">Sidebar (S-03) <b>S-03은</b> S-03. <i class="wf-meta wf-sample">S-03</i><br>src/S-03.js, S-03.svg, S-03-2<!-- S-03 --> <img alt="S-03"> S-03</div>
    <p title="S-03">S-03 <span class='wf-rough'>S-03</span> S-03</p>
`);
  p.edit("fermata/screens/S-01.js", 'data: "The plans on offer"', 'data: "The plans on offer, as on S-03"');
  p.edit("fermata/screens/S-01.js", 'id: "compare", type: "success", when: "pressed", go: "S-03"', 'id: "S-03", type: "success", when: "pressed", message: "S-03", go: \'S-03\'');
  p.edit("fermata/screens/S-01.js", 'screen.outcome("compare")', 'screen.outcome("S-03")');
  p.edit("fermata/screens/S-04.js", "  setup(screen) {", '  outcomes: [{ id: "none", type: "failure", when: "there are no plans", go: "S-09" }],\n  setup(screen) {');
  p.edit("fermata/flows.js", 'screens: ["S-04"]', 'screens: ["S-04", "S-09"]');
  p.write("fermata/context.md", "# S-03\n\nS-03은 (S-03), S-03. screens/S-03.js #S-03 #S-03/failed\nsrc/S-03.js S-03.svg S-03-2 myscreens/S-03.js XS-03 a_S-03\n");
  p.write("fermata/.serve/talk.json", `${JSON.stringify({ talk: [
    { id: 1, at: "2026-12-26T00:00:00.000Z", screen: "S-03", part: "S-03", memo: "S-03?", replies: [{ at: "2026-12-26T00:01:00.000Z", text: "S-03" }], done: "2026-12-26T00:02:00.000Z" },
    { id: 2, at: "2026-12-26T00:03:00.000Z", screen: "S-04", memo: "Wider" },
  ] }, null, 2)}\n`);
  assert.equal(version(p, "--note", "S-03 as well").code, 0);
  p.edit("fermata/screens/S-01.js", 'name: "Start"', 'name: "Begin"');
  assert.equal(version(p, "--note", "No S-05").code, 0);
  rmSync(p.path("fermata/screens/S-05.js"));
  p.edit("fermata/index.html", '  <script src="screens/S-05.js"></script>\n', "");
  p.edit("fermata/index.html", 'src="screens/S-04.js"', 'src="./screens/S-04.js"');
  p.edit("fermata/flows.js", '"S-01", "S-03", "S-05"', '"S-01", "S-03"');
  assert.equal(version(p, "--unbuilt", "S-05", "Take S-05 out of S-03").code, 0);
}
const at = (path) => join("fermata", ...path.split("/"));

test("--rename changes each id where it is one, and nothing else, with no new version", () => {
  withProject("spec", (p) => {
    everywhere(p);
    const before = files(p);
    const done = version(p, "--rename", "S-03=PLAN-02", "S-05=JOB-01", "--rename=S-09=DESK-02", "--rename", "S-04=DESK-01");
    assert.equal(done.code, 0, done.err);
    assert.deepEqual(done.lines, ["fermata version: renamed S-03 → PLAN-02, S-05 → JOB-01, S-09 → DESK-02, S-04 → DESK-01 in fermata/ (8 files); no new version"]);
    const after = files(p);
    const moved = { [at("screens/S-03.js")]: at("screens/PLAN-02.js"), [at("screens/S-04.js")]: at("screens/DESK-01.js") };
    assert.deepEqual(Object.keys(after).sort(), Object.keys(before).map((path) => moved[path] ?? path).sort());

    assert.equal(after[at("screens/S-01.js")], before[at("screens/S-01.js")]
      .replace("Sidebar (S-03) <b>S-03은</b> S-03. <i", "Sidebar (PLAN-02) <b>PLAN-02은</b> PLAN-02. <i")
      .replace('<img alt="S-03"> S-03</div>', '<img alt="S-03"> PLAN-02</div>')
      .replace("<span class='wf-rough'>S-03</span>", "<span class='wf-rough'>PLAN-02</span>")
      .replace("go: 'S-03'", "go: 'PLAN-02'"));
    assert.equal(after[at("screens/PLAN-02.js")], before[at("screens/S-03.js")].replace('screen("S-03"', 'screen("PLAN-02"'));
    assert.equal(after[at("screens/DESK-01.js")], before[at("screens/S-04.js")].replace('screen("S-04"', 'screen("DESK-01"').replace('go: "S-09"', 'go: "DESK-02"'));
    assert.equal(after[at("screens/S-02.js")], before[at("screens/S-02.js")]);
    assert.equal(after[at("flows.js")], before[at("flows.js")].replace('"S-01", "S-03"', '"S-01", "PLAN-02"').replace('"S-04", "S-09"', '"DESK-01", "DESK-02"'));
    assert.equal(after[at("index.html")], before[at("index.html")].replace('"screens/S-03.js"', '"screens/PLAN-02.js"').replace('"./screens/S-04.js"', '"./screens/DESK-01.js"'));
    assert.equal(after[at("context.md")], "# PLAN-02\n\nPLAN-02은 (PLAN-02), PLAN-02. screens/PLAN-02.js #PLAN-02 #PLAN-02/failed\nsrc/S-03.js S-03.svg S-03-2 myscreens/S-03.js XS-03 a_S-03\n");
    assert.equal(after[at(".serve/talk.json")], before[at(".serve/talk.json")].replace('"screen": "S-03"', '"screen": "PLAN-02"').replace('"screen": "S-04"', '"screen": "DESK-01"'));

    const { current, history, snapshots } = kept(p);
    assert.deepEqual(current, { version: 3, updated: today(), note: "No JOB-01", unbuilt: [{ screen: "JOB-01", text: "Take JOB-01 out of PLAN-02" }] });
    assert.deepEqual(history.map(({ note, order }) => [note, order]), [
      [undefined, ["S-01", "S-02", "PLAN-02", "DESK-01", "JOB-01"]],
      ["PLAN-02 as well", ["S-01", "S-02", "PLAN-02", "DESK-01", "JOB-01"]],
    ]);
    assert.match(p.read(VERSIONS), /v\.reuse\(1, \["S-02", "PLAN-02", "DESK-01", "JOB-01"\]\);/);
    for (const n of [1, 2]) {
      const { flows, screens } = snapshots.get(n);
      assert.deepEqual(flows.flatMap((entry) => entry.features.map((feature) => feature.screens)), [["S-01", "S-02"], ["S-01", "PLAN-02", "JOB-01"], ["DESK-01", "DESK-02"]]);
      assert.equal(screens.get("S-01").def.items[4].outcomes[0].go, "PLAN-02");
      assert.match(screens.get("S-01").def.html, /Sidebar \(PLAN-02\)/);
      assert.equal(screens.get("DESK-01").def.outcomes[0].go, "DESK-02");
    }
  });
});

test("--rename and back gives every file as it was, byte for byte, \\r\\n line ends too", () => {
  withProject("spec", (p) => {
    p.write("fermata/screens/S-02.js", p.read("fermata/screens/S-02.js").replace(/\n/g, "\r\n"));
    everywhere(p);
    const before = files(p);
    assert.equal(version(p, "--rename", "S-01=PLAN-01", "S-02=PLAN-03", "S-03=PLAN-02", "S-04=DESK-01", "S-05=JOB-01", "S-09=DESK-02").code, 0);
    assert.ok(!Object.keys(files(p)).some((path) => /S-\d/.test(path)));
    assert.equal(version(p, "--rename", "PLAN-01=S-01", "PLAN-03=S-02", "PLAN-02=S-03", "DESK-01=S-04", "JOB-01=S-05", "DESK-02=S-09").code, 0);
    assert.deepEqual(files(p), before);
  });
});

test("right after --rename nothing changed since the last version, and check.mjs says what it said", () => {
  withProject("spec", (p) => {
    const found = p.check().findings;
    version(p);
    assert.equal(version(p, "--rename", "S-01=PLAN-01", "S-02=PLAN-02", "S-03=PLAN-03", "S-04=DESK-01", "S-05=JOB-01").code, 0);
    assert.deepEqual(version(p).lines, ["fermata version: nothing changed since v1, so fermata/ is still v2"]);
    const names = { "PLAN-01": "S-01", "PLAN-02": "S-02", "PLAN-03": "S-03", "DESK-01": "S-04", "JOB-01": "S-05" };
    assert.deepEqual(p.check().findings.map((line) => line.replace(/[A-Z]+-\d\d/g, (id) => names[id] ?? id)), found);
  });
});

test("--rename in one pass: ids that change places, one that takes another's, and one that changes only in case", () => {
  withProject("spec", (p) => {
    version(p);
    const before = files(p);
    const name = (id) => p.read(`fermata/screens/${id}.js`).match(/^fermata\.screen\("([^"]+)"[\s\S]*?name: "([^"]+)"/m).slice(1).join(" ");
    const there = () => readdirSync(p.path("fermata/screens")).sort();

    assert.equal(version(p, "--rename", "S-01=S-02", "S-02=S-01").code, 0);
    assert.deepEqual([name("S-01"), name("S-02")], ["S-01 Saved", "S-02 Start"]);
    assert.match(p.read("fermata/screens/S-02.js"), /go: "S-01"/);
    assert.match(p.read("fermata/screens/S-01.js"), /go: "S-02"/);
    assert.equal(version(p, "--rename", "S-01=S-02", "S-02=S-01").code, 0);
    assert.deepEqual(files(p), before);

    assert.equal(version(p, "--rename", "S-01=S-02", "S-02=S-03", "S-03=S-13").code, 0);
    assert.deepEqual(there(), ["S-02.js", "S-03.js", "S-04.js", "S-05.js", "S-13.js"]);
    assert.deepEqual([name("S-02"), name("S-03"), name("S-13")], ["S-02 Start", "S-03 Saved", "S-13 Compare"]);
    assert.equal(version(p, "--rename", "S-13=S-03", "S-03=S-02", "S-02=S-01").code, 0);
    assert.deepEqual(files(p), before);

    assert.equal(version(p, "--rename", "S-01=s-01").code, 0);
    assert.deepEqual(there(), ["S-02.js", "S-03.js", "S-04.js", "S-05.js", "s-01.js"]);
    assert.equal(name("s-01"), "s-01 Start");
    assert.equal(version(p, "--rename", "s-01=S-01").code, 0);
    assert.deepEqual(files(p), before);
  });
});

test("--rename of an id only flows.js or a go has, in a spec with no versions, flows or screens too", () => {
  withProject("spec", (p) => {
    p.edit("fermata/flows.js", 'screens: ["S-04"]', 'screens: ["S-04", "S-08"]');
    p.edit("fermata/screens/S-04.js", 'go: "S-01"', 'go: "S-09"');
    assert.equal(version(p, "--rename", "S-08=DESK-02", "S-09=PLAN-01").code, 0);
    assert.match(p.read("fermata/flows.js"), /screens: \["S-04", "DESK-02"\]/);
    assert.match(p.read("fermata/screens/S-04.js"), /go: "PLAN-01"/);
    rmSync(p.path("fermata/flows.js"));
    p.edit("fermata/index.html", '  <script src="flows.js"></script>\n', "");
    assert.equal(version(p, "--rename", "S-04=DESK-01").code, 0);
    assert.ok(!(at("versions.js") in files(p)));
  });
  withProject(null, (p) => {
    assert.equal(version(p, "--rename", "S-01=HOME-01").code, 0);
    assert.match(p.read("fermata/flows.js"), /screens: \["HOME-01"\]/);
  }, {
    "fermata/index.html": '<!doctype html>\n<script src="runtime/fermata.js"></script>\n<script src="flows.js"></script>\n',
    "fermata/flows.js": 'fermata.flows([{ name: "Start", features: [{ name: "One", screens: ["S-01"] }] }]);\n',
  });
});

test("--rename reads where an id is one from what the file says: a constant, a helper and an id that is a word of the code", () => {
  withProject("spec", (p) => {
    p.write("fermata/screens/S-03.js", `const HOME = "S-01";
const to = (go) => ({ id: "back", type: "back", when: "S-01", go });
const x = ["a"].map((y) => y);
fermata.screen("S-03", { name: "x", html: "<div class=\\"wf-rough\\">" + x + " x S-01</div>", items: { 1: { name: "x", outcomes: [to(HOME)] }, 2: { name: "Two", outcomes: [to("x")] } } });
`);
    const before = p.read("fermata/screens/S-03.js");
    const done = version(p, "--rename", "S-01=HOME-01", "x=PLAN-09");
    assert.equal(done.code, 0, done.err);
    assert.equal(p.read("fermata/screens/S-03.js"), before.replace('HOME = "S-01"', 'HOME = "HOME-01"').replace(" x S-01</div>", " PLAN-09 HOME-01</div>").replace('to("x")', 'to("PLAN-09")'));
  });
});

test("--rename that can't be done: exit 2, why, and nothing written", () => {
  withProject("spec", (p) => {
    everywhere(p);
    const refused = (args, why, change = () => {}) => {
      change();
      const before = files(p);
      const done = version(p, ...args);
      assert.equal(done.code, 2, `${args.join(" ")}: ${done.out}`);
      assert.match(done.err, why, args.join(" "));
      assert.match(done.err, /^nothing was written$/m, args.join(" "));
      assert.equal(done.out, "", args.join(" "));
      assert.deepEqual(files(p), before, args.join(" "));
    };
    refused(["--rename"], /--rename needs at least one <old-id>=<new-id>/);
    refused(["--rename", "S-01"], /--rename takes <old-id>=<new-id>, not "S-01"/);
    refused(["--rename=S-01=A=B"], /not "S-01=A=B"/);
    refused(["--rename", "S-01="], /"" can't be a screen's id/);
    refused(["--rename", "S-01=A B"], /"A B" can't be a screen's id/);
    refused(["--rename", "S-01=__proto__"], /"__proto__" can't be a screen's id/);
    refused(["--rename", "S-01=S-01"], /the new id is the old one/);
    refused(["--rename", "S-01=A-01", "s-01=A-02"], /--rename has the old id s-01 more than once/);
    refused(["--rename", "S-01=A-01", "S-02=a-01"], /--rename has the new id a-01 more than once/);
    for (const option of [["--note", "x"], ["--list"], ["--unbuilt", "S-05", "x"], ["--built", "S-05"]]) {
      refused(["--rename", "S-01=A-01", ...option], /--rename makes no version, so it takes no --note, --list, --unbuilt or --built/);
    }
    refused(["--rename", "S-07=A-01"], /has no screen S-07, now or in a version kept before/);
    refused(["--rename", "s-01=A-01"], /has no screen s-01/);
    refused(["--rename", "S-01=S-02"], /S-01=S-02: S-02 is in use already/);
    refused(["--rename", "S-01=s-02"], /S-02 is in use already/);
    refused(["--rename", "S-01=S-05"], /S-05 is in use already, now or in a version kept before/);
    refused(["--rename", "S-01=S-09"], /S-09 is in use already/);

    const NOTES = "fermata/.serve/notes.json";
    const note = JSON.stringify({ notes: [{ id: 3, screen: "S-01", memo: "x" }] });
    refused(["--rename", "S-01=A-01"], /notes\.json: notes from the page wait, .+ apply them first \(node <skill>\/scripts\/serve\.mjs --notes\)/, () => p.write(NOTES, note));
    refused(["--rename", "S-01=A-01"], /notes\.json: can't read it: /, () => p.write(NOTES, note.slice(0, -4)));
    refused(["--rename", "S-01=A-01"], /notes\.json: can't read it: it should hold \{ "notes": \[\.\.\.\] \}/, () => p.write(NOTES, "[]"));
    p.write(NOTES, '{ "notes": [] }\n');
    const talk = p.read("fermata/.serve/talk.json");
    refused(["--rename", "S-01=A-01"], /talk\.json: can't read it: /, () => p.write("fermata/.serve/talk.json", "{"));
    p.write("fermata/.serve/talk.json", talk);

    // An id put together in code, and one written where another text says it too.
    refused(["--rename", "S-04=A-01"], /S-02\.js: its ids can't be renamed without changing something else in it/, () => p.edit("fermata/screens/S-02.js", 'go: "S-01"', 'go: "S-0" + 4'));
    p.edit("fermata/screens/S-02.js", 'go: "S-0" + 4', 'go: "S-01"');
    refused(["--rename", "S-04=A-01"], /S-02\.js: its ids can't be renamed/, () => {
      p.write("fermata/screens/S-02.js", `const DESK = "S-04";\n${p.read("fermata/screens/S-02.js").replace('go: "S-01"', "go: DESK, message: DESK")}`);
    });
  });
});

test("--rename that fails as it writes puts every file back", () => {
  // Loaded before version.mjs: the nth call of a function of fs that changes a file fails.
  const FAILS = `const fs = require("node:fs");
const [name, nth] = process.env.FAIL.split(" ");
const real = fs[name];
let n = 0;
fs[name] = (...args) => { if (++n === Number(nth)) throw new Error("the disk is full"); return real(...args); };
require("node:module").syncBuiltinESMExports();
`;
  withProject("spec", (p) => {
    everywhere(p);
    p.write("fails.cjs", FAILS);
    const before = files(p);
    const env = (fail) => ({ NODE_OPTIONS: "--require ./fails.cjs", FAIL: fail });
    const pairs = ["--rename", "S-01=S-02", "S-02=S-01", "S-03=s-03", "S-04=DESK-01"];
    // 9 files, 4 of them screens, each by another name.
    for (const fail of ["writeFileSync 1", "writeFileSync 5", "rmSync 1", "rmSync 3", "renameSync 1", "renameSync 3", "renameSync 5", "renameSync 9"]) {
      const done = script("version.mjs", ["fermata", ...pairs], p.root, { env: env(fail) });
      assert.equal(done.code, 2, `${fail}: ${done.out}${done.err}`);
      assert.match(done.err, /^fermata version: can't write fermata\S+: the disk is full$/m, fail);
      assert.match(done.err, /^nothing was written$/m, fail);
      assert.deepEqual(files(p), before, fail);
    }
    assert.equal(script("version.mjs", ["fermata", ...pairs], p.root, { env: env("renameSync 99") }).code, 0);
  });
});
