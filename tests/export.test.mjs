// export.mjs, as far as it goes without a browser: its arguments, a folder, feature or screen it
// can't find, no browser to start, and a run with nothing to make. None of them writes anything.
// The browser tests are in browser/. Every run here has FERMATA_BROWSER set to a file that isn't
// there, so one that would start a browser ends with exit 3 instead.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { project, script } from "./helpers.mjs";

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
    assert.match(exporter("--nope").err, /^usage: node <skill>\/scripts\/export\.mjs \[dir\] \[--pdf\] \[--svg\]/m);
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
    for (const args of [[], ["--pdf"], ["--svg", "--screens", "S-02"]]) {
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
