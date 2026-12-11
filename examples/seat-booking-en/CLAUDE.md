# Grab a Seat: working notes

## Principles

- No build tools or outside dependencies. Only ES modules that run in the browser as they are.
- One screen per file in `src/screens/`, each exporting `render(container, params)`. Add its path to the route table in `src/main.js`.
- Text that users see goes in `src/messages.js`.
- Bookings and the login state live in localStorage. Keys start with `jarijapgi.`.

## Policies

- One person can book up to 3 times a day.
- The duration is 1, 2 or 4 hours. 2 hours by default.
- After 5 wrong passwords, login is blocked for 10 minutes.
- Reset password shows the same text whether or not the email has an account.

## Checking

- In this folder, `python3 -m http.server 8000`, then http://localhost:8000
- For the test account, see the README.

Before writing or changing code or design that changes what people see or do, use the fermata skill to show a draft first and wait for my OK.
