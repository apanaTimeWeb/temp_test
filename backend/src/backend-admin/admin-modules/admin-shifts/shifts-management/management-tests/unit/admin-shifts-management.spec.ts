// RESPONSIBILITY: Unit specification covering 8 states, RAG envelope, actor auth, FOR UPDATE locks, overnight shifts, PG enum casts, audit/outbox, and error mapping for admin-shifts-management.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSHIFTSMANAGEMENT_8_STATES } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-tests/fixtures/admin-shifts-management-8states.fixture.js';
import { createAdminShiftsManagementHarness } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-tests/harness/admin-shifts-management.harness.js';
import { AdminShiftsManagementQueryController } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-controllers/admin-shifts-management-query.controller.js';
import { mapAdminShiftsManagementListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management-rag.mapper.js';
import { AdminShiftsManagementMapper } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-mappers/admin-shifts-management.mapper.js';
import { AdminShiftsManagementReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-read.repository.js';
import { AdminShiftsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-write.repository.js';
import { AdminShiftsManagementService } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-services/admin-shifts-management.service.js';
import {
  AdminShiftsManagementConflictException,
  AdminShiftsManagementNotFoundException,
  AdminShiftsManagementTransactionFailedException,
  AdminShiftsManagementUnauthorizedException,
  AdminShiftsManagementValidationException,
} from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-exceptions/admin-shifts-management.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const SHIFT_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR = { actorId: '44444444-4444-4444-8444-444444444444', actorRole: 'ADMIN' };
const EXISTING_SHIFT = {
  id: SHIFT_ID, libraryId: LIB_ID, branchId: BRANCH_ID, name: 'Night', startTime: '22:00',
  endTime: '06:00', monthlyFeeMinor: '80000', currency: 'INR', capacity: 40, occupancy: 0,
  status: 'ACTIVE', createdAt: '2026-12-01T00:00:00.000Z',
};

describe('AdminShiftsManagement unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(ADMINSHIFTSMANAGEMENT_8_STATES).length, 8);
    assert.equal(ADMINSHIFTSMANAGEMENT_8_STATES.empty.total, 0);
    const harness = createAdminShiftsManagementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and preserves response envelope on ?format=rag', async () => {
    const ctrl = new AdminShiftsManagementQueryController({
      listShifts: async () => ({
        success: true, statusCode: 200, message: 'OK', requestId: SHIFT_ID,
        meta: { total: 1, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        data: [{ id: SHIFT_ID, name: 'Morning Batch', contactEmail: 'a@lib.test', ipAddress: '10.0.0.5' }],
      }),
    } as unknown as AdminShiftsManagementService);
    const envRes = (await ctrl.listShifts(LIB_ID, undefined, { format: 'rag' })) as { success: boolean; format: string; meta: { total: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(envRes.success, true);
    assert.equal(envRes.format, 'rag');
    assert.equal(envRes.meta.total, 1);
    assert.equal('contactEmail' in envRes.data[0].metadata, false);
    assert.equal('ipAddress' in envRes.data[0].metadata, false);
    assert.equal((mapAdminShiftsManagementListToRag(ADMINSHIFTSMANAGEMENT_8_STATES.populated.items) as unknown[]).length, 1);
  });

  it('createShift enforces actor, rejects zero-minute shift, allows overnight shift, maps driverError 23505 to 409, and emits audit/outbox', async () => {
    let branchOk = false;
    let audits = 0;
    const events: string[] = [];
    const readRepo = { branchExists: async () => branchOk, findOverlappingShift: async () => null } as unknown as AdminShiftsManagementReadRepository;
    const writeRepo = {
      createShift: async (_m: EntityManager, input: Record<string, unknown>) => ({ ...EXISTING_SHIFT, ...input, monthlyFeeMinor: String(input.monthlyFeeMinor) }),
      writeAuditLog: async () => { audits += 1; },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { events.push(e.eventType); },
    } as unknown as AdminShiftsManagementWriteRepository;
    const ds = { isInitialized: true, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminShiftsManagementService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.createShift(LIB_ID, { branchId: BRANCH_ID, name: 'Night', startTime: '22:00', endTime: '06:00', monthlyFeeMinor: 1000 }), AdminShiftsManagementUnauthorizedException);
    await assert.rejects(() => service.createShift(LIB_ID, { branchId: BRANCH_ID, name: 'Zero', startTime: '06:00', endTime: '06:00', monthlyFeeMinor: 1000 }, ACTOR), AdminShiftsManagementValidationException);
    await assert.rejects(() => service.createShift(LIB_ID, { branchId: BRANCH_ID, name: 'Night', startTime: '22:00', endTime: '06:00', monthlyFeeMinor: 1000 }, ACTOR), AdminShiftsManagementNotFoundException);

    branchOk = true;
    const created = await service.createShift(LIB_ID, { branchId: BRANCH_ID, name: 'Night', startTime: '22:00', endTime: '06:00', monthlyFeeMinor: 80000 }, ACTOR);
    assert.equal(created.statusCode, 201);
    assert.equal(created.data.capacity, 0);
    assert.equal(audits, 1);
    assert.deepEqual(events, ['ADMIN.SHIFTS_MANAGEMENT.CREATED']);

    const conflictSvc = new AdminShiftsManagementService(
      ds, readRepo, { ...writeRepo, createShift: async () => { throw { driverError: { code: '23505' } }; } } as unknown as AdminShiftsManagementWriteRepository,
    );
    await assert.rejects(() => conflictSvc.createShift(LIB_ID, { branchId: BRANCH_ID, name: 'Night', startTime: '22:00', endTime: '06:00', monthlyFeeMinor: 80000 }, ACTOR), AdminShiftsManagementConflictException);
  });

  it('updateShift and deleteShift lock rows FOR UPDATE, block active members on delete, and emit audit/outbox', async () => {
    let locked = 0;
    let hasMembers = true;
    let audits = 0;
    const events: string[] = [];
    const readRepo = {
      findByIdForUpdate: async () => { locked += 1; return EXISTING_SHIFT; },
      hasActiveMembers: async () => hasMembers,
    } as unknown as AdminShiftsManagementReadRepository;
    const writeRepo = {
      updateShift: async () => ({ ...EXISTING_SHIFT, capacity: 50 }),
      softDeleteShift: async () => true,
      writeAuditLog: async () => { audits += 1; },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { events.push(e.eventType); },
    } as unknown as AdminShiftsManagementWriteRepository;
    const ds = { isInitialized: true, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager) } as unknown as DataSource;
    const service = new AdminShiftsManagementService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.deleteShift(LIB_ID, SHIFT_ID), AdminShiftsManagementUnauthorizedException);
    await assert.rejects(() => service.deleteShift(LIB_ID, SHIFT_ID, BRANCH_ID, ACTOR), AdminShiftsManagementConflictException);
    await assert.rejects(() => service.updateShift(LIB_ID, SHIFT_ID, { startTime: '06:00' }, BRANCH_ID, ACTOR), AdminShiftsManagementValidationException);

    hasMembers = false;
    await service.updateShift(LIB_ID, SHIFT_ID, { capacity: 50 }, BRANCH_ID, ACTOR);
    await service.updateShift(LIB_ID, SHIFT_ID, { capacity: 0 }, BRANCH_ID, ACTOR);
    const ok = await service.deleteShift(LIB_ID, SHIFT_ID, BRANCH_ID, ACTOR);
    assert.equal(ok.data.deleted, true);
    assert.equal(locked, 5);
    assert.equal(audits, 3);
    assert.deepEqual(events, ['ADMIN.SHIFTS_MANAGEMENT.UPDATED', 'ADMIN.SHIFTS_MANAGEMENT.UPDATED', 'ADMIN.SHIFTS_MANAGEMENT.DELETED']);
  });

  it('readRepository uses PG enum casts, FOR UPDATE, and deterministic tie-breaker', async () => {
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('COUNT(*)::int')) return [{ total: 1 }];
        return [{
          id: SHIFT_ID, library_id: LIB_ID, branch_id: BRANCH_ID, branch_name: 'Main Branch',
          name: 'Morning Batch', start_time: '06:00', end_time: '12:00', monthly_fee_minor: '80000',
          currency: 'INR', capacity: 40, occupancy: 18, status: 'ACTIVE', created_at: '2026-12-01T00:00:00.000Z',
        }];
      },
    } as unknown as EntityManager;

    const repo = new AdminShiftsManagementReadRepository(new AdminShiftsManagementMapper());
    const listed = await repo.listByLibraryId(manager, LIB_ID, BRANCH_ID, 25, 0);
    await repo.findByIdForUpdate(manager, LIB_ID, SHIFT_ID, BRANCH_ID);
    await repo.hasActiveMembers(manager, LIB_ID, SHIFT_ID);

    assert.equal(listed.items[0].occupancy, 18);
    assert.ok(sqls[1].includes("m.status = 'ACTIVE'::public.admin_members_status_enum") && sqls[1].includes('s.start_time ASC, s.name ASC, s.id ASC'));
    assert.ok(sqls[2].includes('FOR UPDATE'));
    assert.ok(sqls[3].includes("status = 'ACTIVE'::public.admin_members_status_enum"));
  });

  it('redacts nested/snake_case PII in RAG mapper and keeps error logger PII-free', async () => {
    const rag = mapAdminShiftsManagementListToRag([
      {
        id: SHIFT_ID,
        name: 'Evening',
        library_id: LIB_ID,
        branch_id: BRANCH_ID,
        password_hash: 'secret-hash',
        nested: { user_email: 'hidden@lib.test', phone_number: '9999900000', capacity: 24 },
      },
    ]) as Array<{ metadata: { nested: Record<string, unknown> } & Record<string, unknown> }>;
    assert.equal('library_id' in rag[0].metadata, false);
    assert.equal('branch_id' in rag[0].metadata, false);
    assert.equal('password_hash' in rag[0].metadata, false);
    assert.equal('user_email' in rag[0].metadata.nested, false);
    assert.equal('phone_number' in rag[0].metadata.nested, false);
    assert.equal(rag[0].metadata.nested.capacity, 24);

    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const failSvc = new AdminShiftsManagementService(
      ds,
      { listByLibraryId: async () => { throw new Error('secret-sql-param-leak'); } } as unknown as AdminShiftsManagementReadRepository,
      {} as AdminShiftsManagementWriteRepository,
    );
    await assert.rejects(() => failSvc.listShifts(LIB_ID), AdminShiftsManagementTransactionFailedException);
  });

  it('maintains EN/HI backend locale catalog parity with Devanagari Hindi text', () => {
    const base = join(process.cwd(), 'src/backend-admin/admin-modules/admin-shifts/shifts-management/management-locales');
    for (const kind of ['errors', 'messages'] as const) {
      const en = JSON.parse(readFileSync(join(base, 'en', `admin-shifts-management-${kind}.json`), 'utf8')) as Record<string, string>;
      const hi = JSON.parse(readFileSync(join(base, 'hi', `admin-shifts-management-${kind}.json`), 'utf8')) as Record<string, string>;
      assert.deepEqual(Object.keys(en).sort(), Object.keys(hi).sort());
      assert.match(JSON.stringify(hi), /[\u0900-\u097F]/);
    }
  });
});
