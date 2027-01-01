const { app } = require('../backend/server');

module.exports = (req, res) => {
  const url = new URL(req.url, 'https://localhost');
  const route = url.searchParams.get('route') || url.pathname.replace(/^\/api\//, '');
  req.url = route === 'health' || url.pathname === '/health' ? '/health' : '/api/' + route;
  return app(req, res);
};
