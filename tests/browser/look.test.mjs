// look.mjs in a browser: an image for each screen and state, of the device's size, states that
// look alike named, a scoped run that leaves the other screens' images, units with no screen
// skipped, states a file name can't hold as they are each in an image of its own, and one browser
// for each run. Five runs of look.mjs, so five browsers.

import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { REPO, copyTree, pngSize, pngsIn, project, tempDir } from "../helpers.mjs";
import { NAMED_STATES, RUN_MS, SKIP, STATE_FILES, STATES, look } from "./support.mjs";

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
      // The shared rules (S-04), a unit with no screen, skipped last.
      assert.equal(run.lines.at(-2), "SKIP  S-04  no screen: nothing to shoot");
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
