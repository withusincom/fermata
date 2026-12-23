fermata.screen("AUTH-01", {
  name: "Log in",
  purpose: "Someone who wants to book logs in with an email and password. Five wrong passwords lock that email for 10 minutes.",
  version: 3,
  updated: "2026-12-12",
  source: "src/screens/login.js",
  route: "#/login",
  states: { ok: "Normal", locked: "Locked (10 min after 5 misses)" },
  want: "Block login for 10 minutes after 5 wrong passwords. Today it never locks, however many are wrong.",
  html: `<h1 class="wf-title">Log in</h1>
<input data-n="1" class="wf-input" type="email" placeholder="name@example.com">
<input data-n="2" class="wf-input" type="password" placeholder="Password">
<p data-n="3" class="wf-empty" hidden></p>
<button type="button" data-n="4" class="wf-button is-primary">Log in</button>
<div class="wf-rough">Reset password link</div>`,
  items: {
    1: {
      name: "Email", kind: "input", default: "Empty, with the hint 'name@example.com'",
      rules: "Must be an email address",
      from: "src/screens/login.js:6",
      want: "New: wrong passwords and the lock are counted for each email on its own",
    },
    2: {
      name: "Password", kind: "input", default: "Empty",
      rules: "Must be at least 8 characters",
      from: "src/screens/login.js:7",
    },
    3: { name: "Status message", kind: "message" },
    4: {
      name: "Log in button", kind: "button",
      rules: "Can't be pressed while locked",
      want: "New: it can't be pressed during a lock. Today there is no lock",
      outcomes: [
        { id: "bad-email", type: "failure", when: "If the email isn't an email address", message: "Please enter a valid email.", show: 3, from: ["src/screens/login.js:42", "src/messages.js:4"], how: "Type 'abc' as the email, then Log in" },
        { id: "short", type: "failure", when: "If the password is shorter than 8 characters", message: "The password must be at least 8 characters.", show: 3, from: ["src/screens/login.js:43", "src/messages.js:5"], how: "Email 'test@example.com', password '123', then Log in" },
        {
          id: "wrong", type: "failure", when: "If the email or password doesn't match", message: "The email or password is incorrect.", show: 3,
          from: ["src/screens/login.js:49", "src/messages.js:6"],
          how: "Email 'test@example.com', password 'wrong1234' (8 characters or more), then Log in",
          want: "New: only this adds 1 to the email's wrong count. Email and 8-character format errors don't count. Today none count",
        },
        {
          id: "locked", type: "failure", when: "On the 5th wrong password for one email, or when a locked email tries again", message: "You entered a wrong password 5 times. Please log in again in {minutes} minutes.", show: 3,
          how: "Do 'doesn't match' above 5 times with one email, or pick the 'Locked' state",
          want: "New: a 10-minute lock showing the minutes left; even the right password fails. Counts in localStorage (jarijapgi. keys)",
        },
        {
          id: "ok", type: "success", when: "If the email and password match (and it isn't locked)", message: "Welcome, {name}", from: ["src/screens/login.js:51", "src/screens/login.js:52", "src/messages.js:8"], go: "SEAT-01",
          how: "Email 'test@example.com', password 'test1234!', then Log in",
          want: "New: a success sets the email's wrong count back to 0. When a 10-minute lock ends, counting starts again from 0",
        },
      ],
    },
  },
  setup(screen) {
    const OK_EMAIL = "test@example.com";
    const OK_PASSWORD = "test1234!";
    const wrongCount = {}; // wrong passwords per email (for the draft)
    const lockedEmail = {};

    function lock() {
      screen.el(4).disabled = true;
      screen.outcome("locked", { minutes: 10 });
    }

    // The Locked state opens as after 5 wrong passwords for this email, so another email can still log in.
    if (screen.state === "locked") {
      screen.el(1).value = OK_EMAIL;
      lockedEmail[OK_EMAIL] = true;
      lock();
    }

    screen.on(4, "click", () => {
      const email = screen.el(1).value.trim();
      const password = screen.el(2).value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return screen.outcome("bad-email");
      if (password.length < 8) return screen.outcome("short");
      if (lockedEmail[email]) return lock();
      if (email === OK_EMAIL && password === OK_PASSWORD) {
        wrongCount[email] = 0;
        return screen.outcome("ok", { name: "Test" });
      }
      wrongCount[email] = (wrongCount[email] || 0) + 1;
      if (wrongCount[email] >= 5) {
        lockedEmail[email] = true;
        return lock();
      }
      screen.outcome("wrong");
    });
    // A changed email may be another one, so set the lock message and the button again.
    screen.on(1, "input", () => {
      const locked = !!lockedEmail[screen.el(1).value.trim()];
      screen.el(4).disabled = locked;
      if (locked) screen.outcome("locked", { minutes: 10 });
      else screen.el(3).hidden = true;
    });
  },
});
