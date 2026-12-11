// look.mjs --app --sign-in, against the test app (../fixtures/cases-app.mjs): the sign-in page's
// image and what to do next, presses at places on it and what each hit, nothing typed ever
// printed, the screens shot signed in in the same tab, a wrong password said so, and every run
// starting signed out. Three runs of look.mjs, in this order:
//   1. --sign-in with no presses
//   2. the right account: the app keeps the user in sessionStorage, which only that tab sees, and
//      in localStorage, which the browser's profile would keep for a later run
//   3. a dialog, a wrong password and a place with nothing to type into; S-03, behind the
//      localStorage login, goes to /login again: run 3 didn't start with run 2's profile

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { httpServer, pngSize, project } from "../helpers.mjs";
import { cases } from "../fixtures/cases-app.mjs";
import { RUN_MS, SKIP, appSpec, lineOf, look } from "./support.mjs";

// Places on the sign-in page's 375 x 640 image (see cases-app.mjs).
const EMAIL = "@500,203";
const PASSWORD = "@500,359";
const BUTTON = "@500,516";
const NOTHING = "@500,859";
const SIGN_IN_PNG = join("fermata", ".look", "app", "sign-in.png");
const appImage = (id) => join("fermata", ".look", "app", `${id}.png`);
const warnings = (line) => line.split("  ").slice(1);
const presses = (run) => run.lines.filter((line) => line.startsWith("@"));

describe("look.mjs --app --sign-in", { skip: SKIP, timeout: 3 * RUN_MS }, () => {
  let p;
  let app;
  let bare;
  let right;
  let wrong;
  const images = {};
  const sign = (presses, screens) => look(["fermata", "--app", app.url, "--sign-in", "/login",
    ...(presses ? ["--press", presses] : []), "--screens", screens], { cwd: p.root });

  before(async () => {
    p = project(null, appSpec([["S-01", "Sign in", "/login"], ["S-02", "Me", "/me"], ["S-03", "Me, kept", "/me-local"], ["S-04", "Long list", "/tall"]]));
    p.write("fermata/.look/app/S-04.png", "S-04's app image from an earlier run");
    app = await httpServer(cases);
    bare = await sign(null, "S-02");
    images.bare = readFileSync(p.path(SIGN_IN_PNG));
    right = await sign(`${EMAIL}=test@example.com,${PASSWORD}=test1234,${BUTTON}`, "S-01,S-02,S-03");
    images.right = readFileSync(p.path(SIGN_IN_PNG));
    wrong = await sign(`${BUTTON},${EMAIL}=test@example.com,${PASSWORD}=wrong-password,${BUTTON},${NOTHING}=secret-word`, "S-02,S-03");
  });
  after(async () => {
    await app?.close();
    p?.remove();
  });

  test("with no presses: the sign-in page's image, at the device's size, and what to do next", () => {
    assert.equal(bare.code, 0, bare.out + bare.err);
    assert.deepEqual(bare.lines.slice(1, 3), [
      "sign-in /login",
      `now at /login  ${SIGN_IN_PNG}  view it, then run again adding --press, a place on it for each field and the button`,
    ]);
    assert.deepEqual(pngSize(p.path(SIGN_IN_PNG)), { width: 375, height: 640 });
    assert.deepEqual(warnings(lineOf(bare, "S-02 ")), ["WARN app went to /login"]);
    assert.equal(bare.browsers, 1);
  });

  test("each press says what it hit, and where the app is after them", () => {
    assert.equal(right.code, 0, right.out + right.err);
    assert.deepEqual(right.lines.slice(1, 6), [
      "sign-in /login",
      `${EMAIL}=…  hit input (email) "Email"`,
      `${PASSWORD}=…  hit input (password) "Password"`,
      `${BUTTON}  hit button "Sign in"`,
      `now at /me  ${SIGN_IN_PNG}`,
    ]);
    assert.ok(!images.right.equals(images.bare), "sign-in.png is where the presses led");
    assert.equal(right.browsers, 1);
  });

  test("what is typed is never printed", () => {
    for (const run of [right, wrong]) {
      for (const secret of ["test@example.com", "test1234", "wrong-password", "secret-word"]) {
        assert.ok(!run.out.includes(secret) && !run.err.includes(secret), secret);
      }
    }
  });

  test("signed in, the screens are shot in the same tab: one behind a sessionStorage login shows", () => {
    for (const id of ["S-01", "S-02", "S-03"]) {
      assert.ok(lineOf(right, `${id} `).includes(`app ${appImage(id)}`), id);
      assert.deepEqual(warnings(lineOf(right, `${id} `)), [], id);
    }
  });

  test("a run for some screens leaves the other screens' app images", () => {
    assert.equal(p.read(appImage("S-04")), "S-04's app image from an earlier run");
  });

  test("a wrong password: still at the sign-in address, and the screens behind it go to it", () => {
    assert.equal(wrong.code, 0, wrong.out + wrong.err);
    assert.equal(lineOf(wrong, "now at "), `now at /login  ${SIGN_IN_PNG}  WARN still at the sign-in address`);
    assert.ok(warnings(lineOf(wrong, "S-02 ")).includes("WARN app went to /login"));
  });

  test("a dialog a press opens is named on its line; a place with nothing to type into stops the presses", () => {
    assert.deepEqual(presses(wrong), [
      `${BUTTON}  hit button "Sign in"  alert "Type your email"`,
      `${EMAIL}=…  hit input (email) "Email"`,
      `${PASSWORD}=…  hit input (password) "Password"`,
      `${BUTTON}  hit button "Sign in"`,
      `${NOTHING}=…  hit html  nothing to type into there: stopped here`,
    ]);
  });

  test("every run starts signed out: the login the run before kept in the browser is gone", () => {
    assert.ok(warnings(lineOf(wrong, "S-03 ")).includes("WARN app went to /login"), lineOf(wrong, "S-03 "));
    assert.equal(wrong.browsers, 1);
  });
});
