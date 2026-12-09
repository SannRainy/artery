import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { getOptionalUser, requireAuth } from '../src/lib/server/auth.js';

function createMockRes() {
  let statusCode = 200;
  let jsonBody = null;
  return {
    get statusCode() {
      return statusCode;
    },
    get jsonBody() {
      return jsonBody;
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

test('getOptionalUser returns null when no token is provided', () => {
  const req = { headers: {} };
  assert.equal(getOptionalUser(req), null);
});

test('requireAuth returns 403 when token is missing', () => {
  const req = { headers: {} };
  const res = createMockRes();
  const user = requireAuth(req, res);
  assert.equal(user, null);
  assert.equal(res.statusCode, 403);
  assert.equal(res.jsonBody.error.message, 'No token provided');
});

test('requireAuth returns decoded user when valid JWT is provided', () => {
  process.env.JWT_SECRET = 'test-secret-key';
  const token = jwt.sign({ id: 42 }, 'test-secret-key', { expiresIn: '1h' });
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = createMockRes();

  const user = requireAuth(req, res);
  assert.equal(user.id, 42);
  assert.equal(res.statusCode, 200);
});

test('requireAuth returns 401 when JWT is invalid', () => {
  process.env.JWT_SECRET = 'test-secret-key';
  const req = { headers: { authorization: 'Bearer invalid.jwt.token' } };
  const res = createMockRes();

  const user = requireAuth(req, res);
  assert.equal(user, null);
  assert.equal(res.statusCode, 401);
  assert.equal(res.jsonBody.error.message, 'Invalid or expired token');
});
