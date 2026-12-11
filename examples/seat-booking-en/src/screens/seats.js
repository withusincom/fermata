import { fetchSeats } from '../api.js';

export const STATUS_LABEL = {
  free: 'Free',
  taken: 'In use',
  closed: 'Closed',
};

export async function render(container) {
  container.innerHTML = '<p class="muted">Loading seats…</p>';

  let seats = [];
  try {
    seats = await fetchSeats();
  } catch (e) {}

  let view = 'all';
  const freeCount = seats.filter((s) => s.status === 'free').length;

  container.innerHTML = `
    <section class="screen">
      <div class="screen-head">
        <h1>Seats</h1>
        <a href="#/me">My bookings</a>
      </div>
      <p class="summary">${freeCount} free seats left</p>
      <div class="segmented" role="group" aria-label="View">
        <button type="button" data-view="all" aria-pressed="true">All</button>
        <button type="button" data-view="free" aria-pressed="false">Free</button>
      </div>
      <ul class="seat-list"></ul>
      <p class="empty" hidden>No free seats right now.</p>
    </section>
  `;

  const list = container.querySelector('.seat-list');
  const empty = container.querySelector('.empty');

  function draw() {
    const shown = view === 'free' ? seats.filter((s) => s.status === 'free') : seats;
    list.innerHTML = shown.map((s) => `
      <li>
        <a href="#/seats/${s.id}" class="seat seat-${s.status}">
          <strong>${s.name}</strong>
          <span>${s.zone}</span>
          <span class="status">${STATUS_LABEL[s.status]}</span>
        </a>
      </li>
    `).join('');
    empty.hidden = !(view === 'free' && shown.length === 0);
  }

  container.querySelectorAll('[data-view]').forEach((button) => {
    button.addEventListener('click', () => {
      view = button.dataset.view;
      container.querySelectorAll('[data-view]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === button));
      });
      draw();
    });
  });

  draw();
}
