import { addReservation, listReservations } from '../api.js';
import { getSession } from '../session.js';
import { messages } from '../messages.js';
import { showToast } from '../toast.js';
import { hhmm } from '../format.js';

const HOURS = [1, 2, 4];
const DEFAULT_HOURS = 2;
const DAILY_LIMIT = 3;

function countToday(email) {
  const today = new Date().toDateString();
  return listReservations(email).filter((r) => new Date(r.start).toDateString() === today).length;
}

export function openReserveDialog(container, seat) {
  const dialog = document.createElement('dialog');
  dialog.className = 'reserve-dialog';
  dialog.innerHTML = `
    <form method="dialog">
      <h2>예약 확인</h2>
      <p>${seat.name} · ${seat.zone}</p>
      <fieldset>
        <legend>이용 시간</legend>
        ${HOURS.map((h) => `
          <label><input type="radio" name="hours" value="${h}" ${h === DEFAULT_HOURS ? 'checked' : ''}> ${h}시간</label>
        `).join('')}
      </fieldset>
      <p class="error" role="alert" hidden></p>
      <div class="actions">
        <button type="button" class="cancel">취소</button>
        <button type="button" class="primary confirm">확정</button>
      </div>
    </form>
  `;
  container.appendChild(dialog);
  dialog.showModal();

  const error = dialog.querySelector('.error');
  dialog.addEventListener('close', () => dialog.remove());
  dialog.querySelector('.cancel').addEventListener('click', () => dialog.close());
  dialog.querySelector('.confirm').addEventListener('click', () => {
    const user = getSession();
    if (countToday(user.email) >= DAILY_LIMIT) {
      error.textContent = messages.reserve.dailyLimit;
      error.hidden = false;
      return;
    }
    const hours = Number(dialog.querySelector('input[name="hours"]:checked').value);
    const start = new Date();
    const end = new Date(start.getTime() + hours * 60 * 60 * 1000);
    addReservation({
      email: user.email,
      seatId: seat.id,
      seatName: seat.name,
      start: start.toISOString(),
      end: end.toISOString(),
    });
    dialog.close();
    showToast(`${hhmm(end)}까지 이용할 수 있어요`);
    location.hash = '#/me';
  });
}
