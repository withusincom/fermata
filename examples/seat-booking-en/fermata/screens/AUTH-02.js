fermata.screen("AUTH-02", {
  name: "Reset password",
  purpose: "Someone who forgot their password enters their email to ask for a reset link.",
  version: 1,
  updated: "2026-12-08",
  source: "src/screens/forgot.js",
  route: "#/forgot",
  html: `<h1 class="wf-title">Reset password</h1>
<div class="wf-rough">Hint, email field, Send button</div>
<div class="wf-rough">Result message</div>
<div class="wf-rough">Back to log in link</div>`,
});
