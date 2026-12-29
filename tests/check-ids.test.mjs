// check.mjs and a unit's id: RULE- and JOB- name units with no screen, an area's capitals a screen.
// A warning when the id doesn't fit the unit's kind, never an error; none on ids that fit, nor on a
// spec whose units are all S-NN, as specs written before these ids have them. And the prefixes of
// the entry pages: one warning when two start at screens of one prefix, one when S-NN screens stand
// beside prefixed ones, and one for the screens whose prefix is no entry page's.

import assert from "node:assert/strict";
import { readdirSync, rmSync } from "node:fs";
import { test } from "node:test";
import { withProject } from "./helpers.mjs";

const ON_A_SCREEN = 'RULE- and JOB- are for units with device "none": name a screen after its area, e.g. AUTH-01';
const WITH_NONE = "a unit with no screen should be named RULE-01 (the app's shared rules) or JOB-NN (work with no screen)";

// check.mjs on the spec fixture with its units renamed, in every file that names them: S-01 to S-03
// are phone screens, S-04 a desktop's, and S-05 a unit with no screen. `more` edits it further.
function renamed(ids, more = () => {}) {
  return withProject("spec", (p) => {
    const swap = (text) => text.replace(/\bS-\d+\b/g, (id) => ids[id] ?? id);
    for (const path of ["fermata/index.html", "fermata/flows.js"]) p.write(path, swap(p.read(path)));
    for (const name of readdirSync(p.path("fermata/screens"))) {
      const text = p.read(`fermata/screens/${name}`);
      rmSync(p.path("fermata/screens", name));
      p.write(`fermata/screens/${swap(name)}`, swap(text));
    }
    more(p);
    return p.check();
  });
}

test("screens named by area, and a unit with no screen named RULE-01 or JOB-NN: no findings", () => {
  for (const unit of ["RULE-01", "JOB-01", "JOB-12"]) {
    const run = renamed({ "S-01": "PLAN-01", "S-02": "PLAN-02", "S-03": "PLAN-03", "S-04": "MY-01", "S-05": unit });
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, [], run.out);
  }
});

test("a spec whose units are all S-NN, the one with no screen too: no findings", () => {
  const run = renamed({});
  assert.equal(run.code, 0, run.out);
  assert.deepEqual(run.findings, [], run.out);
});

test("RULE- or JOB- on a screen, a phone's, a desktop's or one with no device given: a warning each", () => {
  const run = renamed({ "S-01": "JOB-01", "S-03": "JOB-02", "S-04": "RULE-01" }, (p) => p.edit("fermata/screens/JOB-02.js", '  device: "phone",\n', ""));
  assert.equal(run.code, 0, run.out);
  assert.deepEqual(run.findings, ["JOB-01", "JOB-02", "RULE-01"].map((id) => `WARN   ${id}  ${ON_A_SCREEN}`), run.out);
});

test("an area's id, or any other, on a unit with no screen: a warning", () => {
  for (const id of ["PLAN-01", "RULES", "JOB-nightly", "rule-01"]) {
    const run = renamed({ "S-05": id });
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, [`WARN   ${id}  ${WITH_NONE}`], run.out);
  }
});

// check.mjs on the spec fixture renamed, and its flows.js as given: { entry page: [a feature's screens, …] }.
const paged = (ids, pages) => renamed(ids, (p) => p.write("fermata/flows.js", `fermata.flows(${JSON.stringify(Object.entries(pages).map(([name, features]) => ({
  name, features: features.map((screens, i) => ({ name: `${name} ${i + 1}`, status: "flow", screens })),
})), null, 2)});\n`));
const SHARED = (at, prefix) => `WARN   flows.js  entry pages ${at} start at screens of one prefix, ${prefix}-: give each entry page a prefix of its own, and its screens ids with it (version.mjs --rename)`;

test("two entry pages that start at different screens of one prefix: one warning a prefix; at the same screen, or with a prefix each, none", () => {
  const ids = { "S-01": "MAIN-01", "S-02": "MAIN-02", "S-03": "MAIN-03", "S-04": "MAIN-04", "S-05": "JOB-01" };
  const all = ["MAIN-01", "MAIN-02", "MAIN-03", "JOB-01"];
  const two = paged(ids, { Seats: [all], My: [["MAIN-04"]] });
  assert.equal(two.code, 0, two.out);
  assert.deepEqual(two.findings, [SHARED('"Seats" (MAIN-01), "My" (MAIN-04)', "MAIN")], two.out);
  // Three of them, one starting where another does: still one. What a unit with no screen or a shared
  // part starts isn't where the entry page starts.
  const three = paged({ ...ids, "S-03": "COMM-01" }, { Seats: [["MAIN-01", "MAIN-02"]], Again: [["MAIN-01"]], My: [["JOB-01"], ["COMM-01"], ["MAIN-04"]] });
  assert.deepEqual(three.findings, [SHARED('"Seats" (MAIN-01), "Again" (MAIN-01), "My" (MAIN-04)', "MAIN")], three.out);

  // Nothing moves to the fixture's S-04, which another entry page has to start at.
  const unreached = ["WARN   MAIN-04  can't be reached by clicking from an entry page"];
  assert.deepEqual(paged(ids, { Seats: [all], Again: [["MAIN-01", "MAIN-04"]] }).findings, unreached);
  assert.deepEqual(paged({ ...ids, "S-04": "MY-01" }, { Seats: [all], My: [["MY-01"]] }).findings, []);
  assert.deepEqual(paged({}, { Seats: [["S-01", "S-02", "S-03", "S-05"]], My: [["S-04"]] }).findings, [], "S isn't an entry page's prefix");
});

test("S-NN screens beside ones with an entry page's prefix: one warning; RULE-, JOB-, COMM- and units with no screen don't count", () => {
  const run = renamed({ "S-01": "PLAN-01", "S-04": "MY-01" });
  assert.equal(run.code, 0, run.out);
  assert.deepEqual(run.findings, [
    "WARN   screens  S-02, S-03 beside MY-01, PLAN-01: two kinds of ids in one spec. Give the S-NN ones their entry page's prefix too, all in one run of version.mjs --rename (see The screen file in references/format.md)",
  ], run.out);
  assert.deepEqual(renamed({ "S-03": "COMM-01", "S-05": "RULE-01" }).findings, [], "a shared part and the shared rules in a spec of S-NN");
  assert.deepEqual(renamed({ "S-01": "PLAN-01", "S-02": "PLAN-02", "S-03": "PLAN-03", "S-04": "MY-01" }).findings.filter((line) => line.includes("screens  ")), [], "only a unit with no screen is S-NN");
});

test("with two entry pages' prefixes, a screen whose prefix is neither: one warning for all such screens; with one entry page's alone, none", () => {
  const stray = (ids, start, desk) => paged(ids, { Start: [[start, ...["S-02", "S-03", "S-05"].map((id) => ids[id])]], Desk: [[desk]] });
  const said = (ids, are) => `WARN   screens  ${ids}: ${are} no entry page's (PLAN, MY). Give ${are === "its prefix is" ? "it" : "each"} the prefix of the entry page it mainly belongs to (version.mjs --rename), or add its entry page to flows.js`;
  const one = stray({ "S-01": "PLAN-01", "S-02": "PLAN-02", "S-03": "CMP-01", "S-04": "MY-01", "S-05": "JOB-01" }, "PLAN-01", "MY-01");
  assert.equal(one.code, 0, one.out);
  assert.deepEqual(one.findings, [said("CMP-01", "its prefix is")], one.out);
  const both = stray({ "S-01": "PLAN-01", "S-02": "SAVE-01", "S-03": "CMP-01", "S-04": "MY-01", "S-05": "RULE-01" }, "PLAN-01", "MY-01");
  assert.deepEqual(both.findings, [said("CMP-01, SAVE-01", "their prefixes are")], both.out);
  // One entry page with a prefix, the other starting at a unit with no screen alone.
  const ids = { "S-01": "PLAN-01", "S-02": "PLAN-02", "S-03": "CMP-01", "S-04": "PLAN-03", "S-05": "JOB-01" };
  assert.deepEqual(paged(ids, { Start: [["PLAN-01", "PLAN-02", "CMP-01"], ["PLAN-01", "PLAN-03"]], Jobs: [["JOB-01"]] }).findings, ["WARN   PLAN-03  can't be reached by clicking from an entry page"]);
});
