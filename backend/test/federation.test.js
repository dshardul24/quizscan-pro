const test = require('node:test');
const assert = require('node:assert/strict');
const { federation } = require('../config/federation');

test('non-production deployments cannot use production credentials', () => {
  for (const env of [undefined, 'development', 'preview']) {
    assert.throws(() => federation(env), /unavailable/);
  }
});

test('Google refreshes the Vercel identity and shares short-lived credentials with Firebase', async () => {
  let requests = 0;
  const { auth, credential } = federation('production', async () => 'mock-' + ++requests);
  const client = await auth.getClient();
  assert.equal(await client.retrieveSubjectToken(), 'mock-1');
  assert.equal(await client.retrieveSubjectToken(), 'mock-2');
  client.getAccessToken = async () => ({ token: 'test-only' });
  client.credentials.expiry_date = Date.now() + 3600000;
  const access = await credential.getAccessToken();
  assert.equal(access.access_token, 'test-only');
  assert.ok(access.expires_in > 3500 && access.expires_in <= 3600);
  client.credentials.expiry_date = Date.now() - 1000;
  await assert.rejects(credential.getAccessToken(), /No valid/);
});
