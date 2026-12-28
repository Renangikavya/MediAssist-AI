import test from 'node:test';
import assert from 'node:assert/strict';
import { createOriginGuard } from '../src/middleware/originGuard.js';

function runGuard({ method = 'POST', origin, fetchSite, requireOrigin = false }) {
  const request = {
    method,
    path: '/api/resource',
    get(name) {
      if (name.toLowerCase() === 'origin') return origin;
      if (name.toLowerCase() === 'sec-fetch-site') return fetchSite;
      return undefined;
    },
  };
  let statusCode = 200;
  let body;
  let passed = false;
  const response = {
    status(code) { statusCode = code; return this; },
    json(value) { body = value; return this; },
  };
  createOriginGuard(['https://app.example.test'], { requireOrigin })(request, response, () => { passed = true; });
  return { statusCode, body, passed };
}

test('mutating browser requests require an allowed origin', () => {
  assert.equal(runGuard({ origin: 'https://app.example.test' }).passed, true);
  assert.equal(runGuard({ origin: 'https://attacker.example.test' }).statusCode, 403);
  assert.equal(runGuard({ method: 'GET', origin: 'https://attacker.example.test' }).passed, true);
});

test('production mode rejects missing origins and cross-site fetches', () => {
  assert.equal(runGuard({ requireOrigin: true }).statusCode, 403);
  assert.equal(runGuard({ fetchSite: 'cross-site' }).statusCode, 403);
});
