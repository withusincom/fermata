// check.mjs on messages: code that reads on screen as the spec's message matches it; code that
// reads otherwise (another quote mark, case, spacing) doesn't.

import assert from "node:assert/strict";
import { test } from "node:test";
import { withProject } from "./helpers.mjs";

const NFD = "비밀번호는 8자 이상이에요".normalize("NFD");

// [outcome id, the spec's message, the code file, its text, the line cited, whether it matches]
const CASES = [
  ["jsx-apos", "Couldn't load the books", "a.jsx", "export default () => <p>Couldn&apos;t load the books</p>;\n", 1, true],
  ["jsx-39", "Couldn't load the books", "b.jsx", "export default () => <p>Couldn&#39;t load the books</p>;\n", 1, true],
  ["rsquo", "Don’t have an account?", "c.jsx", "export default () => <p>Don&rsquo;t have an account?</p>;\n", 1, true],
  ["dec", "Don’t have an account?", "d.html", "<p>Don&#8217;t have an account?</p>\n", 1, true],
  ["hex", "Don’t have an account?", "e.html", "<p>Don&#x2019;t have an account?</p>\n", 1, true],
  ["named", "Saved — see you… © Clips", "f.html", "<p>Saved &mdash; see you&hellip; &copy; Clips</p>\n", 1, true],
  ["u", "Don’t have an account?", "g.jsx", 'export default () => <p>{"Don\\u2019t have an account?"}</p>;\n', 1, true],
  ["u-brace", "Don’t have an account?", "h.js", 'show("Don\\u{2019}t have an account?");\n', 1, true],
  ["x", "Café open", "i.js", 'show("Caf\\xe9 open");\n', 1, true],
  ["properties", "비밀번호는 8자 이상이에요", "j.properties", "login.short=\\ube44\\ubc00\\ubc88\\ud638\\ub294 8\\uc790 \\uc774\\uc0c1\\uc774\\uc5d0\\uc694\n", 1, true],
  ["concat", "Couldn't load the books", "k.js", 'show("Couldn\'t load " + "the books");\n', 1, true],
  ["concat-lines", "Couldn't load the books", "l.js", 'show(\n  "Couldn\'t load " +\n    \'the books\'\n);\n', 1, true],
  ["tags", "Join the club today", "m.jsx", 'export default () => <p>Join <strong>the</strong> <span className="hl">club</span> <em>today</em></p>;\n', 1, true],
  ["link", "Read the terms first", "m2.jsx", 'export default () => <p>Read the <a href="/terms">terms</a> first</p>;\n', 1, true],
  ["br", "Join the club today", "n.html", "<p>Join the club<br/>today</p>\n", 1, true],
  ["jsx-space", "Join the club today", "o.jsx", 'export default () => (\n  <p>\n    Join the{" "}\n    <b>club</b> today\n  </p>\n);\n', 3, true],
  ["template", "{name}님, 환영해요", "p.js", "show(`${name}님, 환영해요`);\n", 1, true],
  ["i18next", "{name}님, 환영해요", "q.json", '{ "hi": "{{name}}님, 환영해요" }\n', 1, true],
  ["printf", "남은 자리 {n}개", "r.c", 'printf("남은 자리 %d개", n);\n', 1, true],
  ["crlf", "이메일 형식이 아니에요", "s.js", '// a\r\n// b\r\nshow("이메일 형식이\r\n  아니에요");\r\n', 3, true],
  ["bom", "이메일 형식이 아니에요", "t.js", '\ufeffshow("이메일 형식이 아니에요");\n', 1, true],
  ["nbsp", "이메일 형식이 아니에요", "u.js", 'show("이메일\u00a0형식이 아니에요");\n', 1, true],
  ["nbsp-entity", "이메일 형식이 아니에요", "v.html", "<p>이메일&nbsp;형식이 아니에요</p>\n", 1, true],
  ["nfd-code", "비밀번호는 8자 이상이에요", "w.js", `show("${NFD}");\n`, 1, true],
  ["nfd-spec", NFD, "x.js", 'show("비밀번호는 8자 이상이에요");\n', 1, true],
  ["straight-quote", "Don't have an account?", "y.jsx", "export default () => <p>Don&rsquo;t have an account?</p>;\n", 1, false],
  ["case", "don’t have an account?", "z.jsx", "export default () => <p>Don&rsquo;t have an account?</p>;\n", 1, false],
  ["word-space", "이메일형식이 아니에요", "za.js", 'show("이메일 형식이 아니에요");\n', 1, false],
  ["joined", "Couldn't load the books", "zb.js", 'show("Couldn\'t load" + "the books");\n', 1, false],
  ["entity-kept", "Tom &amp; Jerry", "zc.html", "<p>Tom &amp; Jerry</p>\n", 1, false],
];

function spec(cases) {
  const outcomes = cases.map(([id, message, name, , line]) => ({ id, type: "info", when: "w", message, from: `src/${name}:${line}` }));
  return `fermata.screen("S-01", {
  name: "Messages", purpose: "One outcome per case.", device: "phone", version: 1, updated: "2026-12-08",
  source: "src/a.jsx",
  html: \`<button type="button" class="wf-button" data-n="1">x</button>\`,
  items: { 1: { name: "x", kind: "button", outcomes: ${JSON.stringify(outcomes)} } },
  setup(screen) {
${cases.map(([id]) => `    screen.outcome(${JSON.stringify(id)});`).join("\n")}
  },
});
`;
}

function files(cases) {
  const out = {
    "fermata/index.html": '<!doctype html>\n<html lang="en">\n<head><link rel="stylesheet" href="runtime/fermata.css"></head>\n<body>\n<script src="runtime/fermata.js"></script>\n<script src="screens/S-01.js"></script>\n</body>\n</html>\n',
    "fermata/screens/S-01.js": spec(cases),
  };
  for (const [, , name, text] of cases) out[`src/${name}`] = text;
  return out;
}

function checkCases(cases) {
  withProject(null, (p) => {
    const run = p.check();
    for (const [id, message, name, , , matches] of cases) {
      const finding = run.findings.find((line) => line.includes(`outcome "${id}"`));
      if (matches) assert.equal(finding, undefined, `${id}: ${JSON.stringify(message)} in src/${name}`);
      else assert.match(finding || "", /^ERROR .*message not found/, `${id}: ${JSON.stringify(message)} in src/${name}`);
    }
    assert.equal(run.findings.length, cases.filter((c) => !c[5]).length, run.out);
  }, files(cases));
}

test("each message matches the code exactly when it reads the same on screen", () => {
  checkCases(CASES);
});

// Code where < meets a variable named like a tag (a, b, i, u) and a > comes later: it isn't a
// tag, so nothing between is taken out. And a real tag whose attribute holds a > is taken out whole.
test("only what is written as a tag is taken out as one", () => {
  checkCases([
    ["lt-a", "이메일 형식이 아니에요", "a.jsx", 'if (email.length<a) show("이메일 형식이 아니에요"); const later = () => 1;\n', 1, true],
    ["lt-b", "Couldn't save", "b.js", 'for(let k=0;k<b;k++){show("Couldn\'t save")}const f=()=>1;\n', 1, true],
    ["lt-i", "남은 자리가 없어요", "c.js", 'if(n<i)toast("남은 자리가 없어요");else if(n>3)go();\n', 1, true],
    ["lt-u", "Try again", "d.js", 'x<u&&show("Try again")||y>2;\n', 1, true],
    ["lt-b-space", "Saved", "e.js", 'if (x<b && y>c) show("Saved");\n', 1, true],
    ["arrow-attr", "정말 중요 알림", "f.jsx", "export default () => <p>정말 <span onClick={() => go()}>중요</span> 알림</p>;\n", 1, true],
    ["nested-attr", "Join the club today", "g.jsx", 'export default () => <p>Join <span style={{ fontWeight: 700 }} {...rest} title="a > b" data-x=1>the club</span> today</p>;\n', 1, true],
  ]);
});

// Text that only looks like joined strings or an escape stays as written.
test("a quoted + isn't taken for joined strings, nor \\f in a path for an escape", () => {
  checkCases([
    ["plus-in-string", "Press '+' to add a seat", "a.jsx", 'show("Press \'+\' to add a seat");\n', 1, true],
    ["plus-in-text", "Tap '+' to zoom", "b.html", "<p>Tap '+' to zoom</p>\n", 1, true],
    ["path-in-text", "Saved in C:\\files\\videos", "c.html", "<p>Saved in C:\\files\\videos</p>\n", 1, true],
  ]);
});

test("decoding keeps each character on its line", () => {
  // Escapes, joined strings and a tag over two lines come first; the message is on line 8, cited at 30.
  const code = [
    'const smile = "\\u{1F600}" + "\\uD83D\\uDE00";',
    'const note = "a" +',
    '  "b";',
    'const tag = <span',
    '  className="x">hi</span>;',
    "const amp = 'R&amp;D &#x1F600;';",
    "",
    'show("이메일 형식이 아니에요");',
    ...Array.from({ length: 25 }, (_, i) => `// ${i + 9}`),
  ].join("\n");
  const cases = [["moved", "이메일 형식이 아니에요", "a.jsx", `${code}\n`, 30, false]];
  withProject(null, (p) => {
    const run = p.check();
    assert.equal(run.findings.length, 1, run.out);
    assert.match(run.findings[0], /^WARN .*outcome "moved": message is at line 8 now, not near src\/a\.jsx:30/);
  }, files(cases));
});
