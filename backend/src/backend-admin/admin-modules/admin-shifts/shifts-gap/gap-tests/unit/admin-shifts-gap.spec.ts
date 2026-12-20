// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG envelope, mapper clamping, PG enum cast, and error mapping for admin-shifts-gap.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSHIFTSGAP_8_STATES } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-tests/fixtures/admin-shifts-gap-8states.fixture.js';
import { createAdminShiftsGapHarness } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-tests/harness/admin-shifts-gap.harness.js';
import { AdminShiftsGapQueryController } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-controllers/admin-shifts-gap-query.controller.js';
import { mapAdminShiftsGapListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-mappers/admin-shifts-gap-rag.mapper.js';
import { AdminShiftsGapMapper } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-mappers/admin-shifts-gap.mapper.js';
import { AdminShiftsGapReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-repositories/admin-shifts-gap-read.repository.js';
import { AdminShiftsGapService } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-services/admin-shifts-gap.service.js';
import { AdminShiftsGapValidationException } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-exceptions/admin-shifts-gap.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminShiftsGap unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(ADMINSHIFTSGAP_8_STATES).length, 8);
    assert.equal(ADMINSHIFTSGAP_8_STATES.empty.total, 0);
    const harness = createAdminShiftsGapHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and preserves response envelope on ?format=rag', async () => {
    const rag = mapAdminShiftsGapListToRag([
      { shiftId: 'shift-1', shiftName: 'Early Bird', branchId: BRANCH_ID, contactEmail: 's@lib.test', ipAddress: '192.168.1.10', vacantSeats: 8 },
    ]) as Array<{ id: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].id, 'shift-1');
    assert.equal(rag[0].title, 'Early Bird');
    assert.equal('contactEmail' in rag[0].metadata, false);
    assert.equal('ipAddress' in rag[0].metadata, false);

    const ctrl = new AdminShiftsGapQueryController({
      getShiftGaps: async () => ({
        success: true, statusCode: 200, message: 'OK', requestId: LIB_ID,
        meta: { total: 1, page: 1, limit: 25, totalPages: 1, hasNextPage: false, hasPrevPage: false },
        data: [{ shiftId: 's1', shiftName: 'Morning', contactEmail: 'x@y.z', vacantSeats: 10 }],
      }),
    } as unknown as AdminShiftsGapService);
    const envRes = (await ctrl.getShiftGaps(LIB_ID, undefined, { format: 'rag' })) as { success: boolean; format: string; meta: { total: number }; data: Array<{ metadata: Record<string, unknown> }> };
    assert.equal(envRes.success, true);
    assert.equal(envRes.format, 'rag');
    assert.equal(envRes.meta.total, 1);
    assert.equal('contactEmail' in envRes.data[0].metadata, false);
  });

  it('getShiftGaps validates UUID/pagination and maps PG 22P02 to 400', async () => {
    const readRepo = { computeShiftGaps: async () => ({ items: [], total: 0 }) } as unknown as AdminShiftsGapReadRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminShiftsGapService(ds, readRepo);

    await assert.rejects(() => service.getShiftGaps('bad'), AdminShiftsGapValidationException);
    await assert.rejects(() => service.getShiftGaps(LIB_ID, BRANCH_ID, { page: 0 }), AdminShiftsGapValidationException);

    const res = await service.getShiftGaps(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(res.meta?.total, 0);
    assert.equal(res.meta?.limit, 25);

    const badPgSvc = new AdminShiftsGapService(ds, {
      computeShiftGaps: async () => { throw { driverError: { code: '22P02' } }; },
    } as unknown as AdminShiftsGapReadRepository);
    await assert.rejects(() => badPgSvc.getShiftGaps(LIB_ID), AdminShiftsGapValidationException);
  });

  it('repository uses explicit PG enum cast, tie-breaker, and mapper clamping', async () => {
    const sqls: string[] = [];
    let call = 0;
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        call += 1;
        if (call === 1) return [{ total: 2 }];
        return [
          { shift_id: 's1', branch_id: BRANCH_ID, shift_name: 'Morning', start_time: '06:00', end_time: '12:00', capacity: 40, occupied_seats: 30, monthly_price_minor: '150000' },
          { shift_id: 's2', branch_id: BRANCH_ID, shift_name: 'Night', start_time: '18:00', end_time: '23:00', capacity: 0, occupied_seats: 2 },
        ];
      },
    } as unknown as EntityManager;

    const repo = new AdminShiftsGapReadRepository(new AdminShiftsGapMapper());
    const res = await repo.computeShiftGaps(manager, LIB_ID, BRANCH_ID, 25, 0);
    assert.equal(res.total, 2);
    assert.equal(res.items[0].vacantSeats, 10);
    assert.equal(res.items[0].occupancyPercent, 75);
    assert.equal(res.items[0].monthlyPriceMinor, '150000');
    assert.equal(res.items[0].currency, 'INR');
    assert.equal(res.items[1].vacantSeats, 0);
    assert.equal(res.items[1].occupancyPercent, 0);
    assert.ok(sqls[1].includes("m.status = 'ACTIVE'::public.admin_members_status_enum"));
    assert.ok(sqls[1].includes('ORDER BY s.start_time ASC, s.id ASC'));
  });
});
