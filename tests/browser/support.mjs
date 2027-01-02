// Shared by the browser tests: whether they run, look.mjs run with a count of the browsers it
// started, the spec's versions at the top of the page, a spec written for the test app
// (../fixtures/cases-app.mjs), and a spec whose states a file name can't hold as they are.

import { readdirSync } from "node:fs";
import { removeDir, scriptAsync, tempDir } from "../helpers.mjs";

// They start a browser, so they run only when asked to; node:test prints this beside each suite.
export const SKIP = process.env.FERMATA_TEST_BROWSER === "1"
  ? false
  : "browser tests run only with FERMATA_TEST_BROWSER=1 (and Chrome, Chromium, Edge or Brave, or FERMATA_BROWSER)";

// Long enough for a run that waits on a page that never finishes loading; a run past it is
// killed, so the test fails instead of hanging.
export const RUN_MS = 180000;

// look.mjs, with a temporary folder of its own (TMPDIR, TEMP, TMP), in which every browser it
// starts makes a profile, fermata-look-*, removed when that browser closes: `browsers` counts them.
export async function look(args, { cwd, env = {}, timeout = RUN_MS } = {}) {
  const temp = tempDir("fermata-test-tmp-");
  const seen = new Set();
  const poll = () => {
    try { for (const name of readdirSync(temp)) if (name.startsWith("fermata-look-")) seen.add(name); } catch { /* removed */ }
  };
  const timer = setInterval(poll, 20);
  try {
    const run = await scriptAsync("look.mjs", args, { cwd, timeout, env: { TMPDIR: temp, TEMP: temp, TMP: temp, ...env } });
    poll();
    return { ...run, browsers: seen.size };
  } finally {
    clearInterval(timer);
    removeDir(temp);
  }
}

// For a page to evaluate: the version its button at the top says, or null with no versions; those the
// list it opens has, [the number, the note, the date] each, the list closed again; and one picked there.
export const VERSION = `(document.querySelector(".fm-ver-pick")?.getAttribute("data-version") ?? null)`;
export const VERSIONS = `(() => {
  const button = document.querySelector(".fm-ver-pick");
  button.click();
  const listed = [...document.querySelectorAll(".fm-ver-menu > .fm-ver-opt")].map((row) => ["num", "note", "date"].map((part) => row.querySelector(\`.fm-ver-\${part}\`)?.textContent ?? null));
  button.click();
  return listed;
})()`;
export const pickingVersion = (version) => `(() => {
  document.querySelector(".fm-ver-pick").click();
  document.querySelector('.fm-ver-menu > .fm-ver-opt[data-version="${version}"]').click();
  return true;
})()`;

// The first line of a run's output that starts with `start`, or "".
export const lineOf = (run, start) => run.lines.find((line) => line.startsWith(start)) || "";

// A spec of the test app's pages, one screen per row: [id, name, path, device]. A path of null is
// a part of the app with no address of its own; device "none" is a unit with no screen. Each
// screen is a title only: the tests compare the app's images, not the spec's.
export function appSpec(rows) {
  const files = { "app.mjs": "// Stands in for the app's source.\n" };
  const screen = ([id, name, path, device = "phone"]) => {
    const fields = { name, purpose: "A case for the tests.", device, version: 1, updated: "2026-12-08" };
    if (device === "none") return { ...fields, items: { 1: { name: "When it runs", rules: "Every day at 00:00" } } };
    return {
      ...fields,
      source: "app.mjs",
      ...(path === null ? { route: "(a dialog)" } : { route: path, url: path }),
      html: `<h1 class="wf-title" data-n="1">${name}</h1>`,
      items: { 1: { name: "Title", kind: "display" } },
    };
  };
  for (const row of rows) files[`fermata/screens/${row[0]}.js`] = `fermata.screen(${JSON.stringify(row[0])}, ${JSON.stringify(screen(row), null, 2)});\n`;
  files["fermata/flows.js"] = `fermata.flows(${JSON.stringify([{ name: "Cases", features: [{ name: "All", status: "flow", screens: rows.map((row) => row[0]) }] }])});\n`;
  files["fermata/index.html"] = [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    "  <title>Cases screen spec</title>",
    '  <link rel="stylesheet" href="runtime/fermata.css">',
    "</head>",
    "<body>",
    '  <script src="runtime/fermata.js"></script>',
    '  <script src="flows.js"></script>',
    ...rows.map((row) => `  <script src="screens/${row[0]}.js"></script>`),
    "</body>",
    "</html>",
    "",
  ].join("\n");
  return files;
}

// A spec of one phone screen, S-01, whose states' names a file name can't hold as they are: in
// Korean, alike once a file name holds them (a b and a_b), and alike but for case (Error and
// error, one file where the system doesn't tell case apart). Each state shows a title of its own,
// so no two look the same. STATE_FILES: the names export.mjs and look.mjs give their files for
// them, but the extension, in the states' order.
export const STATES = { ok: "Default", 오류: "Failed", 로딩: "Loading", "a b": "A space", a_b: "An underscore", Error: "Error, capital", error: "Error, small" };
export const STATE_FILES = ["S-01", "S-01--오류", "S-01--로딩", "S-01--a_b", "S-01--a_b-2", "S-01--Error", "S-01--error-2"];
export const NAMED_STATES = {
  "fermata/screens/S-01.js": [
    'fermata.screen("S-01", {',
    '  name: "States",',
    '  purpose: "A case for the tests.",',
    '  device: "phone",',
    "  version: 1,",
    '  updated: "2026-12-12",',
    `  states: ${JSON.stringify(STATES)},`,
    "  html: `<h1 class=\"wf-title\" data-n=\"1\">Default</h1>`,",
    '  items: { 1: { name: "Title", kind: "display" } },',
    "  setup(screen) {",
    `    screen.el(1).textContent = ${JSON.stringify(STATES)}[screen.state];`,
    "  },",
    "});",
    "",
  ].join("\n"),
  "fermata/index.html": [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    "  <title>States screen spec</title>",
    '  <link rel="stylesheet" href="runtime/fermata.css">',
    "</head>",
    "<body>",
    '  <script src="runtime/fermata.js"></script>',
    '  <script src="screens/S-01.js"></script>',
    "</body>",
    "</html>",
    "",
  ].join("\n"),
};
