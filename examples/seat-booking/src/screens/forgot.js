import { messages } from '../messages.js';

export function render(container) {
  container.innerHTML = `
    <section class="screen">
      <h1>비밀번호 찾기</h1>
      <p class="muted">가입한 이메일로 비밀번호 재설정 링크를 보내 드려요.</p>
      <form id="forgot-form" novalidate>
        <label>이메일
          <input name="email" type="email" autocomplete="email">
        </label>
        <button type="submit" class="primary">보내기</button>
      </form>
      <p class="notice" role="status" hidden></p>
      <a class="sub-link" href="#/login">로그인으로 돌아가기</a>
    </section>
  `;

  const form = container.querySelector('#forgot-form');
  const notice = container.querySelector('.notice');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    // 가입 여부를 드러내지 않으려고 늘 같은 문구를 보인다.
    notice.textContent = messages.forgot.sent;
    notice.hidden = false;
  });
}
