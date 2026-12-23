// How the spec page shows its longer texts, read from its DOM in a browser: a text of sentences a
// sentence a line, two lines or more as a list with a dot before each, hanging in the margin; never
// cut in a number, an address, an abbreviation, brackets or quotes; its asides in brackets faint,
// and in a want or unsure what the app does today (지금은…) faint too; on screen without the full
// stop that ends a line, which comes back while it is changed and printed; every character kept.
// The fields' names and the outcomes' tags in one column, the texts on one line down the screen;
// an outcome's tag and when on a first line, with what happens after when when it is a sentence,
// more under them, only when bold, its message a light chip; a want and an unsure in boxes, and
// the PDF's copy alike; a text changed in place shows whole while it is changed. One browser for
// the whole file.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { REPO, SKILL, project } from "../helpers.mjs";
import { loadSpecFile } from "../../skills/fermata/scripts/sandbox.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const TEXT = "rgb(51, 51, 51)"; // --fm-text in fermata.css
const MUTED = "rgb(107, 107, 107)"; // --fm-muted on screen
const INK = "rgb(27, 27, 27)"; // --fm-ink
const WANT = "rgb(209, 61, 0)"; // --fm-want
const WANT_SOFT = "rgb(252, 243, 239)"; // --fm-want-soft
const FILL = "rgb(244, 244, 244)"; // --fm-fill
const SOFT = "rgb(233, 233, 233)"; // --fm-soft
const S01 = "fermata/screens/S-01.js";
const RULES_DD = '.fm-row[data-row="3"] .fm-fields dd:nth-of-type(1)'; // part 3's rules, then its data
const DATA_DD = '.fm-row[data-row="3"] .fm-fields dd:nth-of-type(2)';

// Part 3's rules, a line each in the file, and the lines each shows.
const RULES = [
  ["Keeps the name. Clears the field.", ["Keeps the name. ", "Clears the field."]],
  ["이름을 저장한다. 목록이 다시 그려진다!", ["이름을 저장한다. ", "목록이 다시 그려진다!"]],
  ["Saved? Then it moves on.", ["Saved? ", "Then it moves on."]],
  ["Costs 1.5 times the base", ["Costs 1.5 times the base"]], // a number
  ["Read example.com for the terms", ["Read example.com for the terms"]], // an address
  ["Names, e.g. Ann or Bob", ["Names, e.g. Ann or Bob"]], // an abbreviation, with a capital after
  ["Dr. Kim checks it", ["Dr. Kim checks it"]], // a word a stop follows
  ["Step 1. Then step 2", ["Step 1. Then step 2"]], // a number on its own
  ["Shows a note (saved. not sent. Later.) beside it", ["Shows a note (saved. not sent. Later.) beside it"]], // brackets
  ['Says "Saved. Done." under it', ['Says "Saved. Done." under it']], // quotes
  ["끝에 마침표가 없다", ["끝에 마침표가 없다"]], // no stop at its end
  ["Saves at once (no Save button). 지금은 저장 단추가 있다", ["Saves at once (no Save button). ", "지금은 저장 단추가 있다"]],
  ["Keeps the item(s) picked", ["Keeps the item(s) picked"]], // not an aside: glued to a word
];

describe("the spec page's texts, a sentence a line", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  const open = async (hash, url = page) => {
    await tab.goto(`${url}${hash}`);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badge")];
      return document.querySelector(".fm-spec") && (!document.querySelector(".fm-device") || (badges.length > 0 && badges.every((b) => b.hidden || b.style.left)));
    })()`);
  };
  const key = async (name, code, keyCode, text) => {
    await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode, ...(text ? { text, unmodifiedText: text } : {}) });
    await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, windowsVirtualKeyCode: keyCode, nativeVirtualKeyCode: keyCode });
  };

  before(async () => {
    p = project("spec");
    p.edit(S01, '  purpose: "Pick a plan and give it a name to save it under.",\n',
      '  purpose: "Pick a plan. Give it a name to save it under.",\n  pre: ["Signed in. A plan on offer.", "Not locked"],\n');
    p.edit(S01, 'name: "Next", kind: "button", from: "app/start.js:4",',
      'name: "Next", kind: "button", from: "app/start.js:4", process: "Keeps the name",');
    p.edit(S01, '{ id: "next", type: "success", when: "pressed", go: "S-02", from: "app/start.js:9" }',
      `{ id: "next", type: "success", when: "pressed", go: "S-02", from: "app/start.js:9" },
        { id: "slow", type: "loading", when: "while it saves", text: "The button waits. Nothing else moves (the list stays).", message: "Saving", how: "Pick nothing", from: "app/start.js:9", unsure: "How long? Today it waits for ever." },
        { id: "fails", type: "failure", when: "the save fails", text: "The name stays", message: "Couldn't save", from: "app/start.js:9" }`);
    p.edit(S01, 'data: "The plans on offer", from: "app/start.js:5", want: "Show each plan\'s price" },',
      `data: "The plans on offer. Cheapest first.", rules: ${q(RULES.map(([text]) => text))}, from: "app/start.js:5", want: "새 꼴. 지금은 세로로 놓인다 (app/start.js:5)" },`);
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("a sentence a line; never cut in a number, an address, an abbreviation, brackets or quotes, nor with no stop", async () => {
    await open("#S-01");
    const rules = await tab.eval(`[...document.querySelector(${q(RULES_DD)}).children].map((div) => [...div.querySelectorAll(".fm-line")].map((line) => line.textContent))`);
    assert.deepEqual(rules, RULES.map(([, lines]) => lines));
    const box = await tab.eval(`(() => {
      const of = (selector) => { const el = document.querySelector(selector); return [el.classList.contains("fm-lines"), [...el.querySelectorAll(".fm-line")].map((line) => line.textContent)]; };
      return {
        purpose: of(".fm-purpose"),
        pre: of(".fm-facts dd:nth-of-type(2)"),
        data: of(${q(DATA_DD)}),
        process: of('.fm-row[data-row="2"] .fm-fields dd'),
      };
    })()`);
    assert.deepEqual(box, {
      purpose: [true, ["Pick a plan. ", "Give it a name to save it under."]],
      pre: [true, ["Signed in. ", "A plan on offer.", "Not locked"]],
      data: [true, ["The plans on offer. ", "Cheapest first."]],
      process: [false, ["Keeps the name"]], // one line: a plain text
    });
  });

  test("two lines or more are a list, a dot before each line, hanging in the margin, so its lines start where a plain text does; one line is a plain text; printed, set in past the dot", async () => {
    await open("#S-01");
    const look = (selector) => tab.eval(`(() => {
      const line = document.querySelector(${q(selector)});
      return [getComputedStyle(line).display, getComputedStyle(line, "::before").content, getComputedStyle(line, "::before").backgroundColor];
    })()`);
    assert.deepEqual(await look(".fm-purpose .fm-line"), ["block", '""', MUTED]);
    assert.deepEqual(await look('.fm-row[data-row="2"] .fm-fields .fm-line'), ["inline", "none", "rgba(0, 0, 0, 0)"]);
    // Each line where a plain text starts (part 2's one line, in another block), its dot left of
    // it; the lines 2px apart, on lines of 22px.
    const at = () => tab.eval(`(() => {
      const [a, b] = document.querySelectorAll(".fm-purpose .fm-line");
      const one = document.querySelector('.fm-row[data-row="2"] .fm-fields dd .fm-line');
      const dot = getComputedStyle(a, "::before");
      return [getComputedStyle(a).paddingLeft, Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom), getComputedStyle(a).lineHeight,
        parseFloat(dot.left) + parseFloat(dot.width) <= 0, Math.round(a.getBoundingClientRect().left - one.getBoundingClientRect().left)];
    })()`);
    assert.deepEqual(await at(), ["0px", 2, "22px", true, 0]);
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual((await at()).slice(0, 4), ["12px", 4, "20px", false], "printed");
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });

  test("on screen a line's full stop doesn't show; printed and while the text is changed it does; it comes back with no change to the text", async () => {
    await open("#S-01");
    await tab.eval("localStorage.clear(), true");
    await open("#S-01");
    const RULE = `${RULES_DD} > div:first-child .fm-edit`;
    // What shows of each line of a rule that ends with stops (the text of what isn't hidden), and
    // which stops are spans of their own; a number's stop and an abbreviation's stay.
    const shown = () => tab.eval(`(() => {
      const shows = (el) => [...el.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : getComputedStyle(n).display === "none" ? "" : shows(n))).join("");
      return [...document.querySelectorAll(${q(`${RULES_DD} > div`)})].slice(0, 2).map((div) => [...div.querySelectorAll(".fm-line")].map(shows));
    })()`);
    assert.deepEqual(await shown(), [["Keeps the name ", "Clears the field"], ["이름을 저장한다 ", "목록이 다시 그려진다!"]]);
    assert.equal(await tab.eval(`document.querySelectorAll(${q(`${RULES_DD} > div:nth-child(-n+2) .fm-stop`)}).length`), 3);
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual(await shown(), [["Keeps the name. ", "Clears the field."], ["이름을 저장한다. ", "목록이 다시 그려진다!"]], "printed");
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
    // Changed: whole, its stops shown; left with a word added, its note is the text with that word.
    await tab.eval(`document.querySelector(${q(RULE)}).focus(), true`);
    assert.deepEqual(await tab.eval(`[document.querySelector(${q(RULE)}).querySelectorAll(".fm-stop").length, document.querySelector(${q(RULE)}).textContent]`), [0, RULES[0][0]]);
    await tab.eval(`(() => { const el = document.querySelector(${q(RULE)}); const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); getSelection().removeAllRanges(); getSelection().addRange(r); return true; })()`);
    await tab.send("Input.insertText", { text: " Always." });
    await key("Enter", "Enter", 13, "\r");
    const kept = await tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-notes:")).flatMap((k) => JSON.parse(localStorage.getItem(k)).notes)`);
    assert.deepEqual(kept, [{ screen: "S-01", part: "3", field: "rules", line: 1, from: RULES[0][0], to: `${RULES[0][0]} Always.` }]);
    assert.deepEqual((await shown())[0], ["Keeps the name ", "Clears the field ", "Always"]);
    await tab.eval("localStorage.clear(), true");
  });

  test("every character is kept: the lines read back as the file writes each text", async () => {
    await open("#S-01");
    const got = await tab.eval(`({
      purpose: document.querySelector(".fm-purpose").textContent,
      pre: [...document.querySelectorAll(".fm-facts dd:nth-of-type(2) > div")].map((div) => div.textContent),
      rules: [...document.querySelector(${q(RULES_DD)}).children].map((div) => div.textContent),
      text: document.querySelector('.fm-row[data-row="2"] .fm-oc:nth-child(3) .fm-text').textContent, // by case: success, failure, then loading
      want: document.querySelector('.fm-row[data-row="3"] .fm-note.is-want .fm-note-text').textContent,
      unsure: document.querySelector('.fm-row[data-row="2"] .fm-note.is-unsure .fm-note-text').textContent,
    })`);
    assert.deepEqual(got, {
      purpose: "Pick a plan. Give it a name to save it under.",
      pre: ["Signed in. A plan on offer.", "Not locked"],
      rules: RULES.map(([text]) => text),
      text: "The button waits. Nothing else moves (the list stays).",
      want: "새 꼴. 지금은 세로로 놓인다", // its code place goes to the tooltip, as before
      unsure: "How long? Today it waits for ever.",
    });
  });

  test("every character is kept in the examples: each text of the table reads back as its file writes it", async () => {
    for (const example of ["book-club", "book-club-en"]) {
      const dir = join(REPO, "examples", example);
      const url = pathToFileURL(join(dir, "index.html")).href;
      const files = readFileSync(join(dir, "index.html"), "utf8").match(/screens\/[A-Z]+-\d+\.js/g);
      for (const file of files) {
        const { def } = loadSpecFile(join(dir, file)).calls.screen[0];
        const id = file.match(/[A-Z]+-\d+/)[0];
        await open(`#${id}`, url);
        const shown = await tab.eval(`(() => {
          const rows = {};
          for (const row of document.querySelectorAll(".fm-table .fm-row[data-row]")) {
            const fields = {};
            const dl = row.querySelector(".fm-fields");
            if (dl) for (const dt of dl.querySelectorAll("dt")) fields[dt.textContent] = [...dt.nextElementSibling.children].map((div) => div.textContent);
            rows[row.getAttribute("data-row")] = { fields, texts: [...row.querySelectorAll(".fm-oc .fm-text")].map((el) => el.textContent) };
          }
          return { purpose: document.querySelector(".fm-purpose").textContent, rows };
        })()`);
        const labels = await tab.eval(`document.documentElement.lang`) === "ko"
          ? { desc: "기능 설명", pre: "사전조건", default: "기본 상태", rules: "규칙", data: "데이터", process: "시스템 처리" }
          : { desc: "What it does", pre: "Precondition", default: "Default state", rules: "Rules", data: "Data", process: "System processing" };
        // A part's outcomes show by case: success, failure, back, error, exception, then the rest.
        const rank = (o) => { const i = ["success", "failure", "back", "error", "exception"].indexOf(o.type); return i < 0 ? 5 : i; };
        const want = { purpose: def.purpose, rows: {} };
        for (const [n, item] of Object.entries(def.items || {})) {
          const fields = {};
          for (const [field, label] of Object.entries(labels)) if (item[field] != null) fields[label] = [].concat(item[field]);
          const outcomes = (item.outcomes || []).map((o, i) => [o, i]).sort(([a, i], [b, j]) => rank(a) - rank(b) || i - j).map(([o]) => o);
          want.rows[n] = { fields, texts: outcomes.filter((o) => o.text).map((o) => o.text) };
        }
        assert.deepEqual(shown, want, `${example} ${id}`);
      }
    }
  });

  test("an aside in brackets is faint; in a want or unsure, so is a sentence saying what the app does today, and not elsewhere", async () => {
    await open("#S-01");
    const faint = await tab.eval(`(() => {
      const color = (el) => getComputedStyle(el).color;
      const rules = document.querySelector(${q(RULES_DD)}).children;
      return {
        asides: [...document.querySelectorAll('.fm-row[data-row="3"] .fm-aside')].map((el) => [el.textContent, color(el)]),
        rule: [...rules[11].querySelectorAll(".fm-line")].map((line) => [line.className, color(line)]),
        glued: rules[12].querySelectorAll(".fm-aside").length,
        want: [...document.querySelectorAll('.fm-row[data-row="3"] .fm-note.is-want .fm-line')].map((line) => [line.textContent, line.className, color(line)]),
        unsure: [...document.querySelectorAll('.fm-row[data-row="2"] .fm-note.is-unsure .fm-line')].map((line) => [line.textContent, line.className, color(line)]),
        outcome: [...document.querySelectorAll('.fm-row[data-row="2"] .fm-oc .fm-text .fm-aside')].map((el) => [el.textContent, color(el)]),
      };
    })()`);
    assert.deepEqual(faint, {
      asides: [["(saved. not sent. Later.)", MUTED], ["(no Save button)", MUTED]],
      rule: [["fm-line", TEXT], ["fm-line", TEXT]], // 지금은 in a rule is no want
      glued: 0,
      want: [["새 꼴. ", "fm-line", TEXT], ["지금은 세로로 놓인다", "fm-line is-now", MUTED]],
      unsure: [["How long? ", "fm-line", TEXT], ["Today it waits for ever.", "fm-line is-now", MUTED]],
      outcome: [["(the list stays)", MUTED]],
    });
  });

  test("a want and an unsure: a light box with a rule down its left in the margin, its tag in the names' column and a sentence a line beside it, where the fields' texts start; printed, the tag on the first line and the text under it", async () => {
    await open("#S-01");
    const box = (selector) => tab.eval(`(() => {
      const el = document.querySelector(${q(selector)});
      const s = getComputedStyle(el);
      const tag = el.firstElementChild;
      const text = el.querySelector(".fm-note-text");
      const value = document.querySelector(${q(RULES_DD)}).getBoundingClientRect();
      const t = tag.getBoundingClientRect();
      const r = text.getBoundingClientRect();
      return {
        rule: [s.borderLeftWidth, s.borderLeftStyle, s.borderLeftColor], ground: s.backgroundColor,
        tag: [tag.className, tag.textContent],
        beside: t.right < r.left && Math.abs(t.top + t.height / 2 - (r.top + 11)) <= 2,
        onValues: Math.round(r.left - value.left),
        under: t.bottom <= r.top,
        title: text.getAttribute("title"),
      };
    })()`);
    assert.deepEqual(await box('.fm-row[data-row="3"] .fm-note.is-want'), {
      rule: ["2px", "solid", WANT], ground: WANT_SOFT, tag: ["fm-tag is-want", "변경 예정"], beside: true, onValues: 0, under: false, title: "app/start.js:5",
    });
    assert.deepEqual(await box('.fm-row[data-row="2"] .fm-note.is-unsure'), {
      rule: ["2px", "dashed", MUTED], ground: FILL, tag: ["fm-tag is-unsure", "확인 필요"], beside: true, onValues: 0, under: false, title: null,
    });
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.equal((await box('.fm-row[data-row="3"] .fm-note.is-want')).under, true, "printed");
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });

  test("an outcome: its tag and when on a first line, in ink, with no box to tick, and what happens after when when it is a sentence; under them, from where when starts, what happens when it is more, the message, a note, and how to test it last; a move alone stays on the first line; a part's outcomes by case; only when bold", async () => {
    await open("#S-01");
    const outcomes = await tab.eval(`[...document.querySelectorAll('.fm-row[data-row="2"] .fm-oc')].map((li) => {
      const top = li.querySelector(":scope > .fm-oc-top");
      const under = li.querySelector(":scope > .fm-oc-under");
      const say = top.querySelector(":scope > .fm-oc-say");
      const when = say.querySelector(".fm-when");
      const s = getComputedStyle(li);
      return {
        top: [...top.children].map((el) => el.className.split(" ")[0]),
        say: [...say.children].map((el) => el.className.split(" ")[0]),
        when: [when.textContent, getComputedStyle(when).fontWeight, getComputedStyle(when).color],
        under: under && [...under.children].map((el) => el.className.split(" ")[0]),
        setIn: under && Math.round(under.getBoundingClientRect().left - when.getBoundingClientRect().left),
        below: !under || top.getBoundingClientRect().bottom <= under.getBoundingClientRect().top,
        rule: [s.borderTopWidth, s.borderTopStyle, s.borderTopColor, s.paddingTop],
      };
    })`);
    assert.deepEqual(outcomes, [
      { top: ["fm-tag", "fm-oc-say"], say: ["fm-when", "fm-go"], when: ["pressed", "600", INK], under: null, setIn: null, below: true, rule: ["0px", "none", TEXT, "0px"] },
      { top: ["fm-tag", "fm-oc-say"], say: ["fm-when", "fm-text"], when: ["the save fails", "600", INK], under: ["fm-said"], setIn: 0, below: true, rule: ["1px", "solid", SOFT, "8px"] },
      { top: ["fm-tag", "fm-oc-say"], say: ["fm-when"], when: ["while it saves", "600", INK], under: ["fm-text", "fm-said", "fm-note", "fm-how"], setIn: 0, below: true, rule: ["1px", "solid", SOFT, "8px"] },
    ]);
    // A sentence: on when's line, a space after it, in the text's own weight.
    const one = await tab.eval(`(() => {
      const li = document.querySelector('.fm-row[data-row="2"] .fm-oc:nth-child(2)');
      const when = li.querySelector(".fm-when").getBoundingClientRect();
      const text = li.querySelector(".fm-text");
      const r = text.getBoundingClientRect();
      return [li.querySelector(".fm-oc-say").textContent, text.classList.contains("fm-lines"), Math.round(r.top - when.top), r.left > when.right, getComputedStyle(text).fontWeight];
    })()`);
    assert.deepEqual(one, ["the save fails The name stays", false, 0, true, "400"]);
    const lines = await tab.eval(`(() => {
      const li = document.querySelector('.fm-row[data-row="2"] .fm-oc:nth-child(3)');
      const how = li.querySelector(".fm-how");
      return [li.querySelector(".fm-text").classList.contains("fm-lines"), li.querySelector(".fm-said").textContent, getComputedStyle(how).fontSize, how.textContent];
    })()`);
    assert.deepEqual(lines, [true, "Saving토스트", "12px", "테스트Pick nothing"]);
    // Bold, only `when`: the message a light chip in the text's weight, a move's arrow faint.
    const weights = await tab.eval(`(() => {
      const weight = (el) => Number(getComputedStyle(el).fontWeight);
      const bold = [...document.querySelectorAll('.fm-row[data-row="2"] .fm-oc *')].filter((el) => el.firstChild && el.firstChild.nodeType === 3 && el.firstChild.textContent.trim() && weight(el) >= 600 && !el.closest(".fm-tag, .fm-go-id"));
      const msg = getComputedStyle(document.querySelector('.fm-row[data-row="2"] .fm-msg'));
      const go = document.querySelector('.fm-row[data-row="2"] .fm-go-id');
      return [bold.map((el) => el.className.split(" ")[0]), Number(msg.fontWeight) < 600, msg.backgroundColor, getComputedStyle(go, "::first-letter").color];
    })()`);
    assert.deepEqual(weights, [["fm-when", "fm-when", "fm-when"], true, FILL, MUTED]);
  });

  test("an outcome's sentence too long for its line goes on from where when starts; changed on the page to more sentences it moves under, and back; when and the text each take their own note", async () => {
    const LONG = "The club's page doesn't open, and the list of books opens in its place, scrolled to the top, with the search field empty and nothing picked in it";
    const outcome = `{ id: "stranger", type: "exception", when: "it is opened by someone not in the club", text: ${q(LONG)}, from: "app/start.js:9" },`;
    p.edit(S01, '{ id: "next", type: "success", when: "pressed", go: "S-02", from: "app/start.js:9" },', `{ id: "next", type: "success", when: "pressed", go: "S-02", from: "app/start.js:9" },\n        ${outcome}`);
    try {
      await open("#S-01");
      await tab.eval("localStorage.clear(), true");
      await open("#S-01");
      const LI = '.fm-row[data-row="2"] .fm-oc:has(.fm-tag.is-exception)';
      const wrap = await tab.eval(`(() => {
        const li = document.querySelector(${q(LI)});
        const tag = li.querySelector(".fm-tag").getBoundingClientRect();
        const when = li.querySelector(".fm-when").getBoundingClientRect();
        const rects = [...li.querySelector(".fm-text").getClientRects()];
        const last = rects[rects.length - 1];
        const column = parseFloat(getComputedStyle(document.querySelector(".fm-spec")).getPropertyValue("--fm-dt")) + 16;
        return [rects.length > 1, Math.round(when.left - tag.left - column), Math.round(rects[0].top - when.top), Math.round(last.left - when.left), Math.round(last.left - tag.left) > 0, li.querySelector(":scope > .fm-oc-under")];
      })()`);
      assert.deepEqual(wrap, [true, 0, 0, 0, true, null], "its lines start where when starts, in the column after the tags");
      // The text changed to two sentences: under when, a list; when, changed apart, keeps its place.
      const TEXT_EDIT = `${LI} .fm-text.fm-edit`;
      await tab.eval(`document.querySelector(${q(TEXT_EDIT)}).focus(), document.execCommand("selectAll"), true`);
      await tab.send("Input.insertText", { text: "The page doesn't open. The list opens." });
      await key("Enter", "Enter", 13, "\r");
      await tab.until(`document.querySelector(${q(`${LI} > .fm-oc-under > .fm-text.fm-lines`)})`);
      assert.deepEqual(await tab.eval(`[...document.querySelectorAll(${q(`${LI} .fm-text .fm-line`)})].map((l) => l.textContent)`), ["The page doesn't open. ", "The list opens."]);
      const WHEN_EDIT = `${LI} .fm-when.fm-edit`;
      await tab.eval(`document.querySelector(${q(WHEN_EDIT)}).focus(), document.execCommand("selectAll"), true`);
      await tab.send("Input.insertText", { text: "a stranger opens it" });
      await key("Enter", "Enter", 13, "\r");
      // Back to one sentence: beside when again.
      await tab.until(`!document.activeElement || !document.activeElement.isContentEditable`);
      await tab.eval(`document.querySelector(${q(TEXT_EDIT)}).focus(), document.execCommand("selectAll"), true`);
      await tab.send("Input.insertText", { text: "The list opens" });
      await key("Enter", "Enter", 13, "\r");
      await tab.until(`document.querySelector(${q(`${LI} > .fm-oc-top .fm-text`)})`);
      assert.equal(await tab.eval(`[...document.querySelector(${q(`${LI} > .fm-oc-top .fm-oc-say`)}).childNodes].filter((n) => !(n.matches && n.matches(".fm-undo"))).map((n) => n.textContent).join("")`), "a stranger opens it The list opens");
      const kept = await tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-notes:")).flatMap((k) => JSON.parse(localStorage.getItem(k)).notes).map((n) => [n.outcome, n.field, n.to])`);
      assert.deepEqual(kept.sort(), [["stranger", "text", "The list opens"], ["stranger", "when", "a stranger opens it"]]);
    } finally {
      p.edit(S01, `\n        ${outcome}`, "");
      await tab.eval("localStorage.clear(), true");
    }
  });

  test("the fields' names and the outcomes' tags in one column as wide as the widest of them on the screen, so every field's text on the screen starts on one line, each name on its text's first line; printed, each block's names in a column 40px wide at least", async () => {
    await open("#S-01");
    const fields = () => tab.eval(`(() => {
      const range = document.createRange();
      const wide = (el) => { range.selectNodeContents(el); const s = getComputedStyle(el); return range.getBoundingClientRect().width + (el.localName === "dt" ? 0 : parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth)); };
      const names = [...document.querySelectorAll(".fm-spec .fm-fields > dt, .fm-spec .fm-oc-top > .fm-tag, .fm-spec .fm-desc .fm-note > .fm-tag")];
      const dts = [...document.querySelectorAll(".fm-spec .fm-fields > dt")];
      return {
        widest: Math.ceil(Math.max(...names.map(wide))),
        column: parseFloat(getComputedStyle(document.querySelector(".fm-spec")).getPropertyValue("--fm-dt")),
        part3: [...document.querySelectorAll('.fm-row[data-row="3"] .fm-fields dt')].map((dt) => {
          const dd = dt.nextElementSibling;
          const line = dd.querySelector(".fm-line");
          return [dt.textContent, Math.round(dd.getBoundingClientRect().left - dt.getBoundingClientRect().left), Math.abs(dt.getBoundingClientRect().top - line.getBoundingClientRect().top) < 2, getComputedStyle(dt).lineHeight];
        }),
        lefts: [...new Set(dts.map((dt) => Math.round(dt.nextElementSibling.getBoundingClientRect().left)))].length,
      };
    })()`);
    const shown = await fields();
    assert.equal(shown.column, shown.widest);
    assert.deepEqual(shown.part3, [["규칙", shown.column + 16, true, "22px"], ["데이터", shown.column + 16, true, "22px"]]);
    assert.equal(shown.lefts, 1, "every field's text on the screen, its own block's and every part's, on one line");
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual((await fields()).part3, [["규칙", 52, true, "20px"], ["데이터", 52, true, "20px"]], "printed");
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });

  test("a text shown a sentence a line shows whole while it is changed, the caret where it was pressed; then a sentence a line again, and the note keeps the file's text", async () => {
    await open("#S-01");
    await tab.eval("localStorage.clear(), true");
    await open("#S-01");
    const EDIT = ".fm-purpose .fm-edit";
    // A press just before "Give", on the second line.
    const at = await tab.eval(`(() => {
      const node = document.querySelectorAll(".fm-purpose .fm-line")[1].firstChild;
      const range = document.createRange();
      range.setStart(node, 0);
      range.setEnd(node, 1);
      const r = range.getBoundingClientRect();
      return { x: r.left + 1, y: r.top + r.height / 2 };
    })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
    const editing = await tab.eval(`(() => {
      const el = document.querySelector(${q(EDIT)});
      const selection = getSelection();
      return [document.activeElement === el, el.querySelectorAll(".fm-line").length, el.childNodes.length, el.textContent, selection.anchorNode === el.firstChild ? selection.anchorOffset : null];
    })()`);
    assert.deepEqual(editing, [true, 0, 1, "Pick a plan. Give it a name to save it under.", "Pick a plan. ".length]);

    await tab.send("Input.insertText", { text: "Then " });
    await key("Enter", "Enter", 13, "\r");
    const done = await tab.eval(`(() => {
      const el = document.querySelector(${q(EDIT)});
      return [[...el.querySelectorAll(".fm-line")].map((line) => line.textContent), el.classList.contains("is-noted"), el.getAttribute("title")];
    })()`);
    assert.deepEqual(done, [["Pick a plan. ", "Then Give it a name to save it under."], true, "Pick a plan. Give it a name to save it under."]);
    const kept = await tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-notes:")).map((k) => JSON.parse(localStorage.getItem(k)).notes)`);
    assert.deepEqual(kept, [[{ screen: "S-01", field: "purpose", from: "Pick a plan. Give it a name to save it under.", to: "Pick a plan. Then Give it a name to save it under." }]]);

    // A line of the rules, from the keyboard, and Esc: whole while it is changed, then as before.
    const RULE = `${RULES_DD} > div:first-child .fm-edit`;
    await tab.eval(`document.querySelector(${q(RULE)}).focus(), true`);
    assert.deepEqual(await tab.eval(`[document.querySelector(${q(RULE)}).querySelectorAll(".fm-line").length, document.querySelector(${q(RULE)}).textContent]`), [0, RULES[0][0]]);
    await tab.send("Input.insertText", { text: "Gone. " });
    await key("Escape", "Escape", 27);
    assert.deepEqual(await tab.eval(`[...document.querySelector(${q(RULE)}).querySelectorAll(".fm-line")].map((line) => line.textContent)`), RULES[0][1]);
    assert.equal(await tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-notes:")).map((k) => JSON.parse(localStorage.getItem(k)).notes.length)[0]`), 1);
  });

  test("the PDF's copy has the same lines, asides and boxes", async () => {
    await open("#S-01");
    await tab.eval("localStorage.clear(), true");
    await open("#S-01");
    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const got = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true });\n})()`);
    assert.match(got.head, /<dd class="fm-purpose fm-split fm-lines"><span class="fm-edit"><span class="fm-line">Pick a plan\. <\/span><span class="fm-line">Give it a name to save it under\.<\/span><\/span><\/dd>/);
    assert.match(got.table, /<span class="fm-aside">\(no Save button\)<\/span>/);
    assert.match(got.table, /<span class="fm-line is-now">지금은 세로로 놓인다<\/span>/);
    assert.match(got.table, /<div class="fm-oc-top"><span class="fm-tag is-loading">로딩<\/span><span class="fm-oc-say"><span class="fm-when fm-edit">while it saves<\/span><\/span><\/div><div class="fm-oc-under"><span class="fm-text fm-split fm-edit fm-lines">/);
    assert.match(got.table, /<div class="fm-oc-top"><span class="fm-tag is-failure">실패<\/span><span class="fm-oc-say"><span class="fm-when fm-edit">the save fails<\/span> <span class="fm-text fm-split fm-edit"><span class="fm-line">The name stays<\/span><\/span><\/span><\/div><div class="fm-oc-under"><div class="fm-said">/);
    assert.ok(!/contenteditable/.test(got.head + got.table));
  });

  test("look mode shows the device alone, as before", async () => {
    await open("#S-01", `${page}?look`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-spec")).display`), "none");
  });

  test("Chinese spec (<html lang=\"zh-CN\">): Chinese labels, full-width sentence ends without spaces, hidden trailing 。, brackets/quotes kept whole, and 目前/现在 faint in want and unsure", async () => {
    const zhRules = [
      "保存名称。重新绘制列表！",
      "确认删除？取消后保留原内容。",
      "显示备注（已保存。未发送。）",
      "提示“已保存。完成。”",
      "提示「已保存。完成。」",
      "立即保存。目前有保存按钮",
    ];
    p.write("fermata/zh.html", [
      "<!doctype html>",
      '<html lang="zh-CN">',
      '<head><meta charset="utf-8"><title>读书会页面设计稿</title><link rel="stylesheet" href="runtime/fermata.css"></head>',
      "<body>",
      '<script src="runtime/fermata.js"></script>',
      "<script>",
      'fermata.screen("S-01", {',
      '  name: "首页",',
      '  purpose: "选择一本书。输入保存名称。",',
      '  device: "phone",',
      '  version: 1,',
      '  updated: "2026-12-22",',
      '  source: ["app/start.js"],',
      '  route: "#/start",',
      '  pre: ["已登录。有可选图书。"],',
      '  html: \'<button type="button" class="wf-button is-primary" data-n="1">保存</button>\',',
      "  items: {",
      "    1: {",
      '      name: "保存", kind: "button", from: "app/start.js:4",',
      `      rules: ${q(zhRules)},`,
      '      process: "提交表单",',
      '      want: "改为自动保存（无保存按钮）。目前需要点击保存",',
      "      outcomes: [",
      '        { id: "ok", type: "success", when: "点击时", text: "保存内容。刷新列表。", message: "已保存", how: "点击保存", from: "app/start.js:8" },',
      '        { id: "wait", type: "loading", when: "保存中", text: "按钮等待", unsure: "等待多久？现在一直等待。", from: "app/start.js:9" },',
      "      ],",
      "    },",
      "  },",
      "});",
      "</script>",
      "</body>",
      "</html>",
    ].join("\n"));
    const zhUrl = pathToFileURL(p.path("fermata/zh.html")).href;
    await tab.goto(`${zhUrl}#/`);
    await tab.until(`document.querySelector(".fm-overview")`);
    const counts = await tab.eval(`document.querySelector(".fm-overview").textContent`);
    assert.ok(counts.includes("页面 1") && counts.includes("计划变更 1") && counts.includes("待确认 1"), counts);

    await open("#S-01", zhUrl);
    await tab.eval("localStorage.clear(), true");
    await open("#S-01", zhUrl);

    const got = await tab.eval(`(() => {
      const color = (el) => getComputedStyle(el).color;
      const shows = (el) => [...el.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : getComputedStyle(n).display === "none" ? "" : shows(n))).join("");
      const rulesDd = document.querySelector('.fm-row[data-row="1"] .fm-fields dd:nth-of-type(1)');
      return {
        factsDt: [...document.querySelectorAll(".fm-facts dt")].map((dt) => dt.textContent),
        fieldsDt: [...document.querySelectorAll('.fm-row[data-row="1"] .fm-fields dt')].map((dt) => dt.textContent),
        tags: [...document.querySelectorAll('.fm-row[data-row="1"] .fm-tag')].map((el) => el.textContent),
        toastAndHow: [
          document.querySelector('.fm-row[data-row="1"] .fm-said')?.textContent,
          document.querySelector('.fm-row[data-row="1"] .fm-how')?.textContent,
        ],
        purposeLines: [...document.querySelectorAll(".fm-purpose .fm-line")].map((l) => l.textContent),
        purposeShown: [...document.querySelectorAll(".fm-purpose .fm-line")].map(shows),
        purposeRaw: document.querySelector(".fm-purpose").textContent,
        ruleLines: [...rulesDd.children].map((div) => [...div.querySelectorAll(".fm-line")].map((l) => l.textContent)),
        ruleRaw: [...rulesDd.children].map((div) => div.textContent),
        ruleTodayColors: [...rulesDd.children[5].querySelectorAll(".fm-line")].map((l) => [l.className, color(l)]),
        aside: [...rulesDd.querySelectorAll(".fm-aside")].map((el) => [el.textContent, color(el)]),
        want: [...document.querySelectorAll('.fm-row[data-row="1"] .fm-note.is-want .fm-line')].map((l) => [shows(l), l.textContent, l.className, color(l)]),
        unsure: [...document.querySelectorAll('.fm-row[data-row="1"] .fm-note.is-unsure .fm-line')].map((l) => [shows(l), l.textContent, l.className, color(l)]),
      };
    })()`);

    assert.deepEqual(got.factsDt, ["功能说明", "前置条件"]);
    assert.deepEqual(got.fieldsDt, ["规则", "系统处理"]);
    assert.deepEqual(got.tags, ["计划变更", "成功", "加载中", "待确认"]);
    assert.deepEqual(got.toastAndHow, ["已保存提示", "测试点击保存"]);
    assert.deepEqual(got.purposeLines, ["选择一本书。", "输入保存名称。"]);
    assert.deepEqual(got.purposeShown, ["选择一本书", "输入保存名称"]);
    assert.equal(got.purposeRaw, "选择一本书。输入保存名称。");
    assert.deepEqual(got.ruleLines, [
      ["保存名称。", "重新绘制列表！"],
      ["确认删除？", "取消后保留原内容。"],
      ["显示备注（已保存。未发送。）"],
      ["提示“已保存。完成。”"],
      ["提示「已保存。完成。」"],
      ["立即保存。", "目前有保存按钮"],
    ]);
    assert.deepEqual(got.ruleRaw, zhRules);
    assert.deepEqual(got.ruleTodayColors, [["fm-line", TEXT], ["fm-line", TEXT]]);
    assert.deepEqual(got.aside, [["（已保存。未发送。）", MUTED]]);
    assert.deepEqual(got.want, [
      ["改为自动保存（无保存按钮）", "改为自动保存（无保存按钮）。", "fm-line", TEXT],
      ["目前需要点击保存", "目前需要点击保存", "fm-line is-now", MUTED],
    ]);
    assert.deepEqual(got.unsure, [
      ["等待多久？", "等待多久？", "fm-line", TEXT],
      ["现在一直等待", "现在一直等待。", "fm-line is-now", MUTED],
    ]);

    // Printed and exported for PDF, trailing 。 is restored.
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      const printed = await tab.eval(`[...document.querySelectorAll(".fm-purpose .fm-line")].map((el) => [...el.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : getComputedStyle(n).display === "none" ? "" : n.textContent)).join(""))`);
      assert.deepEqual(printed, ["选择一本书。", "输入保存名称。"]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const pdfCopy = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true });\n})()`);
    assert.match(pdfCopy.head, /<span class="fm-line">选择一本书。<\/span><span class="fm-line">输入保存名称。<\/span>/);
  });
});
