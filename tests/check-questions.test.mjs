// check.mjs and the questions a spec asks (`unsure`): a question, { text, choices } with two to
// four different choices (and risky: true for one to answer before building, nothing else), or a
// list of them, on a screen, a part or an outcome; counted by their
// texts, not their choices; a question asked twice in one place warned about, as an answer from
// the page names its question by its text.

import assert from "node:assert/strict";
import { test } from "node:test";
import { withProject } from "./helpers.mjs";

const S01 = "fermata/screens/S-01.js";
const PART = 'rules: "8자 이상", from: "src/pages/login.js:9"';
const OUTCOME = 'how: "\'abc\' 입력 뒤 로그인"';
const SCREEN = 'url: "/#/login",';
const q = JSON.stringify;
const LOCK = { text: "CLAUDE.md: 5번 틀리면 잠금 / 코드: 잠금 없음 — 어느 쪽이 맞나요?", choices: ["지금처럼 잠그지 않는다 (추천)", "5번 틀리면 잠근다 (CLAUDE.md)"] };
const lastLine = (n) => `existing screens: 3 (checked in the app 0, from code only 3) · planned changes 0 · to confirm ${n}`;

test("{ text, choices } passes on a part, an outcome and the screen, alone or in a list with strings; each question counts once", () => {
  withProject("literal", (p) => {
    p.edit(S01, PART, `${PART}, unsure: ${q(LOCK)}`);
    p.edit(S01, OUTCOME, `${OUTCOME}, unsure: [${q({ text: "@만 보나요?", choices: ["@만 본다", "형식을 다 본다", "보지 않는다", "서버가 본다"] })}, "다른 안내가 있나요?"]`);
    p.edit(S01, SCREEN, `${SCREEN}\n  unsure: [${q({ text: "누가 보나요?", choices: ["모두", "가입한 사람만"] })}],`);
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, []);
    assert.equal(run.lines.at(-1), lastLine(4));
  });
});

test("a question to answer before building, { text, choices, risky: true }, passes and counts as any other", () => {
  withProject("literal", (p) => {
    p.edit(S01, PART, `${PART}, unsure: [${q({ ...LOCK, risky: true })}, "다른 질문?"]`);
    p.edit(S01, SCREEN, `${SCREEN}\n  unsure: ${q({ text: "누가 보나요?", choices: ["가입한 사람만", "모두"], risky: true })},`);
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, []);
    assert.equal(run.lines.at(-1), lastLine(3));
  });
});

test("a question in any other form is an error that says the forms it takes", () => {
  const ERROR = "unsure must be a question, or { text, choices } with 2 to 4 different choices (and risky: true for one to answer before building), or a list of them";
  const bad = [
    ["one choice", { text: "어느 쪽?", choices: ["이쪽"] }],
    ["five choices", { text: "어느 쪽?", choices: ["1", "2", "3", "4", "5"] }],
    ["no choices", { text: "어느 쪽?" }],
    ["choices not a list", { text: "어느 쪽?", choices: "이쪽, 저쪽" }],
    ["an empty text", { text: " ", choices: ["이쪽", "저쪽"] }],
    ["no text", { choices: ["이쪽", "저쪽"] }],
    ["an empty choice", { text: "어느 쪽?", choices: ["이쪽", ""] }],
    ["the same choice twice", { text: "어느 쪽?", choices: ["이쪽", "이쪽 "] }],
    ["a key it doesn't know", { text: "어느 쪽?", choices: ["이쪽", "저쪽"], pick: "이쪽" }],
    ["risky but not true", { text: "환불할까요?", choices: ["하지 않는다", "한다"], risky: "yes" }],
    ["risky false", { text: "환불할까요?", choices: ["하지 않는다", "한다"], risky: false }],
    ["risky with no choices", { text: "환불할까요?", risky: true }],
    ["a bad one in a list", ["어느 쪽?", { text: "저쪽?", choices: ["예"] }]],
    ["an empty list", []],
  ];
  for (const [what, value] of bad) {
    withProject("literal", (p) => {
      p.edit(S01, PART, `${PART}, unsure: ${q(value)}`);
      const run = p.check();
      assert.equal(run.code, 1, `${what}: ${run.out}`);
      assert.deepEqual(run.errors, [`ERROR  S-01  item 2: ${ERROR}`], what);
    });
  }
  withProject("literal", (p) => {
    p.edit(S01, OUTCOME, `${OUTCOME}, unsure: { text: "어느 쪽?", choices: [1, 2] }`);
    p.edit(S01, SCREEN, `${SCREEN}\n  unsure: { text: "", choices: ["이쪽", "저쪽"] },`);
    const run = p.check();
    assert.deepEqual(run.errors, [`ERROR  S-01  ${ERROR}`, `ERROR  S-01  outcome "bad-email": ${ERROR}`]);
  });
});

test("a question asked twice in one place, as a string or by its text, gets a warning; in two places, none", () => {
  withProject("literal", (p) => {
    p.edit(S01, PART, `${PART}, unsure: [${q(LOCK)}, ${q(LOCK.text)}, "다른 질문?"]`);
    p.edit(S01, OUTCOME, `${OUTCOME}, unsure: [${q(LOCK.text)}]`);
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.warnings, [`WARN   S-01  item 2: unsure asks ${q(LOCK.text)} more than once: an answer from the page names its question by its text`]);
    assert.equal(run.lines.at(-1), lastLine(4));
  });
});

test("the detail line counts a question by its text, as a string, and never its choices", () => {
  const long = (word) => Array(70).fill(word).join(" "); // past 120 characters
  const detail = (value) => withProject("literal", (p) => {
    p.edit(S01, PART, `${PART}, unsure: ${q(value)}`);
    return p.check().lines.find((line) => line.startsWith("detail:"));
  });
  const asString = detail(long("질문"));
  assert.match(asString, / · 1 of \d+ texts is longer than 120 characters$/);
  assert.equal(detail({ text: long("질문"), choices: [long("하나"), long("둘")] }), asString);
  assert.equal(detail({ text: "짧은 질문", choices: [long("하나"), long("둘")] }), detail("짧은 질문"));
});
