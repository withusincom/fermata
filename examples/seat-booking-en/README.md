> This folder is a fermata example. The spec is [fermata/index.html](fermata/index.html). It is a translation of the Korean example in [../seat-booking](../seat-booking), which the fermata skill wrote in four requests. What was changed by hand since then is listed under [Measured](../../README.md#measured) in the root README; the runtime files are kept at the current release.

# Grab a Seat

A seat booking web app for a study cafe. See the free seats, pick one, and book it for 1, 2 or 4 hours.

## Run

There is no build. In this folder:

    python3 -m http.server 8000

Open http://localhost:8000 in a browser.

## Test account

- Email: test@example.com
- Password: test1234!

## Structure

- `index.html`: the app shell
- `src/main.js`: the route table
- `src/router.js`: the hash router
- `src/screens/`: one file per screen
- `src/messages.js`: the text
- `src/session.js`: login state (localStorage)
- `src/api.js`: a fake backend for the demo (data/*.json, localStorage)
- `data/`: seats, users
