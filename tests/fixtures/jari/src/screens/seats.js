import { fetchSeats } from '../api.js';

export const STATUS_LABEL = {
  free: '빈자리',
  taken: '사용 중',
  closed: '점검 중',
};

export async function render(container) {
  container.innerHTML = '<p class="muted">좌석을 불러오는 중…</p>';

  let seats = [];
  try {
    seats = await fetchSeats();
  } catch (e) {}

  let view = 'all';
  const freeCount = seats.filter((s) => s.status === 'free').length;

  container.innerHTML = `
    <section class="screen">
      <div class="screen-head">
        <h1>좌석</h1>
        <a href="#/me">내 예약</a>
      </div>
      <p class="summary">빈자리 ${freeCount}석 남았어요</p>
      <div class="segmented" role="group" aria-label="보기">
        <button type="button" data-view="all" aria-pressed="true">전체</button>
        <button type="button" data-view="free" aria-pressed="false">빈자리</button>
      </div>
      <ul class="seat-list"></ul>
      <p class="empty" hidden>지금은 빈자리가 없어요.</p>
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
