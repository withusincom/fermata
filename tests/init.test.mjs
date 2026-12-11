// init.mjs: a new spec folder from the template, and in an existing one the runtime brought up
// to the skill's, with every other file left as it was.

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { RUNTIME_VERSION, SKILL, project, script, tempDir } from "./helpers.mjs";

const skillFile = (path) => readFileSync(join(SKILL, path));
const RUNTIME = ["fermata.js", "fermata.css"];

// In a fresh empty folder, removed after, pass or fail.
function inTemp(fn) {
  const root = tempDir();
  try { return fn(root); } finally { rmSync(root, { recursive: true, force: true }); }
}

// Every file under dir, relative, with its bytes and modification time.
function snapshot(dir, at = "") {
  const files = new Map();
  for (const entry of readdirSync(join(dir, at), { withFileTypes: true })) {
    const path = at ? `${at}/${entry.name}` : entry.name;
    if (entry.isDirectory()) for (const [key, value] of snapshot(dir, path)) files.set(key, value);
    else files.set(path, { bytes: readFileSync(join(dir, path)), mtime: statSync(join(dir, path)).mtimeMs });
  }
  return files;
}

test("a new folder gets index.html from the template, an empty screens/ and the skill's runtime", () => {
  inTemp((root) => {
    const run = script("init.mjs", ["fermata", "--lang", "ko", "--title", "북클럽 화면설계서"], root);
    assert.equal(run.code, 0, run.err);
    assert.deepEqual(run.lines, [`fermata init: created fermata/ (index.html, screens/, runtime ${RUNTIME_VERSION})`]);
    const template = String(skillFile("assets/template/index.html"));
    assert.equal(readFileSync(join(root, "fermata/index.html"), "utf8"),
      template.replace("{{lang}}", "ko").replace("{{title}}", "북클럽 화면설계서"));
    assert.deepEqual(readdirSync(join(root, "fermata/screens")), []);
    for (const name of RUNTIME) assert.ok(readFileSync(join(root, "fermata/runtime", name)).equals(skillFile(`assets/runtime/${name}`)), name);
  });
});

test("the title is escaped for HTML and trimmed, and options may be written --name=value", () => {
  inTemp((root) => {
    const run = script("init.mjs", ["spec", '--title=  Tom & Jerry <"plans">  ', "--lang=en-GB"], root);
    assert.equal(run.code, 0, run.err);
    const index = readFileSync(join(root, "spec/index.html"), "utf8");
    assert.match(index, /<html lang="en-GB">/);
    assert.match(index, /<title>Tom &amp; Jerry &lt;&quot;plans&quot;&gt;<\/title>/);
  });
});

test("without a folder argument it makes ./fermata", () => {
  inTemp((root) => {
    const run = script("init.mjs", ["--lang", "en", "--title", "Plans"], root);
    assert.equal(run.code, 0, run.err);
    assert.ok(existsSync(join(root, "fermata/index.html")));
  });
});

test("a new folder needs both --lang and --title: exit 2, and nothing is made", () => {
  inTemp((root) => {
    for (const args of [["fermata", "--lang", "ko"], ["fermata", "--title", "Plans"], ["fermata"]]) {
      const run = script("init.mjs", args, root);
      assert.equal(run.code, 2, args.join(" "));
      assert.match(run.err, /fermata\/index\.html doesn't exist yet, so --lang and --title are both needed/);
      assert.match(run.err, /^usage: /m);
      assert.ok(!existsSync(join(root, "fermata")), args.join(" "));
    }
  });
});

test("bad arguments end with exit 2 and the usage, and make nothing", () => {
  const cases = [
    [["fermata", "--lang"], /an option is missing its value/],
    [["fermata", "--lang", "", "--title", "Plans"], /an option is missing its value/],
    [["fermata", "--lang", "ko", "--title", "   "], /an option is missing its value/],
    [["fermata", "--lang", "korean!", "--title", "Plans"], /--lang takes a language code such as ko or en, not "korean!"/],
    [["fermata", "--lang", "ko", "--title", "Plans", "--force"], /unknown argument --force/],
    [["one", "two", "--lang", "ko", "--title", "Plans"], /unknown argument two/],
  ];
  inTemp((root) => {
    for (const [args, message] of cases) {
      const run = script("init.mjs", args, root);
      assert.equal(run.code, 2, args.join(" "));
      assert.match(run.err, message, args.join(" "));
      assert.match(run.err, /^usage: /m, args.join(" "));
      assert.deepEqual(readdirSync(root), [], args.join(" "));
    }
  });
});

test("an older runtime is replaced, and every other file stays as it was", () => {
  const p = project("spec");
  try {
    for (const name of RUNTIME) p.edit(`fermata/runtime/${name}`, `/* fermata ${RUNTIME_VERSION} */`, "/* fermata 0.0.9 */");
    const before = snapshot(p.path("fermata"));
    const run = script("init.mjs", ["fermata"], p.root);
    assert.equal(run.code, 0, run.err);
    assert.deepEqual(run.lines, [`fermata init: fermata/runtime 0.0.9 → ${RUNTIME_VERSION}`]);
    const after = snapshot(p.path("fermata"));
    assert.deepEqual([...after.keys()].sort(), [...before.keys()].sort());
    for (const [path, { bytes }] of after) {
      const want = path.startsWith("runtime/") ? skillFile(`assets/runtime/${path.slice(8)}`) : before.get(path).bytes;
      assert.ok(bytes.equals(want), path);
    }
  } finally { p.remove(); }
});

test("a runtime file that differs at the same version is replaced, and only that one", () => {
  const p = project("spec");
  try {
    p.write("fermata/runtime/fermata.css", `${p.read("fermata/runtime/fermata.css")}\n.mine { color: red; }\n`);
    const js = statSync(p.path("fermata/runtime/fermata.js")).mtimeMs;
    const run = script("init.mjs", ["fermata"], p.root);
    assert.equal(run.code, 0, run.err);
    assert.deepEqual(run.lines, [`fermata init: fermata/runtime ${RUNTIME_VERSION}: replaced fermata.css, which differed from the skill's`]);
    assert.ok(readFileSync(p.path("fermata/runtime/fermata.css")).equals(skillFile("assets/runtime/fermata.css")));
    assert.equal(statSync(p.path("fermata/runtime/fermata.js")).mtimeMs, js);
  } finally { p.remove(); }
});

test("a missing runtime is put back", () => {
  const p = project("spec");
  try {
    rmSync(p.path("fermata/runtime"), { recursive: true });
    const run = script("init.mjs", ["fermata"], p.root);
    assert.equal(run.code, 0, run.err);
    assert.deepEqual(run.lines, [`fermata init: fermata/runtime missing → ${RUNTIME_VERSION}`]);
    for (const name of RUNTIME) assert.ok(readFileSync(p.path("fermata/runtime", name)).equals(skillFile(`assets/runtime/${name}`)), name);
  } finally { p.remove(); }
});

test("with the runtime up to date nothing is written, and --lang and --title are said to be unused", () => {
  const p = project("spec");
  try {
    const before = snapshot(p.path("fermata"));
    const run = script("init.mjs", ["fermata", "--lang", "en", "--title", "Other"], p.root);
    assert.equal(run.code, 0, run.err);
    assert.deepEqual(run.lines, [
      `fermata init: fermata/runtime is up to date (${RUNTIME_VERSION})`,
      "fermata init: --lang and --title weren't used, because fermata/index.html already exists",
    ]);
    assert.deepEqual(snapshot(p.path("fermata")), before);
  } finally { p.remove(); }
});

test("an existing index.html is never written over, even when the runtime is replaced", () => {
  const p = project("spec");
  try {
    writeFileSync(p.path("fermata/runtime/fermata.js"), "/* fermata 0.0.1 */\n");
    const index = readFileSync(p.path("fermata/index.html"));
    const run = script("init.mjs", ["fermata", "--lang", "en", "--title", "Other"], p.root);
    assert.equal(run.code, 0, run.err);
    assert.equal(run.lines[0], `fermata init: fermata/runtime 0.0.1 → ${RUNTIME_VERSION}`);
    assert.ok(readFileSync(p.path("fermata/index.html")).equals(index));
  } finally { p.remove(); }
});
