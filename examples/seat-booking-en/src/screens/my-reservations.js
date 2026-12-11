import { listReservations } from '../api.js';
import { getSession, clearSession } from '../session.js';
import { messages } from '../messages.js';
import { hhmm, monthDay } from '../format.js';

export function render(container) {
  const user = getSession();
  const items = listReservations(user.email).sort((a, b) => b.start.localeCompare(a.start));

  const body = items.length === 0
    ? `<p class="empty">${messages.me.empty}</p>`
    : `<ul class="reservation-list">${items.map((r) => `
        <li>
          <strong>${r.seatName}</strong>
          <span>${monthDay(new Date(r.start))}, ${hhmm(new Date(r.start))}–${hhmm(new Date(r.end))}</span>
        </li>`).join('')}
      </ul>`;

  container.innerHTML = `
    <section class="screen">
      <div class="screen-head">
        <h1>My bookings</h1>
        <a href="#/seats">See seats</a>
      </div>
      ${body}
      <button type="button" class="logout">Log out</button>
    </section>
  `;

  container.querySelector('.logout').addEventListener('click', () => {
    clearSession();
    location.hash = '#/login';
  });
}
