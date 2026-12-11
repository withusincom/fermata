const pad = (n) => String(n).padStart(2, '0');

export function hhmm(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function monthDay(date) {
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}
