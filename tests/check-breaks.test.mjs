// check.mjs on a spec that passes, broken one way at a time: what it catches, and what it can't.

import assert from "node:assert/strict";
import { test } from "node:test";
import { withProject } from "./helpers.mjs";

const S01 = "fermata/screens/S-01.js";
const S02 = "fermata/screens/S-02.js";

// [what is broken, fixture, the break, exit code, the one finding expected (null: none)]
const BREAKS = [
  ["a word of the spec's message", "literal",
    (p) => p.edit(S01, 'message: "이메일 형식이 아니에요"', 'message: "이메일 형식이 틀렸어요"'),
    1, /^ERROR +S-01 +outcome "bad-email": message not found in src\/pages\/login\.js/],
  ["the code's message", "literal",
    (p) => p.edit("src/pages/login.js", 'show("이메일 형식이 아니에요")', 'show("이메일 형식을 확인해 주세요")'),
    1, /^ERROR +S-01 +outcome "bad-email": message not found in src\/pages\/login\.js/],
  ["a message's from 30 lines off", "literal",
    (p) => p.edit(S01, 'from: "src/pages/login.js:6"', 'from: "src/pages/login.js:36"'),
    0, /^WARN +S-01 +outcome "bad-email": message is at line 6 now, not near src\/pages\/login\.js:36/],
  ["a message only in a file it doesn't cite", "literal",
    (p) => p.edit(S01, 'from: "src/pages/login.js:6"', 'from: "src/pages/seats.js:6"'),
    1, /^ERROR +S-01 +outcome "bad-email": message not found in src\/pages\/seats\.js/],
  ["a from in a file that doesn't exist", "literal",
    (p) => p.edit(S01, 'from: "src/pages/login.js:6"', 'from: "src/pages/signin.js:6"'),
    1, /^ERROR +S-01 +outcome "bad-email": from "src\/pages\/signin\.js:6": no such file/],
  ["a from past the end of its file", "literal",
    (p) => p.edit(S01, 'from: "src/pages/login.js:6"', 'from: "src/pages/login.js:99"'),
    1, /^ERROR +S-01 +outcome "bad-email": from "src\/pages\/login\.js:99": src\/pages\/login\.js has 38 lines/],
  ["a from at a note", "literal",
    (p) => { p.write("README.md", "# 좌석 예약\n이메일 형식이 아니에요\n"); p.edit(S01, 'from: "src/pages/login.js:6"', 'from: "README.md:2"'); },
    1, /^ERROR +S-01 +outcome "bad-email": from "README\.md:2" is a note/],
  ["an existing screen's outcome without from", "literal",
    (p) => p.edit(S02, ', from: "src/pages/seats.js:15"', ""),
    1, /^ERROR +S-02 +outcome "logout" has no from, want or unsure/],
  ["a planned message (want) that keeps a from", "literal",
    (p) => {
      p.edit(S01, '{ id: "ok",', '{ id: "locked", type: "failure", when: "5번 틀리면", message: "10분 뒤에 다시 로그인해 주세요", show: 4, from: "src/pages/login.js:10", want: "새로 추가" },\n        { id: "ok",');
      p.edit(S01, 'screen.outcome("short");', 'screen.outcome("short");\n      else if (screen.el(2).value === "x") screen.outcome("locked");');
    },
    1, /^ERROR +S-01 +outcome "locked": message not found in src\/pages\/login\.js: .*a planned message takes no from/],
  ["a go to another existing screen, the code writing the first one's address", "literal",
    (p) => p.edit(S01, 'go: "S-02"', 'go: "S-03"'),
    0, /^WARN +S-01 +outcome "ok": the cited code names S-02's route #\/seats, not S-03's route #\/seats\/:id/],
  // Can't be caught: the code writes the old address, which is no screen's now. Only the count says so.
  ["a screen's route in the spec", "literal",
    (p) => p.edit(S02, 'route: "#/seats"', 'route: "#/chairs"'),
    0, null],
  // Not caught: a placeholder stands for any text, so it stands for the code's fixed 3 too.
  ["fixed text in the code where the message has a placeholder", "literal",
    (p) => p.edit("src/pages/seat.js", "show(`남은 자리 ${s.left}개`);", 'show("남은 자리 3개");'),
    0, null],
  ["an outcome id used twice", "literal",
    (p) => p.edit(S01, '{ id: "sent",', '{ id: "short", type: "failure", when: "w", message: "이메일 형식이 아니에요", show: 4, from: "src/pages/login.js:6" },\n        { id: "sent",'),
    1, /^ERROR +S-01 +outcome "short" is used more than once/],
  ["a number with no item", "literal",
    (p) => p.edit(S01, 'data-n="5"', 'data-n="6"'),
    1, /^ERROR +S-01 +data-n="6" has no item/],
  ["a screen missing from index.html", "literal",
    (p) => p.edit("fermata/index.html", '  <script src="screens/S-03.js"></script>\n', ""),
    1, /^ERROR +index\.html +doesn't load screens\/S-03\.js/],
  ["flows.js listing a screen that isn't written", "literal",
    (p) => p.edit("fermata/flows.js", '"S-01", "S-02", "S-03"]', '"S-01", "S-02", "S-03", "S-09"]'),
    0, /^WARN +flows\.js +lists S-09, which isn't written yet/],
];

for (const [what, fixture, breakIt, code, finding] of BREAKS) {
  test(`broken: ${what}`, () => {
    withProject(fixture, (p) => {
      breakIt(p);
      const run = p.check();
      assert.equal(run.code, code, run.out);
      if (finding) {
        assert.ok(run.findings.some((line) => finding.test(line)), run.out);
        // A number with no item also leaves an item with no number; nothing else is found.
        assert.equal(run.findings.length, what === "a number with no item" ? 2 : 1, run.out);
      } else {
        assert.deepEqual(run.findings, [], run.out);
      }
    });
  });
}

test("a route changed in the spec shows only in the count of moves that can't be matched", () => {
  withProject("literal", (p) => {
    p.edit(S02, 'route: "#/seats"', 'route: "#/chairs"');
    assert.match(p.check().out, /moves: \d+ match the cited code, 1 can't be matched/);
  });
});

test("a part with a want of its own: its outcomes need no from, want or unsure of their own", () => {
  withProject("literal", (p) => {
    p.edit(S02, ', from: "src/pages/seats.js:15"', "");
    p.edit(S02, 'name: "로그아웃", kind: "link",', 'name: "로그아웃", kind: "link", want: "새로 추가",');
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, [], run.out);
  });
});
