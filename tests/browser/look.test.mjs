// look.mjs in a browser: an image for each screen and state, of the device's size, states that
// look alike named, or told apart by where a press takes them, a scoped run that leaves the other
// screens' images, units with no screen skipped, states a file name can't hold as they are each in
// an image of its own, one screen clipped around some of its parts, and one browser for each run.
// Fifteen runs of look.mjs, so fifteen browsers.

import assert from "node:assert/strict";
import { readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { inflateSync } from "node:zlib";
import { REPO, copyTree, pngSize, pngsIn, project, tempDir } from "../helpers.mjs";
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
