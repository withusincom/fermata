import { getSession } from '../session.js';
import { listAllReservations, clearReservations } from '../api.js';

export function render(container) {
  container.innerHTML = `
    <section class="screen">
      <h1>디버그</h1>
      <h2>세션</h2>
      <pre>${JSON.stringify(getSession(), null, 2)}</pre>
      <h2>예약 기록</h2>
      <pre>${JSON.stringify(listAllReservations(), null, 2)}</pre>
      <button type="button" class="danger clear">예약 기록 지우기</button>
    </section>
  `;

  container.querySelector('.clear').addEventListener('click', () => {
    clearReservations();
    render(container);
  });
}
