import test from 'node:test';
import assert from 'node:assert/strict';
import { applyRateLimit } from '../src/lib/server/rateLimit.js';

function createMockRes() {
  const headers = {};
  let statusCode = 200;
  let jsonBody = null;
  return {
    headers,
    get statusCode() {
      return statusCode;
    },
    get jsonBody() {
      return jsonBody;
    },
    setHeader(name, value) {
      headers[name] = value;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      jsonBody = body;
      return this;
    },
  };
}

test('applyRateLimit allows requests under max and blocks when exceeded', () => {
  const req = {
    headers: { 'x-forwarded-for': '203.0.113.99' },
    socket: {},
  };
  const keyPrefix = `test:${Date.now()}`;

  for (let i = 1; i <= 3; i += 1) {
    const res = createMockRes();
    const allowed = applyRateLimit(req, res, { keyPrefix, windowMs: 60000, max: 3 });
    assert.equal(allowed, true);
    assert.equal(res.headers['X-RateLimit-Limit'], '3');
    assert.equal(res.headers['X-RateLimit-Remaining'], String(3 - i));
  }

  const blockedRes = createMockRes();
  const blocked = applyRateLimit(req, blockedRes, { keyPrefix, windowMs: 60000, max: 3 });
  assert.equal(blocked, false);
  assert.equal(blockedRes.statusCode, 429);
  assert.equal(blockedRes.jsonBody.success, false);
  assert.equal(blockedRes.jsonBody.error.code, 'RATE_LIMITED');
  assert.ok(blockedRes.headers['Retry-After']);
});
