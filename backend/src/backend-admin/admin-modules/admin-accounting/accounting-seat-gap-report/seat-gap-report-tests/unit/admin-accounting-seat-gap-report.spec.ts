// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-accounting-seat-gap-report (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import { AdminAccountingSeatGapValidationException } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/admin-accounting-seat-gap-report.exceptions.js';
import { AdminAccountingSeatGapReportRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-repositories/admin-accounting-seat-gap-report.repository.js';
import { AdminAccountingSeatGapReportService } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-services/admin-accounting-seat-gap-report.service.js';
import { ADMINACCOUNTINGSEATGAPREPORT_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-tests/fixtures/admin-accounting-seat-gap-report-8states.fixture.js';
import { createAdminAccountingSeatGapReportHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-tests/harness/admin-accounting-seat-gap-report.harness.js';
import { mapAdminAccountingSeatGapReportListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-mappers/admin-accounting-seat-gap-report-rag.mapper.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminAccountingSeatGapReport unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGSEATGAPREPORT_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGSEATGAPREPORT_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminAccountingSeatGapReportHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminAccountingSeatGapReportListToRag(ADMINACCOUNTINGSEATGAPREPORT_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-accounting-seat-gap-report');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('validates status filter and computes minor-unit daily rate and revenue loss with tenant predicates', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        return [
          {
            seat_id: '33333333-3333-4333-8333-333333333333',
            seat_code: 'S-101',
            branch_id: BRANCH_ID,
            branch_name: 'Main',
            shift_id: null,
            shift_name: 'Morning',
            floor_label: 'Floor 1',
            last_occupied_date: '2026-12-01',
            gap_days: 10,
            monthly_price_minor: '90000',
            seat_status: 'FREE',
          },
        ];
      },
    } as unknown as EntityManager;

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminAccountingSeatGapReportService(ds, new AdminAccountingSeatGapReportRepository());

    await assert.rejects(
      () => service.getSeatGapReport(LIBRARY_ID, BRANCH_ID, undefined, 'invalid'),
      (err: unknown) => err instanceof AdminAccountingSeatGapValidationException,
    );

    const res = await service.getSeatGapReport(LIBRARY_ID, BRANCH_ID, 'Morning', 'vacant');
    assert.equal(res.data.vacantSeats, 1);
    assert.equal(res.data.totalRevenueLossMinor, '30000');
    assert.equal(calls[0]?.params?.[0], LIBRARY_ID);
    assert.equal(calls[0]?.params?.[1], BRANCH_ID);

    await assert.rejects(
      () => service.getSeatGapReport(LIBRARY_ID, BRANCH_ID, undefined, undefined, undefined, '2026-12-31', '2026-12-01'),
      (err: unknown) => err instanceof AdminAccountingSeatGapValidationException,
    );

    await service.getSeatGapReport(LIBRARY_ID, BRANCH_ID, 'Morning', 'vacant', 'Floor 1', '2026-12-01', '2026-12-15');
    const filteredCall = calls[calls.length - 1];
    assert.ok(filteredCall?.params?.includes('%Floor 1%'));
    assert.ok(filteredCall?.sql.includes('GREATEST('));
  });

});
