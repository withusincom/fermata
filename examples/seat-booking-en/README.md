> This folder is a fermata example. The spec is [fermata/index.html](fermata/index.html). It is a translation of the Korean example in [../seat-booking](../seat-booking), which the fermata skill wrote in four requests. Since then, the test account's address was changed, the screens of the detailed feature (S-03 to S-06) were brought to the current format by hand (each part's description, preconditions, and the cases it can't have, with a few cases added or sorted again), and the shared rules (S-07) and what My bookings does when opened without logging in were written from the code; the runtime files are kept at the current release.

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
