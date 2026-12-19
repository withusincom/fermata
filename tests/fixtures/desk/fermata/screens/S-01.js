fermata.screen("S-01", {
  name: "Sign in",
  purpose: "Staff sign in with their staff ID before the desk opens. A desk machine keeps no one signed in overnight.",
  device: "desktop",
  version: 2,
  updated: "2026-12-14",
  source: "app/signin.js",
  route: "#/signin",
  url: "/#/signin",
  html: `<div class="wf-bar"><h1 class="wf-title">Library desk</h1></div>
<form style="display:flex; flex-direction:column; gap:16px; width:360px; margin:48px auto">
  <label class="wf-text">Staff ID<input class="wf-input" data-n="1" placeholder="6 digits"></label>
  <label class="wf-text">Password<input class="wf-input" type="password" data-n="2"></label>
  <p class="wf-meta" data-n="5" hidden></p>
  <button type="button" class="wf-button is-primary" data-n="3">Sign in</button>
  <button type="button" class="wf-link" data-n="4">Forgot password</button>
</form>`,
  items: {
    1: {
      name: "Staff ID", kind: "input",
      desc: "Type the ID printed on the staff badge",
      rules: "Six digits, no spaces.",
      from: "app/signin.js:4",
    },
    2: {
      name: "Password", kind: "input",
      desc: "Type the staff password",
      rules: ["At least 8 characters.", "Shown as dots while typed."],
      from: "app/signin.js:5",
    },
    3: {
      name: "Sign in", kind: "button",
      desc: "Signs in and opens today's desk",
      outcomes: [
        { id: "in", type: "success", when: "pressed with a known ID and password", go: "S-02", from: "app/signin.js:15" },
        { id: "wrong", type: "failure", when: "the ID or the password is wrong", text: "The password field empties. The staff ID stays.", message: "Wrong staff ID or password.", show: 5, from: "app/signin.js:18" },
      ],
    },
    4: {
      name: "Forgot password", kind: "link",
      desc: "Asks for a new password",
      want: "Send a reset link to the staff email. Today it does nothing.",
    },
    5: { name: "Error line", kind: "message" },
  },
  setup(screen) {
    screen.on(3, "click", () => screen.outcome(screen.el(1).value === "000000" ? "wrong" : "in"));
  },
});
