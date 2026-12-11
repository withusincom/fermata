// check.mjs and the notes the user sent from the page (fermata/.serve/notes.json, kept by
// serve.mjs): one warning while some wait, first among the warnings, and nothing else changed.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { test } from "node:test";
import { SKILL, copyTree, withProject } from "./helpers.mjs";

const NOTES = "fermata/.serve/notes.json";
const PLACEHOLDER = "node <path to the fermata skill>/scripts/serve.mjs --notes fermata";
const note = (id) => ({ id, at: "2026-12-08T12:00:00.000Z", screen: "S-01", memo: `memo ${id}` });

test("notes waiting: one warning, first among the warnings, naming the command; still exit 0", () => {
  withProject("literal", (p) => {
    const before = p.check();
    assert.equal(before.code, 0, before.out);
    p.write(NOTES, JSON.stringify({ notes: [note(1), note(2), note(3)] }));
    p.write("fermata/notes.md", "# 3 notes from the spec page, waiting\n");
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.equal(run.findings.length, 1, run.out);
    assert.equal(run.warnings[0], `WARN   notes  3 notes from the page wait: ${PLACEHOLDER}`, "the skill is outside the project: a placeholder");
    assert.ok(!run.warnings[0].includes(homedir()) && !run.warnings[0].includes("/Users/"));
    // Every other line as before, the count of warnings aside.
    assert.deepEqual(run.lines.filter((line) => !line.startsWith("WARN") && !/^\d+ errors?, /.test(line)), before.lines.filter((line) => !/^\d+ errors?, /.test(line)));
    assert.equal(run.lines[1], run.warnings[0], "right after the first line, with no errors");
    assert.ok(run.lines.includes("0 errors, 1 warning"));
    assert.equal(run.lines.at(-1), before.lines.at(-1));
  });
});

test("one note: said in the singular; with errors, the warning comes first among the warnings, after the errors", () => {
  withProject("literal", (p) => {
    p.write(NOTES, JSON.stringify({ notes: [note(1)] }));
    p.edit("fermata/screens/S-01.js", "version: 1,", "version: 0,"); // an error
    p.edit("fermata/screens/S-01.js", 'go: "S-02"', 'go: "S-99"'); // a warning on S-01
    const run = p.check();
    assert.equal(run.code, 1, run.out);
    assert.match(run.warnings[0], /^WARN {3}notes {2}1 note from the page waits: /);
    assert.ok(run.warnings.length >= 2, run.out);
    const firstWarn = run.lines.findIndex((line) => line.startsWith("WARN"));
    assert.ok(firstWarn > 1 && run.lines.slice(1, firstWarn).every((line) => line.startsWith("ERROR")), run.out);
    assert.equal(run.lines[firstWarn], run.warnings[0]);
  });
});

test("no notes, no file, or a notes.md alone: the output is as it was", () => {
  withProject("literal", (p) => {
    const before = p.check();
    p.write(NOTES, '{ "notes": [] }\n');
    assert.deepEqual(p.check().lines, before.lines);
    p.write("fermata/notes.md", "# a stray notes.md\n");
    const run = p.check();
    assert.deepEqual(run.lines, before.lines);
    assert.equal(run.code, before.code);
  });
});

test("a notes file that can't be read: a warning that says so, and the check goes on", () => {
  withProject("literal", (p) => {
    const before = p.check();
    p.write(NOTES, "{ not json");
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.equal(run.findings.length, 1, run.out);
    assert.match(run.warnings[0], /^WARN {3}notes {2}can't read fermata\/\.serve\/notes\.json \(.+\); node <path to the fermata skill>\/scripts\/serve\.mjs --notes fermata says more$/);
    assert.equal(run.lines.at(-1), before.lines.at(-1));
    p.write(NOTES, '{ "list": [] }');
    assert.match(p.check().warnings[0], /can't read fermata\/\.serve\/notes\.json \(it should hold \{ "notes": \[\.\.\.\] \}\)/);
  });
});

test("the skill inside the project: the warning names it by its path there, and no folder of the user's", () => {
  withProject("literal", (p) => {
    copyTree(SKILL, p.path(".claude/skills/fermata"));
    p.write(NOTES, JSON.stringify({ notes: [note(1), note(2)] }));
    const run = spawnSync(process.execPath, [p.path(".claude/skills/fermata/scripts/check.mjs"), "fermata"], { cwd: p.root, encoding: "utf8" });
    assert.equal(run.status, 0, run.stdout);
    const line = run.stdout.split("\n").find((text) => text.startsWith("WARN   notes"));
    assert.equal(line, "WARN   notes  2 notes from the page wait: node .claude/skills/fermata/scripts/serve.mjs --notes fermata");
  });
});
