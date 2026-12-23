// The examples' screens do what their specs say, read from the page's DOM in a browser: the seat
// booking login opened in its Locked state counts the lock for each email on its own, as after 5
// wrong passwords. Each example opens on its first screen when its address names none. The pages
// open as files, as the README's links open them. One browser.

import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { after, before, describe, test } from "node:test";
import { REPO } from "../helpers.mjs";
import { launch } from "./cdp.mjs";
import { SKIP } from "./support.mjs";

const part = (n) => `document.querySelector('.fm-screen [data-n="${n}"]')`;

describe("the examples' screens in a browser", { skip: SKIP, timeout: 120000 }, () => {
  let browser;
  let tab;
  // A fresh load of a page at a screen; resolves once its badges are placed.
  const open = async (url) => {
    await tab.goto(url);
    await tab.until(`(() => {
      const badges = [...document.querySelectorAll(".fm-badge")];
      return document.querySelector(".fm-spec") && (!document.querySelector(".fm-device") || (badges.length > 0 && badges.every((b) => b.hidden || b.style.left)));
    })()`);
  };
  // Types text over what a field holds, as typing does: one input event.
  const retype = async (n, text) => {
    await tab.eval(`${part(n)}.focus(), ${part(n)}.select(), true`);
    await tab.send("Input.insertText", { text });
  };

  before(async () => {
    browser = await launch();
    tab = await browser.open("about:blank", { width: 1280, height: 900 });
  });
  after(async () => {
    await browser?.close();
  });

  for (const [example, id] of [
    ["book-club", "CLUB-01"], ["book-club-en", "CLUB-01"],
    ["seat-booking/fermata", "AUTH-01"], ["seat-booking-en/fermata", "AUTH-01"],
  ]) {
    test(`${example} opens on ${id} when its address names no screen`, async () => {
      await open(pathToFileURL(join(REPO, "examples", example, "index.html")).href);
      assert.equal(await tab.eval(`document.querySelector(".fm-id").textContent`), id);
    });
  }

  test("seat-booking-en AUTH-01, Locked: another email can log in, and the locked one stays locked", async () => {
    await open(`${pathToFileURL(join(REPO, "examples", "seat-booking-en", "fermata", "index.html")).href}#AUTH-01/locked`);
    // The email, whether Log in can be pressed, and the status message if it shows.
    const login = () => tab.eval(`(() => {
      const message = ${part(3)};
      return { email: ${part(1)}.value, disabled: ${part(4)}.disabled, message: message.hidden || !message.getClientRects().length ? null : message.textContent };
    })()`);
    const LOCKED = "You entered a wrong password 5 times. Please log in again in 10 minutes.";
    assert.deepEqual(await login(), { email: "test@example.com", disabled: true, message: LOCKED });

    await retype(1, "other@example.com");
    assert.deepEqual(await login(), { email: "other@example.com", disabled: false, message: null });

    await retype(1, "test@example.com");
    assert.deepEqual(await login(), { email: "test@example.com", disabled: true, message: LOCKED });
  });
});
