// look.mjs in a browser: an image for each screen and state, of the device's size, states that
// look alike named, or told apart by where a press takes them, a scoped run that leaves the other
// screens' images, units with no screen skipped, states a file name can't hold as they are each in
// an image of its own, one screen clipped around some of its parts, screens to show in chat with the
// marks of what changed, as they are or as the version before had them, a screen the page doesn't
// load, and one browser for each run. Twenty-four runs of look.mjs, so twenty-four browsers, and one
// more to read the page the marks are on.

import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { pathToFileURL } from "node:url";
import { inflateSync } from "node:zlib";
import { REPO, copyTree, pngSize, pngsIn, project, script, tempDir } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { NAMED_STATES, RUN_MS, SKIP, STATE_FILES, STATES, look } from "./support.mjs";

// A spec of phone screens whose states all look the same: each shows a title and a button (2),
// and `pick` says which of the button's outcomes a press runs in a state. S-01: Logged out goes
// elsewhere than Logged in, and Logged out again where Logged out does. S-02: only Open goes
// anywhere. S-03: Room again goes where Room does, and Full only says so. S-04: nothing goes.
function pressSpec() {
  const outcome = ([id, go]) => (go ? { id, type: "success", when: "When pressed", go } : { id, type: "failure", when: "When it can't", message: "Not now" });
  const screen = (id, name, states, outcomes, pick) => [
    `fermata.screen(${JSON.stringify(id)}, {`,
    `  name: ${JSON.stringify(name)},`,
    '  purpose: "A case for the tests.",',
    '  device: "phone",',
    "  version: 1,",
    '  updated: "2026-12-14",',
    `  states: ${JSON.stringify(states)},`,
    `  html: \`<h1 class="wf-title" data-n="1">${name}</h1><button type="button" class="wf-button is-primary" data-n="2">${name}</button>\`,`,
    `  items: ${JSON.stringify({ 1: { name: "Title", kind: "display" }, 2: { name, kind: "button", outcomes: outcomes.map(outcome) } })},`,
    "  setup(screen) {",
    `    screen.on(2, "click", () => screen.outcome(${JSON.stringify(pick)}[screen.state]));`,
    "  },",
    "});",
    "",
  ].join("\n");
  const screens = {
    "S-01": screen("S-01", "Book", { ok: "Logged in", out: "Logged out", again: "Logged out again" },
      [["open", "S-02"], ["login", "S-03"]], { ok: "open", out: "login", again: "login" }),
    "S-02": screen("S-02", "Join", { ok: "Not open", open: "Open" }, [["soon"], ["join", "S-01"]], { ok: "soon", open: "join" }),
    "S-03": screen("S-03", "Save", { ok: "Room", same: "Room again", full: "Full" },
      [["saved", "S-01"], ["full"]], { ok: "saved", same: "saved", full: "full" }),
    "S-04": screen("S-04", "Close", { ok: "Shown", same: "Shown again" }, [["closed"]], { ok: "closed", same: "closed" }),
  };
  const files = Object.fromEntries(Object.entries(screens).map(([id, text]) => [`fermata/screens/${id}.js`, text]));
  files["fermata/index.html"] = [
    "<!doctype html>", '<html lang="en">', "<head>", '  <meta charset="utf-8">', "  <title>Presses screen spec</title>",
    '  <link rel="stylesheet" href="runtime/fermata.css">', "</head>", "<body>", '  <script src="runtime/fermata.js"></script>',
    ...Object.keys(screens).map((id) => `  <script src="screens/${id}.js"></script>`), "</body>", "</html>", "",
  ].join("\n");
  return files;
}

// A spec of one phone screen taller than its frame: a title (1), a list of 20 rows, the eighth of
// them numbered (2), a button (3), and a message (4) that only the last state shows. That state
// also says another thing in the title and in row 8. A file name can't hold its key as it is.
const TALL = {
  "fermata/screens/S-01.js": [
    'fermata.screen("S-01", {',
    '  name: "Seats",',
    '  purpose: "A case for the tests.",',
    '  device: "phone",',
    "  version: 1,",
    '  updated: "2026-12-30",',
    '  states: { ok: "Free", same: "Free again", "full up": "Full" },',
    "  html: `",
    '    <h1 class="wf-title" data-n="1">Seats</h1>',
    '    <ul class="wf-list">',
    ...Array.from({ length: 20 }, (_, i) => `      <li class="wf-row"${i === 7 ? ' data-n="2"' : ""}><span class="wf-text">Row ${i + 1}</span></li>`),
    "    </ul>",
    '    <button type="button" class="wf-button is-primary" data-n="3">Book</button>',
    '    <p class="wf-meta" data-n="4" hidden>No seats left</p>',
    "  `,",
    '  items: { 1: { name: "Title", kind: "display" }, 2: { name: "Row 8", kind: "display" }, 3: { name: "Book", kind: "button" }, 4: { name: "Full", kind: "message" } },',
    "  setup(screen) {",
    '    if (screen.state !== "full up") return;',
    '    screen.el(1).textContent = "No seats";',
    '    screen.el(2).textContent = "Row 8, taken";',
    "    screen.el(4).hidden = false;",
    "  },",
    "});",
    "",
  ].join("\n"),
  "fermata/index.html": [
    "<!doctype html>", '<html lang="en">', "<head>", '  <meta charset="utf-8">', "  <title>Seats screen spec</title>",
    '  <link rel="stylesheet" href="runtime/fermata.css">', "</head>", "<body>", '  <script src="runtime/fermata.js"></script>',
    '  <script src="screens/S-01.js"></script>', "</body>", "</html>", "",
  ].join("\n"),
};

// The fixture "versions" kept twice, so v2 has S-02 and S-03 as v1 does (v.reuse), then changed to what
// v2/ has, with S-03 gone. Since v2, S-01's parts 1, 2 and 4 are changed, 3 isn't and 5 is new; by the
// numbers it had, 2 is taken out, 1, 3 and 5 are changed and 4 isn't. That one is planned to change
// and has a question, before and now; now 2 has one to answer before it is built, and S-02's 2, as it
// was, is still to be built.
function markedProject() {
  const p = project("versions");
  const keep = () => {
    const kept = script("version.mjs", ["fermata"], p.root);
    if (kept.code !== 0) throw new Error(`version.mjs failed: ${kept.err}`);
  };
  const add = (id, after, text) => p.edit(`fermata/screens/${id}.js`, after, `${after} ${text}`);
  const plans = () => add("S-01", 'name: "Saved plans", kind: "list",', 'want: "Say when each was saved.", unsure: "Which comes first?",');
  plans();
  keep();
  p.edit("fermata/screens/S-01.js", "Give the plan a name and save it.", "Name the plan and save it.");
  keep();
  if (!p.read("fermata/versions.js").includes('.reuse(1, ["S-02", "S-03"])')) throw new Error("v2 doesn't take S-03 from v1");
  copyTree(p.path("v2"), p.path("fermata"));
  rmSync(p.path("fermata/screens/S-03.js"));
  plans();
  add("S-01", 'desc: "Saves the plan.",', 'unsure: { text: "Save it twice?", risky: true },');
  add("S-02", 'desc: "Opens the first screen.",', 'unbuilt: "It opens nothing yet.",');
  return p;
}

// A PNG's rows of pixels, top to bottom: 8 bits a channel, not interlaced, as the browser writes.
function pngRows(file) {
  const bytes = readFileSync(file);
  const { width } = pngSize(file);
  const channels = { 2: 3, 6: 4 }[bytes[25]];
  const data = [];
  for (let at = 8; at < bytes.length; at += 12 + bytes.readUInt32BE(at)) {
    if (bytes.toString("latin1", at + 4, at + 8) === "IDAT") data.push(bytes.subarray(at + 8, at + 8 + bytes.readUInt32BE(at)));
  }
  const raw = inflateSync(Buffer.concat(data));
  const length = width * channels;
  const rows = [];
  for (let at = 0; at < raw.length; at += length + 1) {
    const row = Buffer.from(raw.subarray(at + 1, at + 1 + length));
    const up = rows.at(-1) || Buffer.alloc(length);
    for (let i = 0; i < length; i++) {
      const a = i < channels ? 0 : row[i - channels];
      const b = up[i];
      const c = i < channels ? 0 : up[i - channels];
      const [pa, pb, pc] = [Math.abs(b - c), Math.abs(a - c), Math.abs(a + b - 2 * c)];
      row[i] += [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][raw[at]];
    }
    rows.push(row);
  }
  return rows;
}
// How far down an image a clip of it starts, or -1 when it isn't a slice of it.
const sliceAt = (clip, whole) => whole.findIndex((_, y) => clip.every((row, i) => whole[y + i] && whole[y + i].equals(row)));

// The colors of a page's marks (fermata.css): what the version added, changed and took out, what is
// planned, and what is still to be built.
const MARKS = { add: [19, 115, 51], mod: [24, 90, 188], del: [197, 34, 31], want: [209, 61, 0], unbuilt: [124, 45, 146] };
// Those an image has: each on 100 pixels or more, about a third of a badge, so that the smoothed edges
// of its text don't count; and near enough, since a display's color profile may shift one a little.
function marksIn(file) {
  const rows = pngRows(file);
  const channels = rows[0].length / pngSize(file).width;
  return Object.keys(MARKS).filter((name) => {
    let count = 0;
    for (const row of rows) {
      for (let x = 0; x < row.length; x += channels) if (MARKS[name].every((value, i) => Math.abs(row[x + i] - value) <= 12)) count++;
    }
    return count >= 100;
  });
}
// The Markdown images in a run's lines: what each is named, and its path as Markdown reads it.
const markdownIn = (run) => run.lines.map((line) => line.match(/^!\[(.*)\]\((?:<([^<>]*)>|([^\s()]*))\)$/)).filter(Boolean)
  .map(([, name, bracketed, bare]) => ({ name, path: bracketed ?? bare }));

// The spec's images, in fermata.css's sizes: the window is the device plus a margin (500 wide
// for a phone, 1100 for a desktop), as tall as the page: a phone's frame is 1 + 18 + 640 + 1
// and a desktop's 18 + 600 + 1 (borders round to whole pixels), with 24 above and below.
const PHONE = { width: 500, height: 708 };
const DESKTOP = { width: 1100, height: 667 };
const image = (...parts) => join("fermata", ".look", ...parts);

describe("look.mjs on a spec", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let whole;
  let scoped;
  const bytes = (name) => readFileSync(p.path("fermata/.look", name));
  let first; // the images the whole run made, before the scoped run

  before(async () => {
    p = project("spec");
    // An image no screen has any more, and one of another screen, for the runs to remove or keep.
    p.write("fermata/.look/S-99.png", "a screen taken out");
    whole = await look(["fermata"], { cwd: p.root });
    first = new Map(pngsIn(p.path("fermata/.look")).map((name) => [name, bytes(name)]));
    p.write("fermata/.look/S-99.png", "a screen taken out");
    scoped = await look(["fermata", "--feature", "Save a plan"], { cwd: p.root });
  });
  after(() => p?.remove());

  test("all screens: an image for each screen and state, a line for each, and one browser", () => {
    assert.equal(whole.code, 0, whole.out + whole.err);
    assert.deepEqual(whole.lines, [
      "fermata look: fermata/ — all screens, 7 shots",
      `S-01  ${image("S-01.png")}`,
      `S-02  Saved (ok)  ${image("S-02.png")}`,
      `S-02  Saved again (same)  ${image("S-02--same.png")}  WARN looks the same as Saved (ok)`,
      `S-02  Not saved (failed)  ${image("S-02--failed.png")}`,
      `S-02  Not saved again (failedSame)  ${image("S-02--failedSame.png")}  WARN looks the same as Not saved (failed)`,
      `S-03  ${image("S-03.png")}`,
      `S-04  ${image("S-04.png")}`,
      "SKIP  S-05  no screen: nothing to shoot",
      "Look at every image listed above, one by one, before reporting.",
    ]);
    assert.equal(whole.browsers, 1);
  });

  test("each image is the device's size, and states that look alike are the same image", () => {
    assert.deepEqual([...first.keys()], ["S-01.png", "S-02--failed.png", "S-02--failedSame.png", "S-02--same.png", "S-02.png", "S-03.png", "S-04.png"]);
    for (const name of first.keys()) {
      assert.deepEqual(pngSize(p.path("fermata/.look", name)), name === "S-04.png" ? DESKTOP : PHONE, name);
    }
    assert.ok(first.get("S-02--same.png").equals(first.get("S-02.png")));
    assert.ok(!first.get("S-02--failed.png").equals(first.get("S-02.png")));
  });

  test("a run of all screens removes the image of a screen no longer there, and keeps its images out of git", () => {
    assert.ok(!first.has("S-99.png"));
    assert.equal(p.read("fermata/.look/.gitignore"), "*\n");
  });

  test("a feature's run shoots its screens alike, and leaves the other screens' images", () => {
    assert.equal(scoped.code, 0, scoped.out + scoped.err);
    assert.equal(scoped.lines[0], 'fermata look: fermata/ — feature "Save a plan", 5 shots');
    assert.deepEqual(scoped.lines.slice(1, -1), whole.lines.slice(1, 6), "the same lines for the same screens");
    assert.equal(scoped.browsers, 1);
    for (const [name, earlier] of first) assert.ok(bytes(name).equals(earlier), `${name} is the same image as before`);
    assert.equal(p.read("fermata/.look/S-99.png"), "a screen taken out");
  });
});

describe("look.mjs --parts", { skip: SKIP, timeout: 3 * RUN_MS }, () => {
  let p;
  const runs = {};
  const clip = (name) => p.path("fermata/.look/parts", name);
  const whole = (name) => p.path("fermata/.look", name);
  const parts = (screen, list) => look(["fermata", "--screens", screen, "--parts", list], { cwd: p.root });
  const read = (folder) => new Map(pngsIn(folder).map((name) => [name, readFileSync(join(folder, name))]));
  let images; // the whole run's
  let earlier; // the clips there after the first two runs of --parts

  before(async () => {
    p = project(null, TALL);
    runs.whole = await look(["fermata"], { cwd: p.root });
    images = read(p.path("fermata/.look"));
    runs.one = await parts("S-01", "2");
    runs.two = await parts("S-01", "2, 1, 2");
    earlier = read(p.path("fermata/.look/parts"));
    runs.state = await parts("S-01/full up", "2");
    runs.found = await parts("S-01", "4");
    runs.missing = await parts("S-01", "9, 8");
    runs.hidden = await parts("S-01/ok", "4");
  });
  after(() => p?.remove());

  test("one part: a slice of the default state's image around it, as wide as the image, in one browser", () => {
    assert.equal(runs.whole.code, 0, runs.whole.out + runs.whole.err);
    assert.equal(runs.one.code, 0, runs.one.out + runs.one.err);
    assert.deepEqual(runs.one.lines, [
      "fermata look: fermata/ — screen S-01, parts 2, 1 shot",
      `S-01  Free (ok)  parts 2  ${image("parts", "S-01--parts-2.png")}`,
    ]);
    assert.equal(runs.one.browsers, 1);
    const size = pngSize(clip("S-01--parts-2.png"));
    const full = pngSize(whole("S-01.png"));
    assert.ok(full.height > PHONE.height, `the screen is ${full.height} tall`);
    // The row is 56 tall in fermata.css, half its badge (22) is above it, and 36 more on each side.
    assert.deepEqual(size, { width: PHONE.width, height: 36 + 11 + 56 + 36 });
    const at = sliceAt(pngRows(clip("S-01--parts-2.png")), pngRows(whole("S-01.png")));
    assert.ok(at > 0 && at + size.height < full.height, `starts at ${at}`);
  });

  test("several parts: one slice from the highest to the lowest, and from the very top when it starts near it", () => {
    assert.equal(runs.two.code, 0, runs.two.out + runs.two.err);
    assert.deepEqual(runs.two.lines, [
      "fermata look: fermata/ — screen S-01, parts 1, 2, 1 shot",
      `S-01  Free (ok)  parts 1, 2  ${image("parts", "S-01--parts-1-2.png")}`,
    ]);
    const rows = pngRows(whole("S-01.png"));
    const one = pngRows(clip("S-01--parts-2.png"));
    const two = pngRows(clip("S-01--parts-1-2.png"));
    assert.equal(sliceAt(two, rows), 0);
    assert.equal(two.length, sliceAt(one, rows) + one.length, "it ends where the lowest part's own does");
  });

  test("a state named: that state's screen, in a file named after it as its whole image is", () => {
    assert.equal(runs.state.code, 0, runs.state.out + runs.state.err);
    assert.deepEqual(runs.state.lines, [
      "fermata look: fermata/ — screen S-01/full up, parts 2, 1 shot",
      `S-01  Full (full up)  parts 2  ${image("parts", "S-01--full_up--parts-2.png")}`,
    ]);
    const rows = pngRows(clip("S-01--full_up--parts-2.png"));
    assert.ok(sliceAt(rows, pngRows(whole("S-01--full_up.png"))) > 0);
    assert.equal(sliceAt(rows, pngRows(whole("S-01.png"))), -1, "row 8 says another thing there");
  });

  test("no state named and a part the default one hides: the first state that shows it", () => {
    assert.equal(runs.found.code, 0, runs.found.out + runs.found.err);
    assert.deepEqual(runs.found.lines, [
      "fermata look: fermata/ — screen S-01, parts 4, 1 shot",
      `S-01  Full (full up)  parts 4  ${image("parts", "S-01--full_up--parts-4.png")}`,
    ]);
    assert.ok(sliceAt(pngRows(clip("S-01--full_up--parts-4.png")), pngRows(whole("S-01--full_up.png"))) > 0);
    assert.equal(runs.found.browsers, 1);
  });

  test("no part asked for shows, in any state or in the one named: FAIL, exit 1 and no image", () => {
    assert.equal(runs.missing.code, 1, runs.missing.out + runs.missing.err);
    assert.deepEqual(runs.missing.lines, [
      "fermata look: fermata/ — screen S-01, parts 8, 9, 1 shot",
      "FAIL  S-01  parts 8, 9 not visible",
    ]);
    assert.equal(runs.hidden.code, 1, runs.hidden.out + runs.hidden.err);
    assert.deepEqual(runs.hidden.lines, [
      "fermata look: fermata/ — screen S-01/ok, parts 4, 1 shot",
      "FAIL  S-01  Free (ok)  parts 4 not visible",
    ]);
  });

  test("the whole images and the earlier clips stay, all of them out of git", () => {
    assert.deepEqual([...images.keys()], ["S-01--full_up.png", "S-01--same.png", "S-01.png"]);
    assert.deepEqual(pngsIn(p.path("fermata/.look")), [...images.keys()]);
    for (const [name, bytes] of images) assert.ok(readFileSync(whole(name)).equals(bytes), name);
    assert.deepEqual([...earlier.keys()], ["S-01--parts-1-2.png", "S-01--parts-2.png"]);
    for (const [name, bytes] of earlier) assert.ok(readFileSync(clip(name)).equals(bytes), name);
    assert.deepEqual(pngsIn(p.path("fermata/.look/parts")), ["S-01--full_up--parts-2.png", "S-01--full_up--parts-4.png", ...earlier.keys()]);
    assert.equal(p.read("fermata/.look/.gitignore"), "*\n");
  });
});

describe("look.mjs --parts and --preview, with the page's marks", { skip: SKIP, timeout: 3 * RUN_MS }, () => {
  let p;
  const runs = {};
  let plain; // the images of the screens as they are, without marks
  const shot = (...path) => p.path("fermata/.look", ...path);

  before(async () => {
    p = markedProject();
    const run = (...args) => look(["fermata", ...args], { cwd: p.root });
    runs.plain = await run();
    plain = new Map(pngsIn(shot()).map((name) => [name, readFileSync(shot(name))]));
    p.write("fermata/.look/preview/S-09.png", "an earlier preview");
    runs.parts = await run("--screens", "S-01", "--parts", "2,5");
    runs.partsBefore = await run("--screens", "S-01", "--parts", "1,2,3", "--before");
    runs.preview = await run("--screens", "S-01,S-04,S-03,S-02", "--preview");
    runs.previewBefore = await run("--feature", "Save a plan", "--preview", "--before");
  });
  after(() => p?.remove());

  test("--parts: what was added in green, changed in blue and planned in orange", () => {
    assert.equal(runs.parts.code, 0, runs.parts.out + runs.parts.err);
    assert.deepEqual(runs.parts.lines, [
      "fermata look: fermata/ — screen S-01, parts 2, 5, 1 shot",
      `S-01  parts 2, 5  ${image("parts", "S-01--parts-2-5.png")}`,
    ]);
    assert.deepEqual(marksIn(shot("parts/S-01--parts-2-5.png")), ["add", "mod", "want"]);
  });

  test("--parts --before: the version before, by its own numbers, what was taken out in red and changed in blue", () => {
    assert.equal(runs.partsBefore.code, 0, runs.partsBefore.out + runs.partsBefore.err);
    assert.deepEqual(runs.partsBefore.lines, [
      "fermata look: fermata/ — screen S-01 in version 2, parts 1, 2, 3, 1 shot",
      `S-01  parts 1, 2, 3  ${image("parts", "S-01--before--parts-1-2-3.png")}`,
    ]);
    assert.deepEqual(marksIn(shot("parts/S-01--before--parts-1-2-3.png")), ["mod", "del"]);
  });

  test("--preview: each screen whole, with its marks, as a file and as a Markdown image of it; no word on looking at them", () => {
    assert.equal(runs.preview.code, 0, runs.preview.out + runs.preview.err);
    const ids = ["S-01", "S-04", "S-03", "S-02"];
    const markdown = markdownIn(runs.preview);
    assert.deepEqual(runs.preview.lines, [
      "fermata look: fermata/ — preview of screens S-01, S-04, S-03, S-02, 4 shots",
      ...ids.flatMap((id, i) => [`${id}  ${image("preview", `${id}.png`)}`, `![${id}](${markdown[i]?.path})`]),
    ]);
    assert.equal(runs.preview.browsers, 1);
    for (const { name, path } of markdown) {
      assert.ok(isAbsolute(path), path);
      assert.ok(readFileSync(path).equals(readFileSync(shot("preview", `${name}.png`))), path);
      assert.equal(pngSize(path).width, PHONE.width, path);
    }
    // S-04 is new, so its number alone is marked, and S-03, no longer a file, is as v2 took it from v1.
    assert.deepEqual(ids.map((id) => marksIn(shot("preview", `${id}.png`))), [["add", "mod", "want"], ["add"], ["del"], ["unbuilt"]]);
  });

  test("--preview --before: a feature's screens as the version before had them, each with what was done to it since", () => {
    assert.equal(runs.previewBefore.code, 0, runs.previewBefore.out + runs.previewBefore.err);
    assert.deepEqual(runs.previewBefore.lines.filter((line) => !line.startsWith("![")), [
      'fermata look: fermata/ — preview of feature "Save a plan" in version 2, 3 shots',
      ...["S-01", "S-02", "S-03"].map((id) => `${id}  ${image("preview", `${id}--before.png`)}`),
    ]);
    // What was planned then, and what is still to be built now, aren't.
    assert.deepEqual(["S-01", "S-02", "S-03"].map((id) => marksIn(shot("preview", `${id}--before.png`))), [["mod", "del"], [], ["del"]]);
  });

  test("a plain run marks nothing, and its images and the earlier previews stay", () => {
    assert.equal(runs.plain.code, 0, runs.plain.out + runs.plain.err);
    assert.deepEqual([...plain.keys()], ["S-01.png", "S-02.png", "S-04.png"]);
    for (const [name, bytes] of plain) {
      assert.ok(readFileSync(shot(name)).equals(bytes), name);
      assert.deepEqual(marksIn(shot(name)), [], name);
    }
    assert.deepEqual(pngsIn(shot("preview")), ["S-01--before.png", "S-01.png", "S-02--before.png", "S-02.png", "S-03--before.png", "S-03.png", "S-04.png", "S-09.png"]);
    assert.equal(p.read("fermata/.look/preview/S-09.png"), "an earlier preview");
    assert.equal(p.read("fermata/.look/.gitignore"), "*\n");
  });

  test("the page with &marks: each number's color, a \"?\" or \"!\" on a question, and a box round what changed", async () => {
    const browser = await launch();
    try {
      // What look.mjs reads of the page at an address, and what shows on the device.
      const at = async (address) => {
        const tab = await browser.open(`${pathToFileURL(p.path("fermata/index.html")).href}${address}`, { width: PHONE.width });
        await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
        const said = await tab.eval(`(() => {
          const kinds = (el) => [...el.classList].filter((name) => name.startsWith("is-")).join(" ");
          return {
            screen: document.documentElement.getAttribute("data-fm-screen"),
            device: [...document.querySelectorAll(".fm-device")].map(kinds).join(),
            badges: [...document.querySelectorAll(".fm-badge")].filter((el) => !el.hidden).map((el) => (el.textContent + " " + kinds(el)).trim()).sort(),
            boxes: [...document.querySelectorAll(".fm-outline")].map(kinds),
            rest: [...document.querySelectorAll(".fm-unsure-bar, .fm-bar, .fm-ver-bar, .is-rough, [contenteditable]")].filter((el) => el.getClientRects().length).length,
          };
        })()`);
        await tab.close();
        return said;
      };
      const NONE = { screen: null, device: "", badges: [], boxes: [], rest: 0 };
      assert.deepEqual(await at("?look&marks#S-01"), {
        screen: "S-01",
        device: "is-phone",
        badges: ["1 is-ver-mod", "2 is-ver-mod is-open is-risky", "3 is-want is-open", "4 is-ver-mod", "5 is-ver-add"],
        boxes: ["is-ver-mod", "is-ver-mod", "", "", "is-ver-mod", "is-ver-add"], // 3, planned, is two rows of a list
        rest: 0,
      });
      assert.deepEqual(await at("?look&marks=before#S-01"), {
        screen: "S-01",
        device: "is-phone",
        badges: ["1 is-ver-mod", "2 is-ver-del", "3 is-ver-mod", "4", "5 is-ver-mod"],
        boxes: ["is-ver-mod", "is-ver-del", "is-ver-mod", "is-ver-mod"],
        rest: 0,
      });
      const gone = { screen: "S-03", device: "is-phone is-ver-del", badges: ["1 is-ver-del", "2 is-ver-del"], boxes: [], rest: 0 };
      assert.deepEqual(await at("?look&marks#S-03"), gone);
      assert.deepEqual(await at("?look&marks=before#S-03"), gone);
      assert.deepEqual(await at("?look&marks=before#S-04"), NONE, "the version before had no such screen");
      // Without &marks, as it always was, but for a screen it doesn't have: no other in its place.
      assert.deepEqual(await at("?look#S-01"), { ...NONE, screen: "S-01", device: "is-phone", badges: ["1", "2", "3", "4", "5"] });
      assert.deepEqual(await at("?look#S-03"), NONE);
    } finally {
      await browser.close();
    }
  });
});

describe("look.mjs on a screen the page doesn't load, and one that opens another", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  const runs = {};
  const shot = (...path) => p.path("fermata/.look", ...path);

  before(async () => {
    // The fixture "spec" with S-03 left out of index.html, and S-06 in: signed out, it goes to S-02 as
    // it opens.
    p = project("spec", {
      "fermata/screens/S-06.js": [
        'fermata.screen("S-06", {',
        '  name: "Seats",',
        '  purpose: "A case for the tests.",',
        '  device: "phone",',
        "  version: 1,",
        '  updated: "2026-12-31",',
        '  states: { ok: "Open", out: "Signed out", before: "Before it opens" },',
        '  html: `<h1 class="wf-title" data-n="1">Seats</h1>`,',
        '  items: { 1: { name: "Title", kind: "display" } },',
        '  outcomes: [{ id: "login", type: "exception", when: "signed out", go: "S-02" }],',
        "  setup(screen) {",
        '    if (screen.state === "out") screen.outcome("login");',
        '    if (screen.state === "before") screen.el(1).textContent = "Not open yet";',
        "  },",
        "});",
        "",
      ].join("\n"),
    });
    p.edit("fermata/index.html", "screens/S-03.js", "screens/S-06.js");
    copyTree(p.path("fermata"), p.path("plans (2)"));
    p.write("fermata/.look/S-03.png", "an earlier image");
    const run = (...args) => look(args, { cwd: p.root });
    runs.plain = await run("fermata", "--screens", "S-03,S-06");
    runs.parts = await run("fermata", "--screens", "S-03", "--parts", "1");
    runs.preview = await run("fermata", "--screens", "S-06/out,S-03,S-06/before,S-01,S-06,S-06/ok", "--preview");
    runs.spaced = await run("plans (2)", "--screens", "S-01", "--preview");
  });
  after(() => p?.remove());

  test("a screen index.html doesn't load fails, and no other screen is shot in its place", () => {
    assert.equal(runs.plain.code, 1, runs.plain.out + runs.plain.err);
    assert.deepEqual(runs.plain.lines, [
      "fermata look: fermata/ — screens S-03, S-06, 4 shots",
      `S-06  Open (ok)  ${image("S-06.png")}`,
      `S-06  Signed out (out)  ${image("S-06--out.png")}`, // where it goes, as it always was
      `S-06  Before it opens (before)  ${image("S-06--before.png")}`,
      "FAIL  S-03  not loaded by fermata/index.html",
      "Look at every image listed above, one by one, before reporting.",
    ]);
    assert.deepEqual(pngsIn(shot()), ["S-06--before.png", "S-06--out.png", "S-06.png"], "nor is an older image left");
    assert.equal(runs.parts.code, 1, runs.parts.out + runs.parts.err);
    assert.deepEqual(runs.parts.lines, [
      "fermata look: fermata/ — screen S-03, parts 1, 1 shot",
      "FAIL  S-03  not loaded by fermata/index.html",
    ]);
    assert.deepEqual(pngsIn(shot("parts")), []);
  });

  test("--preview: each state asked for once, and a state that opens another screen fails", () => {
    assert.equal(runs.preview.code, 1, runs.preview.out + runs.preview.err);
    assert.deepEqual(runs.preview.lines.filter((line) => !line.startsWith("![")), [
      "fermata look: fermata/ — preview of screens S-06/out, S-03, S-06/before, S-01, S-06, S-06/ok, 5 shots",
      // Not S-06--before.png, which is how --before names an image.
      `S-06  Before it opens (before)  ${image("preview", "S-06--before-2.png")}`,
      `S-06  Open (ok)  ${image("preview", "S-06.png")}`,
      `S-01  ${image("preview", "S-01.png")}`,
      "FAIL  S-06  Signed out (out)  goes to S-02/ok as it opens",
      "FAIL  S-03  not loaded by fermata/index.html",
    ]);
    assert.deepEqual(markdownIn(runs.preview).map(({ name }) => name), ["S-06", "S-06", "S-01"]);
    assert.deepEqual(pngsIn(shot("preview")), ["S-01.png", "S-06--before-2.png", "S-06.png"]);
    // With no versions.js there is nothing added or changed: only what is planned.
    assert.deepEqual(marksIn(shot("preview/S-01.png")), ["want"]);
  });

  test("a path with a space or a bracket is one Markdown reads whole", () => {
    assert.equal(runs.spaced.code, 0, runs.spaced.out + runs.spaced.err);
    const [{ name, path }] = markdownIn(runs.spaced);
    assert.deepEqual(runs.spaced.lines.slice(1), [`S-01  ${join("plans (2)", ".look", "preview", "S-01.png")}`, `![S-01](<${path}>)`]);
    assert.equal(name, "S-01");
    assert.ok(path.endsWith("/plans (2)/.look/preview/S-01.png"), path);
    assert.ok(readFileSync(path).equals(readFileSync(p.path("plans (2)/.look/preview/S-01.png"))));
  });
});

describe("look.mjs on states a file name can't hold as they are", { skip: SKIP, timeout: RUN_MS }, () => {
  let p;
  let run;
  before(async () => {
    p = project(null, NAMED_STATES);
    run = await look(["fermata"], { cwd: p.root });
  });
  after(() => p?.remove());

  test("an image for each state, named as export.mjs names its SVGs, and none said to look like another", () => {
    assert.equal(run.code, 0, run.out + run.err);
    const labels = Object.entries(STATES).map(([key, name]) => `${name} (${key})`);
    assert.deepEqual(run.lines, [
      `fermata look: fermata/ — all screens, ${STATE_FILES.length} shots`,
      ...STATE_FILES.map((name, i) => `S-01  ${labels[i]}  ${image(`${name}.png`)}`),
      "Look at every image listed above, one by one, before reporting.",
    ]);
    assert.deepEqual(pngsIn(p.path("fermata/.look")).map((name) => name.normalize("NFC")).sort(), STATE_FILES.map((name) => `${name}.png`).sort());
    // Each image its own state's: no two the same.
    const images = STATE_FILES.map((name) => readFileSync(p.path("fermata/.look", `${name}.png`)).toString("base64"));
    assert.equal(new Set(images).size, STATE_FILES.length);
  });
});

describe("look.mjs on states that look the same", { skip: SKIP, timeout: RUN_MS }, () => {
  let p;
  let run;
  before(async () => {
    p = project(null, pressSpec());
    run = await look(["fermata"], { cwd: p.root });
  });
  after(() => p?.remove());

  test("a state a press takes elsewhere says where, in place of the warning; the rest are still marked", () => {
    assert.equal(run.code, 0, run.out + run.err);
    assert.deepEqual(run.lines, [
      "fermata look: fermata/ — all screens, 10 shots",
      `S-01  Logged in (ok)  ${image("S-01.png")}`,
      `S-01  Logged out (out)  ${image("S-01--out.png")}  same image as Logged in (ok): 2 goes to S-03, not S-02`,
      // Told apart from Logged in, not from Logged out.
      `S-01  Logged out again (again)  ${image("S-01--again.png")}  WARN looks the same as Logged out (out)`,
      `S-02  Not open (ok)  ${image("S-02.png")}`,
      `S-02  Open (open)  ${image("S-02--open.png")}  same image as Not open (ok): 2 goes to S-01 only in this state`,
      `S-03  Room (ok)  ${image("S-03.png")}`,
      `S-03  Room again (same)  ${image("S-03--same.png")}  WARN looks the same as Room (ok)`,
      // A message after the press, on the same screen, must show as the screen opens.
      `S-03  Full (full)  ${image("S-03--full.png")}  WARN looks the same as Room (ok)`,
      `S-04  Shown (ok)  ${image("S-04.png")}`,
      `S-04  Shown again (same)  ${image("S-04--same.png")}  WARN looks the same as Shown (ok)`,
      "Look at every image listed above, one by one, before reporting.",
    ]);
    assert.equal(run.browsers, 1);
  });
});

describe("look.mjs on a state that only changes where a press goes, in the examples", { skip: SKIP, timeout: RUN_MS }, () => {
  let root;
  before(() => {
    root = tempDir();
    for (const name of ["seat-booking", "seat-booking-en"]) copyTree(join(REPO, "examples", name, "fermata"), join(root, name));
  });
  after(() => rmSync(root, { recursive: true, force: true }));

  for (const name of ["seat-booking", "seat-booking-en"]) {
    test(`examples/${name}: SEAT-02's logged-out state says where Book goes, with no warning`, async () => {
      const run = await look([name, "--screens", "SEAT-02"], { cwd: root });
      assert.equal(run.code, 0, run.out + run.err);
      assert.equal(run.lines[0], `fermata look: ${name}/ — screens SEAT-02, 5 shots`);
      assert.deepEqual(run.lines.filter((line) => /WARN|FAIL/.test(line)), []);
      const loggedOut = run.lines.find((line) => line.includes("(loggedout)")) || "";
      assert.ok(loggedOut.endsWith(": 6 goes to AUTH-01, not SEAT-03"), loggedOut);
      assert.equal(run.browsers, 1);
    });
  }
});

describe("look.mjs on the examples", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let root;
  before(() => {
    root = tempDir();
    for (const name of ["book-club", "book-club-en"]) copyTree(join(REPO, "examples", name), join(root, name));
  });
  after(() => rmSync(root, { recursive: true, force: true }));

  for (const name of ["book-club", "book-club-en"]) {
    test(`examples/${name}: every state shot, at the phone's width, with no warning`, async () => {
      const run = await look([name], { cwd: root });
      assert.equal(run.code, 0, run.out + run.err);
      assert.equal(run.lines[0], `fermata look: ${name}/ — all screens, 6 shots`);
      // The shared rules (RULE-01), a unit with no screen, skipped last.
      assert.equal(run.lines.at(-2), "SKIP  RULE-01  no screen: nothing to shoot");
      const shots = run.lines.slice(1, -2);
      assert.equal(shots.length, 6);
      assert.deepEqual(shots.filter((line) => /WARN|FAIL/.test(line)), []);
      const listed = shots.map((line) => line.match(/(\S+\.png)$/)[1]);
      assert.deepEqual(listed.map((file) => file.split(/[\\/]/).pop()).sort(), pngsIn(join(root, name, ".look")));
      for (const file of listed) {
        const size = pngSize(join(root, file));
        assert.equal(size.width, PHONE.width, file);
        assert.ok(size.height >= PHONE.height, `${file} is ${size.height} tall`);
      }
      assert.equal(run.browsers, 1);
    });
  }
});
