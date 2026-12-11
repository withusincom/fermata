const KEY = 'jarijapgi.session';

export function getSession() {
  const raw = localStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setSession(user) {
  localStorage.setItem(KEY, JSON.stringify({ email: user.email, name: user.name }));
}

export function clearSession() {
  localStorage.removeItem(KEY);
}
