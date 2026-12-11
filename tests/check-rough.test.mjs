// check.mjs and wf-rough, the places a spec holds for what it doesn't write exactly yet: a skeleton
// (wf-rough and no items) and a screen written in part pass, a screen with no items needs one, a
// rough place has no number, a screen with one isn't blamed for its moves, and a line counts them.
// A spec with no wf-rough reads as before (check-examples, and the other fixtures' tests).

import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { test } from "node:test";
import { withProject } from "./helpers.mjs";

const S01 = "fermata/screens/S-01.js";
const S02 = "fermata/screens/S-02.js";
const MENU = '<div class="wf-rough">위쪽 메뉴: 홈, 테마, 설정</div>';
const TABLE = '<div class="wf-rough">테마 표: 수집처 켜고 끄기, 걸음마다 나온 수</div>';
const ROUGH_LINE = /^screens with wf-rough: /;

// S-01 without its rough places: written whole.
const wholeS01 = (p) => { p.edit(S01, MENU, ""); p.edit(S01, TABLE, ""); };
// The spec without flows.js, so clicking starts at the first screen, S-01.
const noFlows = (p) => {
  p.edit("fermata/index.html", '  <script src="flows.js"></script>\n', "");
  rmSync(p.path("fermata/flows.js"));
};

test("skeletons and a screen written in part: no findings, and a line counting them before the detail and existing screens lines", () => {
  withProject("rough", (p) => {
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, []);
    assert.deepEqual(run.lines.slice(-4), [
      "0 errors, 0 warnings",
      "screens with wf-rough: 2 skeletons (no items), 1 written in part",
      "detail: 2 of 2 screens have no pre", // skeletons have no items: not counted
      "existing screens: 4 (checked in the app 0, from code only 4) · planned changes 1 · to confirm 2",
    ]);
  });
});

test("with no wf-rough left, no such line", () => {
  withProject("rough", (p) => {
    wholeS01(p);
    p.edit(S02, '<div class="wf-rough">테마 목록</div>', '<div class="wf-area" data-n="1">테마 목록</div>');
    p.edit(S02, TABLE, "");
    p.edit(S02, '  `,\n});', '  `,\n  items: { 1: { name: "테마 목록", kind: "area" } },\n});');
    p.edit("fermata/screens/S-03.js", '<div class="wf-rough">계정</div>', '<div class="wf-area" data-n="1">계정</div>');
    p.edit("fermata/screens/S-03.js", '<div class="wf-rough">수집 일정</div>', "");
    p.edit("fermata/screens/S-03.js", '  `,\n});', '  `,\n  items: { 1: { name: "계정", kind: "area" } },\n});');
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.ok(!run.lines.some((line) => ROUGH_LINE.test(line)), run.out);
  });
});

test("a screen with no items and no wf-rough: an error", () => {
  withProject("rough", (p) => {
    p.edit(S02, '<div class="wf-rough">테마 목록</div>', '<div class="wf-area">테마 목록</div>');
    p.edit(S02, TABLE, "");
    const run = p.check();
    assert.equal(run.code, 1, run.out);
    assert.deepEqual(run.errors, ["ERROR  S-02  has no items: number its parts in items, or hold the places not written exactly yet with wf-rough boxes (a skeleton)"]);
  });
});

test("a wf-rough with a number: an error, in the markup or in what setup writes", () => {
  withProject("rough", (p) => {
    p.edit(S01, MENU, '<div class="wf-rough" data-n="3">위쪽 메뉴: 홈, 테마, 설정</div>');
    let run = p.check();
    assert.equal(run.code, 1, run.out);
    assert.deepEqual(run.errors, ['ERROR  S-01  a wf-rough has data-n="3": a rough place has no number; write the part exactly to number it']);
    p.edit(S01, '<div class="wf-rough" data-n="3">', '<div class="wf-rough">');
    p.edit(S01, "  setup(screen) {\n", "  setup(screen) {\n    screen.el(1).insertAdjacentHTML(\"afterend\", '<span data-n=\"4\" class=\"wf-meta wf-rough\">더 있음</span>');\n");
    p.edit(S01, '3: { name: "안내 문구", kind: "message" },', '3: { name: "안내 문구", kind: "message" },\n    4: { name: "더 보기" },');
    run = p.check();
    assert.deepEqual(run.errors, ['ERROR  S-01  a wf-rough has data-n="4": a rough place has no number; write the part exactly to number it']);
  });
});

test("a screen with wf-rough isn't blamed for a way on or back, or for being out of reach", () => {
  withProject("rough", (p) => {
    noFlows(p);
    wholeS01(p);
    // S-02 and S-03 are skeletons: nothing goes to them, and they go nowhere written.
    assert.deepEqual(p.check().findings, []);
    // Written whole, S-02 is blamed for both.
    p.edit(S02, '<div class="wf-rough">테마 목록</div>', '<div class="wf-area" data-n="1">테마 목록</div>');
    p.edit(S02, TABLE, "");
    p.edit(S02, '  `,\n});', '  `,\n  items: { 1: { name: "테마 목록", kind: "area" } },\n});');
    assert.deepEqual(p.check().warnings, [
      "WARN   S-02  can't be reached by clicking from the first screen",
      "WARN   S-02  has no way on or back (no go to another written screen)",
    ]);
  });
});

test("a screen reached only from a rough place isn't blamed either; without one, it is", () => {
  withProject("rough", (p) => {
    noFlows(p);
    // S-01 no longer goes to S-04 by a written move: it may, from its rough places.
    p.edit(S01, ', go: "S-04", from: "app/home.js:11"', ', text: "결과 화면으로 간다", from: "app/home.js:11"');
    assert.deepEqual(p.check().findings, []);
    wholeS01(p);
    assert.deepEqual(p.check().warnings, [
      "WARN   S-01  has no way on or back (no go to another written screen)",
      "WARN   S-04  can't be reached by clicking from the first screen",
    ]);
  });
});

test("a move to a skeleton: its file is written, so no warning", () => {
  withProject("rough", (p) => {
    // A back move, so the cited code isn't read for the target's address.
    p.edit("fermata/screens/S-04.js", 'go: "S-01", from: "app/results.js:7"', 'go: "S-02", from: "app/results.js:7"');
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, []);
  });
});

test("a skeleton with seen: a warning, as a skeleton is never compared with the app; a screen written in part may have one", () => {
  withProject("rough", (p) => {
    p.edit(S02, 'route: "#/themes",', 'route: "#/themes",\n  seen: "2026-12-09",');
    p.edit(S01, 'source: "app/home.js",', 'source: "app/home.js",\n  seen: "2026-12-09",');
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, ["WARN   S-02  has seen, but a skeleton is never compared with the app: remove seen"]);
  });
});
