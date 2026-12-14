// look.mjs --walk: presses by number and by place on the image (typing too), the part a place
// hit, a place with nothing to press, the screen the walk ends on, an image with no badges, the
// same walk giving the same output and image again, and a walk that starts in a state. Five runs
// of look.mjs.
// The places are on S-01's image (500 x 708): its parts have fixed heights in fermata.css, so
// they are the same on any system's fonts.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { pngSize, pngsIn, project } from "../helpers.mjs";
import { RUN_MS, SKIP, look } from "./support.mjs";

const BY_PLACE = "@500,114=Ann,@500,186,@500,847";

describe("look.mjs --walk", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let byNumber;
  let byPlace;
  let again;
  let images = {};
  const imageOf = (run) => run.lines.at(-2).split("  ")[1];
  const read = (file) => readFileSync(join(p.root, file));

  before(async () => {
    p = project("spec");
    byNumber = await look(["fermata", "--walk", "S-01", "--press", "1=Ann,2"], { cwd: p.root });
    images.byNumber = read(imageOf(byNumber));
    byPlace = await look(["fermata", "--walk", "S-01", "--press", BY_PLACE], { cwd: p.root });
    images.byPlace = read(imageOf(byPlace));
    again = await look(["fermata", "--walk", "S-01", "--press", BY_PLACE], { cwd: p.root });
  });
  after(() => p?.remove());

  test("presses by number: what each press did, where the walk ended and its image", () => {
    assert.equal(byNumber.code, 0, byNumber.out + byNumber.err);
    assert.deepEqual(byNumber.lines.slice(0, 3), [
      "fermata look: fermata/ — walk from S-01, 2 presses",
      "1=Ann  S-01",
      "2  S-01 → S-02",
    ]);
    assert.match(byNumber.lines[3], new RegExp(`^S-02  ${join("fermata", ".look", "walk", "S-01-").replace(/[.\\]/g, "\\$&")}[0-9a-f]{10}\\.png$`));
    assert.equal(byNumber.lines[4], "View the image, then pick the next press.");
    assert.equal(byNumber.browsers, 1);
  });

  test("presses by place: typing at a place, the part each place hit, and a place with nothing to press", () => {
    assert.equal(byPlace.code, 0, byPlace.out + byPlace.err);
    assert.deepEqual(byPlace.lines.slice(0, 4), [
      "fermata look: fermata/ — walk from S-01, 3 presses",
      "@500,114=Ann  hit 1  S-01",
      "@500,186  hit 2  S-01 → S-02",
      "@500,847  S-02: nothing to press there",
    ]);
    assert.match(byPlace.lines[4], /^S-02  \S+\.png$/);
    assert.equal(byPlace.browsers, 1);
  });

  // That a walk's image has no badges is checked on the page itself (page.test.mjs).
  test("pressing by place or by number to the same screen gives the same image, of the page's size", () => {
    assert.deepEqual(pngSize(join(p.root, imageOf(byPlace))), { width: 500, height: 708 });
    assert.notEqual(imageOf(byPlace), imageOf(byNumber));
    assert.ok(images.byPlace.equals(images.byNumber));
  });

  test("the same walk again: the same output and the same image, and earlier walks' images stay", () => {
    assert.equal(again.code, 0, again.out + again.err);
    assert.equal(again.out, byPlace.out);
    assert.ok(read(imageOf(again)).equals(images.byPlace));
    assert.deepEqual(pngsIn(p.path("fermata/.look/walk")), [imageOf(byNumber), imageOf(byPlace)].map((file) => file.split(/[\\/]/).pop()).sort());
  });
});

describe("look.mjs --walk from a state", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let fromState;
  let fromScreen;
  const imageOf = (run) => run.lines.at(-2).split("  ")[1];
  const read = (file) => readFileSync(join(p.root, file));

  before(async () => {
    p = project("spec");
    fromState = await look(["fermata", "--walk", "S-02/failed", "--press", "2"], { cwd: p.root });
    fromScreen = await look(["fermata", "--walk", "S-02", "--press", "2"], { cwd: p.root });
  });
  after(() => p?.remove());

  test("it presses in that state: the walk as typed on the first line, then each press", () => {
    assert.equal(fromState.code, 0, fromState.out + fromState.err);
    assert.deepEqual(fromState.lines.slice(0, 2), [
      "fermata look: fermata/ — walk from S-02/failed, 1 press",
      '2  S-02  "Saved Ann"',
    ]);
    assert.match(fromState.lines[2], new RegExp(`^S-02  ${join("fermata", ".look", "walk", "S-02-").replace(/[.\\]/g, "\\$&")}[0-9a-f]{10}\\.png$`));
    assert.equal(fromState.lines[3], "View the image, then pick the next press.");
    assert.equal(fromState.browsers, 1);
  });

  test("the same press from the screen's first state: another file, and another image", () => {
    assert.equal(fromScreen.code, 0, fromScreen.out + fromScreen.err);
    assert.equal(fromScreen.lines[0], "fermata look: fermata/ — walk from S-02, 1 press");
    assert.equal(fromScreen.lines[1], fromState.lines[1]);
    assert.notEqual(imageOf(fromScreen), imageOf(fromState));
    assert.ok(!read(imageOf(fromScreen)).equals(read(imageOf(fromState))), "the state shows on its image");
  });
});
