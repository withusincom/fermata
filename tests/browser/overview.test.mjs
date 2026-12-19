// The overview on the spec page, read from its DOM in a browser: the spec's title on the line at
// the window's top opens it at #/, an address no screen can have; it shows the title, one line of
// counts that check.mjs's last line agrees with, the planned changes and the questions by screen,
// each opening its screen at its part, and every screen in a table, each a link the keyboard
// reaches; its texts a sentence a line, as the spec's; nothing that explains it. Back and Forward
// move between it and the screens, and with no address the page opens on the first screen, as
// ever. On the desk fixture, and on the seat-booking example with the skill's runtime. One browser.

import assert from "node:assert/strict";
import { copyFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { REPO, SKILL, copyTree, project, removeDir, script, tempDir } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;

describe("the overview", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let seat;
  let browser;
  let tab;
  let desk;
  const open = async (url) => {
    await tab.goto(url);
    await tab.until(`document.querySelector(".fm-overview, .fm-spec")`);
  };
  const key = async (name, code, keyCode) => {
    const text = name === "Enter" ? { text: "\r", unmodifiedText: "\r" } : {};
    await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key: name, code, windowsVirtualKeyCode: keyCode, ...text });
    await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key: name, code, windowsVirtualKeyCode: keyCode });
  };
  // What the overview shows: its title, its line of counts, its parts' titles, the planned changes
  // and questions by screen ([id, [part number or "", text]]), and the table's rows' links.
  const shown = () => tab.eval(`(() => {
    const ov = document.querySelector(".fm-overview");
    const shows = (el) => [...el.childNodes].map((n) => (n.nodeType === 3 ? n.textContent : getComputedStyle(n).display === "none" ? "" : shows(n))).join("");
    const groups = (section) => [...section.querySelectorAll(".fm-ov-group")].map((g) => [
      g.querySelector(".fm-ov-id").textContent,
      [...g.querySelectorAll(".fm-ov-item")].map((a) => [a.getAttribute("data-part") || "", [...a.querySelectorAll(".fm-line")].map((line) => shows(line).trim()).join("|")]),
    ]);
    const sections = [...ov.querySelectorAll(":scope > .fm-ov-section")];
    return {
      kids: [...ov.children].map((el) => el.localName + "." + el.className),
      title: ov.querySelector("h1").textContent,
      meta: ov.querySelector(".fm-ov-meta").textContent,
      parts: sections.map((s) => s.querySelector("h2").textContent),
      planned: sections.length > 2 ? groups(sections[0]) : null,
      asked: sections.length > 2 ? groups(sections[1]) : null,
      links: [...ov.querySelectorAll(".fm-ov-table tbody tr")].map((tr) => tr.querySelector("a") && [tr.querySelector("a").textContent, tr.querySelector("a").getAttribute("href")]),
      // Nothing that explains it: no caption, legend or note, and no paragraph but the counts.
      explained: ov.querySelectorAll("caption, legend, figcaption, small, aside, p:not(.fm-ov-meta)").length,
    };
  })()`);
  // check.mjs's counts: planned changes and questions to confirm, from its last line.
  const counted = (cwd, dir) => {
    const run = script("check.mjs", [dir], cwd);
    const m = run.lines[run.lines.length - 1].match(/planned changes (\d+) · to confirm (\d+)$/);
    assert.ok(m, run.out);
    return [Number(m[1]), Number(m[2])];
  };

  before(async () => {
    p = project("desk");
    desk = pathToFileURL(p.path("fermata/index.html")).href;
    // The seat-booking example, its runtime the skill's.
    seat = tempDir();
    copyTree(join(REPO, "examples", "seat-booking"), seat);
    for (const name of ["fermata.js", "fermata.css"]) copyFileSync(join(SKILL, "assets/runtime", name), join(seat, "fermata/runtime", name));
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1440, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
    if (seat) removeDir(seat);
  });

  test("the title on the line at the window's top opens it at #/: the title, a line of counts as check.mjs counts, what is planned and what is to confirm by screen, every screen in a table; nothing that explains it", async () => {
    await open(`${desk}#S-04`);
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-doc").textContent, document.querySelector(".fm-doc").getAttribute("href")]`), ["Library desk screen spec", "#/"]);
    await tab.eval(`document.querySelector(".fm-doc").click(), true`);
    await tab.until(`location.hash === "#/" && document.querySelector(".fm-overview")`);
    const [planned, asked] = counted(p.root, "fermata");
    const got = await shown();
    assert.deepEqual([planned, asked], [4, 4]);
    assert.deepEqual(got.kids, ["header.fm-ov-head", "section.fm-ov-section", "section.fm-ov-section", "section.fm-ov-section"]);
    assert.equal(got.title, "Library desk screen spec");
    assert.equal(got.meta, `15 screens · ${planned} planned · ${asked} to confirm · 2026-12-16`);
    assert.deepEqual(got.parts, ["Planned", "To confirm", "Screens"]);
    assert.equal(got.planned.flatMap(([, list]) => list).length, planned);
    assert.equal(got.asked.flatMap(([, list]) => list).length, asked);
    // By screen, in the spec's order; a part's number with it, none for the screen's own; a
    // sentence a line, with no full stop at a line's end; the risky question first.
    assert.deepEqual(got.planned, [
      ["S-01", [["4", "Send a reset link to the staff email|Today it does nothing"]]],
      ["S-04", [["", "Show the member's other open loans beside this one"], ["6", "New: mark the copy lost and bill the member its replacement price"]]],
      ["S-15", [["14", "Take the photo with the desk camera"]]],
    ]);
    assert.deepEqual(got.asked.map(([id, list]) => [id, list.map(([n]) => n)]), [["S-04", ["4", "4", "24"]], ["S-12", [""]]]);
    assert.match(got.asked[0][1][0][1], /^Should a member be able to renew a book another member holds/);
    assert.equal(got.links.length, 15);
    assert.deepEqual(got.links[0], ["S-01", "#S-01"]);
    assert.equal(got.explained, 0);
    // The line marks the title, and no tab or entry page.
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-doc").getAttribute("aria-current"), document.querySelectorAll(".fm-entry[aria-current], .fm-tab[aria-current]").length, getComputedStyle(document.querySelector(".fm-flows")).display]`), ["page", 0, "none"]);
  });

  test("on the seat-booking example, in Korean, its counts are check.mjs's too", async () => {
    await open(`${pathToFileURL(join(seat, "fermata/index.html")).href}#/`);
    const [planned, asked] = counted(seat, "fermata");
    const got = await shown();
    assert.equal(got.meta, `화면 7 · 변경 예정 ${planned} · 확인 필요 ${asked} · 2026-12-12`);
    assert.deepEqual(got.parts, ["변경 예정", "확인 필요", "화면"]);
    assert.equal(got.planned.flatMap(([, list]) => list).length, planned);
    assert.equal(got.asked.flatMap(([, list]) => list).length, asked);
    assert.equal(await tab.eval(`[...document.querySelectorAll(".fm-ov-table thead th")].map((th) => th.textContent).join(" ")`), "ID 화면 기능 설명 항목 변경 예정 확인 필요 버전");
  });

  test("each screen in the table is a link the keyboard reaches and opens; a planned change opens its screen with its part's row in view; Back and Forward move between it and the screens", async () => {
    await open(desk);
    assert.equal(await tab.eval(`document.querySelector(".fm-id").textContent`), "S-01", "no address: the first screen, as ever");
    await tab.eval(`location.hash = "#/", true`);
    await tab.until(`document.querySelector(".fm-overview")`);
    // The table's links in the keyboard's order, after the lines above them.
    const links = await tab.eval(`[...document.querySelectorAll(".fm-overview a")].filter((a) => a.tabIndex >= 0).map((a) => a.getAttribute("href"))`);
    assert.deepEqual(links.slice(-15), Array.from({ length: 15 }, (_, i) => `#S-${String(i + 1).padStart(2, "0")}`));
    await tab.eval(`document.querySelector('.fm-ov-table a[href="#S-07"]').focus(), true`);
    await key("Enter", "Enter", 13);
    await tab.until(`location.hash === "#S-07" && document.querySelector(".fm-id")?.textContent === "S-07"`);
    await tab.eval("history.back(), true");
    await tab.until(`location.hash === "#/" && document.querySelector(".fm-overview")`);
    await tab.eval("history.forward(), true");
    await tab.until(`document.querySelector(".fm-id")?.textContent === "S-07"`);
    await tab.eval("history.back(), true");
    await tab.until(`document.querySelector(".fm-overview")`);
    // Part 6 of S-04's planned change: its screen, its row in the window and marked.
    await tab.eval(`document.querySelector('.fm-ov-item[data-screen="S-04"][data-part="6"]').click(), true`);
    await tab.until(`location.hash === "#S-04" && document.querySelector('.fm-row[data-row="6"]')?.classList.contains("is-hot")`);
    await tab.until(`(() => { const r = document.querySelector('.fm-row[data-row="6"] .fm-row-head').getBoundingClientRect(); return r.top >= document.querySelector(".fm-entries").getBoundingClientRect().bottom && r.bottom <= innerHeight; })()`);
    await tab.eval("history.back(), true");
    await tab.until(`document.querySelector(".fm-overview")`);
  });

  test("a screen may have any id a file's name can hold, the overview's word too: #index and #overview are screens, #/ the overview", async () => {
    for (const id of ["index", "overview"]) {
      p.write(`fermata/screens/${id}.js`, `fermata.screen(${q(id)}, ${q({ name: `Called ${id}`, purpose: "A screen named as a word.", device: "desktop", html: '<p class="wf-text" data-n="1">Hi</p>', items: { 1: { name: "Hi", kind: "display" } } })});\n`);
    }
    p.write("fermata/named.html", p.read("fermata/index.html").replace('<script src="screens/S-15.js"></script>', '<script src="screens/S-15.js"></script>\n  <script src="screens/index.js"></script>\n  <script src="screens/overview.js"></script>'));
    const named = pathToFileURL(p.path("fermata/named.html")).href;
    for (const id of ["index", "overview"]) {
      await open(`${named}#${id}`);
      assert.deepEqual(await tab.eval(`[document.querySelector(".fm-id")?.textContent, Boolean(document.querySelector(".fm-overview"))]`), [id, false]);
    }
    await open(`${named}#/`);
    assert.equal((await shown()).links.length, 17);
  });
});
