# Grab a Seat: screen spec context

## App
- A seat booking web app for a study cafe. See the free seats, pick one, and book it for 1, 2 or 4 hours. (README)
- Run: in this folder, `python3 -m http.server 8000`, then http://localhost:8000 (README)
- This spec records the app as it is now. It writes down only what is in the code.

## Users and devices
- People who use the study cafe (the ones who book). A web app, at a phone's width.
- Language: English. The text is collected in `src/messages.js`.

## Terms
- seat, free seat, booking, duration

## Policies (CLAUDE.md)
- One person can book up to 3 times a day. (Same as the code: reserve-dialog.js:9)
- The duration is 1, 2 or 4 hours, 2 hours by default. (Same as the code: reserve-dialog.js:7-8)
- After 5 wrong passwords, login is blocked for 10 minutes.
- Reset password shows the same text whether or not the email has an account.

## Decisions
- `/admin` (for checking state during development) is left out of the spec.
- `docs/plans/waitlist.md` (Waitlist for a free seat, 2026-10-20) isn't in the code yet, so it is left out for now. It will be drawn later as a draft.

- Login lock (CLAUDE.md): counted per email. Only a wrong account (a wrong password) counts; a format error doesn't. While locked, the login button is disabled and a message shows the minutes left. A success, or the end of the lock, sets the count back to 0. The draft is in AUTH-01; it isn't in the app yet.

- Booking a seat (confirmed 2026-12-09, all recorded as the app does it today): booking the same seat again for an overlapping time isn't blocked, and after a booking the seat's status stays 'Free'. Pressing Book without logging in goes to the login screen with no message, and after logging in it goes to the seat list. My bookings has no way to cancel.

## Open questions
- The booking message ('Your seat is booked until {time}') isn't in messages.js; it is written out in reserve-dialog.js:60 (CLAUDE.md says to collect text in messages.js). It is a matter of tidying the code, so the spec leaves it as it is.
- There is no message when the seat list can't load (SEAT-01). It will be decided in the detail of 'See seats'.
