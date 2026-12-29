// A screen's own block on the spec page in a browser, and check.mjs on the same spec: what happens
// as a screen opens (its own outcomes) in its block, by case, each with its test line last, its
// question after them and marked on its id; its id dashed while it has a pre and neither an
// exception of its own nor an na.exception, as check.mjs warns on a detailed feature's screens,
// and filled once it has either; setup running one of them under a state, the move coming once the
// screen is drawn; its texts and question taking notes with no part; and the shared rules, a unit
// with no screen alone under the first entry page. One browser.

import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { project } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const q = JSON.stringify;

const QUESTION = { text: "Come back here after logging in?", choices: ["Yes, back here (Recommended)", "No, to the books"], risky: true };

function files() {
  // A screen file: its fields as JSON, and its setup, when it has one, as a function.
  const screen = (id, { setup, ...def }) => {
    const fields = JSON.stringify({ version: 1, updated: "2026-12-10", ...def }, null, 2);
    return `fermata.screen(${q(id)}, ${setup ? `Object.assign(${fields}, { setup(screen) { ${setup} } })` : fields});\n`;
  };
  const button = (n, label) => `<button type="button" class="wf-button" data-n="${n}">${label}</button>`;
  const move = (n, name, go) => ({ [n]: { name, kind: "button", desc: `Go to ${go}`, outcomes: [{ id: `to-${go}`, type: "success", when: "pressed", go }] } });
  return {
    "fermata/index.html": [
      "<!doctype html>",
      '<html lang="en">',
      '<head><meta charset="utf-8"><title>Own block screen spec</title><link rel="stylesheet" href="runtime/fermata.css"></head>',
      "<body>",
      '  <script src="runtime/fermata.js"></script>',
      '  <script src="flows.js"></script>',
      ...["S-01", "S-02", "S-03", "S-04", "S-05"].map((id) => `  <script src="screens/${id}.js"></script>`),
      "</body>",
      "</html>",
      "",
    ].join("\n"),
    "fermata/flows.js": `fermata.flows([
  { name: "Shared", features: [{ name: "Shared rules", goal: "Alike everywhere", status: "detailed", screens: ["S-05"] }] },
  { name: "Home", features: [{ name: "Read", goal: "Read a book's club", status: "detailed", screens: ["S-01", "S-02", "S-03", "S-04"] }] },
]);
`,
    // A pre, what happens when it isn't true (an exception that goes, with a message, a test line
    // and a question), and an outcome of another case written before it; a state runs the move.
    "fermata/screens/S-01.js": screen("S-01", {
      name: "Books",
      purpose: "Pick a book.",
      pre: "Logged in",
      outcomes: [
        { id: "opened", type: "info", when: "opened", text: "The books load" },
        { id: "logged-out", type: "exception", when: "opened without logging in", message: "Please log in", go: "S-02", how: "Pick Logged out", unsure: QUESTION },
      ],
      device: "phone",
      states: { ok: "Logged in", out: "Logged out" },
      html: `${button(1, "Log in")}\n${button(2, "Club")}\n${button(3, "Desk")}`,
      items: { ...move(1, "Log in", "S-02"), ...move(2, "Club", "S-03"), ...move(3, "Desk", "S-04") },
      setup: 'if (screen.state === "out") screen.outcome("logged-out"); screen.on(1, "click", () => screen.outcome("to-S-02")); screen.on(2, "click", () => screen.outcome("to-S-03")); screen.on(3, "click", () => screen.outcome("to-S-04"));',
    }),
    "fermata/screens/S-02.js": screen("S-02", {
      name: "Log in", purpose: "Log in.", device: "phone",
      html: button(1, "Books"), items: move(1, "Books", "S-01"),
      setup: 'screen.on(1, "click", () => screen.outcome("to-S-01"));',
    }),
    // A pre and nothing for when it isn't true. Its way to S-01, and S-04's, has a name of its own:
    // one name on two screens is a part they share, which the check warns about.
    "fermata/screens/S-03.js": screen("S-03", {
      name: "Club", purpose: "See the club.", pre: "A member of the club", device: "phone",
      html: button(1, "All books"), items: move(1, "All books", "S-01"),
      setup: 'screen.on(1, "click", () => screen.outcome("to-S-01"));',
    }),
    // A pre, and why it can't be untrue.
    "fermata/screens/S-04.js": screen("S-04", {
      name: "Desk", purpose: "See the desk.", pre: "Opened from Books", na: { exception: "Only Books opens it" }, device: "phone",
      html: button(1, "Other books"), items: move(1, "Other books", "S-01"),
      setup: 'screen.on(1, "click", () => screen.outcome("to-S-01"));',
    }),
    // The shared rules: a pre, and nothing for when it isn't true, yet not held to it.
    "fermata/screens/S-05.js": screen("S-05", {
      name: "Shared rules", purpose: "What many parts do alike.", pre: "Any screen", device: "none",
      items: {
        1: { name: "Dates", desc: "Dates read alike", rules: "Like 'Wed, Nov 4'" },
        2: { name: "A second press", desc: "Nothing is sent twice", rules: "A button that sends can't be pressed until the answer comes" },
      },
    }),
  };
}

describe("a screen's own block, on the page and by check.mjs", { skip: SKIP, timeout: 120000 }, () => {
  let p;
  let browser;
  let tab;
  let page;
  const open = async (hash) => {
    await tab.goto(`${page}${hash}`);
    await tab.until(`(() => {
      if (document.querySelector(".fm-head .fm-id")?.textContent !== ${q(hash.slice(1).split("/")[0])}) return false;
      const badges = [...document.querySelectorAll(".fm-badge")];
      return !document.querySelector(".fm-device") || (badges.length > 0 && badges.every((b) => b.hidden || b.style.left));
    })()`);
  };
  const idLook = () => tab.eval(`(() => {
    const id = document.querySelector(".fm-head .fm-id");
    return [id.classList.contains("is-rough"), getComputedStyle(id).borderTopStyle];
  })()`);

  before(async () => {
    p = project(null, files());
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
    page = pathToFileURL(p.path("fermata/index.html")).href;
  });
  after(async () => {
    await browser?.close();
    p?.remove();
  });

  test("check.mjs: no errors; on the detailed feature, a warning for the screen with a pre and nothing for when it isn't true, and none for the shared rules", () => {
    const run = p.check();
    assert.equal(run.code, 0, run.out);
    assert.deepEqual(run.findings, [
      "WARN   S-03  has pre, but no outcome of its own or na for exception: say what happens when it opens while its pre isn't true (an outcome of type exception), or in na why that can't happen",
    ]);
  });

  test("its own outcomes in its block, by case, after its fields, each with its test line last; its question after them, and a \"!\" on its id", async () => {
    await open("#S-01");
    const own = await tab.eval(`(() => {
      const desc = document.querySelector(".fm-own > .fm-desc");
      const ocs = [...desc.querySelectorAll(":scope > .fm-ocs > .fm-oc")];
      const id = document.querySelector(".fm-head .fm-id");
      return {
        order: [...desc.children].map((el) => el.className),
        outcomes: ocs.map((li) => [...li.querySelectorAll(".fm-tag:not(.is-unsure), .fm-when, .fm-text, .fm-msg, .fm-where, .fm-go, .fm-how")].map((el) => el.textContent)),
        last: ocs[0].querySelector(".fm-oc-under").lastElementChild.className,
        // What happens, a sentence, on the line of when, as a part's outcome has it.
        beside: ocs.map((li) => Boolean(li.querySelector(":scope > .fm-oc-top > .fm-oc-say > .fm-when + .fm-text"))),
        question: ocs[0].querySelector(".fm-note.is-unsure .fm-note-text").textContent,
        mark: [id.classList.contains("is-open"), id.classList.contains("is-risky"), getComputedStyle(id, "::before").content],
        card: document.querySelector('.fm-now .fm-card-id').classList.contains("is-risky"),
      };
    })()`);
    assert.deepEqual(own, {
      order: ["fm-fields fm-facts", "fm-ocs"],
      // The exception before the info, as the cases go; its message a toast, its move, then how to test it.
      outcomes: [
        ["Exception", "opened without logging in", "Please log in", "toast", "→ S-02 Log in", "TestPick Logged out"],
        ["Info", "opened", "The books load"],
      ],
      last: "fm-how",
      beside: [false, true],
      question: QUESTION.text,
      mark: [true, true, '"!"'],
      card: true,
    });
  });

  test("its id dashed while it has a pre and nothing for when it isn't true; filled with an exception or an na.exception, or no pre; never on a unit with no screen, nor in look mode", async () => {
    await open("#S-03");
    assert.deepEqual(await idLook(), [true, "dashed"]);
    await open("#S-01");
    assert.deepEqual(await idLook(), [false, "solid"]);
    await open("#S-04");
    assert.deepEqual(await idLook(), [false, "solid"]);
    await open("#S-02");
    assert.deepEqual(await idLook(), [false, "solid"]);
    await open("#S-05");
    assert.deepEqual(await idLook(), [false, "solid"]);
    await tab.goto(`${page}?look#S-03`);
    await tab.until(`document.documentElement.getAttribute("data-fm-height")`);
    assert.equal(await tab.eval(`document.querySelectorAll(".is-rough").length`), 0);
  });

  test("setup runs one of them under a state: the move comes once the screen is drawn, with no error, its message a toast on the next screen", async () => {
    await open("#S-01");
    await tab.eval(`window.__errors = []; window.addEventListener("error", (e) => window.__errors.push(String(e.message))); true`);
    await tab.eval(`document.querySelector('.fm-state[data-state="out"]').click(), true`);
    await tab.until(`location.hash === "#S-02" && document.querySelector(".fm-head .fm-id").textContent === "S-02"`);
    assert.deepEqual(await tab.eval(`[document.querySelector(".fm-toast").textContent, document.querySelectorAll(".fm-page").length, window.__errors]`), ["Please log in", 1, []]);
  });

  test("its texts take notes with no part, and its question an answer; the mark goes once answered", async () => {
    await open("#S-01");
    await tab.eval("localStorage.clear(), true");
    await open("#S-01");
    await tab.eval(`(() => {
      const el = document.querySelector(".fm-own .fm-oc .fm-when.fm-edit");
      el.focus();
      el.textContent = "opened logged out";
      el.blur();
      return true;
    })()`);
    await tab.eval(`document.querySelector(".fm-own .fm-oc .fm-choice").click(), true`);
    const kept = await tab.eval(`Object.keys(localStorage).filter((k) => k.startsWith("fermata-notes:")).map((k) => JSON.parse(localStorage.getItem(k)).notes)`);
    assert.deepEqual(kept, [[
      { screen: "S-01", outcome: "logged-out", field: "when", from: "opened without logging in", to: "opened logged out" },
      { screen: "S-01", outcome: "logged-out", question: QUESTION.text, answer: QUESTION.choices[0] },
    ]]);
    assert.equal(await tab.eval(`document.querySelector(".fm-head .fm-id").classList.contains("is-open")`), false);
    await tab.eval("localStorage.clear(), true");
  });

  test("the shared rules: the first entry page, its one feature and its unit, its block and its rules", async () => {
    await open("#S-01");
    assert.deepEqual(await tab.eval(`[...document.querySelectorAll(".fm-entry")].map((el) => el.textContent)`), ["Shared", "Home"]);
    await tab.eval(`document.querySelector('.fm-entry[data-entry="0"]').click(), true`);
    await tab.until(`location.hash === "#S-05" && document.querySelector(".fm-head .fm-id").textContent === "S-05"`);
    const shown = await tab.eval(`({
      features: [...document.querySelectorAll(".fm-feature")].map((el) => el.textContent),
      device: document.querySelectorAll(".fm-device").length,
      block: [...document.querySelectorAll(".fm-own .fm-facts dt")].map((dt) => dt.textContent),
      rules: [...document.querySelectorAll(".fm-table .fm-row")].map((row) => row.querySelector(".fm-item strong").textContent),
    })`);
    assert.deepEqual(shown, { features: ["Shared rules"], device: 0, block: ["What it does", "Precondition"], rules: ["Dates", "A second press"] });
  });
});
