// RESPONSIBILITY: Unit specification for admin-seats-management covering 8 states, RAG PII, locks, enum casts, audit/outbox, and PG error mapping.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { ADMINSEATSMANAGEMENT_8_STATES } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-tests/fixtures/admin-seats-management-8states.fixture.js';
import { createAdminSeatsManagementHarness } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-tests/harness/admin-seats-management.harness.js';
import { mapAdminSeatsManagementListToRag } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management-rag.mapper.js';
import {
  AdminSeatsManagementMapper,
  escapeSeatLikePattern,
  formatSeatDateOnly,
  isValidSeatCalendarDate,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management.mapper.js';
import { AdminSeatsManagementReadRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-read.repository.js';
import { AdminSeatsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-write.repository.js';
import { AdminSeatsManagementService } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-services/admin-seats-management.service.js';
import {
  AdminSeatsManagementConflictException,
  AdminSeatsManagementNotFoundException,
  AdminSeatsManagementUnauthorizedException,
  AdminSeatsManagementValidationException,
} from '@/backend-admin/admin-modules/admin-seats/seats-management/management-exceptions/admin-seats-management.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const SEAT_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const SHIFT_ID = '55555555-5555-4555-8555-555555555555';

const sampleRow = {
  id: SEAT_ID,
  library_id: LIB_ID,
  branch_id: BRANCH_ID,
  branch_name: 'Central Branch',
  seat_code: 'A-12',
  zone_label: 'Floor 1',
  shift_id: SHIFT_ID,
  status: 'FREE',
  assigned_to: 'Aarav',
  maintenance_note: 'Chair hinge loose',
  last_maintenance_date: '2026-12-15',
  created_at: new Date('2026-12-01T00:00:00.000Z'),
};

function makeDs(manager: EntityManager): DataSource {
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
}

import type { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

function makeService(manager: EntityManager): AdminSeatsManagementService {
  const mapper = new AdminSeatsManagementMapper();
  const quota = { assertCanCreate: async () => undefined } as unknown as CoreQuotaPolicyService;
  return new AdminSeatsManagementService(
    makeDs(manager),
    new AdminSeatsManagementReadRepository(mapper),
    new AdminSeatsManagementWriteRepository(mapper),
    quota,
  );
}

describe('AdminSeatsManagement unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINSEATSMANAGEMENT_8_STATES).length, 8);
    assert.equal(ADMINSEATSMANAGEMENT_8_STATES.empty.total, 0);
    const meta = createAdminSeatsManagementHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII including assignedTo in RAG projection and preserves envelope', () => {
    const rag = mapAdminSeatsManagementListToRag({
      success: true,
      data: [{
        id: 's-1', seatCode: 'A-01', assignedTo: 'Aarav', assigned_to: 'Aarav',
        libraryId: LIB_ID, branch_id: BRANCH_ID, branchName: 'Central', tenant_id: LIB_ID,
        phone: '9999999999', address: 'Hidden', dob: '2000-01-01', documents: [],
        meta: { student_name: 'Aarav', branch_name: 'Central', floor: '1' },
      }],
    }) as { format: string; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.data[0].source, 'admin-seats-management');
    for (const k of ['assignedTo', 'assigned_to', 'libraryId', 'branch_id', 'branchName', 'tenant_id', 'phone', 'address', 'dob', 'documents']) {
      assert.equal(k in rag.data[0].metadata, false);
    }
    const nestedMeta = rag.data[0].metadata.meta as Record<string, unknown>;
    assert.equal('student_name' in nestedMeta, false);
    assert.equal('branch_name' in nestedMeta, false);
    assert.equal(nestedMeta.floor, '1');
    assert.equal(formatSeatDateOnly(new Date(2026, 11, 20, 0, 0, 0, 0)), '2026-12-20');
    assert.equal(isValidSeatCalendarDate('2026-02-29'), false);
    assert.equal(isValidSeatCalendarDate('2024-02-29'), true);
    assert.equal(escapeSeatLikePattern('A%_\\1'), 'A\\%\\_\\\\1');
  });

  it('uses explicit enum casts, ESCAPE, and deterministic sort in listSeats', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '12' }];
        return [sampleRow];
      },
    } as unknown as EntityManager;
    const service = makeService(manager);

    await assert.rejects(() => service.listSeats(undefined), AdminSeatsManagementValidationException);
    const res = await service.listSeats(LIB_ID, undefined, 'FREE', 2, 25, 'A%_1');
    assert.equal(res.meta?.total, 12);
    assert.equal(queries[0].sql.includes('admin_seats_status_enum'), true);
    assert.equal(queries[0].sql.includes('admin_members_status_enum'), true);
    assert.equal(queries[0].sql.includes("ESCAPE '\\'"), true);
    assert.equal(queries[0].params.includes('%A\\%\\_1%'), true);
    assert.equal(queries[1].sql.includes('ORDER BY s.seat_code ASC, s.id ASC'), true);
    assert.equal(queries[1].sql.includes('ORDER BY m.created_at DESC, m.id DESC'), true);
  });

  it('enforces 401, branch/shift checks, audit, and outbox in createSeat', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.startsWith('INSERT INTO public.admin_seats')) return [sampleRow];
        if (sql.includes('FROM public.branches')) return [{ id: BRANCH_ID }];
        if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID }];
        return [];
      },
    } as unknown as EntityManager;
    const service = makeService(manager);

    await assert.rejects(() => service.createSeat(LIB_ID, {}), AdminSeatsManagementUnauthorizedException);
    const created = await service.createSeat(LIB_ID, { branchId: BRANCH_ID, seatCode: 'a-12', zoneLabel: 'Floor 1', shiftId: SHIFT_ID }, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(created.data.seatCode, 'A-12');
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.admin_seats') && q.sql.includes('admin_seats_status_enum')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.SEATS_MANAGEMENT.CREATED' && q.params[5] === 1), true);
  });

  it('enforces 401, FOR UPDATE lock, blank/date guards, occupant block, audit, and outbox in updateSeat and deleteSeat', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    let occupied = true;
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FOR UPDATE OF s')) return [sampleRow];
        if (sql.includes('FROM public.admin_shifts')) return [{ id: params[1] }];
        if (sql.includes('SELECT 1 AS occupied')) return occupied ? [{ occupied: 1 }] : [];
        if (sql.startsWith('UPDATE public.admin_seats')) return [{ ...sampleRow, status: 'BROKEN' }];
        return [];
      },
    } as unknown as EntityManager;
    const service = makeService(manager);

    await assert.rejects(() => service.updateSeat(LIB_ID, SEAT_ID, { status: 'BROKEN' }), AdminSeatsManagementUnauthorizedException);
    await assert.rejects(() => service.updateSeat(LIB_ID, SEAT_ID, {}, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsManagementValidationException);
    await assert.rejects(() => service.deleteSeat(LIB_ID, SEAT_ID), AdminSeatsManagementUnauthorizedException);
    await assert.rejects(() => service.updateSeat(LIB_ID, SEAT_ID, { seatCode: '   ' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsManagementValidationException);
    await assert.rejects(() => service.updateSeat(LIB_ID, SEAT_ID, { lastMaintenanceDate: '2026-02-29' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsManagementValidationException);

    await assert.rejects(() => service.updateSeat(LIB_ID, SEAT_ID, { status: 'FREE' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsManagementConflictException);
    await assert.rejects(() => service.updateSeat(LIB_ID, SEAT_ID, { status: 'MAINTENANCE' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsManagementConflictException);
    await assert.rejects(() => service.updateSeat(LIB_ID, SEAT_ID, { status: 'BROKEN' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsManagementConflictException);
    await assert.rejects(() => service.updateSeat(LIB_ID, SEAT_ID, { seatCode: 'Z-99' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsManagementConflictException);
    await assert.rejects(() => service.updateSeat(LIB_ID, SEAT_ID, { shiftId: '66666666-6666-4666-8666-666666666666' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsManagementConflictException);
    await assert.rejects(() => service.deleteSeat(LIB_ID, SEAT_ID, BRANCH_ID, { actorId: ACTOR_ID }), AdminSeatsManagementValidationException);

    // Safe metadata-only edit on an occupied seat still succeeds.
    const metaUpd = await service.updateSeat(LIB_ID, SEAT_ID, { zoneLabel: 'Floor 2' }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(metaUpd.statusCode, 200);

    occupied = false;
    const shiftsRes = await service.listShifts(LIB_ID, BRANCH_ID);
    assert.equal(shiftsRes.statusCode, 200);
    assert.equal(queries.some((q) => q.sql.includes('FROM public.admin_shifts') && q.sql.includes('active = true')), true);
    const clearShift = await service.updateSeat(LIB_ID, SEAT_ID, { shiftId: null }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(clearShift.statusCode, 200);
    const clearShiftQuery = queries.filter((q) => q.sql.startsWith('UPDATE public.admin_seats')).at(-1);
    assert.ok(clearShiftQuery?.sql.includes('CASE WHEN $12::boolean THEN $5::uuid ELSE shift_id END'));
    assert.equal(clearShiftQuery?.params[4], null);
    assert.equal(clearShiftQuery?.params[11], true);
    const upd = await service.updateSeat(LIB_ID, SEAT_ID, { status: 'BROKEN', lastMaintenanceDate: '2026-12-15' }, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(upd.data.status, 'BROKEN');
    const del = await service.deleteSeat(LIB_ID, SEAT_ID, BRANCH_ID, { actorId: ACTOR_ID });
    assert.equal(del.data.deleted, true);
    assert.equal(queries.filter((q) => q.sql.includes('FOR UPDATE OF s')).length, 10);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.SEATS_MANAGEMENT.UPDATED'), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.SEATS_MANAGEMENT.DELETED'), true);
    const updateAudit = queries.find((q) => q.sql.startsWith('INSERT INTO public.audit_logs') && q.params[4] === 'ADMIN.SEATS_MANAGEMENT.UPDATED');
    assert.ok(updateAudit);
    const parsedOld = JSON.parse(String(updateAudit.params[8])) as Record<string, unknown>;
    const parsedNew = JSON.parse(String(updateAudit.params[9])) as Record<string, unknown>;
    assert.equal(parsedOld.zoneLabel, 'Floor 1');
    assert.equal(parsedOld.maintenanceNote, 'Chair hinge loose');
    assert.equal(parsedOld.lastMaintenanceDate, '2026-12-15');
    assert.equal(parsedNew.status, 'BROKEN');

    const missingSvc = makeService({ query: async () => [] } as unknown as EntityManager);
    await assert.rejects(() => missingSvc.deleteSeat(LIB_ID, SEAT_ID, undefined, { actorId: ACTOR_ID }), AdminSeatsManagementNotFoundException);

    const dupSvc = makeService({ query: async () => { throw { driverError: { code: '23505' } }; } } as unknown as EntityManager);
    await assert.rejects(() => dupSvc.listSeats(LIB_ID), AdminSeatsManagementConflictException);

    const badNumSvc = makeService({ query: async () => { throw { code: '22003' }; } } as unknown as EntityManager);
    await assert.rejects(() => badNumSvc.listSeats(LIB_ID), AdminSeatsManagementValidationException);
  });

  it('keeps EN and HI message/error catalogs in 1:1 parity', () => {
    const base = path.resolve(process.cwd(), 'src/backend-admin/admin-modules/admin-seats/seats-management/management-locales');
    const enMsg = JSON.parse(readFileSync(path.join(base, 'en/admin-seats-management-messages.json'), 'utf8')) as { ADMIN: Record<string, string> };
    const hiMsg = JSON.parse(readFileSync(path.join(base, 'hi/admin-seats-management-messages.json'), 'utf8')) as { ADMIN: Record<string, string> };
    const enErr = JSON.parse(readFileSync(path.join(base, 'en/admin-seats-management-errors.json'), 'utf8')) as { errors: Record<string, Record<string, string>> };
    const hiErr = JSON.parse(readFileSync(path.join(base, 'hi/admin-seats-management-errors.json'), 'utf8')) as { errors: Record<string, Record<string, string>> };
    assert.deepEqual(Object.keys(hiMsg.ADMIN).sort(), Object.keys(enMsg.ADMIN).sort());
    assert.deepEqual(Object.keys(hiErr.errors).sort(), Object.keys(enErr.errors).sort());
    for (const ns of Object.keys(enErr.errors)) {
      assert.deepEqual(Object.keys(hiErr.errors[ns]).sort(), Object.keys(enErr.errors[ns]).sort());
    }
  });
});
