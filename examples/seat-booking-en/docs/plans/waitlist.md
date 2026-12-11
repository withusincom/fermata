# Waitlist for a free seat

2026-10-20

## Why

In the evening, free seats fill up fast. When none is free, many people just leave.

## What

- When the seat list is viewed as 'Free' and no seat is free, show a "Tell me when a seat is free" button.
- Pressing it opens a sheet to pick a zone (Quiet room, Window, Standing, Any).
- After signing up, show the toast "We'll tell you when a seat is free."
- Put a 'Waitlist' list at the bottom of My bookings, with a way to cancel each row.
- When a seat frees up, tell one person, in the order they signed up. If they don't book within 10 minutes, it passes to the next person.

## To do

- [ ] Keep the sign-ups in localStorage (`jarijapgi.waitlist`)
- [ ] A button in the seat list's empty state
- [ ] The zone sheet
- [ ] The waitlist in My bookings
- [ ] Sending the alert (once there is a server)
