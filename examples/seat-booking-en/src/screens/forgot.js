import { messages } from '../messages.js';

export function render(container) {
  container.innerHTML = `
    <section class="screen">
      <h1>Reset password</h1>
      <p class="muted">We'll send a link to reset your password to the email you signed up with.</p>
      <form id="forgot-form" novalidate>
        <label>Email
          <input name="email" type="email" autocomplete="email">
        </label>
        <button type="submit" class="primary">Send</button>
      </form>
      <p class="notice" role="status" hidden></p>
      <a class="sub-link" href="#/login">Back to log in</a>
    </section>
  `;

  const form = container.querySelector('#forgot-form');
  const notice = container.querySelector('.notice');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    // Always the same text, so it doesn't reveal whether the email has an account.
    notice.textContent = messages.forgot.sent;
    notice.hidden = false;
  });
}
