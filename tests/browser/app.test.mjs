// look.mjs --app, against the test app (../fixtures/cases-app.mjs): the app named on the first
// line, an image of each screen the app has beside the spec's, each warning that the app's image
// may not be that screen, images at the device's width, a page that stops the browser failing
// alone, and a screenshot the browser answers late asked for once more. Three runs of look.mjs;
// the first waits 15 s on a page that never finishes loading, the third 18 s on a screenshot.

import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { httpServer, pngSize, project } from "../helpers.mjs";
import { cases } from "../fixtures/cases-app.mjs";
import { RUN_MS, SKIP, appSpec, lineOf, look } from "./support.mjs";

const ROWS = [
  ["S-01", "Sign in", "/login"],
  ["S-02", "Me", "/me"], // sends someone signed out to /login, so it looks like S-01
  ["S-03", "Long list", "/tall"],
  ["S-04", "Moved", "/moved"], // the server sends it to /
  ["S-05", "Missing", "/nope"],
  ["S-06", "Alert", "/alert"],
  ["S-07", "Alerts", "/alerts"],
  ["S-08", "Desk", "/tall", "desktop"],
  ["S-09", "Dialog", null],
  ["S-10", "Nightly cleanup", null, "none"],
  ["S-11", "Korean", "/한글#/모임/둘째"],
  ["S-12", "To Korean", "/to-korean"],
  ["S-13", "Query", "/query"],
  ["S-14", "Trailing slash", "/trailing"],
  ["S-15", "Hash root", "/hashroot"],
  ["S-16", "Huge", "/huge"],
  ["S-17", "Blank", "/blank"],
  ["S-18", "Me, kept", "/me-local"], // to /login too: a third screen with S-01's image
  ["S-19", "Shell", "/shell"],
  ["S-20", "Hero", "/hero"],
  ["S-21", "Hero, fixed", "/hero-640"],
  ["S-22", "Stream", "/sse"], // last: after a page that kept loading, the rest wait less
];
const appImage = (id) => join("fermata", ".look", "app", `${id}.png`);
const specImage = (id) => join("fermata", ".look", `${id}.png`);
const warnings = (line) => line.split("  ").slice(1);

describe("look.mjs --app", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let app;
  let run;
  const line = (id) => lineOf(run, `${id} `);

  before(async () => {
    p = project(null, appSpec(ROWS));
    // A skeleton the app has, at an address that answers: shot in the spec only.
    p.write("fermata/screens/S-23.js", `fermata.screen("S-23", ${JSON.stringify({
      name: "Skeleton", purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-09",
      source: "app.mjs", route: "/login", url: "/login", html: '<h1 class="wf-title">Skeleton</h1><div class="wf-rough">The form</div>',
    }, null, 2)});\n`);
    p.edit("fermata/index.html", '<script src="screens/S-22.js"></script>', '<script src="screens/S-22.js"></script>\n  <script src="screens/S-23.js"></script>');
    p.write("fermata/.look/S-03--b.png", "a state's image, from a run without --app");
    p.write("fermata/.look/app/S-99.png", "the app image of a screen no longer there");
    app = await httpServer(cases);
    run = await look(["fermata", "--app", app.url], { cwd: p.root });
  });
  after(async () => {
    await app?.close();
    p?.remove();
  });

  test("the first line names the app by its page's title; one browser for the spec's and the app's shots", () => {
    assert.equal(run.code, 0, run.out + run.err);
    // 20 screens with an address, each with the spec's image; S-09 and the skeleton S-23 the spec's only.
    assert.equal(run.lines[0], `fermata look: fermata/ — all screens, against ${app.url} ("Cases & edges"), 42 shots`);
    assert.deepEqual(run.lines.filter((l) => l.startsWith("FAIL")), []);
    assert.equal(run.lines.at(-1), "Look at every image listed above, one by one, before reporting.");
    assert.equal(run.browsers, 1);
  });

  test("each screen's line has the app's image, then the spec's", () => {
    for (const [id, name, path, device] of ROWS) {
      if (device === "none") continue;
      const images = path === null ? `spec ${specImage(id)}` : `app ${appImage(id)} · spec ${specImage(id)}`;
      assert.ok(line(id).startsWith(`${id} ${name}: ${images}`), line(id));
      if (path !== null) assert.ok(existsSync(p.path(appImage(id))), appImage(id));
    }
  });

  test("the app went to another address, answered an error, kept loading, or showed a dialog", () => {
    assert.ok(warnings(line("S-02")).includes("WARN app went to /login"), line("S-02"));
    assert.deepEqual(warnings(line("S-04")), ["WARN app went to /"]);
    assert.deepEqual(warnings(line("S-12")), ["WARN app went to /한글#/모임/첫째"]);
    assert.deepEqual(warnings(line("S-05")), ["WARN app answered 404"]);
    assert.deepEqual(warnings(line("S-06")), ['WARN app showed a dialog: "Hello on arrival"']);
    assert.deepEqual(warnings(line("S-07")), ['WARN app showed a dialog: "Alert 1 of 3" and 2 more']);
    assert.deepEqual(warnings(line("S-22")), ["WARN app kept loading"]);
  });

  test("screens whose app images are the same each name the first other one", () => {
    assert.deepEqual(warnings(line("S-01")), ["WARN app looks the same as S-02"]);
    assert.deepEqual(warnings(line("S-02")), ["WARN app went to /login", "WARN app looks the same as S-01"]);
    assert.deepEqual(warnings(line("S-18")), ["WARN app went to /login", "WARN app looks the same as S-01"]);
  });

  test("an address the app only tidies (a query, a / at the end, #/, Korean letters) is still the same screen", () => {
    for (const id of ["S-11", "S-13", "S-14", "S-15"]) assert.deepEqual(warnings(line(id)), [], line(id));
  });

  test("a blank page and one taller than 5000px are said to be so", () => {
    assert.match(line("S-17"), /  WARN app possibly blank \(\d+ bytes\)$/);
    assert.match(line("S-16"), /  WARN app cut off at 5000px of \d+px$/);
    assert.deepEqual(pngSize(p.path(appImage("S-16"))), { width: 375, height: 5000 });
  });

  test("the app's images are the device's width, as tall as the page", () => {
    assert.deepEqual(pngSize(p.path(appImage("S-01"))), { width: 375, height: 640 });
    const phone = pngSize(p.path(appImage("S-03")));
    assert.equal(phone.width, 375);
    assert.ok(phone.height > 640, `S-03 is ${phone.height} tall`);
    const desktop = pngSize(p.path(appImage("S-08")));
    assert.equal(desktop.width, 1024);
    assert.ok(desktop.height > 600, `S-08 is ${desktop.height} tall`);
    assert.deepEqual(warnings(line("S-03")), []);
    assert.deepEqual(warnings(line("S-08")), []);
    assert.equal(pngSize(p.path(specImage("S-08"))).width, 1100);
  });

  test("a page that scrolls inside a frame as tall as the window is shot with all of its content", () => {
    const shell = pngSize(p.path(appImage("S-19")));
    assert.equal(shell.width, 375);
    assert.ok(shell.height > 1600, `S-19 is ${shell.height} tall, its 40 rows 1600`);
    assert.deepEqual(warnings(line("S-19")), []);
  });

  test("a block as tall as the window is shot at the device's height, not the grown window's", () => {
    const hero = pngSize(p.path(appImage("S-20")));
    assert.deepEqual(hero, pngSize(p.path(appImage("S-21"))));
    assert.ok(hero.height > 640, `S-20 is ${hero.height} tall`);
    assert.deepEqual(warnings(line("S-20")), []);
    assert.deepEqual(warnings(line("S-21")), []);
  });

  test("a skeleton is shot in the spec only, and its line says it isn't compared", () => {
    assert.equal(line("S-23"), `S-23 Skeleton: spec ${specImage("S-23")}  a skeleton: not compared with the app`);
    assert.ok(!existsSync(p.path(appImage("S-23"))));
  });

  test("a screen with no address and a unit with no screen are noted", () => {
    assert.ok(run.lines.includes("S-09: no url; add url to shoot it"));
    assert.ok(run.lines.includes("SKIP  S-10  no screen: nothing to shoot"));
    assert.ok(!existsSync(p.path(appImage("S-09"))));
  });

  test("the run replaces the app's images and leaves the spec's other states' images", () => {
    assert.ok(!existsSync(p.path(appImage("S-99"))));
    assert.equal(p.read("fermata/.look/S-03--b.png"), "a state's image, from a run without --app");
  });
});

describe("look.mjs --app with a page that stops the browser", { skip: SKIP, timeout: RUN_MS }, () => {
  test("that screen fails with the reason, the screens after it are still shot, and the run ends", async () => {
    const p = project(null, appSpec([["S-01", "Busy", "/busy"], ["S-02", "After", "/tall"]]));
    const app = await httpServer(cases);
    try {
      const run = await look(["fermata", "--app", app.url], { cwd: p.root });
      assert.equal(run.timedOut, false);
      assert.equal(run.code, 1, run.out + run.err);
      assert.equal(lineOf(run, "S-01 "), `S-01 Busy: spec ${specImage("S-01")}`);
      assert.match(lineOf(run, "FAIL"), /^FAIL {2}S-01 {2}app {2}\S/);
      assert.equal(lineOf(run, "S-02 "), `S-02 After: app ${appImage("S-02")} · spec ${specImage("S-02")}`);
      assert.equal(run.browsers, 1);
    } finally {
      await app.close();
      p.remove();
    }
  });
});

describe("look.mjs --app with a page whose screenshot the browser answers late", { skip: SKIP, timeout: RUN_MS }, () => {
  test("the screenshot is asked for once more in the same tab: the screen is shot, and the login made there holds", async () => {
    const p = project(null, appSpec([["S-01", "Slow shot", "/slow-shot"], ["S-02", "Me", "/me"]]));
    const app = await httpServer(cases);
    try {
      const run = await look(["fermata", "--app", app.url], { cwd: p.root });
      assert.equal(run.code, 0, run.out + run.err);
      assert.equal(lineOf(run, "S-01 "), `S-01 Slow shot: app ${appImage("S-01")} · spec ${specImage("S-01")}`);
      assert.deepEqual(pngSize(p.path(appImage("S-01"))), { width: 375, height: 640 });
      // A tab started afresh would have lost the login, and /me would have gone to /login.
      assert.equal(lineOf(run, "S-02 "), `S-02 Me: app ${appImage("S-02")} · spec ${specImage("S-02")}`);
      assert.equal(run.browsers, 1);
    } finally {
      await app.close();
      p.remove();
    }
  });
});
