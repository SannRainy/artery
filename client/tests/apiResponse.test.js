import test from 'node:test';
import assert from 'node:assert/strict';
import { sendError, withApiHandler } from '../src/lib/server/apiResponse.js';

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

test('sendError formats standardized error payload', () => {
  const res = createMockRes();
  sendError(res, 400, 'Bad input', { code: 'BAD_INPUT' });
  assert.equal(res.statusCode, 400);
  assert.equal(res.jsonBody.success, false);
  assert.equal(res.jsonBody.error.message, 'Bad input');
  assert.equal(res.jsonBody.error.code, 'BAD_INPUT');
  assert.ok(res.jsonBody.error.timestamp);
});

test('withApiHandler rejects unsupported HTTP methods with 405', async () => {
  const handler = withApiHandler(['GET'], async (req, res) => res.status(200).json({ ok: true }));
  const req = { method: 'POST', url: '/api/v1/test' };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 405);
  assert.deepEqual(res.headers.Allow, ['GET']);
  assert.equal(res.jsonBody.error.code, 'METHOD_NOT_ALLOWED');
});

test('withApiHandler catches thrown errors and returns standardized error', async () => {
  const handler = withApiHandler(['GET'], async () => {
    const err = new Error('Boom');
    err.statusCode = 422;
    err.code = 'UNPROCESSABLE';
    throw err;
  });
  const req = { method: 'GET', url: '/api/v1/test' };
  const res = createMockRes();

  await handler(req, res);
  assert.equal(res.statusCode, 422);
  assert.equal(res.jsonBody.success, false);
  assert.equal(res.jsonBody.error.message, 'Boom');
  assert.equal(res.jsonBody.error.code, 'UNPROCESSABLE');
});
