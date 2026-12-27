// The browser only ever talks to one origin, so the session cookie can stay SameSite=Strict.
module.exports = {
  '/api': { target: process.env.API_URL ?? 'http://localhost:3000' },
};
