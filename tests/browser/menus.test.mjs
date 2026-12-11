// A menu many screens share (a sidebar, a tab bar), read from the spec page's DOM in a browser: a
// part of one name that moves to a screen from four other screens or more shows once in its ways
// in (들어오는 곳), after the other ways, its name and how many screens, which ones in its
// tooltip and, printed, under it; from three it shows a line per screen as before. In the table,
// each of a part's outcomes shows on its own, with no box to tick. Nothing the page said before
// goes missing. One browser for the whole file.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { SKILL, project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;

// The parts, as [number, name, outcomes]. The sidebar moves home and to the settings; a back move
// is left out of the ways in, so S-07's doesn't count.
const SIDEBAR = [1, "사이드바", [{ id: "nav-home", when: "홈을 누르면", go: "S-01" }, { id: "nav-set", when: "설정을 누르면", go: "S-06" }]];
const TABS = [2, "탭 바", [{ id: "tab-home", when: "누르면", go: "S-01" }]];
const PROJECT = (n) => [n, "프로젝트 단추", [{ id: "project", when: "누르면", go: "S-01" }]];
const SAVE = [5, "저장", [
  { id: "saved", type: "success", when: "누르면", text: "목록에 더한다", message: "저장했어요" },
  { id: "to-detail", when: "다 되면", go: "S-03" },
  { id: "to-search", when: "찾기를 누르면", go: "S-04" },
  { id: "held", when: "길게 누르면", go: "S-05", how: "단추를 길게 누르기" },
]];
const SCREENS = {
  "S-01": ["홈", [[1, "제목"]]],
  "S-02": ["목록", [SIDEBAR, TABS, PROJECT(3), SAVE]],
  "S-03": ["상세", [SIDEBAR, TABS, PROJECT(3)]],
  "S-04": ["검색", [SIDEBAR, TABS]],
  "S-05": ["알림", [SIDEBAR, PROJECT(4)]],
  "S-06": ["설정", [[1, "다음", [{ id: "next", when: "누르면", go: "S-01" }]], PROJECT(4)]],
  "S-07": ["도움말", [[1, "사이드바", [{ id: "back", type: "back", when: "누르면", go: "S-01" }]]]],
};

// A screen's file: each part a button numbered as it is.
function screenFile(id, [name, parts]) {
  const html = parts.map(([n, part]) => `<button type="button" class="wf-button" data-n="${n}">${part}</button>`).join("\n");
  const items = Object.fromEntries(parts.map(([n, part, outcomes]) => [n, { name: part, kind: "button", ...(outcomes ? { outcomes } : {}) }]));
  return `fermata.screen(${q(id)}, ${q({ name, purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-09", html, items }, null, 2)});\n`;
}

function files() {
  const out = {};
  for (const [id, screen] of Object.entries(SCREENS)) out[`fermata/screens/${id}.js`] = screenFile(id, screen);
  out["fermata/index.html"] = [
    "<!doctype html>",
    '<html lang="ko">',
    "<head>",
    '  <meta charset="utf-8">',
    "  <title>Menus spec</title>",
    '  <link rel="icon" href="data:,">',
    '  <link rel="stylesheet" href="runtime/fermata.css">',
    "</head>",
    "<body>",
    '  <script src="runtime/fermata.js"></script>',
    ...Object.keys(SCREENS).map((id) => `  <script src="screens/${id}.js"></script>`),
    "</body>",
    "</html>",
    "",
  ].join("\n");
  return out;
}

// Where S-01 is entered from, as the page had it before menus: each other screen's parts that move
// there, back moves left out, as "screen|its name|part|its name".
function waysInBefore(screens) {
  const ways = [];
  for (const [sid, [name, parts]] of Object.entries(screens)) {
    if (sid === "S-01") continue;
    for (const [n, part, outcomes = []] of parts) {
      if (outcomes.some((o) => o.go === "S-01" && o.type !== "back")) ways.push(`${sid}|${name}|${n}|${part}`);
    }
  }
  return ways.sort();
}

describe("a menu many screens share, once in the ways in, and a box for each of its moves in the table", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  const open = async (hash) => {
    await tab.goto(`${page}${hash}`);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badge")];
      return document.querySelector(".fm-spec") && badges.length > 0 && badges.every((b) => b.hidden || b.style.left);
    })()`);
  };
  // 들어오는 곳 as the page shows it: each way's text, then each menu's text (its ids for paper
  // left out), its tooltip, and the ids it lists for paper.
  const entered = () => tab.eval(`(() => {
    const dd = [...document.querySelectorAll(".fm-facts dt")].find((dt) => dt.textContent === "들어오는 곳" || dt.textContent === "Entered from").nextElementSibling;
    const shown = (el) => [...el.childNodes].filter((n) => !(n.classList && n.classList.contains("fm-menu-ids"))).map((n) => n.textContent).join("");
    return {
      order: [...dd.children].map((el) => el.className),
      ways: [...dd.querySelectorAll(":scope > .fm-way")].map((way) => way.textContent),
      menus: [...dd.querySelectorAll(".fm-menus > .fm-menu")].map((menu) => ({
        text: shown(menu),
        title: menu.title,
        ids: [...menu.querySelectorAll(".fm-menu-ids a")].map((a) => [a.textContent, a.getAttribute("href")]),
      })),
    };
  })()`);
  // Each outcome in the table: its part's number, and its top line (its tag, when, what happens
  // when it is a sentence, and a move).
  const checks = () => tab.eval(`[...document.querySelectorAll(".fm-table .fm-oc")].map((li) => li.closest(".fm-row").getAttribute("data-row") + " " + li.querySelector(".fm-oc-top").textContent)`);

  before(async () => {
    p = project(null, files());
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("a part of one name from four screens or more shows once, after the other ways: its numbers, its name and how many screens; from three, a line per screen", async () => {
    await open("#S-01");
    const got = await entered();
    assert.deepEqual(got.order, ["fm-way", "fm-way", "fm-way", "fm-way", "fm-menus"], "the ways first, then the menus on one line");
    assert.deepEqual(got.ways, [
      // The tab bar is on three screens: a line each. S-05 has only menus: no line of its own.
      "S-02 목록2 탭 바",
      "S-03 상세2 탭 바",
      "S-04 검색2 탭 바",
      "S-06 설정1 다음",
    ]);
    assert.deepEqual(got.menus.map((menu) => menu.text), [
      "1 사이드바 · 4개 화면", // S-07's sidebar goes back: not counted
      "34 프로젝트 단추 · 4개 화면", // part 3 on two screens, part 4 on two
    ]);
    // The menus share a line, and only their tooltips name the screens.
    const look = await tab.eval(`(() => {
      const menus = [...document.querySelectorAll(".fm-menu")];
      return {
        tops: menus.map((menu) => Math.round(menu.getBoundingClientRect().top)),
        ids: [...document.querySelectorAll(".fm-menu-ids")].map((el) => getComputedStyle(el).display),
      };
    })()`);
    assert.equal(new Set(look.tops).size, 1, `one line: ${look.tops}`);
    assert.deepEqual(look.ids, ["none", "none"]);
  });

  test("a menu's tooltip: each screen's id and name, in the order they were loaded, and the part's number there when the numbers differ", async () => {
    await open("#S-01");
    const got = await entered();
    assert.deepEqual(got.menus.map((menu) => menu.title.split("\n")), [
      ["S-02 목록", "S-03 상세", "S-04 검색", "S-05 알림"],
      ["S-02 목록 · 3", "S-03 상세 · 3", "S-05 알림 · 4", "S-06 설정 · 4"],
    ]);
  });

  test("nothing goes missing: the ways and the menus' tooltips name every screen and part that moved here before", async () => {
    await open("#S-01");
    const got = await entered();
    const now = [];
    for (const way of await tab.eval(`[...document.querySelectorAll(".fm-facts .fm-way")].map((way) => {
      const nodes = [...way.childNodes];
      return {
        sid: way.querySelector("a").textContent,
        name: nodes[1].textContent.trim(),
        parts: [...way.querySelectorAll(".fm-cue-n")].map((cue) => [cue.textContent, cue.nextSibling.textContent.trim()]),
      };
    })`)) {
      for (const [n, part] of way.parts) now.push(`${way.sid}|${way.name}|${n}|${part}`);
    }
    for (const menu of got.menus) {
      const [, cues, name, count] = menu.text.match(/^(\d+) (.+) · (\d+)개 화면$/);
      const lines = menu.title.split("\n");
      assert.equal(lines.length, Number(count), "as many screens as it says");
      for (const line of lines) {
        const [, sid, screen, numbers] = line.match(/^(\S+) (.+?)(?: · ([\d, ]+))?$/);
        const parts = numbers ? numbers.split(", ") : [cues];
        for (const n of parts) now.push(`${sid}|${screen}|${n}|${name}`);
      }
    }
    assert.deepEqual(now.sort(), waysInBefore(SCREENS));
  });

  test("printed, and in the PDF's copy, each menu on a line of its own with its screens' ids under it in small type, each a link", async () => {
    await open("#S-01");
    const got = await entered();
    assert.deepEqual(got.menus.map((menu) => menu.ids), [
      [["S-02", "#S-02"], ["S-03", "#S-03"], ["S-04", "#S-04"], ["S-05", "#S-05"]],
      [["S-02", "#S-02"], ["S-03", "#S-03"], ["S-05", "#S-05"], ["S-06", "#S-06"]],
    ]);
    const printed = () => tab.eval(`(() => {
      const menus = [...document.querySelectorAll(".fm-menu")];
      const ids = [...document.querySelectorAll(".fm-menu-ids")];
      return {
        menus: menus.map((menu) => getComputedStyle(menu).display),
        ids: ids.map((el) => [getComputedStyle(el).display, getComputedStyle(el).fontSize, el.innerText]),
        under: ids.map((el, i) => el.getBoundingClientRect().top >= menus[i].querySelector(".fm-cue-n").getBoundingClientRect().bottom),
      };
    })()`);
    await tab.send("Emulation.setEmulatedMedia", { media: "print" });
    try {
      const look = await printed();
      assert.deepEqual(look.menus, ["block", "block"]);
      assert.deepEqual(look.ids.map(([display, size]) => [display, size]), [["block", "11px"], ["block", "11px"]]);
      assert.equal(look.ids[0][2], "S-02, S-03, S-04, S-05");
      // The numbers differ: the ids by number.
      assert.match(look.ids[1][2], /^3 S-02, S-03\s*4 S-05, S-06$/);
      assert.deepEqual(look.under, [true, true]);
    } finally {
      await tab.send("Emulation.setEmulatedMedia", { media: "" });
    }
    const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
    const copy = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true });\n})()`);
    assert.match(copy.head, /<div class="fm-menus"><span class="fm-menu" title="S-02 목록\nS-03 상세\nS-04 검색\nS-05 알림">/);
    // export.mjs links each id to its screen's section, as it does a way's.
    assert.match(copy.head, /<span class="fm-menu-ids"><a class="fm-way-id" href="#S-02">S-02<\/a>, <a class="fm-way-id" href="#S-03">S-03<\/a>/);
  });

  test("in the table, each of a part's outcomes shows on its own, the moves of a menu each too, with no box to tick; every outcome shows", async () => {
    await open("#S-02");
    assert.deepEqual(await checks(), [
      "1 홈을 누르면→ S-01 홈",
      "1 설정을 누르면→ S-06 설정",
      "2 누르면→ S-01 홈",
      "3 누르면→ S-01 홈",
      "5 성공누르면 목록에 더한다",
      "5 다 되면→ S-03 상세",
      "5 찾기를 누르면→ S-04 검색",
      "5 길게 누르면→ S-05 알림",
    ]);
    assert.equal(await tab.eval(`document.querySelectorAll(".fm-table input").length`), 0);
    // Every outcome of the screen is in the table, by its when and where it goes, or what it says.
    const text = await tab.eval(`document.querySelector(".fm-table").textContent`);
    const [, parts] = SCREENS["S-02"];
    for (const [, , outcomes = []] of parts) {
      for (const o of outcomes) assert.ok(text.includes(o.when) && text.includes(o.go || o.text), o.id);
    }
  });

  test("a fourth screen with the tab bar makes it a menu too, after the sidebar, as met", async () => {
    p.write("fermata/screens/S-05.js", screenFile("S-05", ["알림", [SIDEBAR, TABS, PROJECT(4)]]));
    await open("#S-01");
    const got = await entered();
    assert.deepEqual(got.order, ["fm-way", "fm-menus"]);
    assert.deepEqual(got.ways, ["S-06 설정1 다음"]);
    assert.deepEqual(got.menus.map((menu) => [menu.text, menu.title.split("\n")]), [
      ["1 사이드바 · 4개 화면", ["S-02 목록", "S-03 상세", "S-04 검색", "S-05 알림"]],
      ["2 탭 바 · 4개 화면", ["S-02 목록", "S-03 상세", "S-04 검색", "S-05 알림"]],
      ["34 프로젝트 단추 · 4개 화면", ["S-02 목록 · 3", "S-03 상세 · 3", "S-05 알림 · 4", "S-06 설정 · 4"]],
    ]);
  });

  test("on an English page: \"<name> · 4 screens\"", async () => {
    p.edit("fermata/index.html", '<html lang="ko">', '<html lang="en">');
    await open("#S-01");
    assert.deepEqual((await entered()).menus.map((menu) => menu.text), [
      "1 사이드바 · 4 screens",
      "2 탭 바 · 4 screens",
      "34 프로젝트 단추 · 4 screens",
    ]);
  });
});
