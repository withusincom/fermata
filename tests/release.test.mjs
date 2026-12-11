// tools/release.mjs, on a small repository in a temporary folder: the version raised in its five
// places and in the examples' runtime, the cases where it stops, --check against the last tag,
// and what --publish --dry-run would release.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { REPO, SKILL, copyTree, removeDir, tempDir } from "./helpers.mjs";

const RELEASE = join(REPO, "tools/release.mjs");
const RUNTIME = ["fermata.js", "fermata.css"].map((name) => `skills/fermata/assets/runtime/${name}`);
const MANIFESTS = [".claude-plugin/plugin.json", "plugin.json"];
const EXAMPLES = ["examples/one", "examples/two/fermata"];
const CHANGELOG = "# Changelog\n\n## Unreleased\n\n- Fixed a thing.\n\n## 0.1.0 (2026-12-11)\n\n- First release.\n";

// Without the GIT_* variables of a run inside a git hook, which would point git at another repository.
const ENV = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.toUpperCase().startsWith("GIT_")));
// Nothing taken from the user's own git settings.
const GIT = ["-c", "user.name=fermata test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false"];

// A repository at `version`, in a temporary folder removed after fn, pass or fail: the skill's
// copy (init.mjs runs from it), the two manifests, CHANGELOG.md, two specs under examples/ and a
// folder there with no spec. Every file of it is written with `eol` line breaks.
function withRepository({ version = "0.1.0", codexVersion = version, changelog = CHANGELOG, eol = "\n" } = {}, fn) {
  const root = tempDir("fermata-release-");
  try {
    copyTree(SKILL, join(root, "skills/fermata"));
    const put = (path, text) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text.split(/\r?\n/).join(eol));
    };
    put(MANIFESTS[0], `{\n  "name": "fermata",\n  "version": "${version}",\n  "keywords": ["a", "b"]\n}\n`);
    put(MANIFESTS[1], `{\n  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",\n  "name": "fermata",\n  "version": "${codexVersion}",\n  "extensions": { "com.openai": { "interface": { "displayName": "fermata" } } }\n}\n`);
    for (const path of RUNTIME) {
      put(path, readFileSync(join(root, path), "utf8").replace(/^[^\r\n]*/, `/* fermata ${version} */`));
    }
    put("CHANGELOG.md", changelog);
    put("README.md", "# fermata\n");
    for (const dir of EXAMPLES) {
      put(`${dir}/index.html`, "<!doctype html>\n");
      for (const path of RUNTIME) put(`${dir}/runtime/${path.split("/").pop()}`, read(root, path));
    }
    put("examples/two/README.md", "An app with its spec in fermata/.\n");
    return fn(root);
  } finally {
    removeDir(root);
  }
}

const read = (root, path) => readFileSync(join(root, path), "utf8");

function release(root, ...args) {
  const run = spawnSync(process.execPath, [RELEASE, ...args, "--root", root], {
    cwd: root, encoding: "utf8", env: ENV, windowsHide: true, timeout: 60000,
  });
  return { code: run.status, out: run.stdout || "", err: run.stderr || "" };
}

function git(root, ...args) {
  const run = spawnSync("git", [...GIT, ...args], { cwd: root, encoding: "utf8", env: ENV, windowsHide: true });
  if (run.error) throw run.error;
  assert.equal(run.status, 0, `git ${args.join(" ")}: ${run.stderr}`);
  return run.stdout.trim();
}

// The folder made a git repository with one commit, and that commit tagged `tag` (none without).
function commit(root, tag) {
  if (!existsSync(join(root, ".git"))) {
    git(root, "init", "-q");
    // Here, so the tool's own git commands read the files as the test wrote them too.
    git(root, "config", "core.autocrlf", "false");
  }
  git(root, "add", "-A");
  git(root, "commit", "-q", "--no-verify", "-m", "a commit");
  if (tag) git(root, "tag", tag);
}

// The version in each of the five places, and on the first line of each example's runtime.
function versions(root) {
  const firstLine = (path) => (read(root, path).split(/\r?\n/, 1)[0].match(/^\/\*\s*fermata\s+(\S+)\s*\*\/$/) || [])[1];
  const found = {};
  for (const path of MANIFESTS) found[path] = JSON.parse(read(root, path)).version;
  for (const path of RUNTIME) found[path] = firstLine(path);
  found["CHANGELOG.md"] = (read(root, "CHANGELOG.md").split(/\r?\n/).find((line) => line.startsWith("## ")) || "").slice(3);
  for (const dir of EXAMPLES) for (const path of RUNTIME) {
    const copy = `${dir}/runtime/${path.split("/").pop()}`;
    found[copy] = firstLine(copy);
  }
  return found;
}

// Every file under root but .git/, with its bytes.
function snapshot(root, at = "") {
  const files = {};
  for (const entry of readdirSync(join(root, at), { withFileTypes: true })) {
    const path = at ? `${at}/${entry.name}` : entry.name;
    if (entry.isDirectory()) { if (entry.name !== ".git") Object.assign(files, snapshot(root, path)); }
    else files[path] = readFileSync(join(root, path)).toString("base64");
  }
  return files;
}

function today() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

// ---------- raising the version ----------

for (const [bump, from, next] of [["patch", "0.1.0", "0.1.1"], ["minor", "0.1.0", "0.2.0"], ["major", "0.1.0", "1.0.0"],
  ["0.3.0", "0.1.0", "0.3.0"], ["patch", "0.9.9", "0.9.10"], ["0.10.0", "0.9.0", "0.10.0"]]) {
  test(`${bump} raises ${from} to ${next} in the five places and in the examples' runtime`, () => {
    withRepository({ version: from }, (root) => {
      const before = Object.fromEntries([...MANIFESTS, ...RUNTIME, "CHANGELOG.md"].map((path) => [path, read(root, path)]));
      const dates = [today()];
      const run = release(root, bump, "--no-test");
      dates.push(today());
      assert.equal(run.code, 0, run.err);

      const heading = read(root, "CHANGELOG.md").split("\n").find((line) => line.startsWith("## "));
      const date = (heading.match(/ \((\d{4}-\d{2}-\d{2})\)$/) || [])[1];
      assert.ok(dates.includes(date), `the heading's date, in ${heading}, is not today's`);
      const want = Object.fromEntries(Object.keys(versions(root)).map((path) => [path, next]));
      want["CHANGELOG.md"] = `${next} (${date})`;
      assert.deepEqual(versions(root), want);

      // Only the version changed, and the examples' runtime is the skill's again.
      for (const path of MANIFESTS) assert.equal(read(root, path), before[path].replace(`"version": "${from}"`, `"version": "${next}"`), path);
      for (const path of RUNTIME) assert.equal(read(root, path), before[path].replace(`/* fermata ${from} */`, `/* fermata ${next} */`), path);
      assert.equal(read(root, "CHANGELOG.md"), before["CHANGELOG.md"].replace("## Unreleased", `## ${next} (${date})`));
      for (const dir of EXAMPLES) for (const path of RUNTIME) {
        assert.equal(read(root, `${dir}/runtime/${path.split("/").pop()}`), read(root, path), `${dir}: ${path}`);
      }
      assert.match(run.out, new RegExp(`${from.replace(/\./g, "\\.")} → ${next.replace(/\./g, "\\.")}`));
      assert.match(run.out, /examples\/two\/fermata\/runtime\/fermata\.css/);
      assert.match(run.out, /pull request/);
    });
  });
}

test("files with Windows line breaks keep them", () => {
  withRepository({ eol: "\r\n" }, (root) => {
    const run = release(root, "patch", "--no-test");
    assert.equal(run.code, 0, run.err);
    assert.equal(versions(root)[MANIFESTS[1]], "0.1.1");
    for (const path of [...MANIFESTS, ...RUNTIME, "CHANGELOG.md"]) {
      const text = read(root, path);
      assert.ok(text.includes("0.1.1"), path);
      assert.ok(!/(^|[^\r])\n/.test(text), `${path} has a line break without its \\r`);
    }
  });
});

test("--dry-run says what would change and changes nothing", () => {
  withRepository({}, (root) => {
    const before = snapshot(root);
    const run = release(root, "minor", "--dry-run");
    assert.equal(run.code, 0, run.err);
    assert.deepEqual(snapshot(root), before);
    assert.match(run.out, /0\.1\.0 → 0\.2\.0/);
    for (const path of [...MANIFESTS, ...RUNTIME, "CHANGELOG.md", ...EXAMPLES]) assert.ok(run.out.includes(path), path);
    assert.ok(!run.out.includes("examples/two/runtime"), "examples/two has no spec of its own");
  });
});

// Each stops with a reason, before it writes anything.
for (const [name, options, args, reason] of [
  ["CHANGELOG.md has no ## Unreleased", { changelog: "# Changelog\n\n## 0.1.0 (2026-12-11)\n\n- First release.\n" }, ["patch"], /## Unreleased/],
  ["## Unreleased has nothing under it", { changelog: "# Changelog\n\n## Unreleased\n\n  \n\n## 0.1.0 (2026-12-11)\n\n- First release.\n" }, ["patch"], /empty/],
  ["the two manifests disagree", { codexVersion: "0.0.9" }, ["patch"], /0\.1\.0.*0\.0\.9/],
  ["X.Y.Z is below the version", {}, ["0.0.9"], /not above/],
  ["X.Y.Z is the version", {}, ["0.1.0"], /not above/],
  ["X.Y.Z is below it as a number", { version: "0.10.0" }, ["0.9.0"], /not above/],
]) {
  test(`it stops when ${name}`, () => {
    withRepository(options, (root) => {
      const before = snapshot(root);
      const run = release(root, ...args, "--no-test");
      assert.equal(run.code, 1, run.out);
      assert.match(run.err, reason);
      assert.deepEqual(snapshot(root), before);
    });
  });
}

test("with no arguments, or one it doesn't know, it prints its usage", () => {
  withRepository({}, (root) => {
    for (const args of [[], ["--force"], ["1.2"], ["patch", "minor"], ["--check", "--dry-run"], ["--publish", "--no-test"]]) {
      const run = release(root, ...args);
      assert.equal(run.code, 2, `${args.join(" ")}: ${run.out}`);
      assert.match(run.err, /usage: node tools\/release\.mjs/, args.join(" "));
    }
  });
});

// ---------- --check ----------

test("--check fails when the skill changed since the tag, committed or not, and the version didn't", () => {
  withRepository({}, (root) => {
    commit(root, "v0.1.0");
    appendFileSync(join(root, "skills/fermata/SKILL.md"), "\nA change.\n");
    let run = release(root, "--check");
    assert.equal(run.code, 1, run.out);
    assert.match(run.err, /skills\/fermata\/SKILL\.md/);
    assert.match(run.err, /node tools\/release\.mjs patch/);

    commit(root);
    writeFileSync(join(root, "skills/fermata/new.md"), "new\n");
    run = release(root, "--check");
    assert.equal(run.code, 1, run.out);
    assert.match(run.err, /: 2 files under/);
    assert.match(run.err, /skills\/fermata\/new\.md/);
  });
});

test("--check passes once the version goes up", () => {
  withRepository({}, (root) => {
    commit(root, "v0.1.0");
    appendFileSync(join(root, "skills/fermata/SKILL.md"), "\nA change.\n");
    assert.equal(release(root, "patch", "--no-test").code, 0);
    const run = release(root, "--check");
    assert.equal(run.code, 0, run.err);
    assert.match(run.out, /v0\.1\.0/);
    assert.match(run.out, /0\.1\.1/);
  });
});

test("--check passes when only the docs and examples changed", () => {
  withRepository({}, (root) => {
    commit(root, "v0.1.0");
    appendFileSync(join(root, "README.md"), "More.\n");
    appendFileSync(join(root, "examples/one/index.html"), "<p>More.</p>\n");
    commit(root);
    const run = release(root, "--check");
    assert.equal(run.code, 0, run.err);
    assert.match(run.out, /nothing under skills\/, \.claude-plugin\/ or plugin\.json changed/);
  });
});

test("--check passes when there is no tag yet", () => {
  withRepository({}, (root) => {
    commit(root);
    appendFileSync(join(root, "skills/fermata/SKILL.md"), "\nA change.\n");
    const run = release(root, "--check");
    assert.equal(run.code, 0, run.err);
    assert.match(run.out, /no v\* tag/);
  });
});

test("--check fails when the version is below the tag's", () => {
  withRepository({}, (root) => {
    commit(root, "v0.2.0");
    const run = release(root, "--check");
    assert.equal(run.code, 1, run.out);
    assert.match(run.err, /0\.1\.0, is below the last tag, v0\.2\.0/);
  });
});

// ---------- --publish --dry-run ----------

test("--publish --dry-run prints the release it would make, with its CHANGELOG section as the notes", () => {
  withRepository({}, (root) => {
    commit(root, "v0.1.0");
    assert.equal(release(root, "patch", "--no-test").code, 0);
    commit(root);
    const head = git(root, "rev-parse", "HEAD");
    const before = snapshot(root);
    const run = release(root, "--publish", "--dry-run");
    assert.equal(run.code, 0, run.err);
    assert.ok(run.out.includes(`gh release create v0.1.1 --target ${head} --title "fermata 0.1.1" --notes-file`), run.out);
    assert.match(run.out, /^- Fixed a thing\.$/m);
    assert.ok(!run.out.includes("First release"), "only 0.1.1's section");
    assert.deepEqual(snapshot(root), before);
    assert.equal(git(root, "tag", "--list"), "v0.1.0");
  });
});

test("--publish --dry-run says so when the version's tag is already there", () => {
  withRepository({}, (root) => {
    commit(root, "v0.1.0");
    const run = release(root, "--publish", "--dry-run");
    assert.equal(run.code, 0, run.err);
    assert.match(run.out, /v0\.1\.0 is already released/);
    assert.ok(!run.out.includes("gh release create"));
  });
});

test("--publish fails when CHANGELOG.md has no section for the version", () => {
  withRepository({ changelog: "# Changelog\n\n## 0.0.9 (2026-12-01)\n\n- Before.\n" }, (root) => {
    commit(root);
    const run = release(root, "--publish", "--dry-run");
    assert.equal(run.code, 1, run.out);
    assert.match(run.err, /no "## 0\.1\.0" heading/);
  });
});
