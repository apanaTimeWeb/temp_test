// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-seats-management (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSEATSMANAGEMENT_8_STATES } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-tests/fixtures/admin-seats-management-8states.fixture.js';
import { createAdminSeatsManagementHarness } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-tests/harness/admin-seats-management.harness.js';
import { mapAdminSeatsManagementListToRag } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management-rag.mapper.js';
import { AdminSeatsManagementMapper } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-mappers/admin-seats-management.mapper.js';
import { AdminSeatsManagementReadRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-read.repository.js';
import { AdminSeatsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-write.repository.js';
import { AdminSeatsManagementService } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-services/admin-seats-management.service.js';
import { AdminSeatsManagementValidationException } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-exceptions/admin-seats-management.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminSeatsManagement unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSEATSMANAGEMENT_8_STATES).length, 8);
    assert.equal(ADMINSEATSMANAGEMENT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSeatsManagementHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSeatsManagementListToRag(ADMINSEATSMANAGEMENT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-seats-management');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '12' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const mapper = new AdminSeatsManagementMapper();
    const service = new AdminSeatsManagementService(
      mockDs,
      new AdminSeatsManagementReadRepository(mapper),
      new AdminSeatsManagementWriteRepository(mapper),
    );

    await assert.rejects(() => service.listSeats(undefined), AdminSeatsManagementValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listSeats(libraryId, undefined, 'FREE', 2, 25, 'A-');
    assert.equal(res.meta?.total, 12);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 25);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
    assert.equal(queries[1]?.sql.includes('branch_name'), true);
    assert.equal(queries[1]?.sql.includes('assigned_to'), true);
  });

  it('creates, updates, and blocks deleting seats with active student assignments', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const seatId = '33333333-3333-4333-8333-333333333333';
    const sampleRow = {
      id: seatId,
      library_id: libraryId,
      branch_id: branchId,
      branch_name: 'Central Branch',
      seat_code: 'A-12',
      zone_label: 'Floor 1',
      shift_id: null,
      status: 'BROKEN',
      assigned_to: 'Aarav',
      maintenance_note: 'Chair hinge loose',
      last_maintenance_date: '2026-12-15',
      created_at: new Date('2026-12-01T00:00:00.000Z'),
    };
    const mockManager = {
      query: async (sql: string) => {
        if (sql.includes('INSERT INTO public.admin_seats') || sql.includes('UPDATE public.admin_seats')) return [sampleRow];
        if (sql.includes('FROM public.branches')) return [{ id: branchId }];
        if (sql.includes('FROM public.admin_members')) return [{ occupied: 1 }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = {
      isInitialized: true,
      manager: mockManager,
      transaction: async <T>(fn: (mgr: EntityManager) => Promise<T>) => fn(mockManager),
    } as unknown as DataSource;
    const mapper = new AdminSeatsManagementMapper();
    const service = new AdminSeatsManagementService(
      mockDs,
      new AdminSeatsManagementReadRepository(mapper),
      new AdminSeatsManagementWriteRepository(mapper),
    );

    const created = await service.createSeat(libraryId, { branchId, seatCode: 'a-12', zoneLabel: 'Floor 1' });
    assert.equal(created.data.seatCode, 'A-12');
    assert.equal(created.data.branchName, 'Central Branch');

    const updated = await service.updateSeat(libraryId, seatId, { status: 'BROKEN', lastMaintenanceDate: '2026-12-15' }, branchId);
    assert.equal(updated.data.status, 'BROKEN');
    assert.equal(updated.data.assignedTo, 'Aarav');

    await assert.rejects(() => service.deleteSeat(libraryId, seatId, branchId), AdminSeatsManagementValidationException);
  });
});
