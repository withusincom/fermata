// export.mjs in a browser: a PDF with a cover and every screen, and an SVG for each screen and
// state, which a browser reads as SVG, made of shapes and text only, with the parts, marks and
// numbers in their groups and its boxes where the page draws them; a scoped run that keeps the
// other screens' files, a whole run that removes those of screens gone and keeps a file of the
// user's, units with no screen and skeletons, states a file name can't hold as they are each in a
// file of its own, a sample value's shading behind its letters alone and its dotted line under them,
// beside a link's own, and the shading in the PDF's copy too, what a version changed in its colors, a screen it took out and the earlier versions, the spec's other
// files as they were and no temporary file left. One browser for each run of export.mjs, and one of
// the tests' own to read the files and the page.

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { SKILL, project, removeDir, scriptAsync, tempDir, versionsProject } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { NAMED_STATES, RUN_MS, SKIP, STATE_FILES, STATES } from "./support.mjs";

const WANT = "#d13d00"; // --fm-want in fermata.css
// The wireframe's own grays (--wf-* in fermata.css, after Figma's Simple Design System).
const WF = { ink: "#1e1e1e", muted: "#757575", hint: "#b3b3b3", line: "#d9d9d9", fill: "#f5f5f5", primary: "#2c2c2c" };

// export.mjs with a temporary folder of its own (TMPDIR, TEMP, TMP): `browsers` counts the folders
// it made there for a browser, `left` lists what of its own it left behind.
async function exporter(args, cwd) {
  const temp = tempDir("fermata-test-tmp-");
  const seen = new Set();
  const poll = () => {
    try { for (const name of readdirSync(temp)) if (name.startsWith("fermata-export-")) seen.add(name); } catch { /* removed */ }
  };
  const timer = setInterval(poll, 20);
  try {
    const run = await scriptAsync("export.mjs", args, { cwd, timeout: RUN_MS, env: { TMPDIR: temp, TEMP: temp, TMP: temp } });
    poll();
    return { ...run, browsers: seen.size, left: readdirSync(temp).filter((name) => name.startsWith("fermata-")) };
  } finally {
    clearInterval(timer);
    removeDir(temp);
  }
}

// Every file under root but those in fermata/export, with a hash of its bytes.
function snapshot(root) {
  const files = new Map();
  const walk = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, entry.name);
      const rel = relative(root, path).split("\\").join("/");
      if (rel === "fermata/export") continue;
      if (entry.isDirectory()) walk(path);
      else files.set(rel, createHash("sha1").update(readFileSync(path)).digest("hex"));
    }
  };
  walk(root);
  return files;
}

const unescape = (text) => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
// The texts of an SVG, in order.
const textsOf = (svg) => [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map((m) => unescape(m[1]));
// What a group holds, from its opening tag to its closing one (groups of one level only nest
// inside it, so the first closing tag at its depth ends it).
function group(svg, id) {
  const start = svg.indexOf(`<g id="${id}"`);
  if (start < 0) return null;
  if (svg.startsWith("/>", svg.indexOf(">", start) - 1)) return "";
  let depth = 0;
  const re = /<g\b[^>]*?(\/)?>|<\/g>/g;
  re.lastIndex = start;
  for (let m; (m = re.exec(svg));) {
    if (m[0] === "</g>") depth -= 1;
    else if (!m[1]) depth += 1;
    if (depth === 0) return svg.slice(start, m.index + m[0].length);
  }
  return null;
}
const pagesIn = (file) => (readFileSync(file).toString("latin1").match(/\/Type\s*\/Page(?![A-Za-z])/g) || []).length;

// The tests' own browser: whether a file reads as SVG, and where things are on the spec page and
// in an SVG, each [left, top, width, height] from the device's top-left corner.
async function reader() {
  const browser = await launch();
  // The browser is closed if the tab doesn't open: the caller gets nothing to close it with, and a
  // browser left running keeps this file's process from ending.
  // As wide as export.mjs's window, where a desktop's wireframe shows at its own size.
  const tab = await browser.open("about:blank", { width: 1920, height: 900 }).catch(async (err) => {
    await browser.close();
    throw err;
  });
  return {
    tab,
    close: () => browser.close(),
    async svg(file) {
      await tab.goto(pathToFileURL(file).href);
      return tab.eval(`({
        root: document.documentElement.localName,
        ns: document.documentElement.namespaceURI,
        errors: document.getElementsByTagName("parsererror").length,
        title: document.querySelector("svg > title")?.textContent,
      })`);
    },
    // The first shape of each part, and the circle of each number, against the frame's own shape
    // (a desktop's, its outer one, its top bar included: frame).
    async svgBoxes(file, parts, numbers, frame = ":first-child") {
      await tab.goto(pathToFileURL(file).href);
      return tab.eval(`(() => {
        const frame = document.querySelector("#device > ${frame}").getBBox();
        const box = (b) => [b.x - frame.x, b.y - frame.y, b.width, b.height];
        return {
          parts: ${JSON.stringify(parts)}.map((n) => box(document.querySelector("#part-" + n + " > :is(rect, circle, path)").getBBox())),
          numbers: ${JSON.stringify(numbers)}.map((n) => box(document.querySelector("#number-" + n + " > circle:last-of-type").getBBox())),
        };
      })()`);
    },
    async pageBoxes(page, id, parts, numbers) {
      await tab.goto(`${page}#${id}`);
      await tab.until(`document.querySelector(".fm-badge") && [...document.querySelectorAll(".fm-badge")].every((b) => b.hidden || b.style.left)`);
      await tab.eval("new Promise((done) => setTimeout(() => done(true), 300))");
      return tab.eval(`(() => {
        const device = document.querySelector(".fm-device").getBoundingClientRect();
        const box = (el) => { const r = el.getBoundingClientRect(); return [r.left - device.left, r.top - device.top, r.width, r.height]; };
        const badge = (n) => [...document.querySelectorAll(".fm-badge")].find((b) => b.textContent === String(n));
        return {
          parts: ${JSON.stringify(parts)}.map((n) => box([...document.querySelectorAll('.fm-screen [data-n="' + n + '"]')].find((el) => el.getClientRects().length))),
          numbers: ${JSON.stringify(numbers)}.map((n) => box(badge(n))),
        };
      })()`);
    },
    // The device's frame in an SVG: its width and height.
    async svgFrame(file) {
      await tab.goto(pathToFileURL(file).href);
      return tab.eval(`(() => { const b = document.querySelector("#device > :last-child").getBBox(); return [b.width, b.height]; })()`);
    },
    // The device export-page.js copies for the PDF, from the spec page in a window of the given
    // size; then the window is export.mjs's again.
    async deviceAt(page, id, width, height) {
      await tab.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      try {
        await tab.goto(`${page}#${id}`);
        await tab.until(`document.querySelector(".fm-badge") && [...document.querySelectorAll(".fm-badge")].every((b) => b.hidden || b.style.left)`);
        await tab.eval("new Promise((done) => setTimeout(() => done(true), 300))");
        const zoom = await tab.eval(`document.querySelector(".fm-page").style.getPropertyValue("--fm-zoom")`);
        const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
        const got = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true });\n})()`);
        return { zoom, device: got.device };
      } finally {
        await tab.send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 900, deviceScaleFactor: 1, mobile: false });
      }
    },
    // Where things are in a page that holds a copy of a device, as the PDF's page does, printed:
    // each part's first element and each number, from the device's top-left corner.
    async copyBoxes(page, parts, numbers) {
      await tab.send("Emulation.setEmulatedMedia", { media: "print" });
      try {
        await tab.goto(page);
        await tab.until(`document.querySelector(".fm-device") && document.styleSheets.length`);
        return await tab.eval(`(() => {
          const device = document.querySelector(".fm-device").getBoundingClientRect();
          const box = (el) => { const r = el.getBoundingClientRect(); return [r.left - device.left, r.top - device.top, r.width, r.height]; };
          return {
            parts: ${JSON.stringify(parts)}.map((n) => box([...document.querySelectorAll('.fm-screen [data-n="' + n + '"]')].find((el) => el.getClientRects().length))),
            numbers: ${JSON.stringify(numbers)}.map((n) => box([...document.querySelectorAll(".fm-badge")].find((b) => b.textContent === String(n)))),
          };
        })()`);
      } finally {
        await tab.send("Emulation.setEmulatedMedia", { media: "" });
      }
    },
    // export-page.js run in the spec page, as export.mjs runs it, with notes the user left there.
    async copies(page, id, notes) {
      await tab.goto(`${page}#${id}`);
      await tab.eval(`localStorage.setItem("fermata-notes:" + location.pathname.replace(/index\\.html?$/i, "") + ":" + document.title, ${JSON.stringify(JSON.stringify({ notes }))}), true`);
      await tab.goto(`${page}#${id}`);
      await tab.until(`document.querySelector(".fm-badge") && [...document.querySelectorAll(".fm-badge")].every((b) => b.hidden || b.style.left)`);
      const shown = await tab.eval(`document.querySelector(".fm-spec").textContent`);
      const code = readFileSync(join(SKILL, "scripts/export-page.js"), "utf8");
      const got = await tab.eval(`(() => {\n${code}\nreturn fermataExport({ html: true });\n})()`);
      return { shown, ...got };
    },
  };
}

// Each box within 2px of where the page has it: a shape's stroke sits half its width inside its box.
function near(actual, expected, what) {
  actual.forEach((box, i) => box.forEach((v, k) => {
    assert.ok(Math.abs(v - expected[i][k]) <= 2, `${what} ${i}: ${JSON.stringify(box)} is not near ${JSON.stringify(expected[i])}`);
  }));
}

describe("export.mjs on a spec", { skip: SKIP, timeout: 4 * RUN_MS }, () => {
  let p;
  let whole;
  let scoped;
  let before1;
  let after1;
  let read;
  const svgDir = () => p.path("fermata/export/svg");
  const svgOf = (name) => readFileSync(join(svgDir(), name), "utf8");
  let first; // the SVGs the whole run made, before the scoped run
  const EDITED = '<svg xmlns="http://www.w3.org/2000/svg"><text>edited by hand</text></svg>';
  let kept; // the user's own SVG after the whole run, or null when it is gone

  before(async () => {
    p = project("spec");
    // SVGs of screens and states the spec doesn't have, named S-NN and by area, for the whole run
    // to remove, and one the user put there, for it to keep.
    for (const name of ["S-99", "S-02--gone", "AUTH-99", "SEAT-02--gone"]) p.write(`fermata/export/svg/${name}.svg`, "<svg/>");
    p.write("fermata/export/svg/custom-edited.svg", EDITED);
    before1 = snapshot(p.root);
    whole = await exporter(["fermata"], p.root);
    after1 = snapshot(p.root);
    kept = readdirSync(svgDir()).includes("custom-edited.svg") ? svgOf("custom-edited.svg") : null;
    first = new Map(readdirSync(svgDir()).filter((name) => name !== "custom-edited.svg").map((name) => [name, svgOf(name)]));
    for (const name of ["S-99", "AUTH-99"]) p.write(`fermata/export/svg/${name}.svg`, "<svg/>");
    scoped = await exporter(["fermata", "--feature", "Save a plan"], p.root);
    read = await reader();
  });
  after(async () => {
    await read?.close();
    p?.remove();
  });

  test("all screens: a PDF and an SVG for each screen and state, a line for each file, and one browser", () => {
    assert.equal(whole.code, 0, whole.out + whole.err);
    const pdf = join("fermata", "export", "Plans screen spec.pdf");
    const svg = (name) => join("fermata", "export", "svg", name);
    const pages = Number((whole.lines[1].match(/ {2}(\d+) pages$/) || [])[1]);
    assert.deepEqual(whole.lines, [
      "fermata export: fermata/ — all screens, PDF and SVG",
      `${pdf}  ${pages} pages`,
      svg("S-01.svg"), svg("S-02.svg"), svg("S-02--same.svg"), svg("S-02--failed.svg"), svg("S-02--failedSame.svg"),
      svg("S-03.svg"), svg("S-04.svg"),
      "SKIP  S-05  no screen: no SVG",
      `8 files: a PDF of ${pages} pages and 7 SVGs`,
    ]);
    assert.equal(whole.browsers, 1);
  });

  test("the PDF: a cover, then each screen from a new page, with links from the cover to them", () => {
    const file = p.path("fermata/export/Plans screen spec.pdf");
    const bytes = readFileSync(file);
    assert.equal(bytes.subarray(0, 4).toString("latin1"), "%PDF");
    const pages = pagesIn(file);
    assert.ok(pages >= 1 + 5, `${pages} pages`);
    assert.match(whole.lines[1], new RegExp(`  ${pages} pages$`));
    const text = bytes.toString("latin1");
    for (const id of ["S-01", "S-02", "S-03", "S-04", "S-05"]) assert.match(text, new RegExp(`/Dest /fx-${id}\\b`), id);
    assert.match(text, /\/Title \(Plans screen spec\)/);
    // A screen's ways in link to those screens' pages too: S-01 is on the cover twice, and S-02 and
    // S-03 are entered from it; S-04 is on the cover, and S-01 is entered from it.
    const links = (id) => (text.match(new RegExp(`/Dest /fx-${id}\\b`, "g")) || []).length;
    assert.deepEqual([links("S-01"), links("S-04")], [4, 2]);
  });

  test("a run of all screens removes the SVGs of screens and states the spec doesn't have", () => {
    assert.deepEqual([...first.keys()].sort(), ["S-01.svg", "S-02--failed.svg", "S-02--failedSame.svg", "S-02--same.svg", "S-02.svg", "S-03.svg", "S-04.svg"]);
  });

  test("a run of all screens keeps a file in svg/ that isn't named as a screen's, as it was", () => {
    assert.equal(kept, EDITED);
  });

  test("each SVG reads as SVG, holds shapes and text only, and is named after its screen", async () => {
    for (const [name, svg] of first) {
      const got = await read.svg(join(svgDir(), name));
      assert.deepEqual([got.root, got.ns, got.errors], ["svg", "http://www.w3.org/2000/svg", 0], name);
      assert.ok(!/<foreignObject|<image\b|<img\b|data:/i.test(svg), name);
      assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" '), name);
      for (const id of ["device", "screen", "marks", "numbers"]) assert.ok(group(svg, id) !== null, `${name} has ${id}`);
      assert.ok(svg.lastIndexOf('<g id="numbers"') > svg.lastIndexOf('<g id="marks"'), `${name}: the numbers are on top`);
    }
    assert.equal((await read.svg(join(svgDir(), "S-01.svg"))).title, "S-01 Start");
    assert.equal((await read.svg(join(svgDir(), "S-02--failed.svg"))).title, "S-02 Saved (Not saved)");
  });

  test("S-01: its words as text, each part a group, its numbers, and its wanted part's box in the page's color", () => {
    const svg = first.get("S-01.svg");
    assert.deepEqual(textsOf(group(svg, "screen")), ["Name", "Next", "Plan A", "Plan B", "Compare", "Version 1"]);
    for (const id of ["part-1", "part-2", "part-3", "part-3.2", "part-4", "part-5"]) assert.ok(group(svg, id), id);
    assert.ok(!svg.includes('id="part-3.3"'), "a hidden row has no group");
    assert.deepEqual(textsOf(group(svg, "numbers")), ["1", "2", "3", "4", "5"]);
    assert.match(group(svg, "number-3"), new RegExp(`fill="${WANT}"`));
    assert.match(group(svg, "number-1"), /fill="#1b1b1b"/);
    // Part 3 (two rows showing) has a want of its own: a solid box round each row.
    const marks = group(svg, "marks").match(/<rect\b[^>]*>/g);
    assert.equal(marks.length, 2);
    for (const mark of marks) {
      assert.match(mark, new RegExp(`stroke="${WANT}"`));
      assert.ok(!mark.includes("stroke-dasharray"), mark);
    }
    assert.match(group(svg, "part-4"), /text-decoration="underline"[^>]*>Compare</);
  });

  test("a state's SVG has what that state shows", () => {
    assert.ok(textsOf(first.get("S-02--failed.svg")).includes("Couldn't save"));
    assert.ok(textsOf(first.get("S-02--failed.svg")).includes("Not saved"));
    assert.ok(!textsOf(first.get("S-02.svg")).includes("Couldn't save"));
  });

  test("an SVG's boxes and numbers are where the page draws them", async () => {
    const page = pathToFileURL(p.path("fermata/index.html")).href;
    const parts = [1, 2];
    const numbers = [1, 2, 3, 4, 5];
    const want = await read.pageBoxes(page, "S-01", parts, numbers);
    const got = await read.svgBoxes(join(svgDir(), "S-01.svg"), parts, numbers);
    near(got.parts, want.parts, "part");
    near(got.numbers, want.numbers, "number");
  });

  test("the spec's other files are as they were, and nothing is left in the temporary folder", () => {
    assert.deepEqual(after1, before1);
    assert.deepEqual(whole.left, []);
    assert.deepEqual(scoped.left, []);
  });

  test("a feature's run makes its own PDF and rewrites its screens' SVGs only", () => {
    assert.equal(scoped.code, 0, scoped.out + scoped.err);
    const pdf = join("fermata", "export", "Plans screen spec - Save a plan.pdf");
    const svg = (name) => join("fermata", "export", "svg", name);
    assert.deepEqual(scoped.lines.slice(0, 2), ['fermata export: fermata/ — feature "Save a plan", PDF and SVG', `${pdf}  ${pagesIn(p.path(pdf))} pages`]);
    assert.deepEqual(scoped.lines.slice(2, -1), [svg("S-01.svg"), svg("S-02.svg"), svg("S-02--same.svg"), svg("S-02--failed.svg"), svg("S-02--failedSame.svg")]);
    assert.ok(pagesIn(p.path(pdf)) >= 1 + 2);
    // S-02 is entered from S-01, in this PDF: a link, beside the cover's two. S-01 is entered from
    // S-04, not in it: no link.
    const text = readFileSync(p.path(pdf)).toString("latin1");
    assert.equal((text.match(/\/Dest \/fx-S-01\b/g) || []).length, 3);
    assert.ok(!text.includes("/Dest /fx-S-04"));
    assert.equal(scoped.browsers, 1);
    // The whole spec's PDF, the other screens' SVGs and files of screens not in the feature stay.
    assert.ok(statSync(p.path("fermata/export/Plans screen spec.pdf")).size > 0);
    for (const name of ["S-03.svg", "S-04.svg"]) assert.equal(svgOf(name), first.get(name), name);
    for (const name of ["S-99.svg", "AUTH-99.svg"]) assert.equal(svgOf(name), "<svg/>", name);
  });
});

describe("export.mjs on states a file name can't hold as they are", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let run;
  before(async () => {
    p = project(null, NAMED_STATES);
    run = await exporter(["fermata", "--svg"], p.root);
  });
  after(() => p?.remove());

  test("an SVG for each state, named as look.mjs names its images, and as many files as it says", () => {
    assert.equal(run.code, 0, run.out + run.err);
    assert.deepEqual(run.lines, [
      "fermata export: fermata/ — all screens, SVG",
      ...STATE_FILES.map((name) => join("fermata", "export", "svg", `${name}.svg`)),
      `${STATE_FILES.length} files: ${STATE_FILES.length} SVGs`,
    ]);
    const files = readdirSync(p.path("fermata/export/svg")).map((name) => name.normalize("NFC")).sort();
    assert.deepEqual(files, STATE_FILES.map((name) => `${name}.svg`).sort());
  });

  test("each state's SVG is of that state", () => {
    Object.values(STATES).forEach((title, i) => {
      const svg = readFileSync(p.path("fermata/export/svg", `${STATE_FILES[i]}.svg`), "utf8");
      assert.deepEqual(textsOf(group(svg, "screen")), [title], STATE_FILES[i]);
    });
  });
});

describe("export.mjs on rough places and skeletons", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let run;
  const svgOf = (name) => readFileSync(p.path("fermata/export/svg", name), "utf8");
  before(async () => {
    p = project("rough");
    run = await exporter(["fermata"], p.root);
  });
  after(() => p?.remove());

  test("every screen, skeletons too, in the PDF and as SVGs", () => {
    assert.equal(run.code, 0, run.out + run.err);
    assert.match(run.lines[1], /Rough screen spec\.pdf {2}\d+ pages$/);
    assert.ok(pagesIn(p.path("fermata/export/Rough screen spec.pdf")) >= 1 + 4);
    assert.deepEqual(readdirSync(p.path("fermata/export/svg")).sort(), ["S-01.svg", "S-02.svg", "S-03.svg", "S-04--empty.svg", "S-04.svg"]);
  });

  test("a wf-rough is a gray dashed box; a part whose row isn't whole a dashed open circle for its number, in the page's color with a want too, and with a question a \"?\" on it; a want's box solid", () => {
    const svg = svgOf("S-01.svg");
    const rough = group(svg, "screen").match(/<rect\b[^>]*stroke-dasharray[^>]*>/g);
    assert.equal(rough.length, 2);
    for (const box of rough) assert.match(box, new RegExp(`stroke="${WF.muted}" stroke-width="1" stroke-dasharray`));
    assert.ok(textsOf(svg).includes("위쪽 메뉴: 홈, 테마, 설정"));
    const marks = group(svg, "marks").match(/<rect\b[^>]*>/g);
    assert.equal(marks.length, 1);
    assert.match(marks[0], new RegExp(`stroke="${WANT}" stroke-width="2"/>`));
    const rings = group(svg, "numbers").match(/<circle\b[^>]*stroke=[^>]*>/g);
    assert.equal(rings.length, 2);
    assert.match(rings[0], /fill="#ffffff" stroke="#1b1b1b"[^>]*stroke-dasharray/);
    assert.match(rings[1], new RegExp(`fill="#ffffff" stroke="${WANT}"[^>]*stroke-dasharray`));
    // Each with a question: a "?" in white on an ink circle, at its top right, over the number.
    for (const n of [1, 2]) {
      const number = svg.match(new RegExp(`<g id="number-${n}">([\\s\\S]*?)</g>`))[1];
      // The number's paper ring and circle, then the "?"'s paper ring and circle.
      const [, ring, , dot] = [...number.matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)" ([^>]*)\/>/g)];
      assert.match(dot[4], /^fill="#1b1b1b"$/);
      assert.ok(+dot[1] > +ring[1] && +dot[2] < +ring[2], number);
      assert.match(number, /fill="#ffffff">\?<\/text>/);
    }
  });

  test("a skeleton's SVG: its title and rough places, with no part and no number", () => {
    const svg = svgOf("S-02.svg");
    assert.deepEqual(textsOf(svg), ["테마", "테마 목록", "테마 표: 수집처 켜고 끄기, 걸음마다 나온 수"]);
    assert.ok(!svg.includes('id="part-'));
    assert.equal(group(svg, "numbers"), "");
    assert.equal(group(svg, "marks"), "");
  });
});

// An SVG's text-decoration draws a plain line, as a link's: a sample value's dotted one (wf-sample)
// is a line of its own right after each line of its text, and its shading a shape right before it.
describe("export.mjs on sample values", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let svg;
  let read;
  // The spaces inside each sample's ends are drawn on the page, but those at an end of its line.
  const HTML = [
    '<p data-n="1">By<span class="wf-sample">  Hermann Hesse  </span>today</p>',
    '<p data-n="2" class="wf-sample" style="width:180px">  A sample value long enough to be broken onto a second line  </p>',
    '<p data-n="3" style="width:180px">By<span class="wf-sample">  someone whose name is long enough to be broken  </span>today</p>',
    '<p><a data-n="4" class="wf-link">See all of <span class="wf-sample">Jamie</span></a></p>',
    '<button type="button" data-n="5" class="wf-link">See all of <span class="wf-sample">Jamie</span></button>',
    '<button type="button" data-n="6" class="wf-button is-primary">Pay <span class="wf-sample">12,000</span> won</button>',
    '<p data-n="7" class="wf-sample" style="text-decoration-style:dashed">Now <s>12,000</s></p>',
    '<p data-n="8" class="wf-sample" style="white-space:pre">  Kept  \n   \n  as typed  </p>',
  ].join("\n");
  const attrs = (text) => Object.fromEntries([...text.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  // A part's texts in order: the words, the place, the text's own decoration, the shading drawn right
  // before it and the line right after it, if any.
  const textsWithLines = (n) => [...group(svg, `part-${n}`).matchAll(/(?:<rect\b([^>]*fill-opacity[^>]*)\/>\s*)?<text\b([^>]*)>([^<]*)<\/text>(?:\s*<line\b([^>]*)\/>)?/g)].map(([, shade, text, words, line]) => {
    const { x, y, "text-decoration": own = null } = attrs(text);
    return { words, x: Number(x), y: Number(y), own, shade: shade ? attrs(shade) : null, line: line ? attrs(line) : null };
  });
  // The left, right, top and bottom of some words of a part on the page, from the device's top left
  // corner, and those of the sample value they are in.
  const onPage = (n, words) => read.tab.eval(`(() => {
    const texts = document.createTreeWalker(document.querySelector('.fm-screen [data-n="${n}"]'), NodeFilter.SHOW_TEXT);
    while (!texts.nextNode().data.includes(${JSON.stringify(words)}));
    const node = texts.currentNode;
    const range = document.createRange();
    range.setStart(node, node.data.indexOf(${JSON.stringify(words)}));
    range.setEnd(node, range.startOffset + ${words.length});
    const { left, top } = document.querySelector(".fm-device").getBoundingClientRect();
    return [range, node.parentElement.closest(".wf-sample")].map((el) => el.getBoundingClientRect()).map((r) => [r.left - left, r.right - left, r.top - top, r.bottom - top]);
  })()`);
  // The line after a text: straight, 3px under its baseline to its top, from the left of the text's
  // first letter to the right of its last as the page draws them, its dots from a whole pixel on. And
  // the shading behind it, as wide, and as tall as the page's line of letters.
  async function dotted(n, { words, y, line, shade }, { stroke = WF.muted, dash = "1.5 1.5", fill = ["#000000", "0.085"] } = {}) {
    const says = `part ${n}, "${words}": ${JSON.stringify({ line, shade })}`;
    assert.ok(line && shade, says);
    assert.deepEqual([line.stroke, line["stroke-width"], line["stroke-dasharray"]], [stroke, "1.5", dash], says);
    assert.equal(line.y1, line.y2, says);
    assert.ok(Math.abs(Number(line.y1) - y - 3.75) < 0.02, says);
    const frame = attrs(group(svg, "device").match(/<rect\b[^>]*>/)[0]);
    const left = Number(frame.x) - Number(frame["stroke-width"]) / 2;
    const ends = [Number(line.x1) - left, Number(line.x2) - left];
    const [[from, to, top, bottom], sample] = await onPage(n, words.trim());
    assert.ok(Math.abs(ends[0] - from) < 0.1 && Math.abs(ends[1] - to) < 0.1, `${says}, from the frame ${ends}; on the page ${[from, to]}`);
    assert.deepEqual([shade.fill, shade["fill-opacity"], shade.rx, shade.x], [...fill, "2", line.x1], says);
    assert.ok(Math.abs(Number(shade.x) + Number(shade.width) - Number(line.x2)) < 0.02, says);
    const above = Number(shade.y) - (Number(frame.y) - Number(frame["stroke-width"]) / 2);
    assert.ok(Math.abs(above - top) < 0.1 && Math.abs(above + Number(shade.height) - bottom) < 0.1, `${says}, from the frame ${above}; on the page ${[top, bottom]}`);
    const start = Number(line.x1) - Number(line["stroke-dashoffset"] || 0);
    assert.ok(Math.abs(start - Math.round(start)) < 0.02, says);
    return { ends, sample };
  }

  before(async () => {
    const items = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, { name: `Part ${n}`, kind: "display" }]));
    const def = { name: "Samples", purpose: "A case for the tests.", device: "phone", version: 1, updated: "2026-12-26", html: HTML, items };
    p = project(null, {
      "fermata/index.html": '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><title>Sample screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>\n<body>\n  <script src="runtime/fermata.js"></script>\n  <script src="screens/S-01.js"></script>\n</body>\n</html>\n',
      "fermata/screens/S-01.js": `fermata.screen("S-01", ${JSON.stringify(def, null, 2)});\n`,
    });
    const run = await exporter(["fermata", "--svg"], p.root);
    assert.equal(run.code, 0, run.out + run.err);
    svg = readFileSync(p.path("fermata/export/svg/S-01.svg"), "utf8");
    read = await reader();
    const file = await read.svg(p.path("fermata/export/svg/S-01.svg"));
    assert.deepEqual([file.root, file.errors], ["svg", 0]);
    await read.pageBoxes(pathToFileURL(p.path("fermata/index.html")).href, "S-01", [], []); // the page, for onPage
  });
  after(async () => {
    await read?.close();
    p?.remove();
  });

  test("on one line, the shading and a dotted line as wide as its letters, with no space at either end; neither on the words beside it, and no underline of the text's own", async () => {
    const [by, name, today, ...more] = textsWithLines(1);
    assert.deepEqual([by.words, name.words, today.words, more.length], ["By", "Hermann Hesse", "today", 0]);
    assert.deepEqual([by.line, today.line, by.shade, today.shade, by.own, name.own, today.own], [null, null, null, null, null, null, null]);
    const { ends, sample } = await dotted(1, name);
    assert.equal(Number(name.line.x1), name.x);
    // The page draws a space on both sides of the name, inside the sample value.
    assert.ok(ends[0] - sample[0] > 2 && sample[1] - ends[1] > 2, `the line ${ends}, the sample ${sample}`);
  });

  test("on more than one, a shading and a dotted line for each, as wide as that line's letters", async () => {
    for (const [n, whole] of [[2, "A sample value long enough to be broken onto a second line"], [3, "someone whose name is long enough to be broken"]]) {
      const lines = textsWithLines(n).filter((text) => text.line);
      assert.ok(lines.length >= 2, `part ${n}: ${JSON.stringify(lines)}`);
      assert.equal(lines.map((text) => text.words).join(" "), whole);
      for (const text of lines) {
        assert.equal(text.own, null);
        await dotted(n, text);
        assert.equal(Number(text.line.x1), text.x);
      }
    }
    assert.deepEqual(textsWithLines(3).filter((text) => !text.line && !text.shade).map((text) => text.words), ["By", "today"]);
  });

  test("in a link, the link's own plain underline under all its words, and the sample value's shading and dotted line as well", async () => {
    for (const n of [4, 5]) {
      const [all, name, ...more] = textsWithLines(n);
      assert.deepEqual([all.words, all.own, all.line, all.shade, name.words, name.own, more.length], ["See all of", "underline", null, null, "Jamie", "underline", 0], `part ${n}`);
      await dotted(n, name);
    }
  });

  test("in the text's color on the main button, and the shading light; dashed where it is, a line through a word kept; in a text kept as typed, neither for a line of spaces", async () => {
    const drawn = (texts) => texts.map((text) => [text.words, Boolean(text.line), Boolean(text.shade)]);
    const pay = textsWithLines(6);
    assert.deepEqual(drawn(pay), [["Pay", false, false], ["12,000", true, true], ["won", false, false]]);
    await dotted(6, pay[1], { stroke: "#f5f5f5", fill: ["#ffffff", "0.22"] });
    const now = textsWithLines(7);
    assert.deepEqual(now.map((text) => [text.words, text.own]), [["Now", null], ["12,000", "line-through"]]);
    for (const text of now) await dotted(7, text, { dash: "4.5 4.5" });
    const typed = textsWithLines(8);
    assert.deepEqual(drawn(typed), [["  Kept  ", true, true], ["   ", false, false], ["  as typed  ", true, true]]);
    for (const text of [typed[0], typed[2]]) {
      await dotted(8, text);
      assert.ok(Number(text.line.x1) > text.x + 2, "it starts at the first letter, not at the spaces before it");
    }
  });

  test("the device the PDF prints has the letters in a span that its stylesheet shades as the page does", async () => {
    const { device } = await read.copies(pathToFileURL(p.path("fermata/index.html")).href, "S-01", []);
    assert.ok(device.includes('By<span class="wf-sample">  <span class="fm-sample">Hermann Hesse</span>  </span>today'), device);
    assert.ok(device.includes('Pay <span class="wf-sample"><span class="fm-sample-invert">12,000</span></span> won'), device);
    assert.ok(device.includes('  <span class="fm-sample">Kept</span>  \n   \n  <span class="fm-sample">as typed</span>  '), device);
    const [, css] = readFileSync(join(SKILL, "scripts/export.mjs"), "utf8").match(/const PRINT_CSS = `([^`]*)`/);
    p.write("fermata/pdf-sample.html", `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="runtime/fermata.css"><style>${css}</style></head><body>${device}</body></html>`);
    await read.tab.goto(pathToFileURL(p.path("fermata/pdf-sample.html")).href);
    const grounds = await read.tab.eval(`[".fm-sample", ".fm-sample-invert"].map((name) => getComputedStyle(document.querySelector(name)).backgroundColor.match(/[\\d.]+/g).map(Number))`);
    // The browser may keep the share in 256ths.
    assert.deepEqual(grounds.map(([r, g, b, a]) => [r, g, b, a.toFixed(2)]), [[0, 0, 0, "0.09"], [255, 255, 255, "0.22"]]);
  });
});

describe("export.mjs on a wireframe's controls", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let run;
  let read;
  let svg;
  const svgOf = (name) => readFileSync(p.path("fermata/export/svg", name), "utf8");
  before(async () => {
    p = project("controls");
    run = await exporter(["fermata"], p.root);
    svg = svgOf("S-01.svg");
    read = await reader();
  });
  after(async () => {
    await read?.close();
    p?.remove();
  });

  test("a title a file can't be named with makes a name it can; the cover links only the screens in the PDF", () => {
    assert.equal(run.code, 0, run.out + run.err);
    assert.deepEqual(run.lines.slice(1, -2), [
      `${join("fermata", "export", "Controls a b spec.pdf")}  ${pagesIn(p.path("fermata/export/Controls a b spec.pdf"))} pages`,
      join("fermata", "export", "svg", "S-01.svg"),
      join("fermata", "export", "svg", "S-01--failed.svg"),
      join("fermata", "export", "svg", "S-02.svg"),
    ]);
    assert.equal(run.lines.at(-2), "SKIP  S-03  no screen: no SVG");
    // The cover, the profile and its other state, the members (device, then a table that runs on),
    // and the unit with no screen.
    assert.ok(pagesIn(p.path("fermata/export/Controls a b spec.pdf")) >= 6);
    // flows.js lists S-04, which isn't written: named on the cover, but no link.
    const text = readFileSync(p.path("fermata/export/Controls a b spec.pdf")).toString("latin1");
    for (const id of ["S-01", "S-02", "S-03"]) assert.match(text, new RegExp(`/Dest /fx-${id}\\b`), id);
    assert.ok(!text.includes("/Dest /fx-S-04"));
  });

  test("controls: values a script set, hints, the picked option, toggles on and off, ticks, an icon", async () => {
    const texts = textsOf(svg);
    for (const word of ["Profile &", "you", "Done", "Your name", "ann@example.com", "Weekly", "Reminders", "Sounds", "Show my plans", "Small", "Large", "Profile photo", "Badges earned, as the app lists them", "Delete", "Save"]) {
      assert.ok(texts.includes(word), `${word} in ${JSON.stringify(texts)}`);
    }
    assert.ok(!texts.includes("Couldn't save the profile"));
    assert.ok(textsOf(svgOf("S-01--failed.svg")).includes("Couldn't save the profile"));
    // A field white with a light 1px border; a hint in light gray, a value in ink.
    for (const part of ["part-2", "part-3", "part-4"]) {
      assert.match(group(svg, part), new RegExp(`^<g id="${part}">\\s*<rect\\b[^>]*fill="#ffffff" stroke="${WF.line}" stroke-width="1"/>`), part);
    }
    assert.match(group(svg, "part-2"), new RegExp(`fill="${WF.hint}">Your name<`));
    assert.match(group(svg, "part-3"), new RegExp(`fill="${WF.ink}">ann@example\\.com<`));
    // A text that wraps: a line for each line the page drew (how many, the font decides), which
    // put together say the whole text, no word lost or cut.
    const help = textsOf(group(svg, "part-9"));
    assert.ok(help.length >= 2, `one line: ${JSON.stringify(help)}`);
    assert.equal(help.join(" "), "A line of help long enough to wrap onto a second line in the phone, kept where the page breaks it.");
    // The dropdown's arrow, a triangle.
    assert.match(group(svg, "part-4"), new RegExp(`<path d="M[\\d. ]+H[\\d.]+L[\\d. ]+Z" fill="${WF.ink}"/>`));
    // Toggles: the track dark and the knob at the right when on, gray and at the left when off.
    const facts = await read.svg(p.path("fermata/export/svg/S-01.svg"));
    assert.deepEqual([facts.root, facts.errors], ["svg", 0]);
    const knob = (part) => {
      const g = group(svg, part);
      const track = g.match(/<rect x="([\d.]+)"[^>]*width="([\d.]+)"[^>]*fill="(#\w+)"/);
      const circle = g.match(/<circle cx="([\d.]+)"[^>]*fill="(#\w+)"/);
      return { fill: track[3], right: Number(circle[1]) > Number(track[1]) + Number(track[2]) / 2, knob: circle[2] };
    };
    assert.deepEqual(knob("part-5"), { fill: WF.primary, right: true, knob: "#ffffff" });
    assert.deepEqual(knob("part-6"), { fill: WF.line, right: false, knob: "#ffffff" });
    // A ticked box in the main button's gray (the screen's accent-color), and the picked radio
    // with its dot.
    assert.match(group(svg, "part-7"), new RegExp(`<rect\\b[^>]*fill="${WF.primary}"/>\\s*<path d="[^"]+" fill="none"[^>]*stroke="#ffffff"`));
    assert.equal((group(svg, "part-8.2").match(/<circle\b/g) || []).length, 2);
    assert.match(group(svg, "part-8.2"), new RegExp(`<circle\\b[^>]*fill="${WF.primary}"/>`));
    assert.equal((group(svg, "part-8").match(/<circle\b/g) || []).length, 1);
    // A disabled button in SDS's disabled grays; the primary button dark, its icon in its color.
    assert.match(group(svg, "part-12"), new RegExp(`<rect\\b[^>]*fill="${WF.line}" stroke="${WF.hint}" stroke-width="1"/>`));
    assert.match(group(svg, "part-12"), new RegExp(`fill="${WF.hint}">Delete<`));
    assert.match(group(svg, "part-13"), new RegExp(`^<g id="part-13">\\s*<rect\\b[^>]*fill="${WF.primary}" stroke="${WF.primary}" stroke-width="1"/>`));
    assert.match(group(svg, "part-13"), /<g transform="translate\([\d. ]+\) scale\(0\.5 0\.5\)" fill="none" stroke="#f5f5f5" stroke-width="3">\s*<path d="M4 12l5 5L20 6"\/>/);
    assert.match(group(svg, "part-1"), /text-decoration="underline"[^>]*>Done</);
  });

  test("a desktop's SVG: a row wider than the frame cut at it, a text area's lines, a picture's place", () => {
    const desk = svgOf("S-02.svg");
    assert.match(desk, /<clipPath id="clip-1">/);
    assert.match(desk, /<g id="screen" clip-path="url\(#clip-1\)">/);
    const texts = textsOf(desk);
    for (const word of ["Members", "Ann Lee", "Joined 2026-11-02", "See you on Friday.", "Bring the book.", "A row wider than the frame"]) {
      assert.ok(texts.includes(word), word);
    }
    // A picture's place in the screen's grays: a light box with a cross.
    assert.match(group(desk, "part-15"), new RegExp(`<rect\\b[^>]*fill="${WF.fill}" stroke="${WF.line}" stroke-width="1"/>\\s*<path d="[^"]+" stroke="${WF.line}" stroke-width="1"/>`));
    // A row's button filled, with a light 1px border, unlike a field.
    assert.match(group(desk, "part-5"), new RegExp(`^<g id="part-5">\\s*<rect\\b[^>]*fill="${WF.fill}" stroke="${WF.line}" stroke-width="1"/>`));
    // The desktop's frame: a thicker top, drawn as a ring.
    assert.match(group(desk, "device"), /<path d="[^"]+" fill-rule="evenodd" fill="#1b1b1b"\/>/);
  });

  test("an SVG's controls are where the page draws them", async () => {
    const page = pathToFileURL(p.path("fermata/index.html")).href;
    const parts = [2, 3, 4, 5, 10, 12, 13];
    const numbers = [1, 4, 7, 13];
    const want = await read.pageBoxes(page, "S-01", parts, numbers);
    const got = await read.svgBoxes(p.path("fermata/export/svg/S-01.svg"), parts, numbers);
    near(got.parts, want.parts, "part");
    near(got.numbers, want.numbers, "number");
  });

  test("the PDF's copy of the page has the values a script set, and none of the user's notes or the page's buttons", async () => {
    const page = pathToFileURL(p.path("fermata/index.html")).href;
    const got = await read.copies(page, "S-01", [
      { screen: "S-01", part: "2", field: "name", from: "Name", to: "Full name" },
    ]);
    assert.ok(got.shown.includes("Full name"), "the page shows the note");
    const spec = `${got.head}${got.table}`;
    assert.ok(!spec.includes("Full name"), spec);
    assert.ok(spec.includes("<strong><span class=\"fm-edit\">Name</span></strong>"), spec);
    assert.ok(!/contenteditable|fm-undo|is-noted|is-picked/.test(spec));
    assert.match(got.device, /<input class="wf-input" data-n="3" placeholder="E-mail" value="ann@example\.com">/);
    assert.match(got.device, /<option selected="">Weekly<\/option>/);
    assert.match(got.device, /<input type="checkbox" data-n="7" checked="">/);
    assert.match(got.device, /<input type="checkbox" class="wf-toggle" data-n="6">/);
    assert.ok(!/fm-toast/.test(got.device));
  });
});

// A desktop's wireframe shown smaller in a laptop's window leaves the export as it was: the page
// export.mjs reads shows it at its own size, so the SVG is the device at its own size, its numbers
// on its parts where the page at its own size puts them, and the device the PDF prints, copied from
// that page, has its numbers on its parts too.
describe("export.mjs on a desktop spec", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let run;
  let read;
  let page;
  // Parts drawn as boxes (buttons, a dropdown), and their numbers, none with a question's mark.
  const PARTS = [5, 6, 7, 21, 25];
  // export.mjs's window, as it says.
  const [, width, height] = readFileSync(join(SKILL, "scripts/export.mjs"), "utf8").match(/const WINDOW = \{ width: (\d+), height: (\d+) \}/).map(Number);

  before(async () => {
    p = project("desk");
    page = pathToFileURL(p.path("fermata/index.html")).href;
    run = await exporter(["fermata", "--svg", "--screens", "S-04"], p.root);
    read = await reader();
  });
  after(async () => {
    await read?.close();
    p?.remove();
  });

  test("the SVG is the device at its own size, its numbers on its parts as the page at its own size has them", async () => {
    assert.equal(run.code, 0, run.out + run.err);
    const file = p.path("fermata/export/svg/S-04.svg");
    const [wide] = await read.svgFrame(file);
    assert.ok(Math.abs(wide - 1024) <= 2, `the frame ${wide} wide`);
    const svg = await read.svgBoxes(file, PARTS, PARTS, ":last-child");
    const shown = await read.pageBoxes(page, "S-04", PARTS, PARTS);
    near(svg.parts, shown.parts, "part");
    near(svg.numbers, shown.numbers, "number");
  });

  test("the device the PDF prints, copied from the page as export.mjs reads it, has its numbers on its parts as at its own size", async () => {
    const { zoom, device } = await read.deviceAt(page, "S-04", width, height);
    assert.equal(zoom, "1", `export.mjs's window, ${width} wide, shows the wireframe at ${zoom}`);
    p.write("fermata/pdf-device.html", `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="runtime/fermata.css"></head><body><div class="fx-zoom">${device}</div></body></html>`);
    const printed = await read.copyBoxes(pathToFileURL(p.path("fermata/pdf-device.html")).href, PARTS, PARTS);
    const shown = await read.pageBoxes(page, "S-04", PARTS, PARTS);
    near(printed.parts, shown.parts, "part");
    near(printed.numbers, shown.numbers, "number");
  });
});

describe("export.mjs --html opened alone in another folder", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let alone;
  let run;
  let browser;
  let tab;
  let url;
  before(async () => {
    p = project("spec");
    run = await exporter(["fermata", "--html"], p.root);
    alone = tempDir("fermata-alone-");
    mkdirSync(join(alone, "Downloads"), { recursive: true });
    const shared = join(alone, "Downloads", "Plans screen spec.html");
    copyFileSync(p.path("fermata/export/Plans screen spec.html"), shared);
    url = pathToFileURL(shared).href;
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
    removeDir(alone);
    p?.remove();
  });

  test("builds with zero browsers, opens from any folder without runtime/ or screens/, runs setup, and keeps (fermata/) on copied notes", async () => {
    assert.equal(run.code, 0, run.out + run.err);
    assert.equal(run.browsers, 0);
    assert.deepEqual(run.left, []);

    await tab.goto(`${url}#/`);
    await tab.until(`document.querySelector(".fm-overview")`);
    const overview = await tab.eval(`[...document.querySelectorAll(".fm-overview .fm-ov-table tbody tr a")].map((a) => a.getAttribute("href"))`);
    assert.ok(overview.includes("#S-01") && overview.includes("#S-05"), JSON.stringify(overview));

    await tab.goto(`${url}#S-01`);
    await tab.until(`document.querySelector(".fm-badge") && [...document.querySelectorAll(".fm-badge")].every((b) => b.hidden || b.style.left)`);
    const s01 = await tab.eval(`({
      id: document.querySelector(".fm-spec .fm-id")?.textContent,
      purpose: document.querySelector(".fm-purpose")?.textContent,
      badges: [...document.querySelectorAll(".fm-device .fm-badge")].map((b) => b.textContent),
      next: document.querySelector('.fm-screen [data-n="2"]')?.textContent,
    })`);
    assert.deepEqual(s01, {
      id: "S-01",
      purpose: "Pick a plan and give it a name to save it under.",
      badges: ["1", "2", "3", "4", "5"],
      next: "Next",
    });

    // Pressing Next runs S-01's setup and navigates to S-02 inside the single file.
    await tab.eval(`document.querySelector('.fm-screen [data-n="2"]').click(), true`);
    await tab.until(`document.querySelector(".fm-spec .fm-id")?.textContent === "S-02"`);

    await tab.goto(`${url}#S-02/failed`);
    await tab.until(`document.querySelector(".fm-screen")?.textContent.includes("Couldn't save")`);

    // A note copied from Downloads/Plans screen spec.html still names (fermata/), not (Downloads/).
    await tab.goto(`${url}#S-01`);
    await tab.until(`document.querySelector(".fm-purpose .fm-edit")`);
    const copied = await tab.eval(`(() => {
      let text = "";
      navigator.clipboard.writeText = (v) => { text = v; return Promise.resolve(); };
      localStorage.setItem("fermata-notes:" + location.pathname.replace(/index\\.html?$/i, "") + ":" + document.title, JSON.stringify({
        notes: [{ screen: "S-01", field: "purpose", from: "Pick a plan and give it a name to save it under.", to: "Pick a plan." }],
      }));
      window.dispatchEvent(new StorageEvent("storage", { key: null }));
      document.querySelector(".fm-copy").click();
      return text;
    })()`);
    assert.match(copied, /^fermata notes: 1 from the page \(fermata\/\)\n1 {2}S-01, purpose:/);
  });
});

// What a version changed and what is confirmed and not built yet, in their colors, in an SVG and in
// what the PDF prints; a screen it took out, in the whole spec's PDF; and the earlier versions, in an
// HTML opened alone in another folder.
describe("export.mjs on a spec with versions", { skip: SKIP, timeout: 4 * RUN_MS }, () => {
  const ADD = "#137333"; // --fm-add in fermata.css
  const MOD = "#185abc"; // --fm-mod
  const DEL = "rgb(197, 34, 31)"; // --fm-del
  const UNBUILT = "#7c2d92"; // --fm-unbuilt
  const INK = "#1b1b1b"; // --fm-ink
  let p;
  let alone; // a folder with the HTML files alone
  let whole;
  let scoped;
  let few;
  let one;
  let read;
  const made = (...path) => join("fermata", "export", ...path);
  const linksIn = (pdf) => ["S-01", "S-02", "S-03", "S-04"].filter((id) => new RegExp(`/Dest /fx-${id}\\b`).test(readFileSync(p.path(pdf)).toString("latin1")));
  // The colors of an SVG's boxes round parts, in order, and of its numbers: filled, or dashed.
  const boxesOf = (svg) => [...group(svg, "marks").matchAll(/<rect\b[^>]*stroke="(#\w+)"/g)].map((m) => m[1]);
  const numbersOf = (svg) => Object.fromEntries([...svg.matchAll(/<g id="number-([^"]+)">([\s\S]*?)<\/g>/g)].map(([, n, number]) => {
    const [, circle] = number.match(/<circle\b[^>]*>/g); // over its paper ring
    const [, dashed] = circle.match(/stroke="(#\w+)"[^>]*stroke-dasharray/) || [];
    return [n, dashed ? `${dashed} dashed` : circle.match(/fill="(#\w+)"/)[1]];
  }));

  before(async () => {
    p = versionsProject();
    whole = await exporter(["fermata", "--pdf", "--svg", "--html"], p.root);
    scoped = await exporter(["fermata", "--pdf", "--feature", "Save a plan"], p.root);
    few = await exporter(["fermata", "--html", "--screens", "S-01,S-02"], p.root);
    one = await exporter(["fermata", "--html", "--screens", "S-04"], p.root);
    alone = tempDir("fermata-alone-");
    for (const name of readdirSync(p.path("fermata/export")).filter((file) => file.endsWith(".html"))) copyFileSync(p.path("fermata/export", name), join(alone, name));
    read = await reader();
  });
  after(async () => {
    await read?.close();
    if (alone) removeDir(alone);
    p?.remove();
  });

  test("a screen the version took out: last in the whole spec's PDF, linked from its cover, in no SVG, and not in a feature's PDF", () => {
    assert.equal(whole.code, 0, whole.out + whole.err);
    const pdf = made("Plans screen spec.pdf");
    const pages = pagesIn(p.path(pdf));
    assert.deepEqual(whole.lines, [
      "fermata export: fermata/ — all screens, PDF, SVG and HTML",
      `${pdf}  ${pages} pages`,
      made("svg", "S-01.svg"), made("svg", "S-02.svg"), made("svg", "S-04.svg"),
      made("Plans screen spec.html"),
      "NOTE  versions.js  the HTML has v1 in it too, with what was taken out since",
      `5 files: a PDF of ${pages} pages, 3 SVGs and an HTML file`,
    ]);
    assert.deepEqual(readdirSync(p.path("fermata/export/svg")).sort(), ["S-01.svg", "S-02.svg", "S-04.svg"]);
    assert.deepEqual(linksIn(pdf), ["S-01", "S-02", "S-03", "S-04"]);

    assert.equal(scoped.code, 0, scoped.out + scoped.err);
    assert.deepEqual(linksIn(made("Plans screen spec - Save a plan.pdf")), ["S-01", "S-02", "S-04"]);
  });

  test("an SVG's boxes and numbers in the color of what the version did: green for added, blue for changed; with no versions.js, in those of a want and of what is to be built", async () => {
    const svg = readFileSync(p.path("fermata/export/svg/S-01.svg"), "utf8");
    assert.deepEqual(boxesOf(svg), [MOD, MOD, MOD, ADD]);
    assert.deepEqual(numbersOf(svg), { 1: MOD, 2: `${MOD} dashed`, 3: `${INK} dashed`, 4: MOD, 5: ADD });
    // A screen added whole: its numbers alone.
    const added = readFileSync(p.path("fermata/export/svg/S-04.svg"), "utf8");
    assert.deepEqual([boxesOf(added), numbersOf(added)], [[], { 1: ADD }]);

    const q = versionsProject();
    try {
      q.edit("fermata/index.html", '  <script src="versions.js"></script>\n', "");
      const run = await exporter(["fermata", "--svg", "--screens", "S-01"], q.root);
      assert.equal(run.code, 0, run.out + run.err);
      const plain = readFileSync(q.path("fermata/export/svg/S-01.svg"), "utf8");
      assert.deepEqual(boxesOf(plain), [UNBUILT, WANT, UNBUILT]);
      assert.deepEqual(numbersOf(plain), { 1: INK, 2: `${UNBUILT} dashed`, 3: `${INK} dashed`, 4: WANT, 5: UNBUILT });
    } finally {
      q.remove();
    }
  });

  test("what the PDF prints: a changed line with what it said before, and what was taken out struck through in red, a screen's whole; none of the page's controls", async () => {
    const page = pathToFileURL(p.path("fermata/index.html")).href;
    const { tab } = read;
    // Of the markup export-page.js gives, printed as the PDF's page is.
    const printed = async (id, expression) => {
      const { device, head, table } = await read.copies(page, id, []);
      assert.doesNotMatch(`${device}${head}${table}`, /fm-ver-bar|fm-ver-pick|fm-diff-btn/);
      p.write("fermata/printed.html", `<!doctype html><html lang="ko"><head><meta charset="utf-8"><link rel="stylesheet" href="runtime/fermata.css"></head><body>${device}${head}${table}</body></html>`);
      await tab.send("Emulation.setEmulatedMedia", { media: "print" });
      try {
        await tab.goto(pathToFileURL(p.path("fermata/printed.html")).href);
        return await tab.eval(`(() => {
          const all = (selector) => [...document.querySelectorAll(selector)];
          const struck = (el) => getComputedStyle(el).textDecorationLine === "line-through" && getComputedStyle(el).color === "${DEL}";
          return (${expression});
        })()`);
      } finally {
        await tab.send("Emulation.setEmulatedMedia", { media: "" });
      }
    };
    const s01 = await printed("S-01", `{
      gone: all(".fm-row-del").map((row) => [row.querySelector("strong").textContent, [...row.querySelectorAll("strong, .fm-line")].every(struck)]),
      lines: all(".fm-split > .fm-line.is-ver-del").map((line) => [line.textContent, struck(line)]),
      outcome: all(".fm-oc.is-ver-del").map((o) => [o.querySelector(".fm-when").textContent, struck(o.querySelector(".fm-when"))]),
      was: all(".fm-ver-was").filter((el) => el.getClientRects().length).map((el) => el.textContent),
      tags: all(".fm-row-head .fm-tag").map((el) => el.textContent),
    }`);
    assert.deepEqual(s01, {
      gone: [["Invite code", true]],
      lines: [["Latin letters only.", true]],
      outcome: [["it takes over a second", true]],
      was: ["이전 Give the plan a name and save it.", "이전 Save", "이전 “Write a name”", "이전 → S-03 Compare plans"],
      tags: ["수정", "삭제", "수정", "확정 · 미구현", "수정", "변경 예정", "추가", "확정 · 미구현"],
    });
    const s03 = await printed("S-03", `{
      texts: all(".fm-own :is(h1, .fm-line), .fm-table :is(strong, .fm-line)").filter((el) => !struck(el)).map((el) => el.textContent),
      tag: document.querySelector(".fm-head .fm-tag").textContent,
      parts: all(".fm-row.is-ver-del").length,
      faint: Number(getComputedStyle(document.querySelector(".fm-device.is-ver-del > .fm-screen")).opacity) < 0.6,
    }`);
    assert.deepEqual(s03, { texts: [], tag: "삭제", parts: 2, faint: true });
  });

  test("the HTML opened alone has the version before: it opens as it was, its setup run, and so does the screen taken out", async () => {
    const { tab } = read;
    const at = (name, hash) => `${pathToFileURL(join(alone, name)).href}${hash}`;
    const shows = (id) => tab.until(`document.querySelector(".fm-spec .fm-id")?.textContent === "${id}" && document.querySelector(".fm-badge")`);
    const versions = () => tab.eval(`[...document.querySelectorAll(".fm-ver-pick option")].map((o) => o.textContent)`);
    const pick = (version) => tab.eval(`(() => { const el = document.querySelector(".fm-ver-pick"); el.value = "${version}"; el.dispatchEvent(new Event("change")); return true; })()`);
    const parts = () => tab.eval(`[...document.querySelectorAll(".fm-table .fm-row[data-row] strong")].map((el) => el.textContent)`);

    await tab.goto(at("Plans screen spec.html", "#S-01"));
    await shows("S-01");
    assert.deepEqual(await versions(), ["v2 · 2026-12-26", "v1 · 2026-12-20"]);
    await pick(1);
    assert.deepEqual(await parts(), ["Name", "Invite code", "Save", "Saved plans", "Compare"]);
    // v1's own setup draws its list, with a const at the top of its file, and moves on by its numbers.
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll('.fm-screen [data-n="4"]')].map((el) => el.textContent)`), ["Family", "Solo"]);
    await tab.eval(`document.querySelector('.fm-screen [data-n="5"]').click(), true`);
    await shows("S-03");
    assert.equal(await tab.eval(`document.querySelectorAll(".is-ver-del").length`), 0, "S-03 is one of v1's screens");
    // In v2 it is one taken out.
    await pick(2);
    await tab.until(`document.querySelector(".fm-device.is-ver-del")`);
    assert.deepEqual(await tab.eval(`[location.hash, document.querySelector(".fm-head .fm-tag").textContent]`), ["#S-03", "삭제"]);

    // Of some screens alone: the version before has them alone.
    assert.deepEqual([few.code, few.lines.at(-2)], [0, "NOTE  versions.js  the HTML has v1 in it too, with what was taken out since"], few.out + few.err);
    await tab.goto(at("Plans screen spec - S-01, S-02.html", "#S-01"));
    await shows("S-01");
    await pick(1);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-path [data-screen]:not(.is-missing)")].map((el) => el.getAttribute("data-screen"))`), ["S-01", "S-02"]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll('.fm-screen [data-n="4"]')].map((el) => el.textContent)`), ["Family", "Solo"]);

    // Of one the version before didn't have: no version to pick but this one, in which it is new.
    assert.deepEqual([one.code, one.lines.slice(1)], [0, [made("Plans screen spec - S-04.html"), "1 file: an HTML file"]], one.out + one.err);
    await tab.goto(at("Plans screen spec - S-04.html", "#S-04"));
    await shows("S-04");
    assert.deepEqual(await versions(), ["v2 · 2026-12-26"]);
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-head .fm-tag")].map((el) => el.textContent)`), ["추가", "확정 · 미구현"]);
  });
});
