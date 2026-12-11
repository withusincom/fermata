// check.mjs and what a spec says of what happens: a screen's `pre`, a part's `process`, the outcome
// types `error` and `exception`, and a feature's `goal` in flows.js, each checked for its shape; the
// evidence rules of an existing screen on them; and one line counting the parts that only move,
// the screens with no `pre` and the texts longer than 120 characters, never a warning on each.

import assert from "node:assert/strict";
import { test } from "node:test";
import { withProject } from "./helpers.mjs";

const S01 = "fermata/screens/S-01.js";
const S02 = "fermata/screens/S-02.js";
const S03 = "fermata/screens/S-03.js";
const DETAIL = /^detail: /;

test("pre, process and goal written right, and the new outcome types: no findings", () => {
  withProject("spec", (p) => {
    const before = p.check();
    p.edit(S01, '  purpose: "Pick a plan and give it a name to save it under.",\n', '  purpose: "Pick a plan and give it a name to save it under.",\n  pre: ["Signed in", "A plan on offer"],\n');
    p.edit(S03, '  purpose: "The plans side by side.",\n', '  purpose: "The plans side by side.",\n  pre: "Two plans picked",\n');
    p.edit(S01, 'name: "Next", kind: "button", from: "app/start.js:4",', 'name: "Next", kind: "button", from: "app/start.js:4", process: ["Keeps the name", "Asks the server for the plan"],');
    p.edit(S02, '{ id: "failed", type: "failure"', '{ id: "failed", type: "error"');
    p.edit(S02, 'outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-01", from: "app/saved.js:15" }]',
      'outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-01", from: "app/saved.js:15" }, { id: "twice", type: "exception", when: "pressed twice", text: "The second press does nothing", from: "app/saved.js:15" }]');
    p.edit(S02, 'screen.on(4, "click", () => screen.outcome("back"));', 'screen.on(4, "click", () => screen.outcome("back"));\n    if (screen.state === "same") screen.outcome("twice");');
    p.edit("fermata/flows.js", '{ name: "Save a plan", status: "flow"', '{ name: "Save a plan", goal: "Keep a plan to come back to", status: "flow"');
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, before.findings, run.out);
  });
});

test("pre, process or goal of the wrong shape: an error each, saying what it takes", () => {
  withProject("spec", (p) => {
    p.edit(S01, '  purpose: "Pick a plan and give it a name to save it under.",\n', '  purpose: "Pick a plan and give it a name to save it under.",\n  pre: ["Signed in", ""],\n');
    p.edit(S03, '  purpose: "The plans side by side.",\n', '  purpose: "The plans side by side.",\n  pre: [],\n');
    p.edit(S01, 'name: "Next", kind: "button", from: "app/start.js:4",', 'name: "Next", kind: "button", from: "app/start.js:4", process: 3,');
    p.edit("fermata/flows.js", '{ name: "Save a plan", status: "flow"', '{ name: "Save a plan", goal: " ", status: "flow"');
    const run = p.check();
    assert.equal(run.code, 1, run.out);
    assert.deepEqual(run.errors, [
      'ERROR  flows.js  feature "Save a plan": goal must be a non-empty string: what the user gets from it, in one line',
      "ERROR  S-01  pre must be a non-empty string, or a list of them",
      "ERROR  S-01  item 2: process must be a non-empty string, or a list of them",
      "ERROR  S-03  pre must be a non-empty string, or a list of them",
    ]);
  });
});

test("an outcome type it doesn't know lists the types, error and exception among them", () => {
  withProject("spec", (p) => {
    p.edit(S02, '{ id: "failed", type: "failure"', '{ id: "failed", type: "crash"');
    const run = p.check();
    assert.deepEqual(run.errors, ['ERROR  S-02  outcome "failed": type "crash" isn\'t one of success, failure, error, exception, loading, empty, other, back, info']);
  });
});

test("on an existing screen, an error or exception outcome needs from, want or unsure, and so does a part with only a process", () => {
  withProject("spec", (p) => {
    p.edit(S02, '{ id: "failed", type: "failure", when: "the save fails", message: "Couldn\'t save", show: 3, from: "app/saved.js:12",',
      '{ id: "failed", type: "error", when: "the save fails", message: "Couldn\'t save", show: 3,');
    p.edit(S02, 'outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-01", from: "app/saved.js:15" }]',
      'outcomes: [{ id: "back", type: "back", when: "pressed", go: "S-01", from: "app/saved.js:15" }, { id: "twice", type: "exception", when: "pressed twice", text: "Nothing more" }]');
    p.edit(S02, 'screen.on(4, "click", () => screen.outcome("back"));', 'screen.on(4, "click", () => screen.outcome("back"));\n    screen.on(4, "dblclick", () => screen.outcome("twice"));');
    p.edit(S02, '3: { name: "Error", kind: "message", from: "app/saved.js:5" },', '3: { name: "Error", kind: "message", process: "Clears itself after 3 s" },');
    const run = p.check();
    assert.equal(run.code, 1, run.out);
    assert.deepEqual(run.errors, [
      'ERROR  S-02  outcome "failed" has no from, want or unsure: say where the code does it, mark it as planned (want), or ask',
      "ERROR  S-02  item 3 has rules, default, data or process but no from, want or unsure: say where the code does it, mark it as planned (want), or ask",
      'ERROR  S-02  outcome "twice" has no from, want or unsure: say where the code does it, mark it as planned (want), or ask',
    ]);

    // A planned processing and a planned outcome: a want, and no from.
    p.edit(S02, 'process: "Clears itself after 3 s" },', 'process: "Clears itself after 3 s", want: "New: today it stays" },');
    p.edit(S02, '{ id: "failed", type: "error", when: "the save fails", message: "Couldn\'t save", show: 3,', '{ id: "failed", type: "error", when: "the save fails", message: "Couldn\'t save", show: 3, from: "app/saved.js:12",');
    p.edit(S02, 'text: "Nothing more" }', 'text: "Nothing more", want: "New" }');
    assert.deepEqual(p.check().errors, []);
  });
});

test("one line counts the parts that act and only move, and the screens with no pre, between the totals and the existing screens line", () => {
  withProject("spec", (p) => {
    // S-01's Next only moves; Compare is a link, Plans a list: neither counted. S-05, a unit with
    // no screen, has items: it counts among the screens.
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, []);
    assert.deepEqual(run.lines.slice(-3), [
      "0 errors, 0 warnings",
      "detail: 1 of 3 buttons, fields, dropdowns and toggles only moves, with no text or process · 5 of 5 screens have no pre",
      "existing screens: 3 (checked in the app 0, from code only 3) · planned changes 2 · to confirm 0",
    ]);

    // A text on the move, or a process: it says what it does.
    p.edit(S01, 'when: "pressed", go: "S-02", from: "app/start.js:9" }', 'when: "pressed", text: "The plan is kept under the name", go: "S-02", from: "app/start.js:9" }');
    assert.equal(p.check().lines.find((line) => DETAIL.test(line)), "detail: 5 of 5 screens have no pre");
  });
});

test("the detail line counts the texts longer than 120 characters among those the page shows a sentence a line, each line of a list on its own", () => {
  withProject("spec", (p) => {
    const cut = (n) => "Keeps the plan. ".repeat(8).slice(0, n);
    const korean = "저장한 이름이 목록 맨 위에 나온다. ".repeat(6).trim(); // 125 characters
    // S-01's data, a line before: one line of 121 characters and one of 120; S-02's outcome text,
    // none before: one of 125. The spec had 9 texts: 5 purposes, a data, a rules and 2 wants.
    p.edit(S01, 'data: "The plans on offer",', `data: [${JSON.stringify(cut(121))}, ${JSON.stringify(cut(120))}],`);
    p.edit(S02, 'when: "pressed", message: "Saved {name}",', `when: "pressed", text: ${JSON.stringify(korean)}, message: "Saved {name}",`);
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, []);
    assert.equal(run.lines.find((line) => DETAIL.test(line)),
      "detail: 1 of 3 buttons, fields, dropdowns and toggles only moves, with no text or process · 5 of 5 screens have no pre · 2 of 11 texts are longer than 120 characters");

    // One long text: "is".
    p.edit(S02, `text: ${JSON.stringify(korean)}, `, "");
    assert.match(p.check().lines.find((line) => DETAIL.test(line)), / · 1 of 10 texts is longer than 120 characters$/);
  });
});

test("with every part saying what it does and every screen its pre, no detail line", () => {
  withProject("spec", (p) => {
    for (const [file, purpose] of [
      [S01, "Pick a plan and give it a name to save it under."],
      [S02, "Says the plan was saved, or that it couldn't be."],
      [S03, "The plans side by side."],
      ["fermata/screens/S-04.js", "What the staff watch."],
      ["fermata/screens/S-05.js", "Drops the plans no one saved."],
    ]) {
      p.edit(file, `  purpose: ${JSON.stringify(purpose)},\n`, `  purpose: ${JSON.stringify(purpose)},\n  pre: "Signed in",\n`);
    }
    p.edit(S01, 'name: "Next", kind: "button", from: "app/start.js:4",', 'name: "Next", kind: "button", from: "app/start.js:4", process: "Keeps the name",');
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.ok(!run.lines.some((line) => DETAIL.test(line)), run.out);
  });
});
