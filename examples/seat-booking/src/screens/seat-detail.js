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
        <p>없는 좌석이에요.</p>
        <button type="button" class="back">뒤로</button>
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
        <dt>구역</dt><dd>${seat.zone}</dd>
        <dt>콘센트</dt><dd>${seat.outlet ? '있음' : '없음'}</dd>
        <dt>상태</dt><dd>${STATUS_LABEL[seat.status]}</dd>
      </dl>
      ${canReserve ? '' : '<p class="muted">지금은 예약할 수 없는 자리예요.</p>'}
      <div class="actions">
        <button type="button" class="back">뒤로</button>
        <button type="button" class="primary reserve" ${canReserve ? '' : 'disabled'}>예약하기</button>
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
