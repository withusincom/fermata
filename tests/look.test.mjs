// look.mjs, as far as it goes without a browser: its arguments, a folder, a screen or an earlier
// version it can't find, a runtime that isn't the skill's, no browser to start, a run with nothing
// to shoot, and an app that doesn't answer. The browser tests are in browser/.
// Every run here has FERMATA_BROWSER set to a file that isn't there, so one that would start a
// browser ends with exit 3 instead.

import assert from "node:assert/strict";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { after, before, describe, test } from "node:test";
import { RUNTIME_VERSION, freePort, httpServer, project, script, scriptAsync, versionsProject } from "./helpers.mjs";

describe("look.mjs without a browser", () => {
  let p;
  let noBrowser;
  const look = (...args) => script("look.mjs", ["fermata", ...args], p.root, { env: { FERMATA_BROWSER: noBrowser } });
  before(() => {
    p = project("spec");
    noBrowser = p.path("no-such-browser");
  });
  after(() => p?.remove());

  test("bad arguments end with exit 2, what is wrong and the usage", () => {
    const app = "http://127.0.0.1:9";
    const cases = [
      [["--nope"], /unknown argument --nope/],
      [["other-folder"], /unknown argument other-folder/],
      [["--feature"], /an option is missing its value/],
      [["--screens", ""], /an option is missing its value/],
      [["--feature", "Save a plan", "--screens", "S-01"], /use --feature or --screens, not both/],
      [["--walk", "S-01", "--screens", "S-01"], /use --walk without --feature or --screens/],
      [["--press", "@1,2"], /--press needs --walk or --sign-in/],
      [["--app", app, "--press", "@1,2"], /--press needs --walk or --sign-in/],
      [["--app", app, "--walk", "S-01"], /use --app without --walk/],
      [["--app", "localhost:5173"], /--app takes the app's address, such as http:\/\/localhost:5173, not "localhost:5173"/],
      [["--app"], /an option is missing its value/],
      [["--sign-in", "/login"], /--sign-in needs --app/],
      [["--app", app, "--sign-in"], /an option is missing its value/],
      [["--app", app, "--sign-in", "login"], /--sign-in takes the login screen's path in the app, starting with \/, such as "\/#\/login", not "login"/],
      [["--app", app, "--sign-in", "/login", "--press", "4"], /with --sign-in, a press is a place on sign-in\.png, @x,y or @x,y=text, not "4"/],
      [["--walk", "S-01", "--press", "@1001,5"], /can't read press "@1001,5": use @x,y or @x,y=text, with x and y whole numbers from 0 to 1000/],
      [["--walk", "S-01", "--press", "next"], /can't read press "next"/],
    ];
    for (const [args, message] of cases) {
      const run = look(...args);
      assert.equal(run.code, 2, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, message, args.join(" "));
    }
    // The usage comes with the argument errors that are about how look.mjs is called.
    assert.match(look("--nope").err, /^usage: node <skill>\/scripts\/look\.mjs/m);
  });

  test("--parts takes part numbers, and goes with --screens and one screen alone: else exit 2 and the usage", () => {
    const alone = /^fermata look: --parts needs --screens <id>\[\/<state>\] alone \(without --feature, --walk or --app\)$/m;
    const one = (list) => new RegExp(`^fermata look: with --parts, --screens takes one screen \\(<id> or <id>/<state>\\), not "${list}"$`, "m");
    const numbers = (bad) => new RegExp(`^fermata look: --parts takes part numbers such as 3 or 3,4, not "${bad}"$`, "m");
    const app = "http://127.0.0.1:9";
    const cases = [
      [["--screens", "S-01", "--parts"], /^fermata look: an option is missing its value$/m],
      [["--screens", "S-01", "--parts", ""], /^fermata look: an option is missing its value$/m],
      [["--screens", "S-01", "--parts="], /^fermata look: an option is missing its value$/m],
      [["--parts", "3"], alone],
      [["--feature", "Save a plan", "--parts", "3"], alone],
      [["--walk", "S-01", "--parts", "3"], alone],
      [["--screens", "S-01", "--parts", "3", "--feature", "Save a plan"], alone],
      [["--screens", "S-01", "--parts", "3", "--walk", "S-01"], alone],
      [["--screens", "S-01", "--parts", "3", "--app", app], alone],
      [["--screens", "S-01", "--parts", "3", "--app", app, "--sign-in", "/login"], alone],
      [["--screens", "S-01", "--parts", "3", "--sign-in", "/login"], alone],
      [["--screens", "S-01", "--parts", "3", "--press", "2"], alone],
      [["--screens", "S-01,S-02", "--parts", "3"], one("S-01,S-02")],
      [["--screens", "S-02/failed,S-01", "--parts", "3"], one("S-02/failed,S-01")],
      [["--screens", "S-01", "--parts", "next"], numbers("next")],
      [["--screens", "S-01", "--parts", "3,x"], numbers("x")],
      [["--screens", "S-01", "--parts", "0"], numbers("0")],
      [["--screens", "S-01", "--parts", "03"], numbers("03")],
      [["--screens", "S-01", "--parts", "4.2"], numbers("4\\.2")],
      [["--screens", "S-01", "--parts", "3-5"], numbers("3-5")],
      [["--screens", "S-01", "--parts", " , "], numbers(" , ")],
      [["--screens", "S-02/", "--parts", "3"], /^fermata look: missing state after \/ in "S-02\/"$/m],
    ];
    for (const [args, message] of cases) {
      const run = look(...args);
      assert.equal(run.code, 2, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, message, args.join(" "));
      assert.match(run.err, /^ {7}node <skill>\/scripts\/look\.mjs \[dir\] --screens S-01\[\/state\] --parts 3,4 \[--before\]$/m, args.join(" "));
    }
  });

  test("--preview goes with --screens or --feature alone, and --before with --parts or --preview: else exit 2 and the usage", () => {
    const preview = /^fermata look: --preview needs --screens <id>\[\/<state>\] or --feature "name" \(without --parts, --walk or --app\)$/m;
    const before = /^fermata look: --before needs --parts or --preview$/m;
    const app = "http://127.0.0.1:9";
    const cases = [
      [["--preview"], preview],
      [["--preview", "--before"], preview],
      [["--preview", "--walk", "S-01"], preview],
      [["--preview", "--app", app], preview],
      [["--screens", "S-01", "--preview", "--parts", "3"], preview],
      [["--screens", "S-01", "--preview", "--walk", "S-01"], preview],
      [["--screens", "S-01", "--preview", "--app", app], preview],
      [["--screens", "S-01", "--preview", "--sign-in", "/login"], preview],
      [["--screens", "S-01", "--preview", "--press", "2"], preview],
      [["--before"], before],
      [["--screens", "S-01", "--before"], before],
      [["--feature", "Save a plan", "--before"], before],
      [["--walk", "S-01", "--before"], before],
      [["--app", app, "--before"], before],
      [["--screens", "S-01", "--preview=S-02"], /^fermata look: unknown argument --preview=S-02$/m],
      [["--screens", "S-01", "--parts", "3", "--before=1"], /^fermata look: unknown argument --before=1$/m],
      [["--screens", "S-01", "--feature", "Save a plan", "--preview"], /^fermata look: use --feature or --screens, not both$/m],
      [["--screens", "S-01,S-02/", "--preview"], /^fermata look: missing state after \/ in "S-02\/"$/m],
    ];
    for (const [args, message] of cases) {
      const run = look(...args);
      assert.equal(run.code, 2, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, message, args.join(" "));
      assert.match(run.err, /^ {7}node <skill>\/scripts\/look\.mjs \[dir\] \(--feature "name" \| --screens S-01\[\/state\]\[,S-02\[\/state\]\]\) --preview \[--before\]$/m, args.join(" "));
    }
  });

  test("--parts or --preview of a screen with no file, a unit with no screen, or a state its screen doesn't have: exit 2", () => {
    const cases = [
      ["S-99", /^fermata look: no screen file for S-99 in fermata[\\/]screens$/m],
      ["S-99/ok", /^fermata look: no screen file for S-99 in fermata[\\/]screens$/m],
      ["S-05", /^fermata look: S-05 has no screen to shoot$/m],
      ["S-02/gone", /^fermata look: S-02 has no state "gone"; its states: ok, same, failed, failedSame$/m],
      ["S-01/ok", /^fermata look: S-01 has no states$/m],
    ];
    for (const [screen, message] of cases) {
      for (const args of [["--screens", screen, "--parts", "1"], ["--screens", `S-01,${screen}`, "--preview"]]) {
        const run = look(...args);
        assert.equal(run.code, 2, `${args.join(" ")}: ${run.out}${run.err}`);
        assert.match(run.err, message, args.join(" "));
        assert.ok(!run.err.includes("usage:"), args.join(" "));
      }
    }
  });

  test("--parts it can read goes on to the browser: with none, exit 3, and earlier images stay", () => {
    p.write("fermata/.look/S-02.png", "an earlier image");
    p.write("fermata/.look/parts/S-02--parts-3-4.png", "an earlier clip");
    for (const args of [["S-02", "4, 3, 3"], ["S-02/ok", "3,4"], ["S-02/failed", "3"]]) {
      const run = look("--screens", args[0], "--parts", args[1]);
      assert.equal(run.code, 3, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, /^fermata look: FERMATA_BROWSER points to nothing/m);
    }
    assert.equal(p.read("fermata/.look/S-02.png"), "an earlier image");
    assert.equal(p.read("fermata/.look/parts/S-02--parts-3-4.png"), "an earlier clip");
  });

  test("--preview it can read goes on to the browser: with none, exit 3, and earlier images stay", () => {
    p.write("fermata/.look/S-02.png", "an earlier image");
    p.write("fermata/.look/preview/S-02.png", "an earlier preview");
    for (const args of [["--screens", "S-01, S-02/failed,S-02"], ["--feature", "Compare plans"]]) {
      const run = look(...args, "--preview");
      assert.equal(run.code, 3, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, /^fermata look: FERMATA_BROWSER points to nothing/m);
    }
    assert.equal(p.read("fermata/.look/S-02.png"), "an earlier image");
    assert.equal(p.read("fermata/.look/preview/S-02.png"), "an earlier preview");
  });

  test("a press it can't read while signing in is shown without the text typed", () => {
    const run = look("--app", "http://127.0.0.1:9", "--sign-in", "/login", "--press", "@1001,5=hunter2");
    assert.equal(run.code, 2);
    assert.match(run.err, /can't read press "@1001,5=…"/);
    assert.ok(!run.err.includes("hunter2"));
  });

  test("a folder without index.html, or a screen with no file, ends with exit 2", () => {
    const folder = script("look.mjs", ["nowhere"], p.root, { env: { FERMATA_BROWSER: noBrowser } });
    assert.equal(folder.code, 2);
    assert.match(folder.err, /^fermata look: can't read nowhere[\\/]index\.html$/m);
    const screen = look("--screens", "S-01,S-99");
    assert.equal(screen.code, 2);
    assert.match(screen.err, /^fermata look: no screen file for S-99 in fermata[\\/]screens$/m);
    const walk = look("--walk", "S-99");
    assert.equal(walk.code, 2);
    assert.match(walk.err, /no screen file for S-99/);
  });

  test("a feature flows.js doesn't have ends with exit 2 and the features by entry page", () => {
    const run = look("--feature", "Pay");
    assert.equal(run.code, 2);
    assert.deepEqual(run.err.trim().split(/\r?\n/), [
      'fermata look: no feature "Pay" in flows.js. Features by entry page:',
      "  Start: Save a plan, Compare plans",
      "  Desk: Watch the plans",
    ]);
  });

  test("a feature whose screens aren't written yet has nothing to shoot: exit 2", () => {
    p.edit("fermata/flows.js", '{ name: "Watch the plans", status: "flow", screens: ["S-04"] }',
      '{ name: "Watch the plans", status: "flow", screens: ["S-04"] }, { name: "Later", status: "listed", screens: ["S-08", "S-09"] }');
    try {
      const run = look("--feature", "Later");
      assert.equal(run.code, 2);
      assert.match(run.err, /^fermata look: no screens to shoot for feature "Later"$/m);
    } finally {
      p.edit("fermata/flows.js", ', { name: "Later", status: "listed", screens: ["S-08", "S-09"] }', "");
    }
  });

  test("a walk can't start at a unit with no screen", () => {
    const run = look("--walk", "S-05");
    assert.equal(run.code, 2);
    assert.match(run.err, /^fermata look: S-05 has no screen to walk$/m);
  });

  test("a walk can't start in a state its screen doesn't have, nor on a screen with no file", () => {
    const missing = look("--walk", "S-02/gone");
    assert.equal(missing.code, 2);
    assert.match(missing.err, /^fermata look: S-02 has no state "gone"; its states: ok, same, failed, failedSame$/m);
    const stateless = look("--walk", "S-01/ok");
    assert.equal(stateless.code, 2);
    assert.match(stateless.err, /^fermata look: S-01 has no states$/m);
    const noFile = look("--walk", "S-99/ok");
    assert.equal(noFile.code, 2);
    assert.match(noFile.err, /^fermata look: no screen file for S-99 in fermata[\\/]screens$/m);
  });

  test("a walk needs the skill's own runtime, and says how to bring the spec's up to date", () => {
    const file = p.path("fermata/runtime/fermata.js");
    const runtime = readFileSync(file);
    try {
      writeFileSync(file, String(runtime).replace(`/* fermata ${RUNTIME_VERSION} */`, "/* fermata 0.0.9 */"));
      const older = look("--walk", "S-01");
      assert.equal(older.code, 2);
      assert.match(older.err, new RegExp(`runtime is 0\\.0\\.9, the skill has ${RUNTIME_VERSION.replace(/\./g, "\\.")}, which a walk needs: run node (\\S*init\\.mjs|"[^"]*init\\.mjs") fermata`)); // a path with \ or a space comes quoted
      writeFileSync(file, "");
      const empty = look("--walk", "S-01");
      assert.equal(empty.code, 2);
      assert.match(empty.err, /runtime is \(no version\), the skill has/);
    } finally {
      writeFileSync(file, runtime);
    }
  });

  test("--parts and --preview need the skill's own runtime to the byte, and say how to bring the spec's up to date; a plain run doesn't", () => {
    const file = p.path("fermata/runtime/fermata.js");
    const runtime = readFileSync(file);
    const ways = { "--parts": ["--parts", "1"], "--preview": ["--preview"] };
    const init = 'run node (\\S*init\\.mjs|"[^"]*init\\.mjs") fermata$';
    const says = (args, message) => {
      const run = look("--screens", "S-01", ...args);
      assert.equal(run.code, 2, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, new RegExp(`^fermata look: runtime/fermata\\.js ${message}: ${init}`, "m"));
    };
    try {
      writeFileSync(file, Buffer.concat([runtime, Buffer.from("\n")])); // its first line says the same version
      for (const [flag, args] of Object.entries(ways)) says(args, `isn't the same as the skill's, which ${flag} needs`);
      assert.equal(look("--screens", "S-01").code, 3, "it goes on to the browser");
      rmSync(file);
      for (const args of Object.values(ways)) says(args, "is missing");
    } finally {
      writeFileSync(file, runtime);
    }
  });

  test("FERMATA_BROWSER pointing to nothing ends with exit 3, says how to fix it, and leaves earlier images", () => {
    p.write("fermata/.look/S-01.png", "an earlier image");
    const run = look("--screens", "S-01");
    assert.equal(run.code, 3);
    assert.deepEqual(run.err.trim().split(/\r?\n/), [
      `fermata look: FERMATA_BROWSER points to nothing: ${noBrowser}`,
      "Set it to the program of Chrome, Chromium, Edge or Brave, or unset it.",
    ]);
    assert.equal(p.read("fermata/.look/S-01.png"), "an earlier image");
  });

  test("only units with no screen: 0 shots, a note for each, no browser, and earlier images stay", () => {
    p.write("fermata/.look/S-01.png", "an earlier image");
    const run = look("--screens", "S-05");
    assert.equal(run.code, 0, run.err);
    assert.deepEqual(run.lines, [
      "fermata look: fermata/ — screens S-05, 0 shots",
      "SKIP  S-05  no screen: nothing to shoot",
    ]);
    assert.equal(p.read("fermata/.look/S-01.png"), "an earlier image");
  });

  test("a feature's unit with no screen and its screens not written yet are noted, not shot", () => {
    p.edit("fermata/flows.js", '"S-01", "S-03", "S-05"', '"S-05", "S-08"');
    try {
      const run = look("--feature", "Compare plans");
      assert.equal(run.code, 0, run.err);
      assert.deepEqual(run.lines, [
        'fermata look: fermata/ — feature "Compare plans", 0 shots',
        "SKIP  S-08  not written yet",
        "SKIP  S-05  no screen: nothing to shoot",
      ]);
    } finally {
      p.edit("fermata/flows.js", '"S-05", "S-08"', '"S-01", "S-03", "S-05"');
    }
  });

  test("an app that doesn't answer ends with exit 2 before anything is shot", async () => {
    const app = `http://127.0.0.1:${await freePort()}`;
    const run = look("--app", app);
    assert.equal(run.code, 2);
    assert.match(run.err, new RegExp(`^fermata look: can't reach ${app.replace(/\./g, "\\.")}; start the app first$`, "m"));
    assert.ok(!existsSync(p.path("fermata/.look/app")), "nothing was made");
  });

  test("the first line names the app at --app by its page's title, on one line", async () => {
    const app = await httpServer((req, res) => {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end("<!doctype html><html><head><title>\n  Plans &amp; more\n </title></head><body></body></html>");
    });
    try {
      // Only a unit with no screen: the line is printed, and no browser is needed.
      const run = await scriptAsync("look.mjs", ["fermata", "--app", app.url, "--screens", "S-05"], { cwd: p.root, env: { FERMATA_BROWSER: noBrowser } });
      assert.equal(run.code, 0, run.err);
      assert.equal(run.lines[0], `fermata look: fermata/ — screens S-05, against ${app.url} ("Plans & more"), 0 shots`);
    } finally {
      await app.close();
    }
  });
});

// The fixture "versions" as v2: S-03 taken out since v1, and S-04 added.
describe("look.mjs --before, and --preview of a screen taken out, without a browser", () => {
  let p;
  const look = (...args) => script("look.mjs", ["fermata", ...args], p.root, { env: { FERMATA_BROWSER: p.path("no-such-browser") } });
  // Each case is [args, exit code, message]: 3 went on to the browser, so look.mjs took what was asked.
  const noBrowser = /^fermata look: FERMATA_BROWSER points to nothing/m;
  const all = (cases) => {
    for (const [args, code, message] of cases) {
      const run = look(...args);
      assert.equal(run.code, code, `${args.join(" ")}: ${run.out}${run.err}`);
      assert.match(run.err, message, args.join(" "));
      assert.ok(!run.err.includes("usage:"), args.join(" "));
    }
  };
  before(() => { p = versionsProject(); });
  after(() => p?.remove());

  test("--before shoots the screens of the version before, and no other: exit 2", () => {
    const added = /^fermata look: no S-04 in version 1$/m;
    all([
      [["--screens", "S-01", "--parts", "2", "--before"], 3, noBrowser],
      [["--screens", "S-03", "--parts", "1", "--before"], 3, noBrowser],
      [["--screens", "S-01,S-03", "--preview", "--before"], 3, noBrowser],
      [["--feature", "Save a plan", "--preview", "--before"], 3, noBrowser],
      [["--screens", "S-04", "--parts", "1", "--before"], 2, added],
      [["--screens", "S-01,S-04", "--preview", "--before"], 2, added],
      [["--feature", "Pay", "--preview", "--before"], 2, /^fermata look: no feature "Pay" in flows\.js in version 1\. Features by entry page:\r?\n {2}Plans: Save a plan$/m],
    ]);
  });

  test("--preview shoots a screen taken out since too; --parts, without --before, doesn't", () => {
    const gone = /^fermata look: no screen file for S-03 in fermata[\\/]screens$/m;
    all([
      [["--screens", "S-03", "--preview"], 3, noBrowser],
      [["--screens", "S-04,S-03", "--preview"], 3, noBrowser],
      [["--screens", "S-03/ok", "--preview"], 2, /^fermata look: S-03 has no states$/m],
      [["--screens", "S-03", "--parts", "1"], 2, gone],
      [["--screens", "S-03"], 2, gone],
      [["--screens", "S-99", "--preview"], 2, /^fermata look: no screen file for S-99 in fermata[\\/]screens$/m],
    ]);
  });

  test("a state, and a unit with no screen, are those the version before had", () => {
    const text = p.read("fermata/versions.js");
    // In v1 the screen S-02 has two states, and S-03 is a unit with no screen.
    p.edit("fermata/versions.js", 'purpose: "Shows the plan saved.",', 'purpose: "Shows the plan saved.", states: { ok: "Saved", late: "Saved late" },');
    p.edit("fermata/versions.js", 'html: `\n    <h1 class="wf-title">Compare</h1>', 'device: "none",\n  html: `\n    <h1 class="wf-title">Compare</h1>');
    try {
      const none = /^fermata look: S-03 has no screen to shoot$/m;
      all([
        [["--screens", "S-02/late", "--preview", "--before"], 3, noBrowser],
        [["--screens", "S-02/late", "--parts", "1", "--before"], 3, noBrowser],
        [["--screens", "S-02/late", "--preview"], 2, /^fermata look: S-02 has no states$/m],
        [["--screens", "S-02/early", "--preview", "--before"], 2, /^fermata look: S-02 has no state "early"; its states: ok, late$/m],
        [["--screens", "S-03", "--parts", "1", "--before"], 2, none],
        [["--screens", "S-03", "--preview"], 2, none],
      ]);
    } finally {
      p.write("fermata/versions.js", text);
    }
  });

  test("with no version kept before this one, or one the page doesn't load or look.mjs can't read: exit 2", () => {
    const ways = [["--screens", "S-01", "--parts", "1", "--before"], ["--screens", "S-01", "--preview", "--before"]];
    const both = (message) => all(ways.map((args) => [args, 2, message]));
    const none = /^fermata look: --before needs a version kept before this one, in a versions\.js that fermata\/index\.html loads$/m;
    const unread = /^fermata look: can't read fermata[\\/]versions\.js: /m;
    const index = p.read("fermata/index.html");
    const versions = p.read("fermata/versions.js");
    try {
      p.edit("fermata/index.html", '<script src="versions.js"></script>', '<!-- <script src="versions.js"></script> -->');
      both(none);
      all([[["--screens", "S-03", "--preview"], 2, /^fermata look: no screen file for S-03 in /m]]);
      p.write("fermata/index.html", index);
      p.write("fermata/versions.js", 'fermata.versions({ current: { version: 1, updated: "2026-12-26" }, history: [] });\n');
      both(none);
      p.write("fermata/versions.js", versions.replace("fermata._snapshot(1)", "fermata._snapshot(1"));
      both(unread);
      all([[["--screens", "S-03", "--preview"], 2, unread], [["--screens", "S-01", "--preview"], 3, noBrowser]]);
      rmSync(p.path("fermata/versions.js"));
      both(none);
    } finally {
      p.write("fermata/index.html", index);
      p.write("fermata/versions.js", versions);
    }
  });
});
