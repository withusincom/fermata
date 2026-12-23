// look.mjs in a browser: an image for each screen and state, of the device's size, states that
// look alike named, or told apart by where a press takes them, a scoped run that leaves the other
// screens' images, units with no screen skipped, states a file name can't hold as they are each in
// an image of its own, and one browser for each run. Eight runs of look.mjs, so eight browsers.

import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { REPO, copyTree, pngSize, pngsIn, project, tempDir } from "../helpers.mjs";
import { NAMED_STATES, RUN_MS, SKIP, STATE_FILES, STATES, look } from "./support.mjs";

// A spec of phone screens whose states all look the same: each shows a title and a button (2),
// and `pick` says which of the button's outcomes a press runs in a state. S-01: Logged out goes
// elsewhere than Logged in, and Logged out again where Logged out does. S-02: only Open goes
// anywhere. S-03: Room again goes where Room does, and Full only says so. S-04: nothing goes.
function pressSpec() {
  const outcome = ([id, go]) => (go ? { id, type: "success", when: "When pressed", go } : { id, type: "failure", when: "When it can't", message: "Not now" });
  const screen = (id, name, states, outcomes, pick) => [
    `fermata.screen(${JSON.stringify(id)}, {`,
    `  name: ${JSON.stringify(name)},`,
    '  purpose: "A case for the tests.",',
    '  device: "phone",',
    "  version: 1,",
    '  updated: "2026-12-14",',
    `  states: ${JSON.stringify(states)},`,
    `  html: \`<h1 class="wf-title" data-n="1">${name}</h1><button type="button" class="wf-button is-primary" data-n="2">${name}</button>\`,`,
    `  items: ${JSON.stringify({ 1: { name: "Title", kind: "display" }, 2: { name, kind: "button", outcomes: outcomes.map(outcome) } })},`,
    "  setup(screen) {",
    `    screen.on(2, "click", () => screen.outcome(${JSON.stringify(pick)}[screen.state]));`,
    "  },",
    "});",
    "",
  ].join("\n");
  const screens = {
    "S-01": screen("S-01", "Book", { ok: "Logged in", out: "Logged out", again: "Logged out again" },
      [["open", "S-02"], ["login", "S-03"]], { ok: "open", out: "login", again: "login" }),
    "S-02": screen("S-02", "Join", { ok: "Not open", open: "Open" }, [["soon"], ["join", "S-01"]], { ok: "soon", open: "join" }),
    "S-03": screen("S-03", "Save", { ok: "Room", same: "Room again", full: "Full" },
      [["saved", "S-01"], ["full"]], { ok: "saved", same: "saved", full: "full" }),
    "S-04": screen("S-04", "Close", { ok: "Shown", same: "Shown again" }, [["closed"]], { ok: "closed", same: "closed" }),
  };
  const files = Object.fromEntries(Object.entries(screens).map(([id, text]) => [`fermata/screens/${id}.js`, text]));
  files["fermata/index.html"] = [
    "<!doctype html>", '<html lang="en">', "<head>", '  <meta charset="utf-8">', "  <title>Presses screen spec</title>",
    '  <link rel="stylesheet" href="runtime/fermata.css">', "</head>", "<body>", '  <script src="runtime/fermata.js"></script>',
    ...Object.keys(screens).map((id) => `  <script src="screens/${id}.js"></script>`), "</body>", "</html>", "",
  ].join("\n");
  return files;
}

// The spec's images, in fermata.css's sizes: the window is the device plus a margin (500 wide
// for a phone, 1100 for a desktop), as tall as the page: a phone's frame is 1 + 18 + 640 + 1
// and a desktop's 18 + 600 + 1 (borders round to whole pixels), with 24 above and below.
const PHONE = { width: 500, height: 708 };
const DESKTOP = { width: 1100, height: 667 };
const image = (...parts) => join("fermata", ".look", ...parts);

describe("look.mjs on a spec", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let whole;
  let scoped;
  const bytes = (name) => readFileSync(p.path("fermata/.look", name));
  let first; // the images the whole run made, before the scoped run

  before(async () => {
    p = project("spec");
    // An image no screen has any more, and one of another screen, for the runs to remove or keep.
    p.write("fermata/.look/S-99.png", "a screen taken out");
    whole = await look(["fermata"], { cwd: p.root });
    first = new Map(pngsIn(p.path("fermata/.look")).map((name) => [name, bytes(name)]));
    p.write("fermata/.look/S-99.png", "a screen taken out");
    scoped = await look(["fermata", "--feature", "Save a plan"], { cwd: p.root });
  });
  after(() => p?.remove());

  test("all screens: an image for each screen and state, a line for each, and one browser", () => {
    assert.equal(whole.code, 0, whole.out + whole.err);
    assert.deepEqual(whole.lines, [
      "fermata look: fermata/ — all screens, 7 shots",
      `S-01  ${image("S-01.png")}`,
      `S-02  Saved (ok)  ${image("S-02.png")}`,
      `S-02  Saved again (same)  ${image("S-02--same.png")}  WARN looks the same as Saved (ok)`,
      `S-02  Not saved (failed)  ${image("S-02--failed.png")}`,
      `S-02  Not saved again (failedSame)  ${image("S-02--failedSame.png")}  WARN looks the same as Not saved (failed)`,
      `S-03  ${image("S-03.png")}`,
      `S-04  ${image("S-04.png")}`,
      "SKIP  S-05  no screen: nothing to shoot",
      "Look at every image listed above, one by one, before reporting.",
    ]);
    assert.equal(whole.browsers, 1);
  });

  test("each image is the device's size, and states that look alike are the same image", () => {
    assert.deepEqual([...first.keys()], ["S-01.png", "S-02--failed.png", "S-02--failedSame.png", "S-02--same.png", "S-02.png", "S-03.png", "S-04.png"]);
    for (const name of first.keys()) {
      assert.deepEqual(pngSize(p.path("fermata/.look", name)), name === "S-04.png" ? DESKTOP : PHONE, name);
    }
    assert.ok(first.get("S-02--same.png").equals(first.get("S-02.png")));
    assert.ok(!first.get("S-02--failed.png").equals(first.get("S-02.png")));
  });

  test("a run of all screens removes the image of a screen no longer there, and keeps its images out of git", () => {
    assert.ok(!first.has("S-99.png"));
    assert.equal(p.read("fermata/.look/.gitignore"), "*\n");
  });

  test("a feature's run shoots its screens alike, and leaves the other screens' images", () => {
    assert.equal(scoped.code, 0, scoped.out + scoped.err);
    assert.equal(scoped.lines[0], 'fermata look: fermata/ — feature "Save a plan", 5 shots');
    assert.deepEqual(scoped.lines.slice(1, -1), whole.lines.slice(1, 6), "the same lines for the same screens");
    assert.equal(scoped.browsers, 1);
    for (const [name, earlier] of first) assert.ok(bytes(name).equals(earlier), `${name} is the same image as before`);
    assert.equal(p.read("fermata/.look/S-99.png"), "a screen taken out");
  });
});

describe("look.mjs on states a file name can't hold as they are", { skip: SKIP, timeout: RUN_MS }, () => {
  let p;
  let run;
  before(async () => {
    p = project(null, NAMED_STATES);
    run = await look(["fermata"], { cwd: p.root });
  });
  after(() => p?.remove());

  test("an image for each state, named as export.mjs names its SVGs, and none said to look like another", () => {
    assert.equal(run.code, 0, run.out + run.err);
    const labels = Object.entries(STATES).map(([key, name]) => `${name} (${key})`);
    assert.deepEqual(run.lines, [
      `fermata look: fermata/ — all screens, ${STATE_FILES.length} shots`,
      ...STATE_FILES.map((name, i) => `S-01  ${labels[i]}  ${image(`${name}.png`)}`),
      "Look at every image listed above, one by one, before reporting.",
    ]);
    assert.deepEqual(pngsIn(p.path("fermata/.look")).map((name) => name.normalize("NFC")).sort(), STATE_FILES.map((name) => `${name}.png`).sort());
    // Each image its own state's: no two the same.
    const images = STATE_FILES.map((name) => readFileSync(p.path("fermata/.look", `${name}.png`)).toString("base64"));
    assert.equal(new Set(images).size, STATE_FILES.length);
  });
});

describe("look.mjs on states that look the same", { skip: SKIP, timeout: RUN_MS }, () => {
  let p;
  let run;
  before(async () => {
    p = project(null, pressSpec());
    run = await look(["fermata"], { cwd: p.root });
  });
  after(() => p?.remove());

  test("a state a press takes elsewhere says where, in place of the warning; the rest are still marked", () => {
    assert.equal(run.code, 0, run.out + run.err);
    assert.deepEqual(run.lines, [
      "fermata look: fermata/ — all screens, 10 shots",
      `S-01  Logged in (ok)  ${image("S-01.png")}`,
      `S-01  Logged out (out)  ${image("S-01--out.png")}  same image as Logged in (ok): 2 goes to S-03, not S-02`,
      // Told apart from Logged in, not from Logged out.
      `S-01  Logged out again (again)  ${image("S-01--again.png")}  WARN looks the same as Logged out (out)`,
      `S-02  Not open (ok)  ${image("S-02.png")}`,
      `S-02  Open (open)  ${image("S-02--open.png")}  same image as Not open (ok): 2 goes to S-01 only in this state`,
      `S-03  Room (ok)  ${image("S-03.png")}`,
      `S-03  Room again (same)  ${image("S-03--same.png")}  WARN looks the same as Room (ok)`,
      // A message after the press, on the same screen, must show as the screen opens.
      `S-03  Full (full)  ${image("S-03--full.png")}  WARN looks the same as Room (ok)`,
      `S-04  Shown (ok)  ${image("S-04.png")}`,
      `S-04  Shown again (same)  ${image("S-04--same.png")}  WARN looks the same as Shown (ok)`,
      "Look at every image listed above, one by one, before reporting.",
    ]);
    assert.equal(run.browsers, 1);
  });
});

describe("look.mjs on a state that only changes where a press goes, in the examples", { skip: SKIP, timeout: RUN_MS }, () => {
  let root;
  before(() => {
    root = tempDir();
    for (const name of ["seat-booking", "seat-booking-en"]) copyTree(join(REPO, "examples", name, "fermata"), join(root, name));
  });
  after(() => rmSync(root, { recursive: true, force: true }));

  for (const name of ["seat-booking", "seat-booking-en"]) {
    test(`examples/${name}: SEAT-02's logged-out state says where Book goes, with no warning`, async () => {
      const run = await look([name, "--screens", "SEAT-02"], { cwd: root });
      assert.equal(run.code, 0, run.out + run.err);
      assert.equal(run.lines[0], `fermata look: ${name}/ — screens SEAT-02, 5 shots`);
      assert.deepEqual(run.lines.filter((line) => /WARN|FAIL/.test(line)), []);
      const loggedOut = run.lines.find((line) => line.includes("(loggedout)")) || "";
      assert.ok(loggedOut.endsWith(": 6 goes to AUTH-01, not SEAT-03"), loggedOut);
      assert.equal(run.browsers, 1);
    });
  }
});

describe("look.mjs on the examples", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let root;
  before(() => {
    root = tempDir();
    for (const name of ["book-club", "book-club-en"]) copyTree(join(REPO, "examples", name), join(root, name));
  });
  after(() => rmSync(root, { recursive: true, force: true }));

  for (const name of ["book-club", "book-club-en"]) {
    test(`examples/${name}: every state shot, at the phone's width, with no warning`, async () => {
      const run = await look([name], { cwd: root });
      assert.equal(run.code, 0, run.out + run.err);
      assert.equal(run.lines[0], `fermata look: ${name}/ — all screens, 6 shots`);
      // The shared rules (RULE-01), a unit with no screen, skipped last.
      assert.equal(run.lines.at(-2), "SKIP  RULE-01  no screen: nothing to shoot");
      const shots = run.lines.slice(1, -2);
      assert.equal(shots.length, 6);
      assert.deepEqual(shots.filter((line) => /WARN|FAIL/.test(line)), []);
      const listed = shots.map((line) => line.match(/(\S+\.png)$/)[1]);
      assert.deepEqual(listed.map((file) => file.split(/[\\/]/).pop()).sort(), pngsIn(join(root, name, ".look")));
      for (const file of listed) {
        const size = pngSize(join(root, file));
        assert.equal(size.width, PHONE.width, file);
        assert.ok(size.height >= PHONE.height, `${file} is ${size.height} tall`);
      }
      assert.equal(run.browsers, 1);
    });
  }
});
