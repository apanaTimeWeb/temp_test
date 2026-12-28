// RESPONSIBILITY: Behavioral unit tests covering PG enum fixes (UNDER_REPAIR/OPERATIONAL/OPEN->PENDING), width bounds, branch isolation, terminal/completed 409 guards, auto-expense, audit/outbox, CSV safety, and RAG PII stripping (Rules 11, 101).

import 'reflect-metadata';

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  MANAGER_ASSETS_MAINTENANCE_EVENTS,
  MANAGER_ASSET_STATUS_OPERATIONAL,
  MANAGER_ASSET_STATUS_UNDER_REPAIR,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';
import { ManagerAssetsMaintenanceCommandController } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-controllers/manager-assets-maintenance-command.controller.js';
import {
  CreateManagerAssetMaintenanceDto,
  ManagerAssetsMaintenanceQueryDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';
import {
  ManagerAssetsMaintenanceConflictException,
  ManagerAssetsMaintenanceDatabaseUnavailableException,
  ManagerAssetsMaintenanceForbiddenException,
  ManagerAssetsMaintenanceNotFoundException,
  ManagerAssetsMaintenanceTransactionFailedException,
  ManagerAssetsMaintenanceValidationException,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-exceptions/manager-assets-maintenance.exceptions.js';
import {
  escapeCsvCell,
  formatMinorToMajorCsv,
  parseSafeMinorInt,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-mappers/manager-assets-maintenance.mapper.js';
import { mapManagerAssetsMaintenanceListToRag } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-mappers/manager-assets-maintenance-rag.mapper.js';
import { ManagerAssetsMaintenanceReadRepository } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance-read.repository.js';
import { ManagerAssetsMaintenanceRepository } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.js';
import { ManagerAssetsMaintenanceService } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-services/manager-assets-maintenance.service.js';
import { MANAGERASSETSMAINTENANCE_8_STATES } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-tests/fixtures/manager-assets-maintenance-8states.fixture.js';
import { createManagerAssetsMaintenanceHarness } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-tests/harness/manager-assets-maintenance.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const ASSET_ID = '55555555-5555-4555-8555-555555555555';
const LOG_ID = '66666666-6666-4666-8666-666666666666';

function mockLogRow(overrides: Record<string, unknown> = {}) {
  return {
    id: LOG_ID,
    branchId: BRANCH_ID,
    assetId: ASSET_ID,
    assetCode: 'AST-001',
    assetName: 'AC Unit',
    locationWithinBranch: 'Hall 1',
    expenseId: null,
    issue: 'Cooling coil leak',
    reportedDate: '2026-12-21',
    scheduledDate: null,
    completedDate: null,
    vendorName: 'CoolTech',
    costMinor: '150000',
    currency: 'INR',
    status: 'PENDING',
    ...overrides,
  };
}

function makeService(em: EntityManager, isInitialized = true) {
  const readRepo = new ManagerAssetsMaintenanceReadRepository();
  const ds = {
    isInitialized,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(em),
  } as unknown as DataSource;
  return new ManagerAssetsMaintenanceService(ds, readRepo, new ManagerAssetsMaintenanceRepository(readRepo));
}

describe('ManagerAssetsMaintenance behavioral unit suite', () => {
  it('provides 8 canonical states, harness pagination, and PII-stripped RAG projection', () => {
    assert.equal(Object.keys(MANAGERASSETSMAINTENANCE_8_STATES).length, 8);
    assert.equal(createManagerAssetsMaintenanceHarness().buildMeta(50, 2, 25).totalPages, 2);

    const rag = mapManagerAssetsMaintenanceListToRag([
      { id: LOG_ID, assetName: 'AC Unit', email: 'a@b.com', libraryId: LIB_ID, branchId: BRANCH_ID, assetId: ASSET_ID, expenseId: 'e1' },
    ]) as Array<{ source: string; title: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-assets-maintenance');
    assert.equal(rag[0].title, 'AC Unit');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('libraryId' in rag[0].metadata, false);
    assert.equal('branchId' in rag[0].metadata, false);
    assert.equal('assetId' in rag[0].metadata, false);
    assert.equal('expenseId' in rag[0].metadata, false);
  });

  it('sanitizes CSV formula injection, formats major CSV units, and parses BigInt minor units safely', () => {
    assert.equal(escapeCsvCell('=SUM(A1)'), `"'=SUM(A1)"`);
    assert.equal(escapeCsvCell('  =SUM(A1)'), `"'  =SUM(A1)"`);
    assert.equal(formatMinorToMajorCsv(150050, 'INR'), '1500.50');
    assert.equal(formatMinorToMajorCsv(1500, 'JPY'), '1500');
    assert.equal(parseSafeMinorInt('3000000000', 'costMinor'), 3000000000);
    assert.throws(() => parseSafeMinorInt('9999999999999999999', 'costMinor'), ManagerAssetsMaintenanceValidationException);
  });

  it('enforces live PG issue width <= 255, sanitizes HTML, and normalizes status query', async () => {
    const bad = plainToInstance(CreateManagerAssetMaintenanceDto, { assetId: ASSET_ID, issue: 'X'.repeat(256) });
    assert.equal((await validate(bad)).some((e) => e.property === 'issue'), true);

    const ok = plainToInstance(CreateManagerAssetMaintenanceDto, { assetId: ASSET_ID, issue: '<b>Fan</b> broken' });
    assert.equal((await validate(ok)).length, 0);
    assert.equal(ok.issue, 'Fan broken');

    const q = plainToInstance(ManagerAssetsMaintenanceQueryDto, { status: 'in-progress' });
    assert.equal((await validate(q)).length, 0);
    assert.equal(q.status, 'IN_PROGRESS');
  });

  it('maps OPEN alias -> PENDING, returns PaginationMeta totalPages=0 when empty, forbids branch spoofing, and fails closed', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    const res = await svc.listLogs(LIB_ID, { status: 'OPEN', page: 1, limit: 10 }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(res.meta?.totalPages, 0);
    assert.match(calls[0].sql, /IN \('PENDING', 'OPEN'\)/);
    assert.match(calls[1].sql, /LEFT JOIN public\.admin_assets/);
    assert.match(calls[1].sql, /l\.cost_minor::text/);
    assert.match(calls[1].sql, /ORDER BY l\.reported_date DESC, l\.created_at DESC, l\.id DESC/);

    await assert.rejects(() => svc.listLogs(LIB_ID, { branchId: OTHER_BRANCH_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }), ManagerAssetsMaintenanceForbiddenException);
    await assert.rejects(() => makeService({} as EntityManager, false).listLogs(LIB_ID, {}), ManagerAssetsMaintenanceDatabaseUnavailableException);
    await assert.rejects(() => makeService({ query: async () => { throw new Error('db fail'); } } as unknown as EntityManager).listLogs(LIB_ID, {}), ManagerAssetsMaintenanceTransactionFailedException);
  });

  it('keeps asset operational on PENDING createLog, preserves autoPostToExpenses with zero initial cost, flips UNDER_REPAIR on IN_PROGRESS, and blocks RETIRED/DISPOSED assets with 409', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_assets') && sql.includes('FOR UPDATE')) return [{ id: ASSET_ID, branch_id: BRANCH_ID, currency: 'INR', status: 'OPERATIONAL' }];
        if (sql.includes('SELECT asset_id::text AS asset_id')) return [{ asset_id: ASSET_ID, branch_id: BRANCH_ID }];
        if (sql.includes('FOR UPDATE')) return [{ id: LOG_ID, branch_id: BRANCH_ID, asset_id: ASSET_ID, expense_id: null, issue: 'Leak', vendor_name: 'CoolTech', cost_minor: '0', currency: 'INR', status: 'PENDING', autoPostToExpenses: true }];
        if (sql.includes('FROM public.manager_asset_maintenance_logs l')) return [mockLogRow()];
        return [];
      },
    } as unknown as EntityManager;
    const ctrl = new ManagerAssetsMaintenanceCommandController(makeService(em));
    const res = await ctrl.createLog(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { assetId: ASSET_ID, issue: 'Leak', costMinor: 0, autoPostToExpenses: true });

    assert.equal(res.data.id, LOG_ID);
    const insLog = calls.find((c) => c.sql.includes('INSERT INTO public.manager_asset_maintenance_logs'));
    assert.equal(insLog?.params[13], true);
    assert.equal(calls.some((c) => c.sql.includes('UPDATE public.admin_assets')), false);
    assert.equal(calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'))?.params[2], MANAGER_ASSETS_MAINTENANCE_EVENTS.ASSET_UPDATED);

    await makeService(em).updateStatus(LIB_ID, LOG_ID, { status: 'IN_PROGRESS' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    const updAsset = calls.find((c) => c.sql.includes('UPDATE public.admin_assets'));
    assert.equal(updAsset?.params[2], MANAGER_ASSET_STATUS_UNDER_REPAIR);
    assert.match(updAsset?.sql ?? '', /::public\.admin_assets_status_enum/);

    const emRet = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        return [{ id: ASSET_ID, branch_id: BRANCH_ID, currency: 'INR', status: 'RETIRED' }];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emRet).createLog(LIB_ID, { assetId: ASSET_ID, issue: 'Fix' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      (err: unknown) => err instanceof ManagerAssetsMaintenanceConflictException && err.getStatus() === HttpStatus.CONFLICT && err.errorCode === 'ASSETS.MAINTENANCE.ASSET_TERMINAL',
    );
    await assert.rejects(
      () => makeService(emRet).createLog(LIB_ID, { assetId: ASSET_ID, issue: 'Fix', scheduledDate: '2026-12-20' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsMaintenanceValidationException,
    );
    const optCalls: string[] = [];
    const emOpt = { query: async (sql: string) => { optCalls.push(sql); return []; } } as unknown as EntityManager;
    await makeService(emOpt).listAssetOptions(LIB_ID, BRANCH_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.match(optCalls[0], /NOT IN \('RETIRED', 'DISPOSED'\)/);
  });

  it('counts OPEN tickets in countOpenTicketsForAsset and blocks deleting COMPLETED tickets (409)', async () => {
    let countSql = '';
    const em = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)::int AS cnt')) { countSql = sql; return [{ cnt: 1 }]; }
        if (sql.includes('FOR UPDATE')) return [{ id: LOG_ID, branchId: BRANCH_ID, assetId: ASSET_ID, status: 'COMPLETED' }];
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = new ManagerAssetsMaintenanceReadRepository();
    assert.equal(await readRepo.countOpenTicketsForAsset(em, LIB_ID, ASSET_ID), 1);
    assert.match(countSql, /'OPEN'::public\.manager_asset_maintenance_logs_status_enum/);
    assert.match(countSql, /'PENDING'::public\.manager_asset_maintenance_logs_status_enum/);
    assert.match(countSql, /'IN_PROGRESS'::public\.manager_asset_maintenance_logs_status_enum/);
    await assert.rejects(
      () => makeService(em).deleteLog(LIB_ID, LOG_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      (err: unknown) => err instanceof ManagerAssetsMaintenanceConflictException && err.errorCode === 'ASSETS.MAINTENANCE.ALREADY_COMPLETED',
    );
  });

  it('completes ticket restoring asset to OPERATIONAL, auto-logs expense with enum casts, blocks COMPLETED re-edit, and deletes within branch', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('SELECT asset_id::text AS asset_id')) return [{ asset_id: ASSET_ID, branch_id: BRANCH_ID }];
        if (sql.includes('FROM public.admin_assets') && sql.includes('FOR UPDATE')) return [{ id: ASSET_ID }];
        if (sql.includes('FROM public.manager_asset_maintenance_logs') && sql.includes('FOR UPDATE') && !sql.includes('issue')) return [{ id: LOG_ID, branchId: BRANCH_ID, assetId: ASSET_ID, status: 'PENDING' }];
        if (sql.includes('FOR UPDATE')) return [{ id: LOG_ID, branch_id: BRANCH_ID, asset_id: ASSET_ID, expense_id: null, issue: 'Leak', vendor_name: 'V'.repeat(150), cost_minor: '150000', currency: 'INR', status: 'IN_PROGRESS' }];
        if (sql.includes('FROM public.manager_asset_maintenance_logs l')) return [mockLogRow({ status: 'COMPLETED', expenseId: '77777777-7777-4777-8777-777777777777' })];
        if (sql.includes('deleted_at = NOW()')) return [[{ id: LOG_ID, branchId: BRANCH_ID, assetId: ASSET_ID, status: 'PENDING' }]];
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    await assert.rejects(
      () => svc.updateStatus(LIB_ID, LOG_ID, { status: 'COMPLETED', costMinor: 150000 }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      (err: unknown) => err instanceof ManagerAssetsMaintenanceValidationException && err.errorCode === 'ASSETS.MAINTENANCE.VALIDATION_FAILED',
    );
    await svc.updateStatus(LIB_ID, LOG_ID, { status: 'COMPLETED', costMinor: 150000, mode: 'CASH' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    const assetLockIdx = calls.findIndex((c) => c.sql.includes('FROM public.admin_assets') && c.sql.includes('FOR UPDATE'));
    const logLockIdx = calls.findIndex((c) => c.sql.includes('FROM public.manager_asset_maintenance_logs') && c.sql.includes('FOR UPDATE'));
    assert.ok(assetLockIdx >= 0 && logLockIdx > assetLockIdx);
    assert.equal(calls.find((c) => c.sql.includes('UPDATE public.admin_assets'))?.params[2], MANAGER_ASSET_STATUS_OPERATIONAL);
    const insExp = calls.find((c) => c.sql.includes('INSERT INTO public.admin_expenses'));
    assert.ok(insExp);
    assert.match(insExp.sql, /::public\.admin_expenses_mode_enum/);
    assert.match(insExp.sql, /::public\.admin_expenses_status_enum/);
    assert.equal(insExp.params[7], ACTOR_ID);
    assert.equal(String(insExp.params[8]).length, 120);

    const outboxes = calls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params[2]);
    assert.deepEqual(outboxes, [MANAGER_ASSETS_MAINTENANCE_EVENTS.ASSET_UPDATED, MANAGER_ASSETS_MAINTENANCE_EVENTS.EXPENSE_CREATED]);

    const del = await svc.deleteLog(LIB_ID, LOG_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.deepEqual(del.data, { id: LOG_ID, deleted: true });

    const emDone = {
      query: async (sql: string) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        return [{ id: LOG_ID, branch_id: BRANCH_ID, asset_id: ASSET_ID, expense_id: null, issue: 'X', vendor_name: null, cost_minor: '0', currency: 'INR', status: 'COMPLETED' }];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emDone).updateStatus(LIB_ID, LOG_ID, { status: 'PENDING' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      (err: unknown) => err instanceof ManagerAssetsMaintenanceConflictException && err.errorCode === 'ASSETS.MAINTENANCE.ALREADY_COMPLETED',
    );
    await assert.rejects(
      () => makeService({ query: async () => [] } as unknown as EntityManager).deleteLog(LIB_ID, LOG_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsMaintenanceNotFoundException,
    );
  });

  it('normalizes BANK_TRANSFER auto-expense mode -> BANK and handles non-UUID actor without PG 22P02 (AD-U25-B05)', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('SELECT asset_id::text AS asset_id')) return [{ asset_id: ASSET_ID, branch_id: BRANCH_ID }];
        if (sql.includes('FROM public.admin_assets') && sql.includes('FOR UPDATE')) return [{ id: ASSET_ID }];
        if (sql.includes('FOR UPDATE')) return [{ id: LOG_ID, branch_id: BRANCH_ID, asset_id: ASSET_ID, expense_id: null, issue: 'Fix', vendor_name: null, cost_minor: '50000', currency: 'INR', status: 'PENDING' }];
        if (sql.includes('FROM public.manager_asset_maintenance_logs l')) return [mockLogRow({ status: 'COMPLETED' })];
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = new ManagerAssetsMaintenanceReadRepository();
    const repo = new ManagerAssetsMaintenanceRepository(readRepo);
    await repo.updateStatus(em, LIB_ID, LOG_ID, 'COMPLETED' as never, 50000, 'non-uuid-actor', '2026-12-21', BRANCH_ID, 'BANK_TRANSFER');
    assert.equal(calls.some((c) => c.sql.includes('FROM public.users')), false);
    const insExp = calls.find((c) => c.sql.includes('INSERT INTO public.admin_expenses'));
    assert.equal(insExp?.params[7], 'System');
    assert.equal(insExp?.params[10], null);
    assert.equal(insExp?.params[12], 'BANK');
    assert.equal(insExp?.params[13], false);
  });

  it('respects autoPostToExpenses=false, sets is_petty_cash_request=true, stores UUID in requested_by, and blocks deleting linked expense logs', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('SELECT asset_id::text AS asset_id')) return [{ asset_id: ASSET_ID, branch_id: BRANCH_ID }];
        if (sql.includes('FROM public.admin_assets') && sql.includes('FOR UPDATE')) return [{ id: ASSET_ID }];
        if (sql.includes('FROM public.users')) return [{ name: 'Anand Manager' }];
        if (sql.includes('FOR UPDATE')) return [{ id: LOG_ID, branch_id: BRANCH_ID, asset_id: ASSET_ID, expense_id: null, issue: 'Coil', vendor_name: null, cost_minor: '80000', currency: 'INR', status: 'IN_PROGRESS' }];
        if (sql.includes('FROM public.manager_asset_maintenance_logs l')) return [mockLogRow({ status: 'COMPLETED' })];
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    // Case 1: autoPostToExpenses = false skips admin_expenses insert
    await svc.updateStatus(LIB_ID, LOG_ID, { status: 'COMPLETED', costMinor: 80000, autoPostToExpenses: false }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.admin_expenses')), false);

    // Case 2: autoPostToExpenses = true + isPettyCashRequest = true stores UUID requested_by and display paid_by
    await svc.updateStatus(LIB_ID, LOG_ID, { status: 'COMPLETED', costMinor: 80000, mode: 'CASH', autoPostToExpenses: true, isPettyCashRequest: true }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    const insExp = calls.find((c) => c.sql.includes('INSERT INTO public.admin_expenses'));
    assert.ok(insExp);
    assert.equal(insExp.params[7], 'Anand Manager');
    assert.equal(insExp.params[10], ACTOR_ID);
    assert.equal(insExp.params[13], true);

    // Case 3: Deleting non-completed log that has an expenseId is blocked with 409
    const emLinked = {
      query: async (sql: string) => {
        if (sql.includes('FOR UPDATE')) return [{ id: LOG_ID, branchId: BRANCH_ID, assetId: ASSET_ID, expenseId: '77777777-7777-4777-8777-777777777777', status: 'PENDING' }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emLinked).deleteLog(LIB_ID, LOG_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsMaintenanceConflictException,
    );
  });

  it('computes SQL-aggregated maintenance KPIs', async () => {
    const em = {
      query: async (sql: string) => {
        if (sql.includes('completed_cost_minor')) {
          return [{ total_logs: 5, pending_count: 2, in_progress_count: 1, completed_count: 2, completed_cost_minor: '420000', currency: 'INR' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const kpis = await makeService(em).getKpis(LIB_ID, BRANCH_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(kpis.data.totalLogs, 5);
    assert.equal(kpis.data.completedCount, 2);
    assert.equal(kpis.data.completedCostMinor, '420000');
  });

  it('exports multi-page formula-safe CSV', async () => {
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('COUNT(*)')) return [{ total: 101 }];
        const offset = Number(params[params.length - 1] ?? 0);
        if (offset === 0) return Array.from({ length: 100 }, (_, i) => mockLogRow({ id: `m-${i}`, issue: i === 0 ? '=EVIL()' : 'Issue' }));
        return [mockLogRow({ id: 'm-100', issue: 'Final' })];
      },
    } as unknown as EntityManager;
    const csv = await makeService(em).exportCsv(LIB_ID, {}, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(csv.data.count, 101);
    assert.equal(csv.data.totalMatching, 101);
    assert.equal(csv.data.truncated, false);
    assert.equal(csv.data.filename, 'manager-asset-maintenance-2026-12-21.csv');
    assert.equal(csv.data.csv.startsWith('\uFEFFAsset Code,Asset Name,Issue,Reported Date,Scheduled Date,Completed Date,Vendor,Currency,Cost,Status\r\n'), true);
    assert.equal(csv.data.csv.includes(`"'=EVIL()"`), true);
    assert.equal(csv.data.csv.includes(',"INR",1500.00,'), true);
  });

  it('persists priority and maintenanceType on createLog and maps them lowercase in domain output', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-27' }];
        if (sql.includes('FROM public.admin_assets') && sql.includes('FOR UPDATE')) {
          return [{ id: ASSET_ID, branch_id: BRANCH_ID, currency: 'INR', status: 'OPERATIONAL' }];
        }
        if (sql.includes('FROM public.manager_asset_maintenance_logs l')) {
          return [mockLogRow({ priority: 'EMERGENCY', maintenanceType: 'BREAKDOWN' })];
        }
        return [];
      },
    } as unknown as EntityManager;
    const created = await makeService(em).createLog(
      LIB_ID,
      { assetId: ASSET_ID, issue: 'AC compressor failed', priority: 'EMERGENCY', maintenanceType: 'BREAKDOWN', costMinor: 50000 },
      { actorId: ACTOR_ID, branchId: BRANCH_ID },
    );
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.manager_asset_maintenance_logs'));
    assert.equal(ins?.params[11], 'EMERGENCY');
    assert.equal(ins?.params[12], 'BREAKDOWN');
    assert.equal(created.data.priority, 'emergency');
    assert.equal(created.data.maintenanceType, 'breakdown');
  });

  it('filters listLogs by priority and maintenanceType with parameterized SQL', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        return [mockLogRow({ priority: 'URGENT', maintenanceType: 'INSPECTION' })];
      },
    } as unknown as EntityManager;
    const dto = plainToInstance(ManagerAssetsMaintenanceQueryDto, { priority: 'urgent', maintenanceType: 'inspection' });
    assert.equal((await validate(dto)).length, 0);
    await makeService(em).listLogs(LIB_ID, dto, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.match(calls[0].sql, /l\.priority = \$\d+::text/);
    assert.match(calls[0].sql, /l\.maintenance_type = \$\d+::text/);
    assert.equal(calls[0].params.includes('URGENT'), true);
    assert.equal(calls[0].params.includes('INSPECTION'), true);
  });
});
