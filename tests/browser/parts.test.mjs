// The wireframe parts' sizes and grays, after Figma's Simple Design System, read from the spec
// page in a browser: on a phone and on a desktop (and in a desktop's card preview), a field, a
// dropdown and a button as tall as each other, the button filled and the field white with a light
// 1px border, the main button dark, a toggle 40 by 24, a plain checkbox 16px in the main button's
// gray, a text area as tall as its rows, and a width or height set with style kept. One browser
// for the whole file.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;
const WHITE = "rgb(255, 255, 255)";
const LINE = "rgb(217, 217, 217)"; // --wf-line in fermata.css: SDS's border
const FILL = "rgb(245, 245, 245)"; // --wf-fill: SDS's neutral button
const PRIMARY = "rgb(44, 44, 44)"; // --wf-primary: SDS's primary button

// The same parts on a phone (S-01) and a desktop (S-02).
const HTML = [
  '<input class="wf-input" data-n="1" placeholder="Name">',
  '<select class="wf-select" data-n="2"><option>Daily</option><option>Weekly</option></select>',
  '<button type="button" class="wf-button" data-n="3">Save</button>',
  '<button type="button" class="wf-button is-primary" data-n="4">Send</button>',
  '<label class="wf-bar">Reminders <input type="checkbox" class="wf-toggle" data-n="5"></label>',
  '<label class="wf-bar">Sounds <input type="checkbox" class="wf-toggle" data-n="5" checked></label>',
  '<label><input type="checkbox" data-n="6" checked> Agree</label>',
  '<div class="wf-bar"><input class="wf-input" data-n="7" style="width:120px"><button type="button" class="wf-button" data-n="8">Add</button></div>',
  '<textarea class="wf-input" data-n="9" rows="3"></textarea>',
  '<textarea class="wf-input" data-n="9" rows="1"></textarea>',
  '<textarea class="wf-input" data-n="9" style="height:88px"></textarea>',
].join("\n");
const ITEMS = {
  1: { name: "Name", kind: "input" },
  2: { name: "How often", kind: "select" },
  3: { name: "Save", kind: "button" },
  4: { name: "Send", kind: "button" },
  5: { name: "Toggles", kind: "toggle" },
  6: { name: "Agree", kind: "toggle" },
  7: { name: "Word", kind: "input" },
  8: { name: "Add", kind: "button" },
  9: { name: "Notes", kind: "input" },
};
const SCREENS = [["S-01", "Phone", "phone"], ["S-02", "Desktop", "desktop"]];

function files() {
  const out = {};
  for (const [id, name, device] of SCREENS) {
    const def = { name, purpose: "A case for the tests.", device, version: 1, updated: "2026-12-09", html: HTML, items: ITEMS };
    out[`fermata/screens/${id}.js`] = `fermata.screen(${q(id)}, ${JSON.stringify(def, null, 2)});\n`;
  }
  out["fermata/flows.js"] = `fermata.flows(${q([{ name: "Parts", features: [{ name: "All", status: "flow", screens: SCREENS.map((s) => s[0]) }] }])});\n`;
  out["fermata/index.html"] = [
    "<!doctype html>",
    '<html lang="en">',
    "<head>",
    '  <meta charset="utf-8">',
    "  <title>Parts screen spec</title>",
    '  <link rel="stylesheet" href="runtime/fermata.css">',
    "</head>",
    "<body>",
    '  <script src="runtime/fermata.js"></script>',
    '  <script src="flows.js"></script>',
    ...SCREENS.map((s) => `  <script src="screens/${s[0]}.js"></script>`),
    "</body>",
    "</html>",
    "",
  ].join("\n");
  return out;
}

// What the page computed for each part, in the device's screen or in a card's preview.
const PARTS = `((root) => {
  const at = (n, k = 0) => root.querySelectorAll('[data-n="' + n + '"]')[k];
  const of = (el) => {
    const s = getComputedStyle(el);
    const sides = ["Top", "Right", "Bottom", "Left"].map((side) => [s["border" + side + "Width"], s["border" + side + "Style"], s["border" + side + "Color"]].join(" "));
    return { width: el.offsetWidth, height: el.offsetHeight, background: s.backgroundColor, color: s.color, border: [...new Set(sides)].join(", "), font: s.fontSize, radius: s.borderTopLeftRadius };
  };
  return {
    input: of(at(1)), select: of(at(2)), button: of(at(3)), primary: of(at(4)),
    toggle: of(at(5)), toggleOn: of(at(5, 1)),
    knob: [getComputedStyle(at(5), "::before").backgroundColor, getComputedStyle(at(5, 1), "::before").backgroundColor],
    check: { ...of(at(6)), accent: getComputedStyle(at(6)).accentColor },
    word: of(at(7)), add: of(at(8)),
    areas: [0, 1, 2].map((k) => at(9, k).offsetHeight),
  };
})`;

describe("wireframe parts' sizes and grays", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  const open = async (hash) => {
    await tab.goto(`${page}${hash}`);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badge")];
      return document.querySelector(".fm-id")?.textContent === ${q(hash.slice(1))} && badges.length > 0 && badges.every((b) => b.hidden || b.style.left);
    })()`);
  };
  const parts = () => tab.eval(`${PARTS}(document.querySelector(".fm-screen"))`);

  before(async () => {
    p = project(null, files());
    page = pathToFileURL(p.path("fermata/index.html")).href;
    browser = await launch();
    // Wide enough for a desktop's wireframe at its own size beside the spec.
    tab = await browser.open("about:blank", { width: 1920, height: 900 });
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  // A phone's parts at SDS's medium size, a desktop's at its small one.
  // A text area as tall as its rows (3 and 1) of 24px or 20px lines, or as its style says.
  for (const [id, device, height, font, areas] of [["S-01", "phone", 40, "16px", [96, 48, 88]], ["S-02", "desktop", 32, "14px", [76, 36, 88]]]) {
    test(`${device}: a field, a dropdown and a button ${height}px tall, told apart by their grounds`, async (t) => {
      if (id === "S-01") t.diagnostic(`browser: ${browser.program}`);
      await open(`#${id}`);
      const got = await parts();
      assert.deepEqual([got.input.height, got.select.height, got.button.height, got.primary.height], [height, height, height, height]);
      assert.deepEqual([got.input.font, got.select.font, got.button.font], [font, font, font]);
      // The field and the dropdown white with a light 1px border; the button filled; the main one dark.
      for (const field of [got.input, got.select]) {
        assert.deepEqual([field.background, field.border, field.radius], [WHITE, `1px solid ${LINE}`, "8px"]);
      }
      assert.deepEqual([got.button.background, got.button.border, got.button.radius], [FILL, `1px solid ${LINE}`, "8px"]);
      assert.notEqual(got.button.background, got.input.background);
      assert.deepEqual([got.primary.background, got.primary.color], [PRIMARY, FILL]);
      // A toggle 40 by 24 with no border: gray off, dark on, its knob white.
      assert.deepEqual([got.toggle.width, got.toggle.height], [40, 24]);
      assert.match(got.toggle.border, /^0px none /);
      assert.deepEqual([got.toggle.background, got.toggleOn.background, got.knob], [LINE, PRIMARY, [WHITE, WHITE]]);
      // A plain checkbox: 16px, in the main button's gray.
      assert.deepEqual([got.check.width, got.check.height, got.check.accent], [16, 16, PRIMARY]);
      // A width set with style stays, at the part's own height.
      assert.deepEqual([got.word.width, got.word.height, got.add.height], [120, height, height]);
      // A text area: rows set its height, two lines more for rows="3" than for rows="1"; a height
      // set with style stays.
      assert.deepEqual(got.areas, areas);
    });
  }

  test("a desktop's card preview has a desktop's sizes", async () => {
    await open("#S-01");
    const got = await tab.until(`(() => {
      const thumb = document.querySelector('.fm-card[href="#S-02"] .fm-thumb');
      const mini = thumb && thumb.shadowRoot && thumb.shadowRoot.querySelector(".fm-mini:not([hidden]) .fm-screen");
      return mini && ${PARTS}(mini);
    })()`);
    assert.deepEqual([got.input.height, got.select.height, got.button.height, got.input.font], [32, 32, 32, "14px"]);
    assert.deepEqual([got.toggle.width, got.toggle.height], [40, 24]);
  });
});
