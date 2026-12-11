// The text shown on screen. Screen files take it out by key.
export const messages = {
  login: {
    invalidEmail: 'Please enter a valid email.',
    shortPassword: 'The password must be at least 8 characters.',
    wrongAccount: 'The email or password is incorrect.',
    failed: 'Please try again in a moment.',
    welcome: (name) => `Welcome, ${name}`,
  },
  reserve: {
    dailyLimit: 'No more bookings today. You can book up to 3 times a day.',
  },
  forgot: {
    sent: 'We sent you an email. Please check your inbox.',
  },
  me: {
    empty: 'No bookings yet.',
  },
};
