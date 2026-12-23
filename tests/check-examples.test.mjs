// check.mjs on the examples shipped with the repo: the same result as before (0 errors, 2 warnings,
// both about CLUB-03, which the examples leave unwritten), then the line counting what says little;
// the shared rules unit (RULE-01), with no pre, among the screens with none.

import assert from "node:assert/strict";
import { join } from "node:path";
import { test } from "node:test";
import { loadSpecFile } from "../skills/fermata/scripts/sandbox.mjs";
import { REPO, script } from "./helpers.mjs";

for (const example of ["book-club", "book-club-en"]) {
  test(`examples/${example}`, () => {
    const run = script("check.mjs", [`examples/${example}`], REPO);
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.lines.slice(-2), [
      "0 errors, 2 warnings",
      "detail: 1 of 3 buttons, fields, dropdowns and toggles only moves, with no text or process · 2 of 3 screens have no pre",
    ]);
    const findings = run.lines.filter((line) => /^(ERROR|WARN)/.test(line));
    assert.match(findings[0], /^WARN +flows\.js +lists CLUB-03, which isn't written yet/);
    assert.match(findings[1], /^WARN +CLUB-02 +outcome "write" goes to CLUB-03, which isn't written yet/);
  });
}

// The examples of an app that already exists, with a drafted change: no findings, and the line
// counting existing screens (the shared rules unit, RULE-01, from code only among them), planned
// changes and what is left to confirm.
for (const example of ["seat-booking", "seat-booking-en"]) {
  test(`examples/${example}`, () => {
    const run = script("check.mjs", [`examples/${example}/fermata`], REPO);
    assert.equal(run.code, 0, run.out);
    assert.ok(run.lines.includes("0 errors, 0 warnings"), run.out);
    assert.equal(run.lines.at(-1), "existing screens: 7 (checked in the app 3, from code only 4) · planned changes 6 · to confirm 1");
  });
}

// Each example's first entry page holds the shared rules alone: one feature, one unit with no
// screen, whose numbers are rules.
for (const [example, dir, entry, feature] of [
  ["book-club", "examples/book-club", "공통", "공통 규칙"],
  ["book-club-en", "examples/book-club-en", "Shared", "Shared rules"],
  ["seat-booking", "examples/seat-booking/fermata", "공통", "공통 규칙"],
  ["seat-booking-en", "examples/seat-booking-en/fermata", "Shared", "Shared rules"],
]) {
  test(`examples/${example}: the shared rules unit, first`, () => {
    const flows = loadSpecFile(join(REPO, dir, "flows.js")).calls.flows[0];
    assert.equal(flows[0].name, entry);
    assert.equal(flows[0].features.length, 1);
    assert.equal(flows[0].features[0].name, feature);
    assert.equal(flows[0].features[0].screens.length, 1);
    const id = flows[0].features[0].screens[0];
    assert.equal(id, "RULE-01");
    const { def } = loadSpecFile(join(REPO, dir, "screens", `${id}.js`)).calls.screen[0];
    assert.equal(def.name, feature);
    assert.equal(def.device, "none");
    assert.ok(Object.keys(def.items).length >= 3);
    for (const other of flows.slice(1)) assert.ok(other.features.every((f) => !f.screens.includes(id)), `${id} only under ${entry}`);
  });
}
