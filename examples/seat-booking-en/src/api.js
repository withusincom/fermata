// A fake backend for the demo: reads data/*.json and keeps bookings in localStorage.
const RESERVATIONS_KEY = 'jarijapgi.reservations';

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readReservations() {
  return JSON.parse(localStorage.getItem(RESERVATIONS_KEY) || '[]');
}

export async function fetchSeats() {
  const res = await fetch('data/seats.json');
  return res.json();
}

export async function login(email, password) {
  await wait(600);
  const res = await fetch('data/users.json');
  if (!res.ok) throw new Error('users ' + res.status);
  const users = await res.json();
  return users.find((u) => u.email === email && u.password === password) || null;
}

export function listReservations(email) {
  return readReservations().filter((r) => r.email === email);
}

export function listAllReservations() {
  return readReservations();
}

export function addReservation(reservation) {
  const all = readReservations();
  all.push(reservation);
  localStorage.setItem(RESERVATIONS_KEY, JSON.stringify(all));
}

export function clearReservations() {
  localStorage.removeItem(RESERVATIONS_KEY);
}
