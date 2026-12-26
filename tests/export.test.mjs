// export.mjs, as far as it goes without a browser: its arguments, a folder, feature or screen it
// can't find, no browser to start, a run with nothing to make, and --html, which packs the clickable
// spec page into one self-contained HTML file with no browser at all, its earlier versions with it.
// The browser tests are in browser/. Every run here has FERMATA_BROWSER set to a file that isn't
// there, so one that would start a browser ends with exit 3 instead.

import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { project, runVersions, script, versionsProject } from "./helpers.mjs";

describe("export.mjs without a browser", () => {
  let p;
  let noBrowser;
  const exporter = (...args) => script("export.mjs", ["fermata", ...args], p.root, { env: { FERMATA_BROWSER: noBrowser } });
  // Nothing in the spec's folder but what init.mjs put there.
  const untouched = () => assert.equal(existsSync(p.path("fermata/export")), false, "fermata/export was made");
  before(() => {
    p = project("spec");
    noBrowser = p.path("no-such-browser");
  });
  after(() => p?.remove());

  test("bad arguments end with exit 2, what is wrong and the usage", () => {
    const cases = [
      [["--nope"], /unknown argument --nope/],
      [["other-folder"], /unknown argument other-folder/],
      [["--pdf=yes"], /unknown argument --pdf=yes/],
      [["--html=yes"], /unknown argument --html=yes/],
      [["--feature"], /an option is missing its value/],
      [["--screens", ""], /an option is missing its value/],
      [["--feature", "Save a plan", "--screens", "S-01"], /use --feature or --screens, not both/],
    ];
    for (const [args, message] of cases) {
      const run = exporter(...args);
      assert.equal(run.code, 2, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, message, args.join(" "));
      assert.equal(run.out, "", args.join(" "));
    }
    assert.match(exporter("--nope").err, /^usage: node <skill>\/scripts\/export\.mjs \[dir\] \[--pdf\] \[--svg\] \[--html\]/m);
    untouched();
  });

  test("a folder without index.html, a screen with no file or a feature flows.js doesn't have end with exit 2", () => {
    const folder = script("export.mjs", ["nowhere"], p.root, { env: { FERMATA_BROWSER: noBrowser } });
    assert.equal(folder.code, 2);
    assert.match(folder.err, /^fermata export: can't read nowhere[\\/]index\.html$/m);
    const screen = exporter("--screens", "S-01,S-99");
    assert.equal(screen.code, 2);
    assert.match(screen.err, /^fermata export: no screen file for S-99 in fermata[\\/]screens$/m);
    const feature = exporter("--feature", "Pay");
    assert.equal(feature.code, 2);
    assert.deepEqual(feature.err.trim().split(/\r?\n/), [
      'fermata export: no feature "Pay" in flows.js. Features by entry page:',
      "  Start: Save a plan, Compare plans",
      "  Desk: Watch the plans",
    ]);
    untouched();
  });

  test("no browser ends with exit 3 and says how to name one, before anything is written", () => {
    for (const args of [[], ["--pdf"], ["--svg", "--screens", "S-02"], ["--pdf", "--html"]]) {
      const run = exporter(...args);
      assert.equal(run.code, 3, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.equal(run.out, "");
      assert.deepEqual(run.err.trim().split(/\r?\n/), [
        `fermata export: FERMATA_BROWSER points to nothing: ${noBrowser}`,
        "Set it to the program of Chrome, Chromium, Edge or Brave, or unset it.",
      ]);
    }
    untouched();
  });

  test("SVGs of a unit with no screen alone: nothing to make, so no browser and nothing written", () => {
    const run = exporter("--svg", "--screens", "S-05");
    assert.equal(run.code, 0, run.err);
    assert.deepEqual(run.lines, [
      "fermata export: fermata/ — screens S-05, SVG",
      "SKIP  S-05  no screen: no SVG",
      "0 files",
    ]);
    untouched();
    // Its PDF still has its spec, so that needs the browser.
    assert.equal(exporter("--pdf", "--screens", "S-05").code, 3);
  });
});

describe("export.mjs --html without a browser", () => {
  let p;
  let noBrowser;
  const exporter = (...args) => script("export.mjs", ["fermata", ...args], p.root, { env: { FERMATA_BROWSER: noBrowser } });
  before(() => {
    p = project("spec");
    noBrowser = p.path("no-such-browser");
  });
  after(() => p?.remove());

  test("writes one self-contained HTML file of every screen, with no external assets and no browser", () => {
    const run = exporter("--html");
    assert.equal(run.code, 0, run.out + run.err);
    const out = join("fermata", "export", "Plans screen spec.html");
    assert.deepEqual(run.lines, [
      "fermata export: fermata/ — all screens, HTML",
      out,
      "1 file: an HTML file",
    ]);
    const html = readFileSync(p.path(out), "utf8");
    assert.match(html, /^<!doctype html>\n<html lang="ko">/);
    assert.match(html, /<meta name="fermata-folder" content="fermata\/">/);
    assert.match(html, /<title>Plans screen spec<\/title>/);
    assert.ok(!/<script\b[^>]*\bsrc=/i.test(html), "no external script");
    assert.ok(!/<link\b[^>]*\brel="stylesheet"/i.test(html), "no external stylesheet");
    assert.match(html, /fermata\.flows\(/);
    for (const id of ["S-01", "S-02", "S-03", "S-04", "S-05"]) {
      assert.match(html, new RegExp(`fermata\\.screen\\("${id}"`), id);
    }
  });

  test("a scoped --html run writes its own file, keeps only its flows and screens, and includes units with no screen", () => {
    const feat = exporter("--html", "--feature", "Save a plan");
    assert.equal(feat.code, 0, feat.out + feat.err);
    const featOut = join("fermata", "export", "Plans screen spec - Save a plan.html");
    assert.deepEqual(feat.lines, [
      'fermata export: fermata/ — feature "Save a plan", HTML',
      featOut,
      "1 file: an HTML file",
    ]);
    const featHtml = readFileSync(p.path(featOut), "utf8");
    assert.match(featHtml, /fermata\.screen\("S-01"/);
    assert.match(featHtml, /fermata\.screen\("S-02"/);
    assert.ok(!featHtml.includes('fermata.screen("S-03"'));
    assert.match(featHtml, /"Save a plan"/);
    assert.ok(!featHtml.includes('"Compare plans"'));
    assert.ok(!featHtml.includes('"Watch the plans"'));
    assert.equal(existsSync(p.path("fermata/export/Plans screen spec.html")), true, "whole HTML stays");

    const none = exporter("--html", "--screens", "S-05");
    assert.equal(none.code, 0, none.out + none.err);
    const noneOut = join("fermata", "export", "Plans screen spec - S-05.html");
    assert.deepEqual(none.lines, [
      "fermata export: fermata/ — screens S-05, HTML",
      noneOut,
      "1 file: an HTML file",
    ]);
    assert.match(readFileSync(p.path(noneOut), "utf8"), /fermata\.screen\("S-05"/);
  });

  test("escapes closing script and style tags inside inline blocks, and fails cleanly when a screen or runtime is broken", () => {
    const beforeS05 = readFileSync(p.path("fermata/screens/S-05.js"), "utf8");
    const beforeCss = readFileSync(p.path("fermata/runtime/fermata.css"), "utf8");
    try {
      p.edit("fermata/screens/S-05.js", 'purpose: "Drops the plans no one saved."', 'purpose: "Drops plans with </script> inside."');
      p.write("fermata/runtime/fermata.css", `${beforeCss}\n/* </style> */\n`);
      const ok = exporter("--html", "--screens", "S-05");
      assert.equal(ok.code, 0, ok.out + ok.err);
      const html = readFileSync(p.path("fermata/export/Plans screen spec - S-05.html"), "utf8");
      assert.match(html, /Drops plans with <\\\/script> inside\./);
      assert.match(html, /\/\* <\\\/style> \*\//);

      p.write("fermata/screens/S-05.js", "fermata.screen('S-05', {");
      const bad = exporter("--html", "--screens", "S-05");
      assert.equal(bad.code, 1);
      assert.match(bad.out, /^FAIL {2}S-05 {2}can't load the screen file/m);
      assert.match(bad.out, /^FAIL {2}HTML {2}no screen could be read$/m);
      assert.equal(existsSync(p.path("fermata/export/Plans screen spec - S-05.html")), false, "stale HTML removed on failure");
    } finally {
      p.write("fermata/screens/S-05.js", beforeS05);
      p.write("fermata/runtime/fermata.css", beforeCss);
    }

    const beforeJs = readFileSync(p.path("fermata/runtime/fermata.js"), "utf8");
    try {
      rmSync(p.path("fermata/runtime/fermata.js"));
      const missing = exporter("--html", "--screens", "S-01");
      assert.equal(missing.code, 1);
      assert.match(missing.out, /^FAIL {2}HTML {2}can't read runtime\/fermata\.js$/m);
      assert.equal(existsSync(p.path("fermata/export/Plans screen spec - S-01.html")), false);
    } finally {
      p.write("fermata/runtime/fermata.js", beforeJs);
    }
  });
});

describe("export.mjs --html of a spec with versions", () => {
  let p;
  let text; // versions.js as the runs find it
  const VERSIONS = "fermata/versions.js";
  const NOTE = "NOTE  versions.js  the HTML has v1 in it too, with what was taken out since";
  const exporter = (...args) => script("export.mjs", ["fermata", "--html", ...args], p.root, { env: { FERMATA_BROWSER: p.path("no-such-browser") } });
  // The scripts of an HTML it made, in order: the runtime, then the spec's files.
  const scriptsOf = (name) => [...p.read(`fermata/export/${name}.html`).matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map((m) => m[1]);
  const blockOf = (code, version, id) => code.slice(code.indexOf(`/* @fermata-screen ${version} ${id} start */`), code.indexOf(`/* @fermata-screen ${version} ${id} end */`));
  before(() => {
    p = versionsProject();
    text = p.read(VERSIONS);
  });
  after(() => p?.remove());

  test("the whole spec's has versions.js as it is, after flows.js and before the screens, and a line says what that holds", () => {
    const run = exporter();
    assert.equal(run.code, 0, run.out + run.err);
    assert.deepEqual(run.lines, ["fermata export: fermata/ — all screens, HTML", join("fermata", "export", "Plans screen spec.html"), NOTE, "1 file: an HTML file"]);
    assert.deepEqual(scriptsOf("Plans screen spec").slice(1),
      ["flows.js", "versions.js", "screens/S-01.js", "screens/S-02.js", "screens/S-04.js"].map((name) => p.read(`fermata/${name}`).trimEnd()));
    // A closing tag in a file of an earlier version doesn't end the script.
    p.write(VERSIONS, text.replace("Six digits.", "Six digits, </script> or not."));
    assert.equal(exporter().code, 0);
    assert.match(scriptsOf("Plans screen spec")[2], /Six digits, <\\\/script> or not\./);
    // One index.html doesn't load isn't in the page either.
    p.write(VERSIONS, text);
    const index = p.read("fermata/index.html");
    p.edit("fermata/index.html", '  <script src="versions.js"></script>\n', '  <!-- <script src="versions.js"></script> -->\n');
    assert.deepEqual(exporter().lines.length, 3);
    assert.equal(scriptsOf("Plans screen spec").length, 5);
    p.write("fermata/index.html", index);
  });

  test("some screens' has each version of those alone: their files' text as it was, their setup running, and no other screen in the lists", () => {
    p.write(VERSIONS, text.replace('note: "A note on each plan"', 'note: "A note on each plan", unbuilt: [{ screen: "S-03", text: "The app still has it" }, { screen: "S-02", text: "And this" }]'));
    for (const args of [["--screens", "S-01,S-02"], ["--feature", "Save a plan"]]) {
      const run = exporter(...args);
      assert.equal(run.code, 0, run.out + run.err);
      assert.equal(run.lines[2], NOTE);
    }
    const [, flows, versions, ...screens] = scriptsOf("Plans screen spec - S-01, S-02");
    assert.equal(screens.length, 2);
    assert.ok(!flows.includes("S-04"));
    for (const id of ["S-01", "S-02"]) assert.equal(blockOf(versions, 1, id), blockOf(text, 1, id), id);
    assert.ok(!versions.includes("Compare plans") && !versions.includes('fermata.screen("S-03"'), "nothing of S-03 is left");
    const { meta, snapshots } = runVersions(versions);
    assert.deepEqual(meta, {
      current: { version: 2, updated: "2026-12-26", note: "A note on each plan", unbuilt: [{ screen: "S-02", text: "And this" }] },
      history: [{ version: 1, updated: "2026-12-20", order: ["S-01", "S-02"] }],
    });
    const { flows: [list], screens: then } = snapshots.get(1);
    assert.deepEqual(list, [{ name: "Plans", features: [{ name: "Save a plan", status: "flow", screens: ["S-01", "S-02"] }] }]);
    assert.deepEqual([...then.keys()], ["S-01", "S-02"]);
    const heard = [];
    then.get("S-02").setup({ on: (n, type, press) => press(), outcome: (id) => heard.push(id) });
    assert.deepEqual(heard, ["back"]);

    // A feature's run: the screens it has now, S-04 not among those it had then.
    const feature = runVersions(scriptsOf("Plans screen spec - Save a plan")[2]);
    assert.deepEqual(feature.meta.history[0].order, ["S-01", "S-02"]);
    assert.deepEqual(feature.snapshots.get(1).flows[0][0].features[0].screens, ["S-01", "S-02"]);
    p.write(VERSIONS, text);
  });

  test("a later version's screens reused from an earlier one stay so; a version with none of the screens has none, and no line says it is there", () => {
    script("version.mjs", ["fermata"], p.root);
    assert.match(p.read(VERSIONS), /v\.reuse\(1, \["S-02"\]\);/);
    assert.equal(exporter("--screens", "S-02,S-04").lines[2], NOTE.replace("v1", "v1 to v2"));
    const both = runVersions(scriptsOf("Plans screen spec - S-02, S-04")[2]);
    assert.deepEqual(both.snapshots.get(2).reuse, [[1, ["S-02"]]]);
    assert.deepEqual([...both.snapshots.get(2).screens.keys()], ["S-04"]);
    assert.equal(exporter("--screens", "S-04").lines[2], NOTE.replace("v1", "v2"));
    const { meta, snapshots } = runVersions(scriptsOf("Plans screen spec - S-04")[2]);
    assert.deepEqual(meta.history.map(({ version, order }) => [version, order]), [[1, []], [2, ["S-04"]]]);
    assert.deepEqual([snapshots.get(1).screens.size, snapshots.get(1).flows.length, snapshots.get(2).reuse], [0, 0, []]);
    p.write(VERSIONS, text);
    assert.deepEqual(exporter("--screens", "S-04").lines.length, 3);
  });

  test("a versions.js that can't be read isn't in the HTML, nor one some screens can't be taken from: exit 1 and why", () => {
    const FAIL = "FAIL  versions.js  its snapshots aren't as version.mjs wrote them, so the HTML can't have those of some screens alone; undo the edit";
    p.write(VERSIONS, text.replace("  /* @fermata-screen 1 S-02 end */\n", ""));
    const some = exporter("--screens", "S-01");
    assert.equal(some.code, 1);
    assert.deepEqual(some.lines.slice(2), [FAIL, "1 file: an HTML file"]);
    assert.equal(scriptsOf("Plans screen spec - S-01").length, 3);
    assert.equal(exporter().code, 0, "the whole spec's takes the file as it is");
    p.write(VERSIONS, text.replace("version: 1,", "version: 3,"));
    const whole = exporter();
    assert.equal(whole.code, 1);
    assert.match(whole.lines[2], /^FAIL {2}versions\.js {2}version 2 comes after 3: /);
    assert.equal(scriptsOf("Plans screen spec").length, 5);
    p.write(VERSIONS, text);
  });
});
