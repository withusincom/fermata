// check.mjs on moves of existing screens: a warning only on evidence that a move or its `from` is
// wrong, and a count of the moves it can't match.

import assert from "node:assert/strict";
import { test } from "node:test";
import { withProject } from "./helpers.mjs";

const SUMMARY = /^\d+ errors?, \d+ warnings?$/;

test("an app that writes its addresses out: every move matches, and no moves line", () => {
  withProject("literal", (p) => {
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, []);
    assert.equal(run.lines.at(-3), "0 errors, 0 warnings");
    assert.match(run.lines.at(-2), /^detail: /);
    assert.match(run.lines.at(-1), /^existing screens: 3 /);
    assert.ok(!run.out.includes("moves:"));
  });
});

test("an app that puts its addresses together: no warnings, the moves it can't match counted", () => {
  withProject("assembled", (p) => {
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    // Among them: "#1" + paneHash() for #1/:theme/list, "#1b1b1b" for #1, a line that writes #saved and #saved-tags.
    assert.deepEqual(run.findings, []);
    assert.match(run.lines.at(-4), SUMMARY);
    assert.match(run.lines.at(-3), /^moves: 1 match the cited code, 3 can't be matched\b/);
    assert.match(run.lines.at(-2), /^detail: /);
    assert.match(run.lines.at(-1), /^existing screens: 4 /);
  });
});

test("a go to another screen, where the code right after the cited line writes the first one's address", () => {
  withProject("literal", (p) => {
    // login.js:13 shows the welcome message; line 14 goes to #/seats.
    p.edit("fermata/screens/S-01.js", 'from: "src/pages/login.js:13", go: "S-02"', 'from: "src/pages/login.js:13", go: "S-03"');
    const run = p.check();
    assert.equal(run.code, 0);
    assert.equal(run.findings.length, 1, run.out);
    assert.match(run.warnings[0], /S-01 +outcome "ok": the cited code names S-02's route #\/seats, not S-03's route #\/seats\/:id/);
  });
});

test("the target's address written out elsewhere in a cited file: a warning with its line", () => {
  withProject("assembled", (p) => {
    p.edit("fermata/screens/S-03.js", 'from: ["app/main.js:34", "app/main.js:65"]', 'from: "app/main.js:34"');
    const run = p.check();
    assert.equal(run.findings.length, 1, run.out);
    assert.match(run.warnings[0], /S-03 +outcome "tags": S-04's route #saved-tags isn't near app\/main\.js:34; it is at line 65/);
  });
});

test("code that names two other screens doesn't say which the move takes: no warning", () => {
  withProject("assembled", (p) => {
    // Line 12 writes both #saved-tags and #saved.
    p.edit("fermata/screens/S-01.js", 'from: ["app/main.js:32", "app/main.js:13"]', 'from: "app/main.js:12"');
    const run = p.check();
    assert.deepEqual(run.findings, []);
    assert.match(run.out, /moves: 1 match the cited code, 3 can't be matched/);
  });
});

test("an address the code compares with isn't where it goes", () => {
  withProject("literal", (p) => {
    // S-02's logout (to S-01) now cites a line that only compares with S-03's address.
    p.edit("src/pages/seats.js", 'location.hash = "#/login";', 'if (location.hash !== "#/seats/1") location.hash = next;');
    const run = p.check();
    assert.deepEqual(run.findings, [], run.out);
    assert.match(run.out, /moves: \d+ match the cited code, 1 can't be matched/);
  });
});

test("a route definition (path: …) isn't where a move goes", () => {
  withProject("literal", (p) => {
    p.edit("src/pages/seats.js", 'location.hash = "#/login";', "location.hash = ROUTES.login.path;");
    // Past the 5 lines around the cited line 15.
    p.write("src/pages/seats.js", `${p.read("src/pages/seats.js")}${"\n".repeat(6)}const ROUTES = {\n  login: { path: "#/login" },\n};\n`);
    const run = p.check();
    assert.deepEqual(run.findings, [], run.out);
    assert.match(run.out, /moves: \d+ match the cited code, 1 can't be matched/);
  });
});

test("a string joined with more (\"#1\" + rest) isn't the address #1", () => {
  withProject("assembled", (p) => {
    // Line 13 writes "#1" + paneHash(); #1 is S-01's route, and the move is S-03's.
    p.edit("fermata/screens/S-03.js", 'go: "S-04", from: ["app/main.js:34", "app/main.js:65"]', 'go: "S-02", from: "app/main.js:13"');
    const run = p.check();
    assert.ok(!run.findings.some((line) => line.includes('outcome "tags"')), run.out);
    assert.match(run.out, /0 match the cited code, 4 can't be matched/);
  });
});

test("the code that runs on from a cited line ends at its block, a blank line or new markup", () => {
  withProject("literal", (p) => {
    p.write("src/pages/menu.jsx", [
      'import { toast } from "../ui.js";',
      "",
      "export const Menu = ({ signOut }) => (",
      "  <nav>",
      "    <button onClick={signOut}>로그아웃</button>",
      '    <a href="#/seats">좌석</a>',
      "  </nav>",
      ");",
      "",
      'export const bye = () => toast("또 만나요");',
      "",
      'export const toSeats = () => { location.hash = "#/seats"; };',
      "export function leave() {",
      '  toast("나갔어요");',
      "}",
      'export function stay() { location.hash = "#/seats"; }',
      "",
    ].join("\n"));
    // Three moves to S-01, cited at lines 5, 10 and 14. Right past where each one's code ends (new
    // markup, a blank line, the end of its block), a line goes to S-02.
    const moves = [5, 10, 14].map((line) => `{ id: "out-${line}", type: "success", when: "w", go: "S-01", from: "src/pages/menu.jsx:${line}" }`);
    p.edit("fermata/screens/S-03.js", 'from: "src/pages/seat.js:10" }]', `from: "src/pages/seat.js:10" }, ${moves.join(", ")}]`);
    p.edit("fermata/screens/S-03.js", 'screen.outcome("back"));', `screen.outcome("back"));\n    screen.on(1, "dblclick", () => { ${[5, 10, 14].map((line) => `screen.outcome("out-${line}");`).join(" ")} });`);
    const run = p.check();
    assert.deepEqual(run.findings, [], run.out);
    assert.match(run.out, /3 can't be matched/);
  });
});

test("the screen's own address in the cited code is where it is now, not where it goes", () => {
  withProject("literal", (p) => {
    p.edit("src/pages/seats.js", 'location.hash = "#/login";', 'history.replaceState(null, "", "#/seats"); go("login");');
    const run = p.check();
    assert.deepEqual(run.findings, [], run.out);
    assert.match(run.out, /1 can't be matched/);
  });
});

test("an address elsewhere only counts where a string starts with it, not in a comment", () => {
  withProject("literal", (p) => {
    p.write("src/pages/login.js", `${p.read("src/pages/login.js")}// 좌석 주소는 #/seats/<번호> 꼴이다.\n`);
    p.edit("fermata/screens/S-02.js", 'go: "S-03", from: "src/pages/seats.js:9"', 'go: "S-03", from: "src/pages/login.js:30"');
    const run = p.check();
    assert.deepEqual(run.findings, [], run.out);
    assert.match(run.out, /1 can't be matched/);
  });
});

test("a route with no letter in its fixed text (#:page) isn't looked for elsewhere: any \"#…\" would fit", () => {
  withProject("assembled", (p) => {
    // S-02's home move cites main.js:31; the file has "#1b1b1b" on line 3.
    p.edit("fermata/screens/S-01.js", 'route: "#1"', 'route: "#:page"');
    const run = p.check();
    assert.deepEqual(run.findings, [], run.out);
  });
});

test("a route that is a bare name (Login) isn't looked for elsewhere: it is as often a title", () => {
  withProject("literal", (p) => {
    p.edit("fermata/screens/S-01.js", 'route: "#/login"', 'route: "Login"');
    p.edit("src/pages/seats.js", 'location.hash = "#/login";', "navigate(next);");
    p.write("src/pages/seats.js", `${p.read("src/pages/seats.js")}${"\n".repeat(6)}document.title = "Login";\n`);
    const run = p.check();
    assert.deepEqual(run.findings, [], run.out);
    assert.match(run.out, /1 can't be matched/);
  });
});

test("a Korean address matches whether the spec or the code is saved decomposed (NFD)", () => {
  withProject("literal", (p) => {
    p.edit("src/pages/login.js", 'location.hash = "#/seats";', 'location.hash = "#/좌석";');
    p.edit("fermata/screens/S-02.js", 'route: "#/seats"', `route: "${"#/좌석".normalize("NFD")}"`);
    const run = p.check();
    assert.deepEqual(run.findings, [], run.out);
    assert.ok(!run.out.includes("moves:"), run.out);
  });
});

test("the moves line goes between the totals and the detail and existing screens lines; the existing screens line stays last", () => {
  withProject("assembled", (p) => {
    p.edit("fermata/screens/S-02.js", 'message: "Kept. Find it under Saved"', 'message: "Kept. Find it in Saved"');
    const run = p.check();
    assert.equal(run.code, 1);
    assert.equal(run.lines.at(-4), "1 error, 0 warnings");
    assert.match(run.lines.at(-3), /^moves: /);
    assert.match(run.lines.at(-2), /^detail: /);
    assert.match(run.lines.at(-1), /^existing screens: /);
  });
});
