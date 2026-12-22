// RESPONSIBILITY: Verify privacy-safe request correlation, IP masking/hashing, path/UA sanitization, actor extraction, and ingress 429/400 logging.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Logger } from '@nestjs/common';
import {
  ensureRequestId,
  extractActorContext,
  extractClientIp,
  hashClientIp,
  maskClientIp,
  resolveSlowRequestThresholdMs,
  sanitizeLogPath,
  sanitizeUserAgent,
} from '../../../../dist/core/observability/logger/core-request-log.utils.js';
import { CorePlatformIngressMiddleware } from '../../../../dist/core/http/middleware/core-platform-ingress.middleware.js';

test('ensureRequestId reuses safe header, rejects CRLF/invalid values, and mirrors X-Request-Id', () => {
  const headers = {};
  const res = { setHeader: (k, v) => { headers[k] = v; } };
  const req1 = { headers: { 'x-request-id': 'req_trace-12345678' } };
  assert.equal(ensureRequestId(req1, res), 'req_trace-12345678');
  assert.equal(headers['X-Request-Id'], 'req_trace-12345678');

  const req2 = { headers: { 'x-request-id': 'bad\r\nforged' } };
  const id2 = ensureRequestId(req2, res);
  assert.notEqual(id2, 'bad\r\nforged');
  assert.match(id2, /^[0-9a-f-]{36}$/i);
  assert.equal(headers['X-Request-Id'], id2);
});

test('extractClientIp, maskClientIp, and hashClientIp protect raw IPs while preserving correlation', () => {
  assert.equal(extractClientIp({ socket: { remoteAddress: '::ffff:192.168.1.42' } }), '192.168.1.42');
  assert.equal(extractClientIp({ socket: { remoteAddress: 'not-an-ip' } }), null);
  assert.equal(maskClientIp('192.168.1.42', false), '192.168.1.*');
  assert.equal(maskClientIp('192.168.1.42', true), '192.168.1.42');
  assert.equal(maskClientIp('2001:db8:85a3::8a2e:370:7334', false), '2001:db8:*');

  const h1 = hashClientIp('192.168.1.42');
  const h2 = hashClientIp('192.168.1.42');
  assert.equal(h1, h2);
  assert.equal(h1.length, 16);
  assert.ok(!h1.includes('192.168'));
});

test('sanitizeLogPath and sanitizeUserAgent strip query PII and CRLF log injection', () => {
  assert.equal(
    sanitizeLogPath('/api/v1/manager/members?email=a@b.com&phone=9999999999#frag'),
    '/api/v1/manager/members',
  );
  assert.equal(sanitizeLogPath('/health/live\r\nFAKE LOG'), '/health/live FAKE LOG');
  assert.equal(sanitizeUserAgent({ headers: { 'user-agent': 'Chrome/130\r\nInjected' } }), 'Chrome/130 Injected');
  assert.equal(sanitizeUserAgent({ headers: { 'user-agent': 'x'.repeat(300) } }).length, 160);
});

test('extractActorContext emits only safe UUIDs and role name (never email/phone/tokens)', () => {
  const actorId = '11111111-1111-4111-8111-111111111111';
  const libraryId = '22222222-2222-4222-8222-222222222222';
  const branchId = '33333333-3333-4333-8333-333333333333';
  const ctx = extractActorContext({
    tenantContext: { actorId, libraryId, branchId, roles: ['branch_manager'] },
    user: { email: 'secret@example.com', phone: '9876543210', token: 'jwt-secret' },
  });
  assert.deepEqual(ctx, { actorId, role: 'BRANCH_MANAGER', libraryId, branchId });
  assert.ok(!JSON.stringify(ctx).includes('secret@example.com'));
  assert.ok(!JSON.stringify(ctx).includes('9876543210'));
  assert.ok(!JSON.stringify(ctx).includes('jwt-secret'));
});

test('resolveSlowRequestThresholdMs falls back safely on invalid env values', () => {
  const prev = process.env.LOG_SLOW_REQUEST_MS;
  try {
    process.env.LOG_SLOW_REQUEST_MS = '500';
    assert.equal(resolveSlowRequestThresholdMs(), 500);
    process.env.LOG_SLOW_REQUEST_MS = 'invalid';
    assert.equal(resolveSlowRequestThresholdMs(), 1000);
  } finally {
    if (prev === undefined) delete process.env.LOG_SLOW_REQUEST_MS;
    else process.env.LOG_SLOW_REQUEST_MS = prev;
  }
});

test('CorePlatformIngressMiddleware logs structured 429 RATE_LIMIT.EXCEEDED without leaking headers', async () => {
  const warnings = [];
  const origWarn = Logger.prototype.warn;
  Logger.prototype.warn = function (payload) { warnings.push(payload); };
  try {
    const mw = new CorePlatformIngressMiddleware(
      { async sendCommand() { return 0; } },
      { namespace: 'test', limit: 10, windowMs: 60000 },
    );
    const sent = { headers: {}, status: 0, body: null };
    const req = {
      method: 'POST',
      url: '/api/v1/manager/finance/collect-fee?token=secret-query',
      rawHeaders: ['Authorization', 'Bearer super-secret-jwt', 'User-Agent', 'TestAgent/1.0'],
      socket: { remoteAddress: '10.20.30.40' },
    };
    const res = {
      setHeader: (k, v) => { sent.headers[k] = v; },
      status: (c) => { sent.status = c; return { json: (b) => { sent.body = b; } }; },
    };
    let nextCalled = false;
    await mw.handle(req, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(sent.status, 429);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0].event, 'RATE_LIMIT.EXCEEDED');
    assert.equal(warnings[0].path, '/api/v1/manager/finance/collect-fee');
    assert.equal(warnings[0].ip, '10.20.30.*');
    assert.equal(warnings[0].requestId, sent.headers['X-Request-Id']);
    assert.equal(warnings[0].requestId, sent.body.requestId);
    assert.ok(!JSON.stringify(warnings[0]).includes('super-secret-jwt'));
    assert.ok(!JSON.stringify(warnings[0]).includes('secret-query'));
  } finally {
    Logger.prototype.warn = origWarn;
  }
});
