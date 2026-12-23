// check.mjs and a unit's id: RULE- and JOB- name units with no screen, an area's capitals a screen.
// A warning when the id doesn't fit the unit's kind, never an error; none on ids that fit, nor on a
// spec whose units are all S-NN, as specs written before these ids have them.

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
