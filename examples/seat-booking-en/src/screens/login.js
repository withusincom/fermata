import { login } from '../api.js';
import { setSession } from '../session.js';
import { messages } from '../messages.js';
import { showToast } from '../toast.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

export function render(container) {
  container.innerHTML = `
    <section class="screen">
      <h1>Log in</h1>
      <form id="login-form" novalidate>
        <label>Email
          <input name="email" type="email" autocomplete="username" placeholder="name@example.com">
        </label>
        <label>Password
          <input name="password" type="password" autocomplete="current-password">
        </label>
        <p class="error" role="alert" hidden></p>
        <button type="submit" class="primary">Log in</button>
      </form>
      <a class="sub-link" href="#/forgot">Reset password</a>
    </section>
  `;

  const form = container.querySelector('#login-form');
  const error = container.querySelector('.error');
  const button = form.querySelector('button');

  function showError(text) {
    error.textContent = text;
    error.hidden = false;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    error.hidden = true;
    const email = form.email.value.trim();
    const password = form.password.value;

    if (!EMAIL_PATTERN.test(email)) return showError(messages.login.invalidEmail);
    if (password.length < MIN_PASSWORD) return showError(messages.login.shortPassword);

    button.disabled = true;
    button.textContent = 'Logging in…';
    try {
      const user = await login(email, password);
      if (!user) return showError(messages.login.wrongAccount);
      setSession(user);
      showToast(messages.login.welcome(user.name));
      location.hash = '#/seats';
    } catch (e) {
      showError(messages.login.failed);
    } finally {
      button.disabled = false;
      button.textContent = 'Log in';
    }
  });
}
