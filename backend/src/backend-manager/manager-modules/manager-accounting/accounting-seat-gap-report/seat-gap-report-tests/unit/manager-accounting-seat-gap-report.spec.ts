// RESPONSIBILITY: Behavioral unit tests covering BigInt revenue gap math, cross-branch join/scope guards, OCCUPIED seat conflict, audit/outbox, CSV safety, PaginationMeta, and RAG PII stripping (Rules 11, 101).

import 'reflect-metadata';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_SEAT_GAP_EVENTS, ManagerSeatGapStatus } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';
import { ManagerAccountingSeatGapReportCommandController } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-controllers/manager-accounting-seat-gap-report-command.controller.js';
import { UpdateManagerSeatGapStatusDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-dto/manager-accounting-seat-gap-report.dto.js';
import {
  ManagerAccountingSeatGapConflictException,
  ManagerAccountingSeatGapDatabaseUnavailableException,
  ManagerAccountingSeatGapForbiddenException,
  ManagerAccountingSeatGapNotFoundException,
  ManagerAccountingSeatGapTransactionFailedException,
  ManagerAccountingSeatGapValidationException,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-exceptions/manager-accounting-seat-gap-report.exceptions.js';
import {
  ManagerAccountingSeatGapReportMapper,
  escapeCsvCell,
  formatMinorToMajorCsv,
  parseSafeMinorBigInt,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-mappers/manager-accounting-seat-gap-report.mapper.js';
import { mapManagerAccountingSeatGapReportListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-mappers/manager-accounting-seat-gap-report-rag.mapper.js';
import { ManagerAccountingSeatGapReportReadRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report-read.repository.js';
import { ManagerAccountingSeatGapReportRepository } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.js';
import { ManagerAccountingSeatGapReportService } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-services/manager-accounting-seat-gap-report.service.js';
import { MANAGERACCOUNTINGSEATGAPREPORT_8_STATES } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-tests/fixtures/manager-accounting-seat-gap-report-8states.fixture.js';
import { createManagerAccountingSeatGapReportHarness } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-tests/harness/manager-accounting-seat-gap-report.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const SHIFT_ID = '55555555-5555-4555-8555-555555555555';
const SEAT_ID = '66666666-6666-4666-8666-666666666666';

function makeShiftRow(overrides: Record<string, unknown> = {}) {
  return {
    shift_id: SHIFT_ID,
    shift_name: 'Morning',
    branch_id: BRANCH_ID,
    timing: '06:00 - 12:00',
    total_capacity: 50,
    occupied_seats: 30,
    monthly_rate_minor: '150000',
    currency: 'INR',
    is_active: true,
    ...overrides,
  };
}

function makeService(em: EntityManager, isInitialized = true) {
  const ds = {
    isInitialized,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em),
  } as unknown as DataSource;
  return new ManagerAccountingSeatGapReportService(
    ds,
    new ManagerAccountingSeatGapReportReadRepository(),
    new ManagerAccountingSeatGapReportRepository(),
  );
}

describe('ManagerAccountingSeatGapReport behavioral unit suite', () => {
  it('provides 8 canonical states, harness pagination, and PII-stripped RAG projection', () => {
    assert.equal(Object.keys(MANAGERACCOUNTINGSEATGAPREPORT_8_STATES).length, 8);
    const meta = createManagerAccountingSeatGapReportHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);

    const rag = mapManagerAccountingSeatGapReportListToRag([
      { id: SEAT_ID, name: 'Lead A', phone: '9999999999', libraryId: LIB_ID, branchId: BRANCH_ID },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-accounting-seat-gap-report');
    assert.equal('phone' in rag[0].metadata, false);
    assert.equal('name' in rag[0].metadata, false);
    assert.equal('libraryId' in rag[0].metadata, false);
    assert.equal('branchId' in rag[0].metadata, false);
  });

  it('computes BigInt revenue gap accurately, surfaces overbooking >100%, formats major CSV units, and sanitizes formulas', () => {
    const mapped = ManagerAccountingSeatGapReportMapper.toDomain(makeShiftRow({ total_capacity: 40, occupied_seats: 10, monthly_rate_minor: '100000000', unassigned_branch_seats: 3 }));
    assert.equal(mapped.vacantSeats, 30);
    assert.equal(mapped.overbookedCount, 0);
    assert.equal(mapped.unassignedBranchSeats, 3);
    assert.equal(mapped.occupancyPct, 25);
    assert.equal(mapped.actualRevenueMinor, 1000000000);
    assert.equal(mapped.potentialRevenueMinor, 4000000000);
    assert.equal(mapped.revenueGapMinor, 3000000000);

    const overbooked = ManagerAccountingSeatGapReportMapper.toDomain(makeShiftRow({ total_capacity: 20, occupied_seats: 25, monthly_rate_minor: '100000' }));
    assert.equal(overbooked.vacantSeats, 0);
    assert.equal(overbooked.overbookedCount, 5);
    assert.equal(overbooked.occupancyPct, 125);
    assert.equal(overbooked.revenueGapMinor, 0);

    assert.equal(formatMinorToMajorCsv(150050, 'INR'), '1500.50');
    assert.equal(formatMinorToMajorCsv(1500, 'JPY'), '1500');
    assert.throws(() => parseSafeMinorBigInt(BigInt('9999999999999999999'), 'revenueGapMinor'), ManagerAccountingSeatGapValidationException);
    assert.equal(escapeCsvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
    assert.equal(escapeCsvCell('  =1+1'), `"'  =1+1"`);
  });

  it('normalizes status DTO via class-validator enum', async () => {
    const ok = plainToInstance(UpdateManagerSeatGapStatusDto, { status: ' MAINTENANCE ' });
    assert.equal((await validate(ok)).length, 0);
    assert.equal(ok.status, ManagerSeatGapStatus.MAINTENANCE);

    const bad = plainToInstance(UpdateManagerSeatGapStatusDto, { status: 'occupied' });
    assert.equal((await validate(bad)).some((e) => e.property === 'status'), true);
  });

  it('enforces branch-scoped member join, PaginationMeta totalPages=0, branch spoofing denial, and fail-closed errors', async () => {
    const calls: Array<{ sql: string }> = [];
    const em = {
      query: async (sql: string) => {
        calls.push({ sql });
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    const res = await svc.getReport(LIB_ID, undefined, { page: 1, limit: 10 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(res.meta?.totalPages, 0);
    const reportSql = calls.find((c) => c.sql.includes('FROM public.admin_shifts sh') && !c.sql.includes('COUNT(*)::int AS total'))?.sql ?? '';
    assert.match(reportSql, /m\.branch_id = sh\.branch_id/);
    assert.match(reportSql, /m\.expiry_date >= \$\d+::date/);
    assert.match(reportSql, /FROM public\.admin_seats/);
    assert.match(reportSql, /unassigned_branch_seats/);
    assert.match(reportSql, /ORDER BY sh\.start_time ASC, sh\.id ASC/);

    await assert.rejects(
      () => svc.getReport(LIB_ID, OTHER_BRANCH_ID, {}, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingSeatGapForbiddenException,
    );
    await assert.rejects(
      () => makeService({} as EntityManager, false).getReport(LIB_ID),
      ManagerAccountingSeatGapDatabaseUnavailableException,
    );
    await assert.rejects(
      () => makeService({ query: async () => { throw new Error('pg fail'); } } as unknown as EntityManager).listMatchingLeads(LIB_ID),
      ManagerAccountingSeatGapTransactionFailedException,
    );
  });

  it('blocks toggling OCCUPIED, EXPIRING, or BROKEN seats and shifts with active members (409 CONFLICT)', async () => {
    const emOcc = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.admin_shifts')) return [];
        if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_ID, branchId: BRANCH_ID, status: 'OCCUPIED' }];
        return [];
      },
    } as unknown as EntityManager;

    await assert.rejects(
      () => makeService(emOcc).updateStatus(LIB_ID, SEAT_ID, 'maintenance', { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      (err: unknown) =>
        err instanceof ManagerAccountingSeatGapConflictException &&
        err.getStatus() === HttpStatus.CONFLICT &&
        err.errorCode === 'ACCOUNTING.SEAT_GAP.SEAT_OCCUPIED',
    );

    const emBroken = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.admin_shifts')) return [];
        if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_ID, branchId: BRANCH_ID, status: 'BROKEN' }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emBroken).updateStatus(LIB_ID, SEAT_ID, 'vacant', { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      (err: unknown) => err instanceof ManagerAccountingSeatGapConflictException && err.getStatus() === HttpStatus.CONFLICT,
    );

    const emActiveShift = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID, branchId: BRANCH_ID, active: true }];
        if (sql.includes('FROM public.admin_members')) return [{ active_count: 4 }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emActiveShift).updateStatus(LIB_ID, SHIFT_ID, 'maintenance', { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      (err: unknown) => err instanceof ManagerAccountingSeatGapConflictException && err.getStatus() === HttpStatus.CONFLICT,
    );

    const emMiss = { query: async () => [] } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emMiss).updateStatus(LIB_ID, SEAT_ID, 'vacant', { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAccountingSeatGapNotFoundException,
    );
  });

  it('toggles shift and free seat with enum cast, branch scoping, audit_logs, and registered outbox_events', async () => {
    const shiftCalls: Array<{ sql: string; params: unknown[] }> = [];
    const emShift = {
      query: async (sql: string, params: unknown[] = []) => {
        shiftCalls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_shifts')) return [{ id: SHIFT_ID, branchId: BRANCH_ID, active: true }];
        if (sql.includes('FROM public.admin_members')) return [{ active_count: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const ctrlShift = new ManagerAccountingSeatGapReportCommandController(makeService(emShift));
    const shiftRes = await ctrlShift.updateStatus(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      SHIFT_ID,
      { status: ManagerSeatGapStatus.MAINTENANCE },
    );
    assert.deepEqual(shiftRes.data, { id: SHIFT_ID, status: 'maintenance' });
    assert.equal(shiftCalls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'))?.params[2], MANAGER_SEAT_GAP_EVENTS.SHIFT_UPDATED);

    const seatCalls: Array<{ sql: string; params: unknown[] }> = [];
    const emSeat = {
      query: async (sql: string, params: unknown[] = []) => {
        seatCalls.push({ sql, params });
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_shifts')) return [];
        if (sql.includes('FROM public.admin_seats')) return [{ id: SEAT_ID, branchId: BRANCH_ID, status: 'FREE' }];
        if (sql.includes('UPDATE public.admin_seats')) return [[{ id: SEAT_ID }]];
        return [];
      },
    } as unknown as EntityManager;
    const seatRes = await makeService(emSeat).updateStatus(LIB_ID, SEAT_ID, 'maintenance', { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.deepEqual(seatRes.data, { id: SEAT_ID, status: 'maintenance' });
    const updSeat = seatCalls.find((c) => c.sql.includes('UPDATE public.admin_seats'));
    assert.match(updSeat?.sql ?? '', /::public\.admin_seats_status_enum/);
    assert.match(updSeat?.sql ?? '', /NOT IN \('OCCUPIED', 'EXPIRING', 'BROKEN'\)/);
    assert.equal((updSeat?.sql ?? '').includes('CURRENT_DATE'), false);
    assert.match(updSeat?.sql ?? '', /\$5::date/);
    assert.match(String(updSeat?.params[4] ?? ''), /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(seatCalls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'))?.params[2], MANAGER_SEAT_GAP_EVENTS.SEAT_STATUS_UPDATED);
  });

  it('exports multi-page formula-safe major-unit CSV and preserves NULL preferredShift in matching leads', async () => {
    let leadSql = '';
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('FROM public.libraries')) return [{ tz: 'Asia/Kolkata' }];
        if (sql.includes('FROM public.admin_shifts') && sql.includes('COUNT(*)::int AS total')) return [{ total: 101 }];
        if (sql.includes('FROM public.admin_shifts')) {
          const offset = Number(params[params.length - 1] ?? 0);
          if (offset === 0) return Array.from({ length: 100 }, (_, i) => makeShiftRow({ shift_id: `s-${i}`, shift_name: i === 0 ? '=EVIL()' : `Shift ${i}` }));
          return [makeShiftRow({ shift_id: 's-100', shift_name: 'Night', total_capacity: 20, occupied_seats: 25 })];
        }
        if (sql.includes('FROM public.admin_enquiries') && sql.includes('COUNT(*)')) return [{ total: 1 }];
        leadSql = sql;
        return [{ id: SEAT_ID, name: 'Lead 1', phone: '9999999999', preferredShift: null, status: 'NEW', enquiryDate: '2026-12-20', createdAt: '2026-12-20T00:00:00Z' }];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    const csv = await svc.exportCsv(LIB_ID, undefined, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(csv.data.count, 101);
    assert.equal(csv.data.totalMatching, 101);
    assert.equal(csv.data.truncated, false);
    assert.equal(csv.data.csv.startsWith('\uFEFFShift,Timing,Capacity,Occupied,Vacant,Overbooked,Occupancy %,Currency,Actual Revenue,Potential Revenue,Revenue Gap,Status\r\n'), true);
    assert.equal(csv.data.csv.includes(`"'=EVIL()"`), true);
    assert.equal(csv.data.csv.includes('45000.00,75000.00,30000.00'), true);
    assert.equal(csv.data.csv.includes(',5,125%,"INR",'), true);

    const leads = await svc.listMatchingLeads(LIB_ID, undefined, { page: 1, limit: 10 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(leadSql.includes("'Morning'"), false);
    assert.equal(leads.data[0].preferredShift, null);
    assert.equal(leads.meta?.total, 1);
    assert.equal(leads.meta?.totalPages, 1);
  });
});
