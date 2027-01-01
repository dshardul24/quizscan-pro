const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');

test('API applies production origin, privacy and authentication controls', async t => {
  process.env.NODE_ENV = 'production';
  process.env.CLIENT_URL = 'https://school.example';
  const server = require('../server');
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const response = await fetch(base + '/health', { headers: { Origin: process.env.CLIENT_URL } });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), process.env.CLIENT_URL);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('x-powered-by'), null);
  const other = await fetch(base + '/health', { headers: { Origin: 'https://other.example' } });
  assert.equal(other.status, 403);
  assert.equal(other.headers.get('access-control-allow-origin'), null);
  for (const route of ['/api/quizzes/join', '/api/chat', '/api/scan']) {
    const result = await fetch(base + route, { method: 'POST' });
    assert.equal(result.status, 401);
  }
});
