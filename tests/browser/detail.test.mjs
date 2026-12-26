// What the spec page says of a screen besides its parts, read from its DOM in a browser: its own
// block, as a part's, with what it does (기능 설명), what must be true for it (사전조건) and where it is
// entered from (들어오는 곳: links, back moves left out, each screen and part once), each part's fields in a functional spec's order, its processing (시스템
// 처리) among them, its outcomes by case, the tags of an error and an exception and
// none for an outcome of no type, a move with its screen's name, where the code says it only in
// tooltips, no box to tick before an outcome, its how under it (테스트), an example last in a part,
// the selected feature's goal, and the PDF's copy of it all. One browser for the whole file.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { SKILL, project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const INK = "rgb(27, 27, 27)"; // --fm-ink in fermata.css
const MUTED = "rgb(107, 107, 107)"; // --fm-muted on screen
const PAPER = "rgb(255, 255, 255)"; // --fm-paper

describe("what the spec page says of a screen besides its parts", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  const open = async (hash, query = "") => {
    await tab.goto(`${page}${query}${hash}`);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badge")];
      return document.querySelector(".fm-spec") && (!document.querySelector(".fm-device") || (badges.length > 0 && badges.every((b) => b.hidden || b.style.left)));
    })()`);
  };
  // A press of the mouse in the middle of what the selector finds, as a person would make it.
  const press = async (selector) => {
    const r = await tab.eval(`(() => {
      const el = document.querySelector(${q(selector)});
      el.scrollIntoView({ block: "center" });
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x: r.x, y: r.y, button: "left", clickCount: 1 });
  };

  before(async () => {
    p = project("spec");
    const S01 = "fermata/screens/S-01.js";
    const S02 = "fermata/screens/S-02.js";
    p.edit(S01, '  purpose: "Pick a plan and give it a name to save it under.",\n', '  purpose: "Pick a plan and give it a name to save it under.",\n  pre: ["Signed in", "A plan on offer"],\n');
    p.edit(S01, 'name: "Next", kind: "button", from: "app/start.js:4",', 'name: "Next", kind: "button", from: "app/start.js:4", process: "Keeps the name",');
    p.edit(S01, 'data: "The plans on offer", from: "app/start.js:5",', 'data: "The plans on offer", process: "Sorts the plans by price", from: "app/start.js:5",');
    // Every field of a row, written out of order.
    p.edit(S01, '5: { name: "Version", kind: "display", from: "app/start.js:7" },',
      '5: { name: "Version", kind: "display", from: "app/start.js:7", process: "Reads it", data: "The version", rules: "A whole number", default: "Version 1", pre: "Signed in", desc: "See which version this is", na: { failure: "Takes no input" } },');
    p.edit(S01, 'go: "S-03", want: "Opens the new compare screen" }]', 'go: "S-03", want: "Opens the new compare screen" }, { id: "later", when: "held", go: "S-09" }]');
    p.edit(S02, '{ id: "failed", type: "failure", when: "the save fails", message: "Couldn\'t save", show: 3, from: "app/saved.js:12", how: "Pick the state Not saved" },',
      `{ id: "failed", type: "failure", when: "the save fails", message: "Couldn't save", show: 3, from: "app/saved.js:12", how: "Pick the state Not saved" },
        { id: "start-over", when: "held", go: "S-01" },
        { id: "twice", type: "exception", when: "pressed twice", text: "The second press does nothing" },
        { id: "offline", type: "error", when: "the network is down", text: "Couldn't reach the server", message: "Couldn't reach the server" },`);
    // Written out of the cases' order: the table and the checklist show them by case, the rest last.
    // Two moves of one part to S-01, and one of another part: S-04 is entered from on one line,
    // each part once.
    p.edit("fermata/screens/S-04.js", 'go: "S-01", from: "app/desk.js:4" }]', 'go: "S-01", from: "app/desk.js:4" }, { id: "plans-again", type: "success", when: "pressed twice", go: "S-01" }]');
    p.edit("fermata/screens/S-04.js", '1: { name: "Title", kind: "display", from: "app/desk.js:3" },', '1: { name: "Title", kind: "display", from: "app/desk.js:3", outcomes: [{ id: "home", when: "pressed", go: "S-01" }] },');
    p.edit("fermata/flows.js", '{ name: "Save a plan", status: "flow"', '{ name: "Save a plan", goal: "Keep a plan to come back to", status: "flow"');
    // Code places in brackets in want and unsure texts, and brackets that aren't only that.
    p.edit(S01, '  version: 1,\n', '  version: 1,\n  want: "Steps on one card (app/start.js:3, app/start.js:4)",\n');
    p.edit(S01, 'want: "Show each plan\'s price" }', 'want: "Show each plan\'s price (app/start.js:5) on its row" }');
    p.edit(S01, 'want: "Opens the new compare screen" }', 'want: "새로 추가 (앱/화면.js:7)" }');
    p.edit("fermata/screens/S-03.js", '1: { name: "Title", kind: "display" },',
      '1: { name: "Title", kind: "display", rules: "Two plans at most (app/start.js:3)", unsure: ["Meets at (10:30)? (see app/start.js:3)", "Ratio (1.5:1) or (src\\\\cart.js:12)", "(app/start.js:3)"] },');
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("the screen's own block, as a part's: its id, name and version, then 기능 설명, 사전조건 a line each and 들어오는 곳 (the other screens' parts that move here, back moves left out, a line per screen, each part once, each id a link), set in to where a part's fields start, and printed, to where its name starts", async () => {
    await open("#S-01");
    const facts = await tab.eval(`(() => {
      const own = document.querySelector(".fm-spec > .fm-own");
      const desc = own.querySelector(":scope > .fm-desc");
      const dl = desc.querySelector(":scope > .fm-facts");
      const dd = (term) => [...dl.querySelectorAll("dt")].find((dt) => dt.textContent === term).nextElementSibling;
      return {
        head: [...own.querySelectorAll(":scope > .fm-head .fm-id, :scope > .fm-head h1, :scope > .fm-head .fm-ver")].map((el) => el.textContent),
        first: desc.firstElementChild === dl,
        terms: [...dl.querySelectorAll("dt")].map((dt) => dt.textContent),
        purpose: [dd("기능 설명").className, dd("기능 설명").textContent],
        pre: [...dd("사전조건").children].map((line) => line.textContent),
        ways: [...dl.querySelectorAll(".fm-way")].map((way) => [way.querySelector("a").textContent, way.querySelector("a").getAttribute("href"), way.textContent]),
        setIn: Math.round(desc.getBoundingClientRect().left - [...document.querySelectorAll(".fm-table .fm-row > .fm-desc")].find((d) => d.getClientRects().length).getBoundingClientRect().left),
      };
    })()`);
    assert.deepEqual(facts, {
      head: ["S-01", "Start", "v1 · 2026-12-08"],
      first: true,
      terms: ["기능 설명", "사전조건", "들어오는 곳"],
      purpose: ["fm-purpose fm-split", "Pick a plan and give it a name to save it under."],
      pre: ["Signed in", "A plan on offer"],
      // S-02's part 4 and S-03's part 2 go back here: left out. S-04's part 2 goes here twice: once.
      ways: [["S-02", "#S-02", "S-02 Saved2 Save again"], ["S-04", "#S-04", "S-04 Desk1 Title2 Plans"]],
      setIn: 0,
    });
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.equal(await tab.eval(`Math.round(document.querySelector(".fm-own > .fm-desc").getBoundingClientRect().left - document.querySelector(".fm-own h1").getBoundingClientRect().left)`), 0, "printed");
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }

    await press('.fm-way a[href="#S-04"]');
    await tab.until(`location.hash === "#S-04" && document.querySelector(".fm-id").textContent === "S-04"`);
    const terms = () => tab.eval(`[...document.querySelectorAll(".fm-facts dt, .fm-facts .fm-way")].map((el) => el.textContent)`);
    assert.deepEqual(await terms(), ["기능 설명"], "nothing moves to S-04, and it has no pre");
    await open("#S-02");
    assert.deepEqual(await terms(), ["기능 설명", "들어오는 곳", "S-01 Start2 Next"]);
    await open("#S-05");
    assert.deepEqual(await terms(), ["기능 설명"], "a unit with no screen: nothing moves to it");
  });

  test("a part's fields in a functional spec's order, whatever the file's: 기능 설명, 사전조건, 기본 상태, 규칙, 데이터, 시스템 처리; na not shown", async () => {
    await open("#S-01");
    const fields = (n) => tab.eval(`[...document.querySelectorAll('.fm-row[data-row="${n}"] .fm-fields > *')].map((el) => el.textContent)`);
    assert.deepEqual(await fields(2), ["시스템 처리", "Keeps the name"]);
    assert.deepEqual(await fields(3), ["데이터", "The plans on offer", "시스템 처리", "Sorts the plans by price"]);
    assert.deepEqual(await fields(5), [
      "기능 설명", "See which version this is", "사전조건", "Signed in", "기본 상태", "Version 1",
      "규칙", "A whole number", "데이터", "The version", "시스템 처리", "Reads it",
    ]);
    assert.ok(!(await tab.eval(`document.querySelector('.fm-row[data-row="5"]').textContent.includes("Takes no input")`)), "na isn't shown");
  });

  test("an error and an exception have tags of their own; an outcome of no type in particular has none; a part's outcomes by case, the rest as written", async () => {
    await open("#S-02");
    const tags = await tab.eval(`[...document.querySelectorAll('.fm-row[data-row="2"] .fm-oc')].map((li) => {
      const tag = li.querySelector(".fm-tag");
      return tag ? [tag.textContent, getComputedStyle(tag).backgroundColor, getComputedStyle(tag).color] : null;
    })`);
    assert.deepEqual(tags, [
      ["성공", "rgba(0, 0, 0, 0)", INK],
      ["실패", INK, PAPER],
      ["통신 오류", INK, PAPER],
      ["예외", MUTED, PAPER],
      null,
    ]);
    assert.ok(!(await tab.eval(`document.body.textContent.includes("기타")`)));
  });

  test("a move names its screen, and a screen not written yet stays an id", async () => {
    await open("#S-01");
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-table .fm-go")].map((go) => [go.querySelector(".fm-go-id").textContent, go.textContent])`), [
      ["→ S-02", "→ S-02 Saved"],
      ["→ S-03", "→ S-03 Compare"],
      ["→ S-09", "→ S-09"],
    ]);
  });

  test("where the code says it shows only in tooltips: the files on the words that say how it was checked, in the head on screen and under the fields printed, a part's on its name, an outcome's on its line", async () => {
    await open("#S-01");
    const places = await tab.eval(`({
      text: document.querySelector(".fm-spec").textContent.includes("app/"),
      old: document.querySelectorAll(".fm-src, .fm-from").length,
      origin: [document.querySelector(".fm-origin").textContent, document.querySelector(".fm-origin").title],
      head: [document.querySelector(".fm-head-seen").textContent, document.querySelector(".fm-head-seen").title, getComputedStyle(document.querySelector(".fm-head-seen")).display, getComputedStyle(document.querySelector(".fm-origin")).display],
      part: document.querySelector('.fm-row[data-row="2"] .fm-item').title,
      outcome: document.querySelector('.fm-row[data-row="2"] .fm-oc').title,
      none: document.querySelector('.fm-row[data-row="4"] .fm-oc').hasAttribute("title"),
    })`);
    assert.deepEqual(places, {
      text: false, old: 0, origin: ["코드로만 확인", "app/start.js"], head: ["코드로만 확인", "app/start.js", "inline", "none"],
      part: "app/start.js:4", outcome: "app/start.js:9", none: false,
    });
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual(await tab.eval(`[getComputedStyle(document.querySelector(".fm-head-seen")).display, getComputedStyle(document.querySelector(".fm-origin")).display]`), ["none", "flex"], "printed");
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });

  test("code places in brackets in a want or unsure text: out of the line's text and into its tooltip; other brackets, and the texts a note changes, as written", async () => {
    // Each text in a tagged box: its text, and its tooltip.
    const lines = () => tab.eval(`[...document.querySelectorAll(".fm-spec .fm-note:not(.fm-memo) .fm-note-text")].map((text) => [
      text.textContent,
      text.getAttribute("title"),
    ])`);
    await open("#S-01");
    assert.deepEqual(await lines(), [
      ["Steps on one card", "app/start.js:3\napp/start.js:4"],
      ["Show each plan's price on its row", "app/start.js:5"],
      ["새로 추가", "앱/화면.js:7"],
    ]);
    await open("#S-03");
    assert.deepEqual(await lines(), [
      ["Meets at (10:30)? (see app/start.js:3)", null], // a time, and words beside the place
      ["Ratio (1.5:1) or", "src\\cart.js:12"], // a ratio stays; a place with \ goes
      ["(app/start.js:3)", null], // nothing would be left
    ]);
    assert.equal(await tab.eval(`document.querySelector('.fm-row[data-row="1"] .fm-fields dd').textContent`), "Two plans at most (app/start.js:3)", "a rule takes notes: as written");
    // The spec's files keep them.
    assert.match(p.read("fermata/screens/S-01.js"), /want: "Steps on one card \(app\/start\.js:3, app\/start\.js:4\)"/);
  });

  test("each outcome starts with its tag and when, no box to tick before them, how to test it under them (테스트), and no checklist under the table", async () => {
    await open("#S-02");
    const outcomes = await tab.eval(`[...document.querySelectorAll(".fm-table .fm-oc")].map((li) => {
      const top = li.querySelector(":scope > .fm-oc-top");
      const how = li.querySelector(".fm-how");
      return [top.querySelector(".fm-tag, .fm-when").className.split(" ")[0], how && how.textContent];
    })`);
    assert.deepEqual(outcomes, [
      ["fm-tag", null],
      ["fm-tag", "테스트Pick the state Not saved"],
      ["fm-tag", null],
      ["fm-tag", null],
      ["fm-when", null], // no type, no tag
      ["fm-tag", null],
    ]);
    assert.equal(await tab.eval(`document.querySelectorAll(".fm-tick, .fm-spec input[type=checkbox], .fm-checks, .fm-spec > section").length`), 0);
    // What is under the top starts where `when` does, in the column after the tags; printed, set in
    // a little from its tag. The second is in the state its test says, and shows in it.
    await open("#S-02/failed");
    const setIn = () => tab.eval(`(() => {
      const li = document.querySelectorAll(".fm-table .fm-oc")[1];
      const under = li.querySelector(".fm-oc-under > *").getBoundingClientRect().left;
      return [under - li.querySelector(".fm-when").getBoundingClientRect().left, under - li.querySelector(".fm-tag").getBoundingClientRect().left];
    })()`);
    const [fromWhen, fromTag] = await setIn();
    assert.equal(fromWhen, 0);
    assert.ok(fromTag > 40, `${fromTag} from the tag`);
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.equal((await setIn())[1], 12, "printed");
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
    // No tick is kept in the browser.
    assert.deepEqual(await tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-checks:"))`), []);
  });

  test("an example shows last in its part, under its outcomes and question, a sentence a line; it takes notes as a part's lines do", async () => {
    p.edit("fermata/screens/S-02.js", 'name: "Save again", kind: "button",', 'name: "Save again", kind: "button", unsure: "Save twice?", example: "Ann saves her plan. The server is down: Couldn\'t reach the server shows.",');
    try {
      await open("#S-02");
      await tab.eval("localStorage.clear(), true");
      await open("#S-02");
      const shown = await tab.eval(`(() => {
        const desc = document.querySelector('.fm-row[data-row="2"] .fm-desc');
        const example = desc.querySelector(":scope > .fm-example");
        return {
          order: [...desc.children].map((el) => el.className),
          term: example.querySelector("dt").textContent,
          lines: [...example.querySelectorAll(".fm-line")].map((line) => line.textContent),
        };
      })()`);
      assert.deepEqual(shown, {
        order: ["fm-ocs", "fm-note is-unsure fm-split", "fm-fields fm-example"],
        term: "예시",
        lines: ["Ann saves her plan. ", "The server is down: Couldn't reach the server shows."],
      });
      await tab.eval(`(() => {
        const el = document.querySelector('.fm-row[data-row="2"] .fm-example .fm-edit');
        el.focus();
        el.textContent = "Ann saves twice.";
        el.blur();
        return true;
      })()`);
      const note = await tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-notes:")).map((k) => JSON.parse(localStorage.getItem(k)).notes)`);
      assert.deepEqual(note, [[{ screen: "S-02", part: "2", field: "example", line: 1, from: "Ann saves her plan. The server is down: Couldn't reach the server shows.", to: "Ann saves twice." }]]);
    } finally {
      p.edit("fermata/screens/S-02.js", 'name: "Save again", kind: "button", unsure: "Save twice?", example: "Ann saves her plan. The server is down: Couldn\'t reach the server shows.",', 'name: "Save again", kind: "button",');
    }
  });

  test("the selected feature's goal, in a faint line between the features and the cards; none for a feature without one", async () => {
    await open("#S-01");
    const goal = () => tab.eval(`(() => {
      const el = document.querySelector(".fm-panel > .fm-goal");
      return [el.previousElementSibling.className, el.nextElementSibling.className, el.hidden, el.textContent, getComputedStyle(el).color];
    })()`);
    assert.deepEqual(await goal(), ["fm-features", "fm-path", false, "Keep a plan to come back to", MUTED]);
    await tab.eval(`document.querySelector('.fm-feature[data-feature="1"]').click(), true`);
    assert.deepEqual((await goal()).slice(2, 4), [true, ""]);
    await tab.eval(`document.querySelector('.fm-feature[data-feature="0"]').click(), true`);
    assert.deepEqual((await goal()).slice(2, 4), [false, "Keep a plan to come back to"]);
  });

  test("the PDF's copy: 사전조건 and 들어오는 곳 in the head, the table after it, a part a block and no box to tick", async () => {
    await open("#S-01");
    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const got = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true });\n})()`);
    assert.match(got.head, /<dl class="fm-fields fm-facts">/);
    assert.match(got.head, /<a class="fm-way-id" href="#S-02">S-02<\/a>/);
    // No code place in the text, the want's included; only in tooltips.
    const text = (markup) => markup.replace(/<[^>]*>/g, "");
    assert.ok(!/app\/|앱\//.test(text(got.head) + text(got.table)), text(got.head) + text(got.table));
    assert.match(got.head, /<span class="fm-line">Steps on one card<\/span><\/div><\/div>/);
    assert.ok(!/fm-tick|checkbox/.test(got.head + got.table));
    assert.ok(got.table.startsWith('<div class="fm-table"><div class="fm-row" data-row="1"><div class="fm-row-head"><span class="fm-num'), got.table);
    assert.equal((got.table.match(/<div class="fm-row" data-row="/g) || []).length, 5);
  });
});
