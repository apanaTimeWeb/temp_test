// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG projection, BigInt revenue loss math, calendar-date validation, LIKE escaping, tenant_tz, and safe error mapping.

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import {
  AdminAccountingSeatGapDatabaseUnavailableException,
  AdminAccountingSeatGapInvalidDateRangeException,
  AdminAccountingSeatGapTransactionFailedException,
  AdminAccountingSeatGapValidationException,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/admin-accounting-seat-gap-report.exceptions.js';
import { mapAdminAccountingSeatGapReportListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-mappers/admin-accounting-seat-gap-report-rag.mapper.js';
import {
  AdminAccountingSeatGapReportMapper,
  escapeLikePattern,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-mappers/admin-accounting-seat-gap-report.mapper.js';
import { AdminAccountingSeatGapReportRepository } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-repositories/admin-accounting-seat-gap-report.repository.js';
import { AdminAccountingSeatGapReportService } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-services/admin-accounting-seat-gap-report.service.js';
import { ADMINACCOUNTINGSEATGAPREPORT_8_STATES } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-tests/fixtures/admin-accounting-seat-gap-report-8states.fixture.js';
import { createAdminAccountingSeatGapReportHarness } from '@/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-tests/harness/admin-accounting-seat-gap-report.harness.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminAccountingSeatGapReport unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINACCOUNTINGSEATGAPREPORT_8_STATES).length, 8);
    assert.equal(ADMINACCOUNTINGSEATGAPREPORT_8_STATES.empty.total, 0);
    const meta = createAdminAccountingSeatGapReportHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII/secrets in RAG projection and escapes LIKE wildcards', () => {
    const rag = mapAdminAccountingSeatGapReportListToRag([
      { totalGapSeats: 3, email: 'a@b.com', bankAccountNumber: '999', accessToken: 'tok' },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-accounting-seat-gap-report');
    assert.equal(rag[0].title, 'Seat Gap Report (3 seats)');
    const zeroRag = mapAdminAccountingSeatGapReportListToRag([{ totalGapSeats: 0 }]) as Array<{ title: string }>;
    assert.equal(zeroRag[0].title, 'Seat Gap Report (0 seats)');
    for (const k of ['email', 'bankAccountNumber', 'accessToken']) assert.equal(k in rag[0].metadata, false);
    assert.equal(escapeLikePattern('50%_off\\now'), '50\\%\\_off\\\\now');
  });

  it('maps vacant/maintenance seats with BigInt daily rate and revenue loss', () => {
    const mapped = AdminAccountingSeatGapReportMapper.toDomain([
      { seat_id: 's1', seat_code: 'A1', branch_id: BRANCH_ID, branch_name: 'Main', shift_id: null, shift_name: 'Morning', floor_label: 'F1', last_occupied_date: '2026-12-01', gap_days: 10, monthly_price_minor: '90000', seat_status: 'FREE', currency: 'INR' },
      { seat_id: 's2', seat_code: 'A2', branch_id: BRANCH_ID, branch_name: 'Main', shift_id: null, shift_name: 'Morning', floor_label: 'F1', last_occupied_date: '2026-12-01', gap_days: -2, monthly_price_minor: '90000', seat_status: 'BROKEN', currency: 'INR' },
    ]);
    assert.equal(mapped.vacantSeats, 1);
    assert.equal(mapped.maintenanceSeats, 1);
    assert.equal(mapped.totalRevenueLossMinor, '30000');
    assert.equal(mapped.rows[1]?.revenueLossMinor, '0');
  });

  it('rejects invalid UUID, status, impossible calendar date, inverted range, and unavailable DB', async () => {
    const service = new AdminAccountingSeatGapReportService(undefined, new AdminAccountingSeatGapReportRepository());
    await assert.rejects(() => service.getSeatGapReport(undefined), (e: unknown) => e instanceof AdminAccountingSeatGapValidationException);
    await assert.rejects(() => service.getSeatGapReport(LIBRARY_ID, BRANCH_ID, undefined, 'invalid'), (e: unknown) => e instanceof AdminAccountingSeatGapValidationException);
    await assert.rejects(() => service.getSeatGapReport(LIBRARY_ID, BRANCH_ID, undefined, undefined, undefined, '2026-02-31'), (e: unknown) => e instanceof AdminAccountingSeatGapValidationException);
    await assert.rejects(() => service.getSeatGapReport(LIBRARY_ID, BRANCH_ID, undefined, undefined, undefined, '2026-12-31', '2026-12-01'), (e: unknown) => e instanceof AdminAccountingSeatGapInvalidDateRangeException);
    await assert.rejects(() => service.getSeatGapReport(LIBRARY_ID, BRANCH_ID), (e: unknown) => e instanceof AdminAccountingSeatGapDatabaseUnavailableException);
  });

  it('uses tenant_tz, escapes shift & search LIKE wildcards, reuses endDate param, adds tie-breaker, aggregates full-set KPIs, and maps DB errors safely', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('GROUP BY currency')) {
          return [{ currency: 'INR', total_gap_seats: 1, vacant_seats: 1, maintenance_seats: 0, total_revenue_loss_minor: '30000' }];
        }
        return [{ seat_id: 's1', seat_code: 'S-101', branch_id: BRANCH_ID, branch_name: 'Main', shift_id: null, shift_name: 'Morning', floor_label: 'Floor 1', last_occupied_date: '2026-12-01', gap_days: 10, monthly_price_minor: '90000', seat_status: 'FREE', currency: 'INR' }];
      },
    } as unknown as EntityManager;
    const service = new AdminAccountingSeatGapReportService({ isInitialized: true, manager } as unknown as DataSource, new AdminAccountingSeatGapReportRepository());

    const res = await service.getSeatGapReport(LIBRARY_ID, BRANCH_ID, 'Morn%', 'vacant', 'Floor_1', '2026-12-01', '2026-12-15');
    assert.equal(res.data.totalRevenueLossMinor, '30000');
    const c = calls[0];
    assert.ok(c?.sql.includes('WITH tenant_tz AS'));
    assert.ok(c?.sql.includes('currency_ref AS'));
    assert.ok(c?.sql.includes('shist AS'));
    assert.ok(c?.sql.includes('public.manager_seat_allocation_history'));
    assert.ok(c?.sql.includes('s.last_maintenance_date'));
    assert.ok(c?.sql.includes('s.created_at AT TIME ZONE tenant_tz.tz'));
    assert.equal(c?.sql.includes('s.updated_at AT TIME ZONE tenant_tz.tz'), false);
    assert.ok(c?.sql.includes('$3::text'));
    assert.equal(c?.sql.includes("'INR'"), false);
    assert.ok(c?.sql.includes('s.status::text = ANY('));
    assert.ok(c?.sql.includes("ESCAPE '\\'"));
    assert.ok(c?.sql.includes('ORDER BY gap_days DESC,'));
    assert.ok(c?.sql.includes("REGEXP_REPLACE(seat_code, '[0-9]+$', '')"));
    assert.ok(c?.sql.includes('seat_code ASC, seat_id ASC'));
    assert.ok(c?.sql.includes('AND seat_id IS NOT NULL'));
    assert.ok(c?.sql.includes("status::text IN ('EXPIRED', 'SUSPENDED', 'BLOCKED', 'LEFT', 'ALUMNI', 'INACTIVE')"));
    assert.ok(c?.sql.includes('AND expiry_date <= (NOW() AT TIME ZONE tenant_tz.tz)::date'));
    assert.ok(c?.sql.includes('LEAST(lm.max_expiry_date::date, (NOW() AT TIME ZONE tenant_tz.tz)::date)'));
    assert.ok(c?.sql.includes('LEAST(shist.max_released_date::date, (NOW() AT TIME ZONE tenant_tz.tz)::date)'));
    assert.equal(c?.params?.filter((p) => p === BRANCH_ID).length, 1);
    assert.ok(c?.params?.includes('INR'));
    assert.ok(c?.params?.includes('morn\\% %'));
    assert.ok(c?.params?.includes('%Floor\\_1%'));
    assert.equal(c?.params?.filter((p) => p === '2026-12-15').length, 1);
    assert.ok(calls.some((q) => q.sql.includes('GROUP BY currency') && !q.sql.includes('OFFSET $')));

    const badUuidMgr = { query: async () => { throw Object.assign(new Error('SQL'), { code: '22P02' }); } } as unknown as EntityManager;
    const rawMgr = { query: async () => { throw new Error('postgres://secret-leak'); } } as unknown as EntityManager;
    await assert.rejects(() => new AdminAccountingSeatGapReportService({ isInitialized: true, manager: badUuidMgr } as unknown as DataSource, new AdminAccountingSeatGapReportRepository()).getSeatGapReport(LIBRARY_ID), (e: unknown) => e instanceof AdminAccountingSeatGapValidationException);
    await assert.rejects(
      () => new AdminAccountingSeatGapReportService({ isInitialized: true, manager: rawMgr } as unknown as DataSource, new AdminAccountingSeatGapReportRepository()).getSeatGapReport(LIBRARY_ID),
      (e: unknown) => e instanceof AdminAccountingSeatGapTransactionFailedException && !String(e.getResponse()).includes('secret-leak'),
    );
  });

  it('groups mixed-currency losses into totalsByCurrency (AD-U27-B05) and resolves week preset in tenant_tz (AD-U27-B14)', async () => {
    const mixed = AdminAccountingSeatGapReportMapper.toDomain([
      { seat_id: 's1', seat_code: 'A1', branch_id: BRANCH_ID, branch_name: 'Main', shift_id: null, shift_name: 'Morning', floor_label: 'F1', last_occupied_date: '2026-12-01', gap_days: 10, monthly_price_minor: '90000', seat_status: 'FREE', currency: 'INR' },
      { seat_id: 's2', seat_code: 'A2', branch_id: BRANCH_ID, branch_name: 'Main', shift_id: null, shift_name: 'Morning', floor_label: 'F1', last_occupied_date: '2026-12-01', gap_days: 10, monthly_price_minor: '60000', seat_status: 'BROKEN', currency: 'USD' },
    ]);
    assert.equal(mixed.totalRevenueLossMinor, '30000');
    assert.equal(mixed.totalsByCurrency?.length, 2);
    assert.deepEqual(
      mixed.totalsByCurrency,
      [
        { currency: 'INR', totalGapSeats: 1, vacantSeats: 1, maintenanceSeats: 0, totalRevenueLossMinor: '30000' },
        { currency: 'USD', totalGapSeats: 1, vacantSeats: 0, maintenanceSeats: 1, totalRevenueLossMinor: '20000' },
      ],
    );

    const calls: string[] = [];
    const mgr = { query: async (sql: string) => { calls.push(sql); return []; } } as unknown as EntityManager;
    const svc = new AdminAccountingSeatGapReportService({ isInitialized: true, manager: mgr } as unknown as DataSource, new AdminAccountingSeatGapReportRepository());
    await svc.getSeatGapReport(LIBRARY_ID, BRANCH_ID, undefined, undefined, undefined, undefined, undefined, 'week');
    assert.match(calls[0] ?? '', /date_trunc\('week', \(NOW\(\) AT TIME ZONE tenant_tz\.tz\)::date::timestamp\)::date/);
  });
});
