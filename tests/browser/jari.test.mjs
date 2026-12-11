// look.mjs --app on 자리잡기 (../fixtures/jari), a small hash-routed app whose my-reservations
// screen sends someone signed out to #/login, signed out and then signed in with its test account.
// Its login page's places depend on the system's fonts, so they are measured first in a browser
// of the same size as look.mjs's sign-in window. Three browsers: that one and two runs.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { httpServer, pngSize, project, staticFiles } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { RUN_MS, SKIP, lineOf, look } from "./support.mjs";

const appImage = (id) => join("fermata", ".look", "app", `${id}.png`);
const warnings = (line) => line.split("  ").slice(1);

describe("look.mjs --app on 자리잡기", { skip: SKIP, timeout: 3 * RUN_MS }, () => {
  let p;
  let app;
  let account;
  let places;
  let signedOut;
  let signedIn;

  before(async () => {
    p = project("jari");
    [account] = JSON.parse(readFileSync(p.path("data/users.json"), "utf8"));
    app = await httpServer(staticFiles(p.root));
    const browser = await launch();
    try {
      const tab = await browser.open(`${app.url}/#/login`, { width: 375, height: 640 });
      await tab.until(`document.querySelector("#login-form button")`);
      // The middle of each field and the button, as a place on the window's image (x, y of 1000).
      places = await tab.eval(`[
        'input[name="email"]', 'input[name="password"]', "#login-form button",
      ].map((selector) => {
        const r = document.querySelector(selector).getBoundingClientRect();
        const height = Math.max(innerHeight, document.documentElement.scrollHeight);
        return "@" + Math.round((r.left + r.width / 2) / innerWidth * 1000) + "," + Math.round((r.top + r.height / 2) / height * 1000);
      })`);
    } finally {
      await browser.close();
    }
    signedOut = await look(["fermata", "--app", app.url], { cwd: p.root });
    signedIn = await look(["fermata", "--app", app.url, "--sign-in", "/#/login", "--press",
      `${places[0]}=${account.email},${places[1]}=${account.password},${places[2]}`], { cwd: p.root });
  });
  after(async () => {
    await app?.close();
    p?.remove();
  });

  test("signed out: the screen behind the login goes to #/login and looks like the login screen", () => {
    assert.equal(signedOut.code, 0, signedOut.out + signedOut.err);
    assert.equal(signedOut.lines[0], `fermata look: fermata/ — all screens, against ${app.url} ("자리잡기"), 6 shots`);
    assert.deepEqual(warnings(lineOf(signedOut, "S-03 ")), ["WARN app went to /#/login", "WARN app looks the same as S-01"]);
    assert.deepEqual(warnings(lineOf(signedOut, "S-01 ")), ["WARN app looks the same as S-03"]);
    assert.deepEqual(warnings(lineOf(signedOut, "S-02 ")), []);
    assert.equal(signedOut.browsers, 1);
  });

  test("signed in with the test account: the app moves on to #/seats, and the screen behind the login is shot", () => {
    assert.equal(signedIn.code, 0, signedIn.out + signedIn.err);
    assert.deepEqual(signedIn.lines.slice(1, 6), [
      "sign-in /#/login",
      `${places[0]}=…  hit input (email) "name@example.com"`,
      `${places[1]}=…  hit input (password)`,
      `${places[2]}  hit button "로그인"`,
      `now at /#/seats  ${join("fermata", ".look", "app", "sign-in.png")}`,
    ]);
    for (const id of ["S-01", "S-02", "S-03"]) assert.deepEqual(warnings(lineOf(signedIn, `${id} `)), [], id);
    assert.equal(pngSize(p.path(appImage("S-03"))).width, 375);
    assert.equal(signedIn.browsers, 1);
  });

  test("the test account is never printed", () => {
    assert.ok(!signedIn.out.includes(account.email) && !signedIn.out.includes(account.password));
    assert.ok(!signedIn.err.includes(account.email) && !signedIn.err.includes(account.password));
  });
});
