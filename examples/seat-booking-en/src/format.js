const pad = (n) => String(n).padStart(2, '0');

export function hhmm(date) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function monthDay(date) {
  return `${date.toLocaleString('en', { month: 'short' })} ${date.getDate()}`;
}
