import { startRouter } from './router.js';
import { render as login } from './screens/login.js';
import { render as forgot } from './screens/forgot.js';
import { render as seats } from './screens/seats.js';
import { render as seatDetail } from './screens/seat-detail.js';
import { render as myReservations } from './screens/my-reservations.js';
import { render as admin } from './screens/admin.js';

const routes = [
  { path: '/login', render: login },
  { path: '/forgot', render: forgot },
  { path: '/seats', render: seats },
  { path: '/seats/:id', render: seatDetail },
  { path: '/me', render: myReservations, auth: true },
  // For checking state during development
  { path: '/admin', render: admin },
];

startRouter(routes, document.getElementById('app'));
