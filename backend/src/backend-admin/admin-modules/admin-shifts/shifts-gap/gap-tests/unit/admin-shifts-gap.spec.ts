// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-shifts-gap (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSHIFTSGAP_8_STATES } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-tests/fixtures/admin-shifts-gap-8states.fixture.js';
import { createAdminShiftsGapHarness } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-tests/harness/admin-shifts-gap.harness.js';
import { mapAdminShiftsGapListToRag } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-mappers/admin-shifts-gap-rag.mapper.js';
import { AdminShiftsGapReadRepository } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-repositories/admin-shifts-gap-read.repository.js';
import { AdminShiftsGapService } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-services/admin-shifts-gap.service.js';
import { AdminShiftsGapValidationException } from '@/backend-admin/admin-modules/admin-shifts/shifts-gap/gap-exceptions/admin-shifts-gap.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminShiftsGap unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSHIFTSGAP_8_STATES).length, 8);
    assert.equal(ADMINSHIFTSGAP_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminShiftsGapHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminShiftsGapListToRag(ADMINSHIFTSGAP_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-shifts-gap');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('getShiftGaps validates UUID/pagination and returns canonical meta', async () => {
    const readRepo = {
      computeShiftGaps: async () => ({ items: [], total: 0 }),
    } as unknown as AdminShiftsGapReadRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminShiftsGapService(ds, readRepo);

    await assert.rejects(() => service.getShiftGaps('bad'), AdminShiftsGapValidationException);
    await assert.rejects(() => service.getShiftGaps(LIB_ID, BRANCH_ID, { page: 0 }), AdminShiftsGapValidationException);

    const res = await service.getShiftGaps(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(res.success, true);
    assert.equal(res.meta?.total, 0);
    assert.equal(res.meta?.limit, 25);
  });

  it('repository computeShiftGaps calculates vacantSeats and occupancyPercent with boundary clamping', async () => {
    let call = 0;
    const manager = {
      query: async () => {
        call += 1;
        if (call === 1) return [{ total: 2 }];
        return [
          { shift_id: 's1', branch_id: BRANCH_ID, shift_name: 'Morning', start_time: '06:00', end_time: '12:00', capacity: 40, occupied_seats: 30 },
          { shift_id: 's2', branch_id: BRANCH_ID, shift_name: 'Night', start_time: '18:00', end_time: '23:00', capacity: 0, occupied_seats: 2 },
        ];
      },
    } as unknown as EntityManager;

    const repo = new AdminShiftsGapReadRepository();
    const res = await repo.computeShiftGaps(manager, LIB_ID, BRANCH_ID, 25, 0);
    assert.equal(res.total, 2);
    assert.equal(res.items[0].vacantSeats, 10);
    assert.equal(res.items[0].occupancyPercent, 75);
    assert.equal(res.items[0].currency, 'INR');
    assert.equal(res.items[1].vacantSeats, 0);
    assert.equal(res.items[1].occupancyPercent, 0);
  });

  it('uses shiftId and shiftName in RAG projection and strips extended PII keys', () => {
    const rag = mapAdminShiftsGapListToRag([
      {
        shiftId: 'shift-1',
        shiftName: 'Early Bird',
        branchId: BRANCH_ID,
        contactEmail: 'staff@lib.test',
        ipAddress: '192.168.1.10',
        vacantSeats: 8,
      },
    ]) as Array<{ id: string; title: string; metadata: Record<string, unknown> }>;

    assert.equal(rag[0].id, 'shift-1');
    assert.equal(rag[0].title, 'Early Bird');
    assert.equal('contactEmail' in rag[0].metadata, false);
    assert.equal('ipAddress' in rag[0].metadata, false);
  });
});
