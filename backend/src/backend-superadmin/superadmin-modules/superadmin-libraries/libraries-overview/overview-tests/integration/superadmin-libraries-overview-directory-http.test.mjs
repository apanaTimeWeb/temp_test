// HTTP contract through Nest routing, guard, rate limiter, response mapping and error filter.
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { NestFactory } from '@nestjs/core';
import { LibrariesOverviewModule } from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/libraries-overview.module.js';
import { CorePlatformRequestService } from '../../../../../../../dist/core/http/services/core-platform-request.service.js';

const row = { id: '10000000-0000-4000-8000-000000000000', code: 'LIB1', revision: 1, city: 'Patna', name: 'Library', status: 'ACTIVE' };
const headers = { authorization: 'Bearer good.access.token' };
let app, url;
const reads = [];
const identity = { async verifyAccessToken(token) {
  if (token !== 'good.access.token') throw Error('AUTH.TOKEN.INVALID');
  return { actorId: row.id, sessionId: '20000000-0000-4000-8000-000000000000', expiresAtMs: Date.now() + 10000 };
} };
let denied = false;
before(async () => {
  const requests = new CorePlatformRequestService(identity, { async consume(tier) { assert.equal(tier, 'read'); } });
  const runtime = { async forRequest(caller) {
    assert.equal(caller.token, 'good.access.token');
    return { async list(page, limit) {
      if (denied) throw Error('LIBRARY.FORBIDDEN');
      reads.push([page, limit]);
      return { page, limit, total: 1, items: page === 1 ? [{ ...row, ownerEmail: 'private' }] : [] };
    } };
  } };
  app = await NestFactory.create(LibrariesOverviewModule.register(identity, requests, runtime), { logger: false, abortOnError: false });
  await app.listen(0, '127.0.0.1');
  url = (await app.getUrl()) + '/api/v1/superadmin/libraries/directory';
});
after(async () => { await app?.close(); });

test('directory returns only the six public fields and matching request ID', async () => {
  const res = await fetch(url + '?limit=1', { headers });
  assert.equal(res.status, 200);
  const result = await res.json();
  assert.deepEqual(result.data, [row]);
  assert.equal(result.requestId, res.headers.get('x-request-id'));
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.deepEqual(result.meta, { page: 1, limit: 1, total: 1, totalPages: 1, hasNextPage: false, hasPrevPage: false });
});
test('empty later page retains total and requested page', async () => {
  const res = await fetch(url + '?page=2&limit=1', { headers });
  assert.equal(res.status, 200);
  const result = await res.json();
  assert.deepEqual(result.data, []);
  assert.equal(result.meta.total, 1);
  assert.equal(result.meta.page, 2);
});
test('invalid bounds and unknown fields fail before the repository', async () => {
  const before = reads.length;
  for (const query of ['?page=10001', '?limit=101', '?limit=0', '?libraryId=x', '?page=1&page=2']) {
    const res = await fetch(url + query, { headers });
    assert.equal(res.status, 400);
    assert.equal((await res.json()).errorCode, 'VALIDATION.DTO.FAILED');
  }
  assert.equal(reads.length, before);
});
test('anonymous caller receives 401 and denied library access receives 403', async () => {
  assert.equal((await fetch(url)).status, 401);
  denied = true;
  try {
    const res = await fetch(url, { headers });
    assert.equal(res.status, 403);
    assert.equal((await res.json()).data, null);
  } finally { denied = false; }
});
