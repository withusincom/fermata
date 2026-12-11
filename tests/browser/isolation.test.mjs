// A spec page's screen files run in the browser that look.mjs and export.mjs start, so that
// browser must not let a page opened as a file read other files on the computer, and an SVG
// export.mjs writes must not carry the page's scripts, event handlers or javascript: addresses.
// S-01 tries to read a file of random text outside the spec (a synchronous XMLHttpRequest, as
// the page's own scripts run) and puts what it read on its screen, with a tall block that makes
// look.mjs's image tall when it read something; S-06's wireframe has an icon full of scripts,
// handlers and links. One run of look.mjs and one of export.mjs, so two browsers.

import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { pngSize, project, scriptAsync, tempDir } from "../helpers.mjs";
import { RUN_MS, SKIP, look } from "./support.mjs";

// The texts of an SVG, and its attribute values as a browser reads them (entities undone).
const unescape = (text) => text.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
const textsOf = (svg) => [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map((m) => unescape(m[1]));
const attributesOf = (svg) => [...svg.matchAll(/<[^>]*>/g)].flatMap((tag) => [...tag[0].matchAll(/\s([^\s=<>"']+)\s*=\s*"([^"]*)"/g)])
  .map((m) => ({ name: m[1], value: unescape(m[2]) }));

// Reads the file at url, as a page's script can, and shows what it read before the screen's own
// parts: the text, and a block 3000px tall; or BLOCKED.
const reader = (url) => `
if (typeof XMLHttpRequest !== "undefined") {
  (function () {
    var read = "";
    try { var x = new XMLHttpRequest(); x.open("GET", ${JSON.stringify(url)}, false); x.send(); read = x.responseText || ""; } catch (e) { read = ""; }
    var real = fermata.screen;
    fermata.screen = function (id, def) {
      fermata.screen = real;
      def.html = (read ? '<p class="wf-text">READ ' + read + '</p><div style="height:3000px"></div>' : '<p class="wf-text">BLOCKED</p>') + def.html;
      return real.call(this, id, def);
    };
  })();
}
`;

const ICON = `
  <button type="button" class="wf-button is-primary" data-n="1" onclick="document.title = 'clicked'">
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" onload="document.title = 'loaded'">
      <script>document.title = "ran";</script>
      <path d="M4 12l5 5L20 6" onclick="document.title = 'path'" onmouseover="document.title = 'over'"/>
      <a href="javascript:document.title='a'"><rect width="4" height="4"/></a>
      <use href="javascript:document.title='use'"/>
      <use href="#tick"/>
      <image href="javascript:document.title='image'" width="2" height="2"/>
      <foreignObject width="10" height="10"><div>inside</div></foreignObject>
      <animate attributeName="href" to="javascript:document.title='animate'"/>
      <set attributeName="onclick" to="document.title = 'set'"/>
      <circle cx="12" cy="12" r="3" style="fill: url(javascript:document.title)" fill="url(#ok)"/>
      <rect width="1" height="1" fill="java&#9;script:document.title" stroke="\\6a avascript:x"/>
      <!-- a comment -->
    </svg>
    Go
  </button>
  <a class="wf-link" data-n="2" href="javascript:document.title='link'" onmouseover="document.title = 'link'">Link</a>
`;

describe("a spec page's scripts, in the browser look.mjs and export.mjs start", { skip: SKIP, timeout: 2 * RUN_MS }, () => {
  let p;
  let elsewhere;
  let secret;
  let looked;
  let exported;

  before(async () => {
    p = project("spec");
    elsewhere = tempDir();
    secret = randomBytes(16).toString("hex");
    const file = join(elsewhere, "secret.txt");
    writeFileSync(file, `${secret}\n`);
    p.edit("fermata/screens/S-01.js", "fermata.screen(", `${reader(pathToFileURL(file).href)}fermata.screen(`);
    p.write("fermata/screens/S-06.js", `fermata.screen("S-06", ${JSON.stringify({
      name: "Icons", purpose: "An icon with scripts in it.", device: "phone", version: 1, updated: "2026-12-09",
      html: ICON, items: { 1: { name: "Go", kind: "button" }, 2: { name: "Link", kind: "link" } },
    }, null, 2)});\n`);
    p.edit("fermata/index.html", '<script src="screens/S-05.js"></script>', '<script src="screens/S-05.js"></script>\n  <script src="screens/S-06.js"></script>');
    looked = await look(["fermata", "--screens", "S-01"], { cwd: p.root });
    exported = await scriptAsync("export.mjs", ["fermata", "--svg", "--screens", "S-01,S-06"], { cwd: p.root, timeout: RUN_MS });
  });
  after(() => {
    p?.remove();
    if (elsewhere) rmSync(elsewhere, { recursive: true, force: true });
  });

  test("export.mjs: the page couldn't read the file, so the SVG has BLOCKED and not its text", () => {
    assert.equal(exported.code, 0, exported.out + exported.err);
    const svg = readFileSync(p.path("fermata/export/svg/S-01.svg"), "utf8");
    assert.ok(textsOf(svg).includes("BLOCKED"), JSON.stringify(textsOf(svg)));
    assert.ok(!svg.includes(secret), "the page read the file");
  });

  test("look.mjs: the page couldn't read the file, so its image is a phone's height", () => {
    assert.equal(looked.code, 0, looked.out + looked.err);
    assert.equal(looked.browsers, 1);
    const size = pngSize(p.path("fermata/.look/S-01.png"));
    assert.ok(size && size.height < 1500, `the page read the file: the image is ${JSON.stringify(size)}`);
    assert.ok(!/WARN/.test(looked.out), looked.out);
  });

  test("export.mjs: an SVG keeps no script, event handler or link to an address, and keeps the icon's shapes", () => {
    const svg = readFileSync(p.path("fermata/export/svg/S-06.svg"), "utf8");
    assert.ok(!/<script\b/i.test(svg), "a script");
    assert.ok(!/<(foreignObject|image|a|animate|set)\b/i.test(svg), "an element that isn't a shape");
    for (const { name, value } of attributesOf(svg)) {
      assert.ok(!/^on/i.test(name), `${name}="${value}"`);
      assert.ok(!/(?:java|vb)script:|data:/i.test(value.replace(/[\s\u0000-\u001f]+/g, "")), `${name}="${value}"`);
      if (/(^|:)href$/i.test(name)) assert.match(value, /^#/, `${name}="${value}"`);
      assert.ok(!/url\(\s*['"]?\s*[^#\s'"]/i.test(value), `${name}="${value}"`);
    }
    assert.match(svg, /<path d="M4 12l5 5L20 6"\/>/, "the icon's own shape");
    assert.match(svg, /<use href="#tick"\/>/, "a link to a part of the icon");
    assert.match(svg, /<circle cx="12" cy="12" r="3" fill="url\(#ok\)"\/>/, "a paint from the icon's own gradient");
    for (const word of ["Go", "Link"]) assert.ok(textsOf(svg).includes(word), word);
  });
});
