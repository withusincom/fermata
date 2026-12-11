import { getSession } from '../session.js';
import { listAllReservations, clearReservations } from '../api.js';

export function render(container) {
  container.innerHTML = `
    <section class="screen">
      <h1>Debug</h1>
      <h2>Session</h2>
      <pre>${JSON.stringify(getSession(), null, 2)}</pre>
      <h2>Bookings</h2>
      <pre>${JSON.stringify(listAllReservations(), null, 2)}</pre>
      <button type="button" class="danger clear">Clear bookings</button>
    </section>
  `;

  container.querySelector('.clear').addEventListener('click', () => {
    clearReservations();
    render(container);
  });
}
