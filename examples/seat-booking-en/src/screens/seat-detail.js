import { fetchSeats } from '../api.js';
import { getSession } from '../session.js';
import { STATUS_LABEL } from './seats.js';
import { openReserveDialog } from './reserve-dialog.js';

export async function render(container, params) {
  let seats = [];
  try {
    seats = await fetchSeats();
  } catch (e) {}
  const seat = seats.find((s) => String(s.id) === params.id);

  if (!seat) {
    container.innerHTML = `
      <section class="screen">
        <p>This seat doesn't exist.</p>
        <button type="button" class="back">Back</button>
      </section>
    `;
    container.querySelector('.back').addEventListener('click', () => history.back());
    return;
  }

  const canReserve = seat.status === 'free';
  container.innerHTML = `
    <section class="screen">
      <h1>${seat.name}</h1>
      <dl class="seat-info">
        <dt>Zone</dt><dd>${seat.zone}</dd>
        <dt>Outlet</dt><dd>${seat.outlet ? 'Yes' : 'No'}</dd>
        <dt>Status</dt><dd>${STATUS_LABEL[seat.status]}</dd>
      </dl>
      ${canReserve ? '' : '<p class="muted">This seat is not available to book right now.</p>'}
      <div class="actions">
        <button type="button" class="back">Back</button>
        <button type="button" class="primary reserve" ${canReserve ? '' : 'disabled'}>Book</button>
      </div>
    </section>
  `;

  container.querySelector('.back').addEventListener('click', () => history.back());
  container.querySelector('.reserve').addEventListener('click', () => {
    if (!getSession()) {
      location.hash = '#/login';
      return;
    }
    openReserveDialog(container, seat);
  });
}
