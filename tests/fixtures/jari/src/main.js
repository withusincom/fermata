import { startRouter } from './router.js';
import { render as login } from './screens/login.js';
import { render as seats } from './screens/seats.js';
import { render as myReservations } from './screens/my-reservations.js';

const routes = [
  { path: '/login', render: login },
  { path: '/seats', render: seats },
  { path: '/me', render: myReservations, auth: true },
];

startRouter(routes, document.getElementById('app'));
