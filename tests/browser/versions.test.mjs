// The spec's versions on the page, read from its DOM in a browser: what v2 added in green, what it
// changed in blue with what that said before, and what it took out in red, struck through, in the
// spec, the screens' tabs and cards and the overview, and none of it on the wireframe; with the
// changes not shown, none of it, and the colors of what is planned and of what is confirmed and not
// built. A part that moved up into the number of one taken out is the one its number names: for a
// badge pressed, its card, serve.mjs --show --n and a line's note; and which part is the same one in
// both versions goes by what it says, not by its number. The line at the top says what the colors on
// the page stand for, those it has alone; and of what was taken out, what it does shows, the rest of
// it on asking. The version on the page is on a button at the top, which opens the list to pick another
// from, the latest 20, with the mouse or the keys. A version kept before opens to
// read only, over a spec of one screen too, and what was written on the spec as it is now stays as
// it was. What a build writes takes away what was still to be built, and no change of the version.
// The fixture "versions" (versionsProject); one browser for the whole file.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { snapshotsIn, versionsText } from "../../skills/fermata/scripts/versions-file.mjs";
import { SKILL, freePort, httpServer, project, script, scriptAsync, versionsProject } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP, VERSION, VERSIONS, pickingVersion } from "./support.mjs";

const q = JSON.stringify;
// The page's colors, in fermata.css.
const ADD = "rgb(19, 115, 51)"; // --fm-add
const MOD = "rgb(24, 90, 188)"; // --fm-mod
const DEL = "rgb(197, 34, 31)"; // --fm-del
const UNBUILT = "rgb(124, 45, 146)"; // --fm-unbuilt
const WANT = "rgb(209, 61, 0)"; // --fm-want
const INK = "rgb(27, 27, 27)"; // --fm-ink
// Everything the version's changes are drawn with, and everything that takes a note.
const CHANGES = '[class*="is-ver-"], .fm-row-del, .fm-ver-was, .fm-del-num, del';
const NOTES = "[contenteditable], .fm-add, .fm-ask, .fm-switch, .fm-reply, .fm-undo, .is-noted, .fm-badge.is-new";
// Of each of these buttons: its height, how far its middle and that of its text are from the first's, and
// that of its text from its own.
const LINED_UP = (...selectors) => `(() => {
  const middle = (r) => r.top + r.height / 2;
  const all = ${q(selectors)}.map((selector) => {
    const el = document.querySelector(selector);
    const text = document.createRange();
    text.selectNodeContents(el);
    return { box: el.getBoundingClientRect(), text: text.getBoundingClientRect() };
  });
  return all.map(({ box, text }) => ({ height: box.height, off: Math.abs(middle(box) - middle(all[0].box)), textOff: Math.abs(middle(text) - middle(all[0].text)), textIn: Math.abs(middle(text) - middle(box)) }));
})()`;
const assertLinedUp = (buttons) => {
  for (const { height, off, textOff, textIn } of buttons) {
    assert.equal(height, 26);
    assert.ok(off <= 0.5 && textOff <= 1 && textIn <= 1, JSON.stringify(buttons));
  }
};
// The fixture's versions, as the list at the top has them.
const TWO = [["v2", "A note on each plan", "2026-12-26"], ["v1", "", "2026-12-20"]];

// serve.mjs at a terminal, resolved once it prints its address.
function startServe(cwd, ...args) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [`${SKILL}/scripts/serve.mjs`, "fermata", ...args], { cwd, windowsHide: true });
    let out = "";
    let err = "";
    const stop = () => new Promise((ended) => {
      if (child.exitCode !== null || child.signalCode !== null) return ended();
      child.once("exit", () => ended());
      child.kill();
    });
    child.stderr.setEncoding("utf8").on("data", (text) => { err += text; });
    child.stdout.setEncoding("utf8").on("data", (text) => {
      out += text;
      const m = out.match(/^fermata serve: (http:\/\/\S+\/) serves/m);
      if (m) done({ address: m[1], stop });
    });
    child.once("close", (code) => fail(new Error(`serve.mjs ended (${code}): ${out}${err}`)));
  });
}

describe("the spec's versions on the page", { skip: SKIP, timeout: 180000 }, () => {
  let p;
  let browser;
  let tab;
  const pageOf = (it) => pathToFileURL(it.path("fermata/index.html")).href;

  // Once the page shows a screen and its numbers are placed.
  const placed = (id) => tab.until(`(() => {
    const badges = [...document.querySelectorAll(".fm-badges > .fm-badge")];
    return document.querySelector(".fm-head .fm-id")?.textContent === ${q(id)} && (!document.querySelector(".fm-screen [data-n]") || badges.length > 0) && badges.every((b) => b.hidden || b.style.left);
  })()`);
  const open = async (hash = "#S-01", page = pageOf(p)) => {
    await tab.goto(`${page}${hash}`);
    if (hash === "#/") await tab.until(`document.querySelector(".fm-overview")`);
    else await placed(hash.slice(1));
  };
  // The page with nothing the user wrote kept in the browser.
  const fresh = async (hash = "#S-01", page = pageOf(p)) => {
    await open(hash, page);
    await tab.eval("localStorage.clear(), sessionStorage.clear(), true");
    await open(hash, page);
  };
  const count = (selector) => tab.eval(`document.querySelectorAll(${q(selector)}).length`);
  const texts = (selector) => tab.eval(`[...document.querySelectorAll(${q(selector)})].map((el) => el.textContent)`);
  const click = (selector) => tab.eval(`document.querySelector(${q(selector)}).click(), true`);
  // Another version picked at the top, as a person's pick reaches the page.
  const pickVersion = async (version) => {
    await tab.eval(pickingVersion(version));
    assert.deepEqual([await tab.eval(VERSION), await texts(".fm-ver-pick")], [String(version), [`v${version}`]]);
  };
  const versions = () => tab.eval(VERSIONS);
  // What the line at the top says the colors stand for: [the word, its dot's color, whether it is
  // struck through]; null with no key there.
  const colorKey = () => tab.eval(`(() => {
    const key = document.querySelector(":is(.fm-entries, .fm-tabs) > .fm-key");
    return key && [...key.children].map((el) => [el.textContent, getComputedStyle(el, "::before").backgroundColor, getComputedStyle(el).textDecorationLine === "line-through"]);
  })()`);
  // The texts of these that show.
  const seen = (selector) => tab.eval(`[...document.querySelectorAll(${q(selector)})].filter((el) => el.getClientRects().length).map((el) => el.textContent)`);
  const toggle = () => tab.eval(`(() => { const el = document.querySelector(".fm-diff-btn"); return el && [el.textContent, el.getAttribute("aria-pressed")]; })()`);

  // A press of the mouse in the middle of an element, once it has stood still for ten frames; found
  // again in each, as the page draws the numbers to add anew.
  const AT = (find) => `new Promise((done) => {
    const find = () => ${find};
    let last = "";
    let still = 0;
    const tick = () => {
      const r = find().getBoundingClientRect();
      const now = [r.left, r.top, r.width, r.height].join();
      still = now === last ? still + 1 : 0;
      last = now;
      if (still >= 10) done({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      else requestAnimationFrame(tick);
    };
    find().scrollIntoView({ block: "nearest" });
    tick();
  })`;
  const badge = (n) => `[...document.querySelectorAll(".fm-badges > .fm-badge")].find((b) => b.textContent === ${q(String(n))})`;
  const one = (selector) => `document.querySelector(${q(selector)})`;
  const press = async (find) => {
    const at = await tab.eval(AT(find));
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) {
      await tab.send("Input.dispatchMouseEvent", { type, ...at, ...(type === "mouseMoved" ? {} : { button: "left", clickCount: 1 }) });
    }
  };
  const away = () => tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
  const key = async (name, code, text) => {
    for (const type of ["keyDown", "keyUp"]) {
      await tab.send("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: code, ...(text && type === "keyDown" ? { text } : {}) });
    }
  };
  // A text of the table changed in place, as a person would, ended with Enter.
  const typeInto = async (find, text) => {
    await tab.eval(`(() => { const el = ${find}; el.scrollIntoView({ block: "center" }); el.focus(); document.execCommand("selectAll"); return true; })()`);
    await tab.send("Input.insertText", { text });
    await key("Enter", 13, "\r");
  };
  const kept = () => tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-notes:")).flatMap((k) => JSON.parse(localStorage.getItem(k)).notes)`);

  // The table's blocks in order: [the number, whether it is a row of that number, the name, what
  // its first line says of the version and of what isn't built].
  const rows = () => tab.eval(`[...document.querySelectorAll(".fm-table > .fm-row")].map((row) => [
    row.querySelector(".fm-num, .fm-del-num").textContent,
    row.getAttribute("data-row") === row.querySelector(".fm-num, .fm-del-num").textContent,
    row.querySelector("strong").textContent,
    [...row.querySelectorAll(".fm-row-head .fm-tag")].map((tag) => tag.textContent),
  ])`);
  // The badges, in the order of their numbers: [the number, its color, whether it is dashed].
  const badges = () => tab.eval(`[...document.querySelectorAll(".fm-badges > .fm-badge")].map((b) => {
    const s = getComputedStyle(b);
    const dashed = s.borderTopStyle === "dashed";
    return [b.textContent, dashed ? s.borderTopColor : s.backgroundColor, dashed];
  }).sort((a, b) => a[0] - b[0])`);
  // The boxes round parts: [the number of the part it is round, its color].
  const boxes = () => tab.eval(`[...document.querySelectorAll(".fm-outlines > .fm-outline")].map((box) => {
    const r = box.getBoundingClientRect();
    const round = [...document.querySelectorAll(".fm-screen [data-n]")].find((el) => {
      const e = el.getBoundingClientRect();
      return [e.left - r.left, e.top - r.top, r.right - e.right, r.bottom - e.bottom].every((gap) => Math.abs(gap - 5) <= 1);
    });
    return [round && round.getAttribute("data-n"), getComputedStyle(box).borderTopColor];
  })`);
  // Whether each text of these is struck through, in the color of what was taken out.
  const struck = (selector) => tab.eval(`[...document.querySelectorAll(${q(selector)})].map((el) => {
    const s = getComputedStyle(el);
    return [el.textContent, s.textDecorationLine === "line-through" && s.color === ${q(DEL)}];
  })`);
  // Where the page is: its address, its screen and the version on it.
  const where = () => tab.eval(`[location.hash, document.querySelector(".fm-head .fm-id")?.textContent, ${VERSION}]`);

  before(async () => {
    p = versionsProject();
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1440, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("v2's screen: what it added in green, what it changed in blue with what that said before, and what it took out where it was, in red and struck through; the wireframe is v2's alone", async () => {
    await fresh();
    assert.deepEqual([await versions(), await toggle()], [TWO, ["변경 표시", "true"]]);
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-ver-pick").textContent, document.querySelector(".fm-ver-pick").title]`), ["v2", "A note on each plan"]);
    assert.deepEqual(await rows(), [
      ["1", true, "Name", ["수정"]],
      ["2", false, "Invite code", ["삭제"]],
      ["2", true, "Save it", ["수정", "확정 · 미구현"]],
      ["3", true, "Saved plans", []],
      ["4", true, "Compare", ["수정", "변경 예정"]],
      ["5", true, "Note", ["추가", "확정 · 미구현"]],
    ]);
    // Part 3 only moved up from 4: no change. Part 2's row isn't whole yet, nor part 3's: dashed.
    assert.deepEqual(await badges(), [["1", MOD, false], ["2", MOD, true], ["3", INK, true], ["4", MOD, false], ["5", ADD, false]]);
    assert.deepEqual(await boxes(), [["1", MOD], ["2", MOD], ["4", MOD], ["5", ADD]]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll('.fm-table .fm-num')].map((n) => { const s = getComputedStyle(n); return s.borderTopStyle === "dashed" ? s.borderTopColor : s.backgroundColor; })`), [MOD, MOD, INK, MOD, ADD]);

    // The lines of part 1's rules: one taken out, two as they were, one added.
    const lines = (selector) => tab.eval(`[...document.querySelectorAll(${q(selector)})].map((el) => [el.textContent, [...el.classList].find((name) => name.startsWith("is-ver-")) || null])`);
    assert.deepEqual(await lines('.fm-row[data-row="1"] dt + dd.fm-split:last-child > div'), [
      ["Latin letters only.", "is-ver-del"], ["Up to 20 characters.", null], ["Spaces at its ends go.", null], ["Not one already used.", "is-ver-add"],
    ]);
    // Part 2's outcomes, by case: one as it was, one changed, one added, one taken out.
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll('.fm-row[data-row="2"] .fm-oc')].map((o) => [
      o.querySelector(".fm-when").textContent, [...o.querySelectorAll(".fm-oc-say .fm-tag")].map((tag) => tag.textContent), o.querySelector(".fm-ver-was")?.textContent || null,
    ])`), [
      ["a name is written", [], null],
      ["no name is written", ["수정"], "이전 “Write a name”"],
      ["the name is used already", ["추가", "확정 · 미구현"], null],
      ["it takes over a second", ["삭제"], null],
    ]);
    // What was said before is shown beside, never in the tooltip a note's undo reads.
    assert.deepEqual(await texts(".fm-own .fm-ver-was, .fm-row-head .fm-ver-was"), ["이전 Give the plan a name and save it.", "이전 Save"]);
    assert.equal(await count(".fm-edit[title]"), 0);

    // All of what was taken out is struck through, in red; and no text of it can be changed.
    const gone = await struck(".fm-row-del :is(strong, dt, .fm-line), .fm-line.is-ver-del, .fm-oc.is-ver-del :is(.fm-when, .fm-line)");
    assert.deepEqual(gone.map(([text]) => text), ["Latin letters only.", "Invite code", "기능 설명", "Fills in who invited you.", "규칙", "Six digits.", "it takes over a second", "The button waits."]);
    assert.deepEqual(gone.filter(([, on]) => !on), []);
    assert.equal(await count(".fm-row-del[data-row], .fm-row-del .fm-num, .fm-row-del .fm-edit, .is-ver-del [contenteditable]"), 0);

    // The wireframe: v2's own, with nothing of what was taken out, and no tag or text of the page's.
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-screen [data-n]")].map((el) => el.placeholder || el.textContent)`), ["Name", "Save it", "Family", "Solo", "Compare", "Note"]);
    assert.equal(await tab.eval(`document.querySelector(".fm-screen").querySelectorAll('[class*="is-ver-"], [class*="fm-"], del').length`), 0);
    // The head has its date alone: the version is the spec's, at the top.
    assert.equal(await tab.eval(`document.querySelector(".fm-head .fm-ver").textContent`), "2026-12-26");
  });

  test("a screen v2 added is so at its head, and one it took out opens as it was, faint, all struck through, to read only; both are in the cards", async () => {
    await fresh("#S-04");
    assert.deepEqual(await texts(".fm-head .fm-tag"), ["추가", "확정 · 미구현"]);
    assert.deepEqual([await badges(), await boxes(), await rows()], [[["1", ADD, false]], [], [["1", true, "Its title", []]]]);

    await open("#S-01");
    const cards = () => tab.eval(`[...document.querySelectorAll(".fm-path .fm-card")].map((card) => [card.getAttribute("data-screen"), card.querySelector("del")?.textContent || null, card.querySelector(".fm-tag")?.textContent || null, card.title])`);
    assert.deepEqual(await cards(), [["S-02", null, null, ""], ["S-04", null, null, "추가 · 확정 · 미구현"], ["S-03", "Compare plans", "삭제", "삭제"]]);
    assert.equal(await tab.eval(`getComputedStyle(document.querySelector('.fm-card[data-screen="S-04"] .fm-card-id'), "::after").backgroundColor`), ADD);
    assert.deepEqual(await struck(".fm-card del"), [["Compare plans", true]]);

    await press(one('.fm-card[data-screen="S-03"]'));
    await placed("S-03");
    assert.deepEqual(await where(), ["#S-03", "S-03", "2"]);
    assert.deepEqual(await texts(".fm-head .fm-tag"), ["삭제"]);
    assert.deepEqual(await rows(), [["1", true, "Rows", ["삭제"]], ["2", true, "Pick this one", ["삭제"]]]);
    assert.deepEqual((await struck(".fm-head h1, .fm-own .fm-fields :is(dt, .fm-line), .fm-own .fm-oc :is(.fm-when, .fm-line), .fm-table :is(strong, dt, .fm-line, .fm-when, .fm-go-id)")).filter(([, on]) => !on), []);
    assert.deepEqual(await badges(), [["1", DEL, false], ["2", DEL, false]]);
    // Its wireframe as it was, faint; its question went with it.
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-screen [data-n]")].map((el) => el.textContent)`), ["Price", "Data", "Pick this one"]);
    assert.ok(Number(await tab.eval(`getComputedStyle(document.querySelector(".fm-screen")).opacity`)) < 0.6);
    assert.equal(await count(`${NOTES}, .fm-note.is-unsure, .is-open`), 0);
    // A number still picks its part, and opens nothing to write in; its id does nothing.
    await press(badge(2));
    assert.deepEqual([await texts(".fm-row.is-picked strong"), await count(".fm-ask")], [["Pick this one"], 0]);
    await press(one(".fm-head .fm-id"));
    assert.equal(await count(".fm-ask, .fm-id.is-picked, .fm-head .fm-id[role]"), 0);
  });

  test("the overview: what v2 changed, under its note, before what is confirmed and not built and what is planned, by screen, and the screen taken out in the table", async () => {
    await fresh("#/");
    assert.equal(await tab.eval(`document.querySelector(".fm-ov-meta").textContent`), "화면 3 · 변경 8 · 미구현 4 · 변경 예정 1 · 2026-12-26");
    assert.deepEqual(await texts(".fm-ov-section > h2"), ["v2 변경 내역", "확정 · 미구현", "변경 예정", "화면"]);
    assert.deepEqual(await texts(".fm-ov-note"), ["A note on each plan"]);
    // A section's lines by screen: [the screen, what its head says after its name, then a line for
    // each of its parts].
    const section = (i) => tab.eval(`[...document.querySelectorAll(".fm-ov-section")][${i}].querySelectorAll(".fm-ov-group").length && [...[...document.querySelectorAll(".fm-ov-section")][${i}].querySelectorAll(".fm-ov-group")].map((g) => [
      g.querySelector(".fm-ov-id").textContent, [...g.querySelectorAll(".fm-ov-screen .fm-tag")].map((tag) => tag.textContent),
      [...g.querySelectorAll(".fm-ov-item")].map((item) => [item.getAttribute("data-part"), ...[...item.children].map((el) => [...el.children].map((kid) => kid.textContent).join(" | "))]),
    ])`);
    assert.deepEqual(await section(0), [
      ["S-01", ["수정"], [
        ["1", "1 | Name", "수정 | 규칙"],
        [null, "2 | Invite code", "삭제"],
        ["2", "2 | Save it", "수정 | 실패 · 예외 · 로딩 | 이전 Save"],
        ["4", "4 | Compare", "수정 | 성공"],
        ["5", "5 | Note", "추가"],
      ]],
      ["S-03", ["삭제"], []],
      ["S-04", ["추가"], []],
    ]);
    assert.deepEqual(await section(1), [
      ["S-01", [], [["2", "2 | Save it", ""], ["2", "2 | Save it | the name is used already", ""], ["5", "5 | Note", "The app has no column for it yet."]]],
      ["S-04", ["확정 · 미구현"], []],
    ]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-ov-table tr[data-screen]")].map((tr) => [tr.getAttribute("data-screen"), tr.classList.contains("is-ver-del"), tr.querySelector(".fm-ov-name").textContent])`), [
      ["S-01", false, "Save a plan"], ["S-02", false, "Plan"], ["S-03", true, "Compare plans삭제"], ["S-04", false, "Plans side by side"],
    ]);
    assert.deepEqual(await texts(".fm-ov-table th"), ["ID", "화면", "기능 설명", "항목", "확정 · 미구현", "변경 예정", "확인 필요", "수정일"]);
    assert.ok((await struck(".fm-ov-table tr.is-ver-del :is(del, .fm-ov-what, .fm-ov-n, .fm-ov-ver)")).every(([, on]) => on));
    // A line opens its screen at its part, and the screen taken out opens too.
    await click('.fm-ov-item[data-part="5"]');
    await placed("S-01");
    await open("#/");
    await click('.fm-ov-table tr[data-screen="S-03"] a');
    await placed("S-03");
  });

  test("the changes not shown: none of them, with what is planned and what is confirmed and not built in their own colors, and the screen taken out gone; shown again, they are back", async () => {
    await fresh("#S-03");
    await press(one(".fm-diff-btn"));
    // The screen taken out was on the page: the first screen in its place.
    await placed("S-01");
    assert.deepEqual([await where(), await toggle()], [["#S-01", "S-01", "2"], ["변경 표시", "false"]]);
    assert.equal(await tab.eval(`document.activeElement.className`), "fm-diff-btn", "the button pressed keeps the focus");
    assert.equal(await count(CHANGES), 0);
    assert.deepEqual(await badges(), [["1", INK, false], ["2", UNBUILT, true], ["3", INK, true], ["4", WANT, false], ["5", UNBUILT, false]]);
    assert.deepEqual(await boxes(), [["2", UNBUILT], ["4", WANT], ["5", UNBUILT]]);
    assert.deepEqual(await rows(), [
      ["1", true, "Name", []], ["2", true, "Save it", ["확정 · 미구현"]], ["3", true, "Saved plans", []], ["4", true, "Compare", []], ["5", true, "Note", []],
    ]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-path .fm-card")].map((card) => card.getAttribute("data-screen"))`), ["S-02", "S-04"]);
    await click(".fm-doc");
    await tab.until(`document.querySelector(".fm-overview")`);
    assert.deepEqual([await texts(".fm-ov-section > h2"), await count(CHANGES)], [["확정 · 미구현", "변경 예정", "화면"], 0]);
    assert.equal(await tab.eval(`document.querySelector(".fm-ov-meta").textContent`), "화면 3 · 미구현 4 · 변경 예정 1 · 2026-12-26");
    await click(".fm-diff-btn");
    assert.deepEqual([(await texts(".fm-ov-section > h2"))[0], await count('.fm-ov-table tr[data-screen="S-03"].is-ver-del')], ["v2 변경 내역", 1]);
  });

  test("the line at the top says what the colors on the page stand for, in one order: those of the screen and of the cards beside it, or of the overview, and no others; with the changes not shown, none of the version's; and with no color on the page, nothing", async () => {
    const [added, changed, removed, unbuilt, planned] = [["추가", ADD, false], ["수정", MOD, false], ["삭제", DEL, true], ["확정 · 미구현", UNBUILT, false], ["변경 예정", WANT, false]];
    const bar = () => tab.eval(`(() => {
      const line = document.querySelector(".fm-entries");
      const here = line.querySelector(".fm-here").getBoundingClientRect();
      return {
        kids: [...line.children].map((el) => el.className.split(" ")[0]), height: line.getBoundingClientRect().height,
        // From the flow page's link to the first thing at the right end, and from the last that shows there to the line's.
        gaps: (() => {
          const shown = [...line.children].filter((el) => getComputedStyle(el).visibility === "visible").map((el) => el.getBoundingClientRect());
          return [Math.round(shown[2].left - shown[1].right), Math.round(here.right - shown.at(-1).right)];
        })(),
        entries: [...document.querySelectorAll(".fm-entry")].every((el) => el.parentElement === document.querySelector(".fm-flows .fm-entry-list")),
        right: Math.round(line.getBoundingClientRect().right - parseFloat(getComputedStyle(line).paddingRight) - here.right),
      };
    })()`);
    await fresh();
    assert.deepEqual(await colorKey(), [added, changed, removed, unbuilt, planned]);
    const full = await bar();
    assert.deepEqual([full.kids, full.right, full.gaps[0] > 100, full.gaps[1], full.entries], [["fm-doc", "fm-flow-link", "fm-key", "fm-ver-bar", "fm-here"], 0, true, 0, true]);
    assert.equal(await tab.eval(`document.querySelector(".fm-key").getAttribute("aria-hidden")`), "true");
    // S-02 has no color of its own, only its cards, S-01 and S-03; S-03 was taken out; and S-04,
    // added, has S-01 before it and never led to S-03.
    for (const [id, want] of [["S-02", [changed, removed]], ["S-03", [changed, removed]], ["S-04", [added, changed, unbuilt]]]) {
      await tab.eval(`location.hash = ${q(`#${id}`)}`);
      await placed(id);
      assert.deepEqual(await colorKey(), want, id);
    }
    await click(".fm-doc");
    await tab.until(`document.querySelector(".fm-overview")`);
    assert.deepEqual(await colorKey(), [added, changed, removed, unbuilt, planned], "the overview");
    await click(".fm-diff-btn");
    assert.deepEqual([await colorKey(), await count(CHANGES)], [[unbuilt, planned], 0], "the overview, the changes not shown");
    await open("#S-01");
    await click(".fm-diff-btn");
    assert.deepEqual([await colorKey(), await count(CHANGES)], [[unbuilt, planned], 0], "the changes not shown");
    await click(".fm-diff-btn");
    assert.deepEqual(await colorKey(), [added, changed, removed, unbuilt, planned], "shown again");
    await pickVersion(1);
    assert.deepEqual([await colorKey(), await count(CHANGES)], [[planned], 0], "v1, with none before it");
    // Printed, no key.
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-key")).display`), "none");
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }

    // Nothing planned or to be built: with the changes not shown the page has no color, and no key.
    const it = versionsProject();
    try {
      it.write("fermata/screens/S-01.js", it.read("fermata/screens/S-01.js").replace(/, (?:want|unbuilt): (?:true|"[^"]*")/g, ""));
      it.edit("fermata/screens/S-04.js", "  unbuilt: true,\n", "");
      await fresh("#S-01", pageOf(it));
      assert.deepEqual(await colorKey(), [added, changed, removed]);
      await click(".fm-diff-btn");
      assert.equal(await count(".fm-key"), 0);
      const plain = await bar();
      assert.deepEqual([plain.kids, plain.height, plain.right, plain.gaps[0] > 100, plain.gaps[1]], [["fm-doc", "fm-flow-link", "fm-ver-bar", "fm-here"], full.height, 0, true, 0], "the line as high without it");
      await click(".fm-doc");
      await tab.until(`document.querySelector(".fm-overview")`);
      assert.equal(await count(".fm-key, .fm-ov-dot"), 0);
    } finally {
      it.remove();
    }
  });

  test("the overview's counts of what is not built and what is planned have their colors' dots, the line's words as they were", async () => {
    const dots = () => tab.eval(`[...document.querySelectorAll(".fm-ov-meta > .fm-ov-dot")].map((el) => { const s = getComputedStyle(el, "::before"); return [el.textContent, s.backgroundColor, s.width, s.height, s.content]; })`);
    const want = [["미구현 4", UNBUILT, "7px", "7px", '""'], ["변경 예정 1", WANT, "7px", "7px", '""']];
    await fresh("#/");
    assert.deepEqual([await dots(), await texts(".fm-ov-meta")], [want, ["화면 3 · 변경 8 · 미구현 4 · 변경 예정 1 · 2026-12-26"]]);
    await click(".fm-diff-btn");
    assert.deepEqual([await dots(), await texts(".fm-ov-meta")], [want, ["화면 3 · 미구현 4 · 변경 예정 1 · 2026-12-26"]]);
  });

  test("of a part or a screen taken out, what it does shows, and the rest of it once asked for, until put away again; a line or an outcome taken out of a part that stays always shows; printed, all of it", async () => {
    // What a block taken out shows: its fields' names, its outcomes, and its button.
    const shows = async (block) => [await seen(`${block} dt`), (await seen(`${block} .fm-oc .fm-when`)), await tab.eval(`(() => {
      const el = document.querySelector(${q(`${block} > .fm-desc > .fm-del-more`)});
      return el && [el.textContent, el.getAttribute("aria-expanded"), getComputedStyle(el).textDecorationLine, el.closest(".fm-row, .fm-own").classList.contains("is-unfolded")];
    })()`)];
    const more = ["상세 보기", "false", "underline", false];
    const less = ["접기", "true", "underline", true];
    await fresh();
    const part = ".fm-row-del";
    assert.deepEqual(await shows(part), [["기능 설명"], [], more]);
    assert.deepEqual(await seen(`${part} .fm-row-head strong, ${part} .fm-row-head .fm-tag, ${part} .fm-line`), ["Invite code", "삭제", "Fills in who invited you."]);
    assert.deepEqual(await seen(".fm-row[data-row] .fm-line.is-ver-del, .fm-row[data-row] .fm-oc.is-ver-del .fm-when"), ["Latin letters only.", "it takes over a second"], "taken out of parts that stay");
    assert.equal(await count(".fm-del-more"), 1);
    await press(one(`${part} .fm-del-more`));
    assert.deepEqual(await shows(part), [["기능 설명", "규칙"], [], less]);
    await press(one(`${part} .fm-del-more`));
    assert.deepEqual(await shows(part), [["기능 설명"], [], more]);

    // The screen taken out: its own block and each of its parts, one by one.
    await open("#S-03");
    const own = ".fm-own";
    const row = (n) => `.fm-row[data-row="${n}"]`;
    assert.deepEqual([await shows(own), await shows(row(1)), await shows(row(2))], [[["기능 설명"], [], more], [["기능 설명"], [], more], [["기능 설명"], [], more]]);
    // A number's card says what its row says at first, with nothing to press.
    await away();
    await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...await tab.eval(AT(badge(1))) });
    await tab.until(`document.querySelector(".fm-tip")`);
    assert.deepEqual([await seen(".fm-tip dt"), await count(".fm-tip button")], [["기능 설명"], 0]);
    await away();
    await press(one(`${own} .fm-del-more`));
    assert.deepEqual([await shows(own), await shows(row(1)), await shows(row(2))], [[["기능 설명", "사전조건", "들어오는 곳"], ["fewer than two are saved"], less], [["기능 설명"], [], more], [["기능 설명"], [], more]]);
    // Its names on one line each, the column as wide as they are now.
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-own dt")].map((el) => el.getBoundingClientRect().height)`), [22, 22, 22]);
    await press(one(`${row(2)} .fm-del-more`));
    assert.deepEqual(await shows(row(2)), [["기능 설명"], ["pressed"], less]);
    // Away and back, as it was left; put away again, both.
    await tab.eval(`location.hash = "#S-01"`);
    await placed("S-01");
    await tab.eval(`location.hash = "#S-03"`);
    await placed("S-03");
    assert.deepEqual([(await shows(own))[2], (await shows(row(1)))[2], (await shows(row(2)))[2]], [less, more, less]);
    for (const block of [own, row(2)]) await press(one(`${block} .fm-del-more`));
    assert.deepEqual([await shows(own), await shows(row(2))], [[["기능 설명"], [], more], [["기능 설명"], [], more]]);

    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      assert.deepEqual([await seen(".fm-del-more"), await seen(".fm-own dt"), await seen(".fm-table dt"), await seen(".fm-oc .fm-when")],
        [[], ["기능 설명", "사전조건", "들어오는 곳"], ["기능 설명", "데이터", "기능 설명"], ["fewer than two are saved", "pressed"]]);
      // The names of a block's fields in one column, what it does and the rest.
      assert.equal(await tab.eval(`new Set([...document.querySelectorAll(".fm-own dd")].map((el) => Math.round(el.getBoundingClientRect().left))).size`), 1);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
  });

  test("the words in the page's language", async () => {
    const words = {
      en: [["Changes", "true"], ["Removed", "Changed", "Confirmed · Unbuilt", "Planned", "Added"], "Was Save", "Details", "Hide", ["Added", "Changed", "Removed", "Confirmed · Unbuilt", "Planned"], ["Changes in v2", "Confirmed · Unbuilt", "Planned", "Screens"], "3 screens · 8 changed · 4 unbuilt · 1 planned · 2026-12-26"],
      "zh-CN": [["变更标记", "true"], ["删除", "修改", "已确认 · 未实现", "计划变更", "新加"], "原为 Save", "展开详情", "收起", ["新加", "修改", "删除", "已确认 · 未实现", "计划变更"], ["v2 变更内容", "已确认 · 未实现", "计划变更", "页面"], "页面 3 · 变更 8 · 未实现 4 · 计划变更 1 · 2026-12-26"],
    };
    try {
      for (const [lang, want] of Object.entries(words)) {
        p.write("fermata/index.html", p.read("fermata/index.html").replace(/lang="[^"]*"/, `lang="${lang}"`));
        await fresh();
        const tags = await texts(".fm-row-head .fm-tag");
        const got = [await toggle(), ["del", "mod", "unbuilt", "want", "add"].map((kind) => tags[["mod", "del", "mod", "unbuilt", "mod", "want", "add", "unbuilt"].indexOf(kind)]), (await texts(".fm-row-head .fm-ver-was"))[0], (await texts(".fm-del-more"))[0]];
        await click(".fm-del-more");
        got.push((await texts(".fm-del-more"))[0], (await colorKey()).map(([word]) => word));
        await open("#/");
        assert.deepEqual([...got, await texts(".fm-ov-section > h2"), await tab.eval(`document.querySelector(".fm-ov-meta").textContent`)], want, lang);
      }
    } finally {
      p.write("fermata/index.html", p.read("fermata/index.html").replace(/lang="[^"]*"/, 'lang="ko"'));
    }
  });

  test("a number that a part taken out had is the part's that has it now: its badge pressed, its card, and a line's note", async () => {
    await fresh();
    await press(badge(2));
    assert.deepEqual([await texts(".fm-row.is-picked strong"), await texts(".fm-ask-head :is(.fm-num, .fm-ask-name)")], [["Save it"], ["2", "Save it"]]);
    // Its number in the box as in the table: blue, and dashed.
    assert.deepEqual(await tab.eval(`(() => { const s = getComputedStyle(document.querySelector(".fm-ask-head .fm-num")); return [s.borderTopStyle, s.borderTopColor]; })()`), ["dashed", MOD]);
    await key("Escape", 27);
    await tab.until(`!document.querySelector(".fm-ask")`);

    // Its card, which says what it was called, and what an outcome said, before.
    await away();
    const at = await tab.eval(AT(badge(2)));
    await tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at });
    await tab.until(`document.querySelector(".fm-tip")`);
    assert.deepEqual(await texts(".fm-tip :is(.fm-tip-num, .fm-item > strong, .fm-item > .fm-ver-was, .fm-oc .fm-ver-was)"), ["2", "Save it", "이전 Save", "이전 “Write a name”"]);
    assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-tip-num")).borderTopColor`), MOD);
    await away();
    await tab.until(`!document.querySelector(".fm-tip")`);

    // Notes: each with the line it is on now, whatever was taken out over it, and the text it has now.
    const line = (text) => `[...document.querySelectorAll('.fm-row[data-row="1"] .fm-edit')].find((el) => el.textContent === ${q(text)})`;
    await typeInto(line("Up to 20 characters."), "Up to 30 characters.");
    await typeInto(line("Not one already used."), "Not one in use.");
    await typeInto(one('.fm-row[data-row="2"] .fm-item .fm-edit'), "Save the plan");
    assert.deepEqual(await kept(), [
      { screen: "S-01", part: "1", field: "rules", line: 1, from: "Up to 20 characters.", to: "Up to 30 characters." },
      { screen: "S-01", part: "1", field: "rules", line: 3, from: "Not one already used.", to: "Not one in use." },
      { screen: "S-01", part: "2", field: "name", from: "Save it", to: "Save the plan" },
    ]);
    // The note's undo puts back v2's text, not what v1 said, which stays beside it.
    const name = () => tab.eval(`(() => { const el = document.querySelector('.fm-row[data-row="2"] .fm-item'); return [el.querySelector(".fm-edit").textContent, el.querySelector(".fm-edit").getAttribute("title"), el.querySelector(".fm-ver-was").textContent]; })()`);
    assert.deepEqual(await name(), ["Save the plan", "Save it", "이전 Save"]);
    await click('.fm-row[data-row="2"] .fm-item .fm-undo');
    assert.deepEqual(await name(), ["Save it", null, "이전 Save"]);
  });

  test("a part is the same one by its outcome's id, its kind and name, or its number and what it says: one that only moved up is no change, nor the number it shows a message at; another in its number is one taken out and one added", async () => {
    // A spec of one screen in two versions, a part each by number and an element for it.
    const file = (items) => `fermata.screen("S-01", ${JSON.stringify({
      name: "Plans", purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-26",
      html: `<h1 class="wf-title">Plans</h1>${Object.entries(items).map(([n, { name }]) => `<p class="wf-text" data-n="${n}">${name}</p>`).join("")}`, items,
    }, null, 2)});\n`;
    const save = (show) => ({ name: "Save", kind: "button", outcomes: [{ id: "no-name", type: "failure", when: "no name is written", message: "Write a name", show }] });
    const problem = { name: "Problem", kind: "message", desc: "Says what is wrong." };
    const done = (words) => [{ id: "ok", type: "success", when: "pressed", text: words }];
    const it = project(null, {
      "fermata/index.html": '<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><title>Twins screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>\n<body>\n  <script src="runtime/fermata.js"></script>\n  <script src="screens/S-01.js"></script>\n</body></html>\n',
      "fermata/screens/S-01.js": file({
        1: { name: "Name", kind: "input", rules: ["Up to 20 letters.", "Not empty."] },
        2: { name: "Code", kind: "input", desc: "Says who invited you." },
        3: save(4),
        4: problem,
        5: { name: "Share", kind: "button", desc: "Sends it to someone.", outcomes: done("The share sheet opens.") },
        6: { name: "Sort", kind: "select", desc: "The order the plans are in." },
      }),
    });
    try {
      const run = script("version.mjs", ["fermata"], it.root);
      assert.equal(run.code, 0, run.err);
      it.write("fermata/screens/S-01.js", file({
        1: { name: "Name", kind: "input", rules: ["Up to 30 letters.", "Not empty.", "No space at its ends."] },
        2: save(3),
        3: problem,
        4: { name: "Filter", kind: "link", desc: "Shows some of them alone." },
        5: { name: "Delete", kind: "button", desc: "Takes it away for good.", outcomes: done("Its row goes.") },
        6: { name: "Order", kind: "select", desc: "The order the plans are in." },
      }));
      await fresh("#S-01", pageOf(it));
      assert.deepEqual(await rows(), [
        ["1", true, "Name", ["수정"]],
        ["2", false, "Code", ["삭제"]],
        ["2", true, "Save", []],
        ["3", true, "Problem", []],
        ["5", false, "Share", ["삭제"]],
        ["4", true, "Filter", ["추가"]],
        ["5", true, "Delete", ["추가"]],
        ["6", true, "Order", ["수정"]],
      ]);
      assert.deepEqual(await boxes(), [["1", MOD], ["4", ADD], ["5", ADD], ["6", MOD]]);
      // Of those taken out, one with no more to it than what it does has nothing to ask for.
      assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-row-del")].map((row) => [row.querySelector("strong").textContent, row.querySelectorAll(".fm-del-more, .fm-del-rest").length])`), [["Code", 0], ["Share", 2]]);
      assert.equal(await count('.fm-row[data-row="2"] [class*="is-ver-"], .fm-row[data-row="3"] [class*="is-ver-"]'), 0);
      // A line changed says what it was; the one after it is still line 2.
      assert.deepEqual(await texts(".fm-ver-was"), ["이전 Up to 20 letters.", "이전 Sort"]);
      await typeInto(`[...document.querySelectorAll('.fm-row[data-row="1"] .fm-edit')].find((el) => el.textContent === "Not empty.")`, "Not only spaces.");
      assert.deepEqual((await kept()).map(({ line, from }) => [line, from]), [[2, "Not empty."]]);
    } finally {
      it.remove();
    }
  });

  test("a sample value marked so (wf-sample), with its text as it was, is no change of a part or of the screen; one whose text changed too is", async () => {
    const part = (name) => ({ name, kind: "display", desc: `${name} of the club.` });
    const file = (id, html, items) => `fermata.screen(${q(id)}, ${JSON.stringify({ name: `Club ${id}`, purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-26", html, items }, null, 2)});\n`;
    const marked = { 1: part("Book"), 2: part("Author"), 3: part("Seats"), 4: part("Day") };
    const it = project(null, {
      "fermata/index.html": '<!doctype html>\n<html lang="ko"><head><meta charset="utf-8"><title>Samples screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>\n<body>\n  <script src="runtime/fermata.js"></script>\n  <script src="screens/S-01.js"></script>\n  <script src="screens/S-02.js"></script>\n</body></html>\n',
      "fermata/screens/S-01.js": file("S-01", `<h1 class="wf-title">Demian reading club</h1>
        <p data-n="1">Demian</p>
        <p data-n="2" class="wf-meta">Hermann Hesse</p>
        <p data-n="3">Only 5 seats left</p>
        <div data-n="4" class="wf-text"><strong>Nov 4</strong><span class="wf-meta">7 pm</span></div>`, marked),
      "fermata/screens/S-02.js": file("S-02", '<p data-n="1">Only 5 seats left</p>', { 1: part("Seats") }),
    });
    try {
      const run = script("version.mjs", ["fermata"], it.root);
      assert.equal(run.code, 0, run.err);
      // Marked on the screen's own text, on a part, beside its class, round some of its text and within it.
      it.write("fermata/screens/S-01.js", file("S-01", `<h1 class="wf-title"><span class="wf-sample">Demian</span> reading club</h1>
        <p data-n="1" class="wf-sample">Demian</p>
        <p data-n="2" class="wf-meta wf-sample">Hermann Hesse</p>
        <p data-n="3">Only <span class="wf-sample">5</span> seats left</p>
        <div data-n="4" class="wf-text"><strong class="wf-sample">Nov 4</strong><span class="wf-meta wf-sample">7 pm</span></div>`, marked));
      it.write("fermata/screens/S-02.js", file("S-02", '<p data-n="1">Only <span class="wf-sample">6</span> seats left</p>', { 1: part("Seats") }));
      await fresh("#S-01", pageOf(it));
      assert.equal(await count(".fm-screen .wf-sample"), 6, "the marks are on the wireframe");
      assert.deepEqual(await rows(), [["1", true, "Book", []], ["2", true, "Author", []], ["3", true, "Seats", []], ["4", true, "Day", []]]);
      assert.deepEqual(await boxes(), []);
      assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-tabs > .fm-tab")].map((el) => [el.getAttribute("data-screen"), el.classList.contains("is-ver-mod")])`), [["S-01", false], ["S-02", true]]);
      await open("#S-02", pageOf(it));
      assert.deepEqual([await rows(), await boxes()], [[["1", true, "Seats", ["수정"]]], [["1", MOD]]]);
    } finally {
      it.remove();
    }
  });

  test("a version kept before is to read only, and what was written on the spec as it is now, sent or not, stays: texts, the talk box's words and a number to add", async () => {
    const it = versionsProject();
    try {
      // A line with no number of its own, to add one to.
      it.edit("fermata/screens/S-01.js", '<ul class="wf-list"></ul>', '<p class="wf-meta">Two at most</p>\n    <ul class="wf-list"></ul>');
      await fresh("#S-01", pageOf(it));
      const rule = '.fm-row[data-row="1"] .fm-desc .fm-split > .is-ver-add .fm-edit'; // v1 has another in its place
      const note = '.fm-row[data-row="5"] .fm-item .fm-edit'; // and so of part 5's name
      const write = (words) => tab.eval(`(() => { const field = document.querySelector(".fm-ask-field"); field.value = ${q(words)}; field.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`);
      const words = () => tab.eval(`document.querySelector(".fm-ask-field").value`);
      const added = one(".fm-badge.is-new");
      await typeInto(one(rule), "Not one in use.");
      // Words in the talk box for part 2, and for a number to add to that line, not sent.
      await press(badge(2));
      await write("Say what it saves");
      await click(".fm-ask-close");
      await click(".fm-add");
      await press(one(".fm-screen .wf-meta"));
      await tab.until(`document.querySelector(".fm-ask")`);
      await write("Only two?");
      await click(".fm-ask-close");
      await click(".fm-add");
      await tab.until(added);
      // And a text still being changed as another version is picked.
      await tab.eval(`(() => { const el = ${one(note)}; el.focus(); document.execCommand("selectAll"); return true; })()`);
      await tab.send("Input.insertText", { text: "Memo" });

      await pickVersion(1);
      await placed("S-01");
      const notes = [
        { screen: "S-01", part: "1", field: "rules", line: 3, from: "Not one already used.", to: "Not one in use." },
        { screen: "S-01", part: "5", field: "name", from: "Note", to: "Memo" },
      ];
      assert.deepEqual(await kept(), notes);
      assert.deepEqual([await versions(), await toggle()], [TWO, null], "v1 has none before it to show the changes from");
      assert.deepEqual((await rows()).map(([n, , name]) => [n, name]), [["1", "Name"], ["2", "Invite code"], ["3", "Save"], ["4", "Saved plans"], ["5", "Compare"]]);
      assert.equal(await count(NOTES), 0, "nothing to change, answer, add or open, and none of the notes over it");
      assert.equal(await count(CHANGES), 0);
      assert.equal(await tab.eval(`document.querySelector(".fm-head .fm-ver").textContent`), "2026-12-20");
      // A number picks its part, on the wireframe, in the table or from the keyboard, with no box to
      // write in; the screen's id does nothing.
      const picks = async (name, what) => assert.deepEqual([await texts(".fm-row.is-picked strong"), await count(".fm-ask")], [[name], 0], what);
      await press(badge(3));
      await picks("Save", "its badge pressed");
      await tab.until(`document.querySelector(".fm-pick")`);
      await press(badge(3));
      assert.equal(await count(".is-picked"), 0, "pressed again, it is let go");
      await press(one('.fm-row[data-row="5"] .fm-num'));
      await picks("Compare", "its number pressed");
      await key("Escape", 27);
      assert.equal(await count(".is-picked"), 0, "Esc");
      await tab.eval(`document.querySelector('.fm-row[data-row="1"] .fm-num').focus(), true`);
      await key("Enter", 13, "\r");
      await picks("Name", "Enter");
      await press(one(".fm-head .fm-id"));
      assert.equal(await count(".fm-ask"), 0);
      // Its texts take no typing.
      await press(one('.fm-row[data-row="1"] strong'));
      await tab.send("Input.insertText", { text: "typed" });
      assert.equal((await rows())[0][2], "Name");
      // Its screens are v1's: S-03 is one of them, and S-04 isn't.
      assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-path [data-screen]")].map((el) => el.getAttribute("data-screen"))`), ["S-01", "S-02", "S-03"]);
      // The notes read again there, as when another tab changes them: still the spec's as it is now.
      await tab.eval(`window.dispatchEvent(new StorageEvent("storage", { key: null })), true`);
      assert.deepEqual([await count(NOTES), await kept()], [0, notes]);

      // Back on the spec as it is now: all of it as it was, the words in the box too.
      await pickVersion(2);
      await placed("S-01");
      await tab.until(added);
      assert.deepEqual([await texts(rule), await texts(note), await texts(".fm-badge.is-new"), await kept()], [["Not one in use."], ["Memo"], ["6"], notes]);
      await press(badge(2));
      assert.equal(await words(), "Say what it saves");
      await click(".fm-ask-close");
      await press(added);
      assert.equal(await words(), "Only two?");

      // The box open as another version is picked: it closes, and its words stay.
      await write("Only two, ever?");
      await pickVersion(1);
      await placed("S-01");
      assert.equal(await count(NOTES), 0);
      await pickVersion(2);
      await tab.until(`${added}?.style.left`);
      await press(added);
      assert.equal(await words(), "Only two, ever?");
    } finally {
      it.remove();
    }
  });

  test("the version's button and the one that shows its changes stand on one line, as tall, their texts in the middle", async () => {
    await fresh();
    assertLinedUp(await tab.eval(LINED_UP(".fm-ver-pick", ".fm-diff-btn")));
    await click(".fm-diff-btn");
    assertLinedUp(await tab.eval(LINED_UP(".fm-ver-pick", ".fm-diff-btn")));
  });

  // The list, while it is open: where it is on the window, from its button, and what it can scroll.
  const menu = () => tab.eval(`(() => {
    const box = document.querySelector(".fm-ver-menu");
    if (!box) return null;
    const r = box.getBoundingClientRect();
    const b = document.querySelector(".fm-ver-pick").getBoundingClientRect();
    const s = getComputedStyle(box);
    return { on: box.parentElement === document.body, position: s.position, overflowY: s.overflowY, under: r.top - b.bottom, right: b.right - r.right,
      inside: r.left >= 12 && r.right <= innerWidth - 12 && r.bottom <= innerHeight - 12, height: box.clientHeight, whole: box.scrollHeight, lines: box.children.length };
  })()`);
  const expanded = () => tab.eval(`document.querySelector(".fm-ver-pick").getAttribute("aria-expanded")`);
  // Which version has the keyboard's focus in the list, or the class of what has it elsewhere; and of a
  // version, whether all of its line shows in the list.
  const focus = () => tab.eval(`document.activeElement.closest(".fm-ver-menu") ? document.activeElement.getAttribute("data-version") : document.activeElement.className`);
  const showsLine = (version) => tab.eval(`(() => {
    const line = document.querySelector('.fm-ver-opt[data-version="${version}"]').getBoundingClientRect();
    const box = document.querySelector(".fm-ver-menu").getBoundingClientRect();
    return line.top >= box.top && line.bottom <= box.bottom;
  })()`);

  test("the version's button opens the list under it, over the page; Esc, a press elsewhere, the line scrolled and the window resized close it", async () => {
    await fresh();
    assert.equal(await expanded(), "false");
    await press(one(".fm-ver-pick"));
    const { height, whole, ...at } = await menu();
    assert.deepEqual(at, { on: true, position: "fixed", overflowY: "auto", under: 6, right: 0, inside: true, lines: 2 });
    assert.equal(height, whole, "two lines need no scrolling");
    assert.deepEqual([await expanded(), await focus()], ["true", "2"]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-ver-opt")].map((el) => [el.getAttribute("role"), el.getAttribute("aria-selected"), el.classList.contains("is-current"), el.title, [...el.children].map((part) => part.textContent)])`), [
      ["option", "true", true, "A note on each plan", ["v2", "A note on each plan", "2026-12-26"]],
      ["option", "false", false, "", ["v1", "", "2026-12-20"]],
    ]);
    // Each date at the line's right end, with a note before it or none.
    assert.equal(await tab.eval(`new Set([...document.querySelectorAll(".fm-ver-date")].map((el) => Math.round(el.getBoundingClientRect().right))).size`), 1);

    // Esc lets go of nothing else: the part picked stays.
    await press(one(".fm-ver-pick"));
    assert.deepEqual([await menu(), await expanded(), await focus()], [null, "false", "fm-ver-pick"], "pressed again");
    await press(badge(1));
    await press(one(".fm-ver-pick"));
    await key("Escape", 27);
    assert.deepEqual([await menu(), await focus(), await count(".fm-row.is-picked")], [null, "fm-ver-pick", 1]);

    await press(one(".fm-ver-pick"));
    await press(one(".fm-head h1"));
    assert.equal(await menu(), null, "a press elsewhere");
    await press(one(".fm-ver-pick"));
    await tab.eval(`location.hash = "#S-02"`);
    await placed("S-02");
    assert.equal(await menu(), null, "another address");
    try {
      await press(one(".fm-ver-pick"));
      await tab.send("Emulation.setDeviceMetricsOverride", { width: 380, height: 700, deviceScaleFactor: 1, mobile: false });
      await tab.until(`!document.querySelector(".fm-ver-menu")`);
      // The line at the top scrolls sideways here, and doesn't cut the list.
      await tab.until(`(() => { const line = document.querySelector(".fm-entries"); return line.scrollWidth > line.clientWidth; })()`);
      await press(one(".fm-ver-pick"));
      const narrow = await menu();
      assert.deepEqual([narrow.inside, narrow.under], [true, 6]);
      await tab.eval(`document.querySelector(".fm-entries").scrollBy(document.querySelector(".fm-entries").scrollLeft > 20 ? -20 : 20, 0), true`);
      await tab.until(`!document.querySelector(".fm-ver-menu")`);
    } finally {
      await tab.send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    }
  });

  test("the list from the keyboard: an arrow opens it, the arrows, Home and End go through it, Enter and Space pick, and the focus is on the button again", async () => {
    await fresh();
    await tab.eval(`document.querySelector(".fm-ver-pick").focus(), true`);
    await key("ArrowDown", 40);
    assert.deepEqual([await focus(), await expanded()], ["2", "true"]);
    const goes = async (name, code, to) => { await key(name, code); assert.equal(await focus(), to, name); };
    await goes("ArrowDown", 40, "1");
    await goes("ArrowDown", 40, "1");
    await goes("ArrowUp", 38, "2");
    await goes("ArrowUp", 38, "2");
    await goes("End", 35, "1");
    await goes("Home", 36, "2");
    await goes("Escape", 27, "fm-ver-pick");
    assert.deepEqual([await menu(), (await where())[2]], [null, "2"], "nothing picked");

    await key("ArrowUp", 38);
    await goes("ArrowDown", 40, "1");
    await key("Enter", 13, "\r");
    await placed("S-01");
    assert.deepEqual([await menu(), (await where())[2], await focus(), await expanded()], [null, "1", "fm-ver-pick", "false"]);
    await key(" ", 32, " ");
    assert.equal(await focus(), "1", "opened as any button is");
    await goes("ArrowUp", 38, "2");
    await key(" ", 32, " ");
    await placed("S-01");
    assert.deepEqual([await menu(), (await where())[2], await focus()], [null, "2", "fm-ver-pick"]);
    // Tab goes on from the button.
    await key("ArrowDown", 40);
    await key("Tab", 9);
    assert.deepEqual([await menu(), await focus()], [null, "fm-diff-btn"]);
  });

  test("of more versions than the list shows at once it scrolls, the one on the page in view, and of more than 20 it has the latest 20", async () => {
    const it = versionsProject();
    try {
      // v1 to v24 the same but for their notes, and v25 on the page.
      const [first] = snapshotsIn(it.read("fermata/versions.js"));
      const ids = first.screens.map(({ id }) => id);
      const keep = (most) => it.write("fermata/versions.js", versionsText({
        current: { version: most, updated: "2026-12-26", note: "A note on each plan" },
        history: Array.from({ length: most - 1 }, (_, i) => ({ version: i + 1, updated: "2026-12-20", note: `Change ${i + 1}, ${"with a long note ".repeat(6).trim()}`, order: ids })),
        snapshots: [first, ...Array.from({ length: most - 2 }, (_, i) => ({ ...first, version: i + 2, reuse: [{ from: 1, ids }], screens: [] }))],
      }));
      keep(9);
      await fresh("#S-01", pageOf(it));
      await press(one(".fm-ver-pick"));
      assert.equal((await menu()).lines, 9);
      assert.ok((await menu()).whole > (await menu()).height, "nine are more than it shows");

      keep(25);
      await fresh("#S-01", pageOf(it));
      assert.deepEqual((await versions()).map(([num]) => num), Array.from({ length: 20 }, (_, i) => `v${25 - i}`));
      await press(one(".fm-ver-pick"));
      const { height, whole, ...at } = await menu();
      assert.deepEqual(at, { on: true, position: "fixed", overflowY: "auto", under: 6, right: 0, inside: true, lines: 20 });
      assert.ok(height <= 266 && whole > height, `${height} of ${whole}`);
      assert.ok(await tab.eval(`[...document.querySelectorAll(".fm-ver-menu, .fm-ver-opt")].every((el) => el.scrollWidth <= el.clientWidth)`), "a long note is cut, and nothing scrolls sideways");
      assert.deepEqual([await showsLine(25), await showsLine(6)], [true, false]);
      await key("End", 35);
      assert.deepEqual([await focus(), await showsLine(6)], ["6", true]);
      await key("Enter", 13, "\r");
      await placed("S-01");
      assert.deepEqual([await where(), await texts(".fm-ver-pick")], [["#S-01", "S-01", "6"], ["v6"]]);
      await press(one(".fm-ver-pick"));
      assert.deepEqual([await focus(), await showsLine(6)], ["6", true], "the one on the page, in view as it opens");
    } finally {
      it.remove();
    }
  });

  test("the version picked stays from screen to screen, and what isn't in it gives the first screen; a screen only it has opens in it", async () => {
    await fresh();
    await pickVersion(1);
    await tab.eval(`location.hash = "#S-03"`);
    await placed("S-03");
    assert.deepEqual([await where(), await count(CHANGES)], [["#S-03", "S-03", "1"], 0]);
    // Its question can still be gone to there, though not answered, so with no mark.
    assert.deepEqual([await texts(".fm-unsure-bar > *"), await count(".is-open, .is-risky")], [["확인 필요", "2"], 0]);
    await press(one(".fm-unsure-go"));
    assert.deepEqual([await tab.eval(`document.querySelector(".fm-row.is-hot").getAttribute("data-row")`), await count(".fm-ask")], ["2", 0]);
    // In v2 it is the one taken out; S-04 is v2's alone.
    await pickVersion(2);
    await placed("S-03");
    assert.deepEqual([await count(".fm-device.is-ver-del"), await count(".fm-unsure-bar")], [1, 0]);
    await tab.eval(`location.hash = "#S-04"`);
    await placed("S-04");
    await pickVersion(1);
    await placed("S-01");
    assert.deepEqual(await where(), ["#S-01", "S-01", "1"]);
    // On the overview, v1's; nothing it changed, and nothing still to be built is v1's.
    await click(".fm-doc");
    await tab.until(`document.querySelector(".fm-overview")`);
    assert.equal(await tab.eval(`document.querySelector(".fm-ov-meta").textContent`), "화면 3 · 변경 예정 1 · 확인 필요 1 · 2026-12-20");
    await pickVersion(2);
    assert.equal((await texts(".fm-ov-section > h2"))[0], "v2 변경 내역");
  });

  test("a spec of one screen, with no flows.js: the line at the top stays for its versions, v1 to v2 and back, and the screens' tabs mark what changed", async () => {
    const it = project("versions");
    try {
      // v1 of S-01 alone; v2 adds S-04, and has no flows.js either.
      const page = it.read("fermata/index.html").replace(/ {2}<script src="(flows|screens\/S-0[23])\.js"><\/script>\n/g, "");
      it.write("fermata/index.html", page);
      for (const file of ["flows.js", "screens/S-02.js", "screens/S-03.js"]) rmSync(it.path("fermata", file));
      const kept = script("version.mjs", ["fermata"], it.root);
      assert.equal(kept.code, 0, kept.err);
      // As it is now, still of one screen: the line has the two versions, though nothing changed.
      await fresh("#S-01", pageOf(it));
      const tabs = () => tab.eval(`[...document.querySelectorAll(".fm-tabs > .fm-tab")].map((el) => [el.getAttribute("data-screen"), [...el.classList].find((name) => name.startsWith("is-ver-")) || null])`);
      assert.deepEqual([(await versions()).length, await tabs()], [2, [["S-01", null]]]);
      await pickVersion(1);
      assert.deepEqual([await tabs(), await toggle(), await count(NOTES)], [[["S-01", null]], null, 0]);
      await pickVersion(2);
      assert.ok(await count("[contenteditable]") > 0);

      for (const id of ["S-01", "S-04"]) it.write(`fermata/screens/${id}.js`, p.read(`fermata/screens/${id}.js`));
      it.edit("fermata/index.html", '  <script src="screens/S-01.js"></script>\n', '  <script src="screens/S-01.js"></script>\n  <script src="screens/S-04.js"></script>\n');
      await fresh("#S-04", pageOf(it));
      assert.deepEqual(await tabs(), [["S-01", "is-ver-mod"], ["S-04", "is-ver-add"]]);
      assert.deepEqual((await colorKey()).map(([word]) => word), ["추가", "수정", "확정 · 미구현"], "the colors of the tabs too");
      await pickVersion(1);
      await placed("S-01");
      assert.deepEqual([await tabs(), await where()], [[["S-01", null]], ["#S-01", "S-01", "1"]]);
      assert.deepEqual((await colorKey()).map(([word]) => word), ["변경 예정"], "and none left over from the version before");
      await pickVersion(2);
      assert.deepEqual((await tabs()).length, 2);

      // And v2 of one screen, the other taken out: its tab stays, struck through, while that shows.
      assert.equal(script("version.mjs", ["fermata"], it.root).code, 0);
      it.edit("fermata/index.html", '  <script src="screens/S-04.js"></script>\n', "");
      rmSync(it.path("fermata/screens/S-04.js"));
      await fresh("#S-01", pageOf(it));
      assert.deepEqual([await tabs(), await struck(".fm-tab del")], [[["S-01", null], ["S-04", "is-ver-del"]], [["Plans side by side", true]]]);
      await click(".fm-diff-btn");
      assert.deepEqual([await tabs(), await count(".fm-ver-pick")], [[["S-01", null]], 1]);
    } finally {
      it.remove();
    }
  });

  test("what is confirmed and not built says so, with what is left where it says it; once built, that goes, and v2's changes stay as they were", async () => {
    await fresh();
    // Part 5: what is left, in a box of its own, the place in the code in its tooltip; part 2's says
    // no more than that it is, so its tag alone.
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-desc > .fm-note.is-unbuilt")].map((note) => [note.closest(".fm-row").getAttribute("data-row"), [...note.children].map((el) => el.textContent), note.querySelector("[title]")?.title, getComputedStyle(note).borderLeftColor])`),
      [["5", ["확정 · 미구현", "The app has no column for it yet."], "src/plan.js:12", UNBUILT]]);
    const looks = async () => ({
      badges: await badges(), boxes: await boxes(), was: await texts(".fm-ver-was"), gone: await texts(".fm-row-del strong, .fm-line.is-ver-del, .fm-oc.is-ver-del .fm-when"),
      ver: await texts('.fm-spec .fm-tag[class*="is-ver-"]'), version: (await where())[2],
      cards: await tab.eval(`[...document.querySelectorAll(".fm-path [data-screen]")].map((el) => [el.getAttribute("data-screen"), [...el.classList].find((name) => name.startsWith("is-ver-")) || null])`),
    });
    const before = await looks();

    // As a build leaves it: where the app has each part, and nothing left to build; no new version.
    const built = versionsProject();
    try {
      const file = "fermata/screens/S-01.js";
      built.edit(file, "  updated: \"2026-12-26\",\n", "  updated: \"2026-12-26\",\n  source: \"src/plan.js\", route: \"/plan\", seen: \"app\",\n");
      built.write(file, built.read(file).replace(/, unbuilt: true/g, ', from: "src/plan.js:3"').replace(/unbuilt: "[^"]*"/, 'from: "src/plan.js:12"').replace(/kind: "(input|list|link)", desc/g, 'kind: "$1", from: "src/plan.js:9", desc'));
      built.edit("fermata/screens/S-04.js", "  unbuilt: true,\n", "  source: \"src/side.js\",\n");
      built.write("fermata/screens/S-02.js", built.read("fermata/screens/S-02.js").replace("  device:", '  source: "src/one.js",\n  device:').replace(/kind: "(display|button)"/g, 'kind: "$1", from: "src/one.js:2"'));
      assert.doesNotMatch(built.check().out, /unbuilt/);
      await fresh("#S-01", pageOf(built));
      assert.equal(await count(".is-unbuilt"), 0);
      assert.deepEqual(await looks(), before);
      await open("#/", pageOf(built));
      assert.deepEqual((await texts(".fm-ov-section > h2")).slice(0, 2), ["v2 변경 내역", "변경 예정"]);
    } finally {
      built.remove();
    }
  });

  test("a screen taken out of the spec that the app has yet says so, by versions.js's current.unbuilt, on the screen and on the overview", async () => {
    const it = versionsProject();
    try {
      it.edit("fermata/versions.js", 'note: "A note on each plan" }', 'note: "A note on each plan", unbuilt: [{ screen: "S-03", text: "The menu still opens it (src/menu.js:4)." }] }');
      await fresh("#S-03", pageOf(it));
      assert.deepEqual(await texts(".fm-own .fm-note.is-unbuilt > *"), ["확정 · 미구현", "The menu still opens it."]);
      assert.deepEqual([await count(".fm-own .fm-del-rest .fm-note"), (await seen(".fm-own .fm-note.is-unbuilt")).length], [0, 1], "it shows with what the screen did");
      assert.equal(await tab.eval(`getComputedStyle(document.querySelector(".fm-own .fm-note.is-unbuilt .fm-note-text")).textDecorationLine`), "none", "what is left to do isn't struck through");
      await open("#/", pageOf(it));
      assert.match(await tab.eval(`document.querySelector(".fm-ov-meta").textContent`), /미구현 5/);
      // With the changes not shown, the overview still says it.
      await click(".fm-diff-btn");
      assert.ok((await texts(".fm-ov-item")).includes("The menu still opens it."));
    } finally {
      it.remove();
    }
  });

  test("look mode shows the spec as it is now, with none of it", async () => {
    await tab.goto(`${pageOf(p)}?look#S-01`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.equal(await count(`.fm-ver-bar, .fm-key, ${CHANGES}, .fm-outline, .fm-device .is-unbuilt, .fm-device .is-want`), 0);
    assert.deepEqual((await badges()).map(([n, color]) => [n, color]), [["1", INK], ["2", INK], ["3", INK], ["4", INK], ["5", INK]]);
  });
});

// Served: serve.mjs --show, and the app beside the spec (App). S-01 is in the app, in both versions.
describe("the spec's versions on the page serve.mjs serves", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let app;
  let server;
  let browser;
  let tab;
  const placed = (id) => tab.until(`document.querySelector(".fm-head .fm-id")?.textContent === ${q(id)} && document.querySelector(".fm-badges > .fm-badge")?.style.left`);
  const pickVersion = (version) => tab.eval(pickingVersion(version));
  const state = () => tab.eval(`({
    at: [location.hash, document.querySelector(".fm-head .fm-id")?.textContent, ${VERSION}],
    rows: [...document.querySelectorAll(".fm-row.is-hot")].map((row) => [row.getAttribute("data-row"), row.querySelector("strong").textContent]),
    badges: [...document.querySelectorAll(".fm-badge.is-hot")].map((b) => b.textContent),
  })`);

  before(async () => {
    p = versionsProject();
    for (const file of ["fermata/screens/S-01.js", "fermata/versions.js"]) p.edit(file, '  name: "Save a plan",\n', '  name: "Save a plan",\n  source: "src/plan.js",\n  url: "/plan",\n');
    app = await httpServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end("<!doctype html><title>Plans</title><p>The app</p>"); });
    server = await startServe(p.root, "--port", String(await freePort()), "--app", app.url);
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1440, height: 900 });
  });
  after(async () => {
    await browser?.close();
    await server?.stop();
    await app?.close();
    p?.remove();
  });

  test("App is of the spec as it is now alone: picked there, a version kept before shows its wireframe, with no switch, and it is App again after", async () => {
    const live = () => tab.eval(`[document.querySelectorAll(".fm-switch").length, document.querySelector(".fm-stage").classList.contains("is-live"), document.querySelectorAll("iframe").length]`);
    await tab.goto(`${server.address}#S-01`);
    await placed("S-01");
    assert.deepEqual(await live(), [1, false, 0]);
    assertLinedUp(await tab.eval(LINED_UP(".fm-ver-pick", ".fm-diff-btn", ".fm-watch-btn")));
    await tab.eval(`document.querySelector('.fm-view[data-view="live"]').click(), true`);
    assert.deepEqual(await live(), [1, true, 1]);
    await pickVersion(1);
    await placed("S-01");
    assert.deepEqual(await live(), [0, false, 0]);
    await pickVersion(2);
    assert.deepEqual(await live(), [1, true, 1]);
    await tab.eval(`document.querySelector('.fm-view[data-view="spec"]').click(), true`);
  });

  test("serve.mjs --show --n points at the part that has the number now, not at one taken out; from a version kept before, on the spec as it is now", async () => {
    const show = async (hash, ...args) => {
      const run = await scriptAsync("serve.mjs", ["--show", `${server.address}${hash}`, ...args], { cwd: p.root });
      assert.equal(run.code, 0, run.out + run.err);
    };
    await tab.goto(`${server.address}#S-02`);
    await placed("S-02");
    await show("#S-01", "--n", "2");
    await tab.until(`document.querySelector(".fm-badge.is-hot")`);
    assert.deepEqual(await state(), { at: ["#S-01", "S-01", "2"], rows: [["2", "Save it"]], badges: ["2"] });

    // On v1, at the same screen, where 2 is another part.
    await pickVersion(1);
    await placed("S-01");
    assert.deepEqual((await state()).rows, []);
    await show("#S-01", "--n", "2");
    await tab.until(`document.querySelector(".fm-badge.is-hot")`);
    assert.deepEqual(await state(), { at: ["#S-01", "S-01", "2"], rows: [["2", "Save it"]], badges: ["2"] });

    // On v1, at a screen v2 doesn't have, to one v1 doesn't.
    await pickVersion(1);
    await tab.eval(`location.hash = "#S-03"`);
    await placed("S-03");
    await show("#S-04", "--n", "1");
    await tab.until(`document.querySelector(".fm-badge.is-hot")`);
    assert.deepEqual(await state(), { at: ["#S-04", "S-04", "2"], rows: [["1", "Its title"]], badges: ["1"] });

    // And from v1's overview.
    await pickVersion(1);
    await tab.eval(`document.querySelector(".fm-doc").click(), true`);
    await tab.until(`document.querySelector(".fm-overview")`);
    await show("#S-01", "--n", "4");
    await tab.until(`document.querySelector(".fm-badge.is-hot")`);
    assert.deepEqual(await state(), { at: ["#S-01", "S-01", "2"], rows: [["4", "Compare"]], badges: ["4"] });
  });
});
