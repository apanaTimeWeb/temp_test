// RESPONSIBILITY: Verifies SEATS and LOCKERS quota blocks across Admin and Manager create services (incl. bulk locker delta calculation).
import assert from 'node:assert/strict';
import test from 'node:test';
import { ForbiddenException } from '@nestjs/common';
import type { DataSource, EntityManager } from 'typeorm';
import { AdminSeatsManagementService } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-services/admin-seats-management.service.js';
import { AdminSeatsMatrixService } from '@/backend-admin/admin-modules/admin-seats/seats-matrix/matrix-services/admin-seats-matrix.service.js';
import { ManagerSeatsMatrixService } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix.service.js';
import { AdminLockersMatrixService } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-services/admin-lockers-matrix.service.js';
import { AdminLockersMatrixBulkWriteRepository } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-bulk-write.repository.js';
import { ManagerLockersManagementService } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management.service.js';
import type { CoreQuotaPolicyService, QuotaResourceKey } from '@/core/feature-governance/core-quota-policy.service.js';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ACTOR_ID = '33333333-3333-4333-8333-333333333333';

function makeQuotaStub(calls: Array<{ resource: QuotaResourceKey; delta: number }>, reject: boolean): CoreQuotaPolicyService {
  return {
    async assertCanCreate(input: { resource: QuotaResourceKey; delta?: number }) {
      calls.push({ resource: input.resource, delta: input.delta ?? 1 });
      if (reject) {
        throw new ForbiddenException({ errorCode: 'QUOTA.LIMIT.EXCEEDED', messageKey: 'quota.limit.exceeded', message: 'Limit reached' });
      }
      return { resource: input.resource, used: 0, limit: 10, remaining: 10, requestedDelta: input.delta ?? 1, isUnlimited: false, isExceeded: false, overLimitBypassed: false, hasActiveSubscription: true, subscriptionStatus: 'ACTIVE', planName: 'Starter' };
    },
  } as unknown as CoreQuotaPolicyService;
}

test('AdminSeatsManagementService blocks createSeat with 403 QUOTA.LIMIT.EXCEEDED when SEATS quota is exceeded', async () => {
  const calls: Array<{ resource: QuotaResourceKey; delta: number }> = [];
  let inserted = false;
  const fakeDs = {
    isInitialized: true,
    transaction: async (cb: (em: EntityManager) => Promise<unknown>) => cb({} as EntityManager),
  } as unknown as DataSource;
  const readRepo = { branchExists: async () => true, shiftExists: async () => true };
  const writeRepo = { createSeat: async () => { inserted = true; return { id: ACTOR_ID }; } };
  const service = new AdminSeatsManagementService(fakeDs, readRepo as never, writeRepo as never, makeQuotaStub(calls, true));

  await assert.rejects(
    () => service.createSeat(LIB_ID, { branchId: BRANCH_ID, seatCode: 'S-101' }, { actorId: ACTOR_ID, actorRole: 'admin' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.LIMIT.EXCEEDED',
  );
  assert.deepEqual(calls, [{ resource: 'SEATS', delta: 1 }]);
  assert.equal(inserted, false);
});

test('AdminLockersMatrixBulkWriteRepository checks LOCKERS quota using exact non-existing codesToInsert delta', async () => {
  const calls: Array<{ resource: QuotaResourceKey; delta: number }> = [];
  const lockSqls: string[] = [];
  let inserted = false;
  const em = {
    query: async (sql: string) => {
      if (sql.includes('pg_advisory_xact_lock')) { lockSqls.push(sql); return []; }
      if (sql.includes('SELECT locker_code')) return [{ locker_code: 'L-01' }];
      if (sql.includes('INSERT INTO public.admin_lockers')) { inserted = true; return []; }
      return [];
    },
  } as unknown as EntityManager;

  const repo = new AdminLockersMatrixBulkWriteRepository();
  await assert.rejects(
    () => repo.bulkCreateLockers(em, LIB_ID, BRANCH_ID, ['L-01', 'L-02', 'L-03'], makeQuotaStub(calls, true)),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.LIMIT.EXCEEDED',
  );
  assert.equal(lockSqls.length, 1);
  assert.deepEqual(calls, [{ resource: 'LOCKERS', delta: 2 }]);
  assert.equal(inserted, false);
});

test('ManagerLockersManagementService blocks createLocker with 403 QUOTA.LIMIT.EXCEEDED when LOCKERS quota is exceeded', async () => {
  const calls: Array<{ resource: QuotaResourceKey; delta: number }> = [];
  let inserted = false;
  const fakeDs = {
    isInitialized: true,
    transaction: async (cb: (em: EntityManager) => Promise<unknown>) => cb({} as EntityManager),
  } as unknown as DataSource;
  const repo = { branchBelongsToLibrary: async () => true, createLocker: async () => { inserted = true; return { id: ACTOR_ID }; } };
  const service = new ManagerLockersManagementService(fakeDs, repo as never, makeQuotaStub(calls, true));

  await assert.rejects(
    () => service.createLocker(LIB_ID, { branchId: BRANCH_ID, lockerCode: 'L-99' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.LIMIT.EXCEEDED',
  );
  assert.deepEqual(calls, [{ resource: 'LOCKERS', delta: 1 }]);
  assert.equal(inserted, false);
});

test('AdminSeatsMatrixService blocks createSeat with 403 QUOTA.LIMIT.EXCEEDED when SEATS quota is exceeded', async () => {
  const calls: Array<{ resource: QuotaResourceKey; delta: number }> = [];
  let inserted = false;
  const fakeDs = {
    isInitialized: true,
    transaction: async (cb: (em: EntityManager) => Promise<unknown>) => cb({} as EntityManager),
  } as unknown as DataSource;
  const repo = { branchExists: async () => true, createSeat: async () => { inserted = true; return { id: ACTOR_ID }; } };
  const service = new AdminSeatsMatrixService(fakeDs, repo as never, makeQuotaStub(calls, true));

  await assert.rejects(
    () => service.createSeat(LIB_ID, { branchId: BRANCH_ID, seatCode: 'S-201' }, BRANCH_ID, { actorId: ACTOR_ID, actorRole: 'admin' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.LIMIT.EXCEEDED',
  );
  assert.deepEqual(calls, [{ resource: 'SEATS', delta: 1 }]);
  assert.equal(inserted, false);
});

test('ManagerSeatsMatrixService blocks createSeat with 403 QUOTA.LIMIT.EXCEEDED when SEATS quota is exceeded', async () => {
  const calls: Array<{ resource: QuotaResourceKey; delta: number }> = [];
  let inserted = false;
  const fakeDs = {
    isInitialized: true,
    transaction: async (cb: (em: EntityManager) => Promise<unknown>) => cb({} as EntityManager),
  } as unknown as DataSource;
  const repo = { createSeat: async () => { inserted = true; return { id: ACTOR_ID }; } };
  const service = new ManagerSeatsMatrixService(fakeDs, repo as never, makeQuotaStub(calls, true));

  await assert.rejects(
    () => service.createSeat(LIB_ID, { branchId: BRANCH_ID, seatCode: 'S-202' }, { actorId: ACTOR_ID, actorBranchId: BRANCH_ID }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.LIMIT.EXCEEDED',
  );
  assert.deepEqual(calls, [{ resource: 'SEATS', delta: 1 }]);
  assert.equal(inserted, false);
});

test('AdminLockersMatrixService blocks single createLocker with 403 QUOTA.LIMIT.EXCEEDED when LOCKERS quota is exceeded', async () => {
  const calls: Array<{ resource: QuotaResourceKey; delta: number }> = [];
  let inserted = false;
  const fakeDs = {
    isInitialized: true,
    transaction: async (cb: (em: EntityManager) => Promise<unknown>) => cb({} as EntityManager),
  } as unknown as DataSource;
  const repo = { branchExists: async () => true, createLocker: async () => { inserted = true; return { id: ACTOR_ID }; } };
  const service = new AdminLockersMatrixService(fakeDs, repo as never, undefined, makeQuotaStub(calls, true));

  await assert.rejects(
    () => service.createLocker(LIB_ID, { branchId: BRANCH_ID, lockerCode: 'L-88' }, { actorId: ACTOR_ID, actorRole: 'admin' }),
    (err: unknown) => err instanceof ForbiddenException && (err.getResponse() as { errorCode: string }).errorCode === 'QUOTA.LIMIT.EXCEEDED',
  );
  assert.deepEqual(calls, [{ resource: 'LOCKERS', delta: 1 }]);
  assert.equal(inserted, false);
});
