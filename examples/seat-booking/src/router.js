import { getSession } from './session.js';

const DEFAULT_PATH = '/login';

function match(pattern, path) {
  const a = pattern.split('/');
  const b = path.split('/');
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

export function startRouter(routes, container) {
  function resolve() {
    const path = location.hash.slice(1) || DEFAULT_PATH;
    for (const route of routes) {
      const params = match(route.path, path);
      if (!params) continue;
      if (route.auth && !getSession()) {
        location.hash = '#/login';
        return;
      }
      container.innerHTML = '';
      window.scrollTo(0, 0);
      route.render(container, params);
      return;
    }
    location.hash = '#' + DEFAULT_PATH;
  }

  window.addEventListener('hashchange', resolve);
  resolve();
}
