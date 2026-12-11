// What a part's row leaves out (partGaps): check.mjs warns about it on a detailed feature's
// screens, and the page draws the number of such a part as an open dashed circle on every screen;
// and what a screen's own block leaves out (screenGaps), its id dashed.
// The page is a classic script that can't import check.mjs, so each has the function; here the two
// are the same word for word, and give what format.md's A number is a row asks for. Whether the
// page's circles and check.mjs's warnings agree on a spec: browser/whole.test.mjs.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { SKILL } from "./helpers.mjs";

// A function as a file writes it, its lines set back to the left. Git on Windows may check the file out with \r\n line ends, so they are read as \n.
function functionIn(file, name, arg) {
  const text = readFileSync(join(SKILL, file), "utf8").replace(/\r\n/g, "\n");
  const m = text.match(new RegExp(`^( *)function ${name}\\(${arg}\\) \\{\\n[\\s\\S]*?\\n\\1\\}$`, "m"));
  assert.ok(m, `${file} has no ${name}`);
  return m[0].split("\n").map((line) => line.slice(m[1].length)).join("\n");
}

const CHECK = functionIn("scripts/check.mjs", "partGaps", "item");
const PAGE = functionIn("assets/runtime/fermata.js", "partGaps", "item");
const partGaps = new Function(`${CHECK}\nreturn partGaps;`)();
const CHECK_SCREEN = functionIn("scripts/check.mjs", "screenGaps", "def");
const PAGE_SCREEN = functionIn("assets/runtime/fermata.js", "screenGaps", "def");
const screenGaps = new Function(`${CHECK_SCREEN}\nreturn screenGaps;`)();

test("check.mjs and the page's runtime hold a part to its row with the same function", () => {
  assert.equal(PAGE, CHECK);
});

test("check.mjs and the page's runtime hold a screen's own block with the same function", () => {
  assert.equal(PAGE_SCREEN, CHECK_SCREEN);
});

test("a screen's own block is whole with no pre, or with a pre and an exception outcome or an na.exception", () => {
  const entry = { id: "signed-out", type: "exception", when: "opened signed out", go: "S-01" };
  const cases = [
    // [what, the screen, what it leaves out]
    ["no pre", { name: "Books" }, []],
    ["a blank pre", { pre: " " }, []],
    ["a pre as an empty list", { pre: [] }, []],
    ["a pre, and nothing for when it isn't true", { pre: "Signed in" }, ["exception"]],
    ["a pre as a list", { pre: ["Signed in", "A plan picked"] }, ["exception"]],
    ["an exception outcome", { pre: "Signed in", outcomes: [entry] }, []],
    ["an outcome of another type", { pre: "Signed in", outcomes: [{ ...entry, type: "info" }] }, ["exception"]],
    ["an na.exception", { pre: "Signed in", na: { exception: "Only a member gets here" } }, []],
    ["an na.exception with no reason", { pre: "Signed in", na: { exception: "" } }, ["exception"]],
    ["outcomes not a list", { pre: "Signed in", outcomes: entry }, ["exception"]],
    ["not a screen", "S-01", []],
  ];
  for (const [what, def, gaps] of cases) assert.deepEqual(screenGaps(def), gaps, what);
});

test("a row is whole with a desc and what its kind settles; else what it leaves out, in a functional spec's order", () => {
  const all = { failure: "Takes any text", back: "Nothing to give up", error: "Asks no server", exception: "Nothing blocks it" };
  const cases = [
    // [what, the part, what it leaves out]
    ["a part with nothing", {}, ["desc"]],
    ["a display that says what it does", { kind: "display", desc: "Shows the name" }, []],
    ["a blank desc", { kind: "display", desc: " " }, ["desc"]],
    ["a button that only moves", { kind: "button", desc: "Go on", outcomes: [{ type: "success", go: "S-02" }] }, []],
    ["a back move with a text still only moves", { kind: "button", desc: "Go back", outcomes: [{ type: "back", go: "S-01", text: "As it was" }] }, []],
    ["a move that says more processes", { kind: "button", desc: "Go on", outcomes: [{ type: "success", go: "S-02", text: "Saves first" }] },
      ["failure", "back", "error", "exception"]],
    ["a process, and no case settled", { kind: "toggle", desc: "Remind me", process: "Saves the choice" },
      ["success", "failure", "back", "error", "exception"]],
    ["each case an outcome or an na", { kind: "input", desc: "Find", rules: "Up to 50", process: ["Filters"], outcomes: [{ type: "success", text: "Matches stay" }], na: all }, []],
    ["an na with no reason settles nothing", { kind: "select", desc: "Pick", process: "Sorts", outcomes: [{ type: "success" }], na: { ...all, back: "" } }, ["back"]],
    ["a field with no rules", { kind: "input", desc: "Name" }, ["rules"]],
    ["a field's rules as an empty list", { kind: "input", desc: "Name", rules: [] }, ["rules"]],
    ["a list with data and an empty case", { kind: "list", desc: "Pick", data: "Titles", outcomes: [{ type: "empty", message: "None" }] }, []],
    ["a list whose empty case can't happen", { kind: "list", desc: "Pick", data: ["Titles"], na: { empty: "Always has some" } }, []],
    ["a list with neither", { kind: "list", desc: "Pick" }, ["data", "empty"]],
    ["a link that goes", { kind: "link", desc: "Help", outcomes: [{ type: "success", go: "S-09" }] }, []],
    ["a link whose text says where it goes", { kind: "link", desc: "Terms", outcomes: [{ type: "success", text: "The terms open in a new window" }] }, []],
    ["a link with no go and no text", { kind: "link", desc: "Help", outcomes: [{ type: "success", when: "pressed" }] }, ["go"]],
    ["a link with a blank text", { kind: "link", desc: "Help", outcomes: [{ type: "success", text: " " }] }, ["go"]],
    ["a link with no outcome", { kind: "link", desc: "Help" }, ["go"]],
    ["all of it left out", { kind: "list" }, ["desc", "data", "empty"]],
    ["not a part", "S-01", []],
  ];
  for (const [what, item, gaps] of cases) assert.deepEqual(partGaps(item), gaps, what);
});
