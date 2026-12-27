// RESPONSIBILITY: Behavioral unit tests covering 8 states, DTO bounds, enum aliases, branch isolation, audit/outbox, CSV safety, and RAG projection.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { HttpStatus } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { MANAGER_ASSETS_REGISTER_EVENTS, ManagerAssetRegisterStatus } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import { ManagerAssetsRegisterCommandController } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-controllers/manager-assets-register-command.controller.js';
import { ManagerAssetsRegisterQueryController } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-controllers/manager-assets-register-query.controller.js';
import { CreateManagerAssetDto, ManagerAssetsRegisterQueryDto, UpdateManagerAssetDto } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-dto/manager-assets-register.dto.js';
import {
  ManagerAssetsRegisterConflictException,
  ManagerAssetsRegisterDatabaseUnavailableException,
  ManagerAssetsRegisterForbiddenException,
  ManagerAssetsRegisterNotFoundException,
  ManagerAssetsRegisterValidationException,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-exceptions/manager-assets-register.exceptions.js';
import { escapeCsvCell, formatMinorToMajorCsv, parseSafeMinorInt } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-mappers/manager-assets-register.mapper.js';
import { mapManagerAssetsRegisterListToRag } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-mappers/manager-assets-register-rag.mapper.js';
import { ManagerAssetsRegisterReadRepository } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register-read.repository.js';
import { ManagerAssetsRegisterRepository } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register.repository.js';
import { ManagerAssetsRegisterService } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-services/manager-assets-register.service.js';
import { MANAGERASSETSREGISTER_8_STATES } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-tests/fixtures/manager-assets-register-8states.fixture.js';
import { createManagerAssetsRegisterHarness } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-tests/harness/manager-assets-register.harness.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const ASSET_ID = '55555555-5555-4555-8555-555555555555';

function makeService(em: EntityManager): ManagerAssetsRegisterService {
  const ds = {
    isInitialized: true,
    manager: em,
    transaction: async <T>(fn: (m: EntityManager) => Promise<T>): Promise<T> => fn(em),
  } as unknown as DataSource;
  const readRepo = new ManagerAssetsRegisterReadRepository();
  return new ManagerAssetsRegisterService(ds, readRepo, new ManagerAssetsRegisterRepository(readRepo));
}

function mockAssetRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ASSET_ID,
    branchId: BRANCH_ID,
    assetCode: 'AST-001',
    name: 'Split AC',
    category: 'Appliance',
    locationWithinBranch: 'Hall A',
    purchaseDate: '2026-12-21',
    purchaseCostMinor: '4500000',
    currentBookValueMinor: '4500000',
    currency: 'INR',
    vendorName: 'CoolTech',
    warrantyExpiryDate: null,
    amcStatus: 'NONE',
    status: 'OPERATIONAL',
    serialNumber: 'SN-1',
    notes: null,
    ...overrides,
  };
}

describe('ManagerAssetsRegister behavioral unit suite', () => {
  it('provides 8 canonical states, harness pagination, and PII-stripped RAG projection', () => {
    assert.equal(Object.keys(MANAGERASSETSREGISTER_8_STATES).length, 8);
    const meta = createManagerAssetsRegisterHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    const rag = mapManagerAssetsRegisterListToRag([{ ...mockAssetRow(), email: 'a@b.com', libraryId: LIB_ID, branchId: BRANCH_ID, serialNumber: 'SN-SECRET' }]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'manager-assets-register');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('libraryId' in rag[0].metadata, false);
    assert.equal('branchId' in rag[0].metadata, false);
    assert.equal('serialNumber' in rag[0].metadata, false);
  });

  it('sanitizes CSV formula injection, formats major CSV units, and parses BigInt minor units safely', () => {
    assert.equal(escapeCsvCell('=SUM(A1)'), `"'=SUM(A1)"`);
    assert.equal(escapeCsvCell('  =SUM(A1)'), `"'  =SUM(A1)"`);
    assert.equal(formatMinorToMajorCsv(4500050, 'INR'), '45000.50');
    assert.equal(formatMinorToMajorCsv(4500, 'JPY'), '4500');
    assert.equal(parseSafeMinorInt('4500000', 'purchaseCostMinor'), 4500000);
    assert.throws(() => parseSafeMinorInt('999999999999999999999', 'purchaseCostMinor'), ManagerAssetsRegisterValidationException);
  });

  it('enforces live PG widths (name<=120, category<=64, location<=120), HTML sanitize, and status normalization', async () => {
    const bad = plainToInstance(CreateManagerAssetDto, {
      name: 'N'.repeat(121),
      category: 'C'.repeat(65),
      locationWithinBranch: 'L'.repeat(121),
      purchaseCostMinor: 1000,
    });
    const badErrs = await validate(bad);
    assert.equal(badErrs.length, 3);

    const good = plainToInstance(CreateManagerAssetDto, {
      name: '<b>AC</b>',
      category: 'ac_hvac',
      purchaseCostMinor: 5000,
    });
    assert.equal(good.name, 'AC');
    assert.equal(good.category, 'AC_HVAC');
    assert.equal((await validate(good)).length, 0);

    const invalidCat = plainToInstance(CreateManagerAssetDto, {
      name: 'AC',
      category: 'UNKNOWN_CATEGORY',
      purchaseCostMinor: 5000,
    });
    assert.equal((await validate(invalidCat)).some((e) => e.property === 'category'), true);

    const q = plainToInstance(ManagerAssetsRegisterQueryDto, { status: 'under-maintenance', format: 'rag' });
    assert.equal(q.status, 'UNDER_MAINTENANCE');
    assert.equal((await validate(q)).length, 0);

    const u = plainToInstance(UpdateManagerAssetDto, {
      status: 'maintenance',
      category: 'electronics',
      vendorName: 'Dell India',
      serialNumber: 'DL-123',
      purchaseCostMinor: 6000000,
      currentBookValueMinor: 5000000,
    });
    assert.equal(u.status, 'MAINTENANCE');
    assert.equal(u.category, 'ELECTRONICS');
    assert.equal((await validate(u)).length, 0);

    const uBadCat = plainToInstance(UpdateManagerAssetDto, { category: 'BOGUS_CATEGORY' });
    assert.equal((await validate(uBadCat)).some((e) => e.property === 'category'), true);
  });

  it('maps legacy maintenance alias, returns totalPages=0 when empty, rejects branch spoof, and fails closed', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerAssetsRegisterQueryController(makeService(em));
    const empty = (await qCtrl.listAssets(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { status: 'MAINTENANCE', page: 1, limit: 20 },
    )) as { meta: { totalPages: number }; data: unknown[] };
    assert.equal(empty.meta.totalPages, 0);
    assert.equal(empty.data.length, 0);
    assert.equal(calls[0].params.includes(ManagerAssetRegisterStatus.UNDER_REPAIR), true);

    await assert.rejects(
      () => makeService(em).listAssets(LIB_ID, { branchId: OTHER_BRANCH_ID }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsRegisterForbiddenException,
    );
    await assert.rejects(
      () => new ManagerAssetsRegisterService(undefined, new ManagerAssetsRegisterReadRepository(), new ManagerAssetsRegisterRepository(new ManagerAssetsRegisterReadRepository())).listAssets(LIB_ID, {}, { actorId: ACTOR_ID }),
      ManagerAssetsRegisterDatabaseUnavailableException,
    );
  });

  it('creates asset with OPERATIONAL enum, verifies branch ownership, emits audit/outbox, and maps 23505 to 409', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ found: 1 }];
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FROM public.admin_assets') && sql.includes('LIMIT 1')) return [mockAssetRow()];
        return [];
      },
    } as unknown as EntityManager;
    const cmd = new ManagerAssetsRegisterCommandController(makeService(em));
    const res = await cmd.createAsset(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { name: 'Split AC', category: 'AC_HVAC', purchaseCostMinor: 4500000, status: 'MAINTENANCE', warrantyExpiryDate: '2027-12-21' },
    );
    assert.equal(res.statusCode, HttpStatus.CREATED);
    const ins = calls.find((c) => c.sql.includes('INSERT INTO public.admin_assets'));
    assert.match(ins?.sql ?? '', /::public\.admin_assets_status_enum/);
    assert.match(ins?.sql ?? '', /::public\.admin_assets_amc_status_enum/);
    assert.equal(ins?.params[6], '');
    assert.equal(ins?.params[10], '');
    assert.equal(ins?.params[11], '2027-12-21');
    assert.equal(ins?.params[12], ManagerAssetRegisterStatus.UNDER_REPAIR);
    const createMaintIns = calls.find((c) => c.sql.includes('INSERT INTO public.manager_asset_maintenance_logs'));
    assert.ok(createMaintIns, 'creating an asset as UNDER_REPAIR must insert an initial OPEN maintenance ticket (MGR-29.3)');
    assert.match(createMaintIns.sql, /'OPEN'::public\.manager_asset_maintenance_logs_status_enum/);
    assert.equal(calls.find((c) => c.sql.includes('INSERT INTO public.outbox_events'))?.params[2], MANAGER_ASSETS_REGISTER_EVENTS.CREATED);

    const emDup = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ found: 1 }];
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('INSERT INTO public.admin_assets')) throw Object.assign(new Error('dup'), { code: '23505' });
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emDup).createAsset(LIB_ID, { name: 'AC', category: 'AC_HVAC', purchaseCostMinor: 100 }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsRegisterConflictException,
    );

    const emChk = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return [{ found: 1 }];
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('INSERT INTO public.admin_assets')) throw Object.assign(new Error('chk'), { code: '23514' });
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emChk).createAsset(LIB_ID, { name: 'AC', category: 'AC_HVAC', purchaseCostMinor: 100 }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsRegisterValidationException,
    );
  });

  it('blocks deleting non-disposed assets and deleting/retiring assets with open maintenance logs (409 CONFLICT)', async () => {
    const emOperational = {
      query: async (sql: string) => {
        if (sql.includes('FOR UPDATE')) return [{ id: ASSET_ID, branch_id: BRANCH_ID, branchId: BRANCH_ID, assetCode: 'AST-001', name: 'AC', status: 'OPERATIONAL', purchase_date: '2026-01-01', purchase_cost_minor: '500000', current_book_value_minor: '400000' }];
        if (sql.includes('manager_asset_maintenance_logs')) return [{ open_count: 0 }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emOperational).deleteAsset(LIB_ID, ASSET_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsRegisterConflictException,
    );

    const emOpenMaint = {
      query: async (sql: string) => {
        if (sql.includes('FOR UPDATE')) return [{ id: ASSET_ID, branch_id: BRANCH_ID, branchId: BRANCH_ID, assetCode: 'AST-001', name: 'AC', status: 'DISPOSED', purchase_date: '2026-01-01', purchase_cost_minor: '500000', current_book_value_minor: '400000' }];
        if (sql.includes('manager_asset_maintenance_logs')) return [{ open_count: 2 }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => makeService(emOpenMaint).deleteAsset(LIB_ID, ASSET_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsRegisterConflictException,
    );
    await assert.rejects(
      () => makeService(emOpenMaint).updateAsset(LIB_ID, ASSET_ID, { status: 'RETIRED' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsRegisterConflictException,
    );
    await assert.rejects(
      () => makeService(emOpenMaint).updateAsset(LIB_ID, ASSET_ID, { currentBookValueMinor: 900000 }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsRegisterValidationException,
    );
    await assert.rejects(
      () => makeService(emOpenMaint).updateAsset(LIB_ID, ASSET_ID, { warrantyExpiryDate: '2025-12-31' }, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsRegisterValidationException,
    );
  });

  it('updates expanded metadata fields with FOR UPDATE + enum cast + revision bump, soft-deletes DISPOSED asset cleanly, and throws 404 when missing', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('FOR UPDATE')) return [{ id: ASSET_ID, branch_id: BRANCH_ID, branchId: BRANCH_ID, assetCode: 'AST-001', asset_code: 'AST-001', name: 'Split AC', currency: 'INR', vendor_name: 'LG', status: 'DISPOSED', purchase_date: '2026-01-01', purchase_cost_minor: '4500000', current_book_value_minor: '4500000' }];
        if (sql.includes('manager_asset_maintenance_logs')) return [{ open_count: 0 }];
        if (sql.includes('FROM public.admin_assets') && sql.includes('LIMIT 1')) return [mockAssetRow({ status: 'UNDER_REPAIR' })];
        if (sql.includes('deleted_at = NOW()')) return [[{ id: ASSET_ID, branchId: BRANCH_ID, assetCode: 'AST-001', status: 'DISPOSED' }]];
        return [];
      },
    } as unknown as EntityManager;
    const svc = makeService(em);

    const upd = await svc.updateAsset(LIB_ID, ASSET_ID, { status: 'MAINTENANCE', category: 'Electronics', vendorName: 'LG' }, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.equal(upd.data.status, 'UNDER_REPAIR');
    const maintIns = calls.find((c) => c.sql.includes('INSERT INTO public.manager_asset_maintenance_logs'));
    assert.ok(maintIns, 'flipping to UNDER_REPAIR must insert an initial OPEN maintenance ticket');
    assert.match(maintIns.sql, /'OPEN'::public\.manager_asset_maintenance_logs_status_enum/);
    const updSql = calls.find((c) => c.sql.includes('UPDATE public.admin_assets') && c.sql.includes('revision = revision + 1') && !c.sql.includes('deleted_at = NOW()'));
    assert.match(updSql?.sql ?? '', /::public\.admin_assets_status_enum/);
    assert.match(updSql?.sql ?? '', /category = \$/);
    assert.match(updSql?.sql ?? '', /vendor_name = \$/);
    assert.equal(updSql?.params.includes(ManagerAssetRegisterStatus.UNDER_REPAIR), true);

    const del = await svc.deleteAsset(LIB_ID, ASSET_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID });
    assert.deepEqual(del.data, { id: ASSET_ID, deleted: true });

    const outboxes = calls.filter((c) => c.sql.includes('INSERT INTO public.outbox_events')).map((c) => c.params[2]);
    assert.deepEqual(outboxes, [MANAGER_ASSETS_REGISTER_EVENTS.UPDATED, MANAGER_ASSETS_REGISTER_EVENTS.DELETED]);

    await assert.rejects(
      () => makeService({ query: async () => [] } as unknown as EntityManager).deleteAsset(LIB_ID, ASSET_ID, { actorId: ACTOR_ID, branchId: BRANCH_ID }),
      ManagerAssetsRegisterNotFoundException,
    );
  });

  it('exports multi-page formula-safe major-unit CSV and supports ?format=rag envelope on export', async () => {
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('businessDate')) return [{ businessDate: '2026-12-21' }];
        if (sql.includes('COUNT(*)')) return [{ total: 101 }];
        const offset = Number(params[params.length - 1] ?? 0);
        if (offset === 0) return Array.from({ length: 100 }, (_, i) => mockAssetRow({ id: `a-${i}`, name: i === 0 ? '=EVIL()' : 'AC' }));
        return [mockAssetRow({ id: 'a-100', name: 'Final' })];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerAssetsRegisterQueryController(makeService(em));
    const csv = (await qCtrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, {})) as { data: { count: number; totalMatching: number; truncated: boolean; filename: string; csv: string } };
    assert.equal(csv.data.count, 101);
    assert.equal(csv.data.totalMatching, 101);
    assert.equal(csv.data.truncated, false);
    assert.equal(csv.data.filename, 'manager-assets-2026-12-21.csv');
    assert.equal(csv.data.csv.startsWith('\uFEFFAsset Code,Name,Category,Location,Currency,Purchase Cost,Book Value,Purchase Date,Warranty Expiry,Serial Number,Vendor,Status\r\n'), true);
    assert.equal(csv.data.csv.includes(`"'=EVIL()"`), true);
    assert.equal(csv.data.csv.includes('45000.00,45000.00'), true);

    const rag = (await qCtrl.exportCsv(LIB_ID, { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } }, { format: 'rag' })) as { format: string };
    assert.equal(rag.format, 'rag');
  });

  it('supports GET /kpis SQL aggregation and category/search/status-alias filters', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const em = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('operational_count')) {
          return [{ total_assets: 12, operational_count: 8, maintenance_required_count: 1, under_repair_count: 2, disposed_count: 1, total_book_value_minor: '9500000', currency: 'INR' }];
        }
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        return [mockAssetRow({ category: 'AC_HVAC' })];
      },
    } as unknown as EntityManager;
    const qCtrl = new ManagerAssetsRegisterQueryController(makeService(em));
    const kpis = (await qCtrl.getKpis(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      {},
    )) as { data: { totalAssets: number; underRepairCount: number; totalBookValueMinor: string; currency: string } };
    assert.equal(kpis.data.totalAssets, 12);
    assert.equal(kpis.data.underRepairCount, 2);
    assert.equal(kpis.data.totalBookValueMinor, '9500000');
    assert.equal(kpis.data.currency, 'INR');

    await qCtrl.listAssets(
      LIB_ID,
      { tenantContext: { libraryId: LIB_ID, branchId: BRANCH_ID, actorId: ACTOR_ID, roles: ['MANAGER'] } },
      { status: 'OPERATIONAL', category: 'AC_HVAC', search: 'Daikin_1' },
    );
    const listCall = calls.find((c) => c.sql.includes('ASSET_REGISTER') || (c.sql.includes('ORDER BY created_at DESC')));
    assert.match(listCall?.sql ?? '', /IN \('OPERATIONAL', 'ACTIVE'\)/);
    assert.match(listCall?.sql ?? '', /category = \$/);
    assert.match(listCall?.sql ?? '', /ILIKE \$\d+ ESCAPE/);
    assert.equal(listCall?.params.includes('AC_HVAC'), true);
    assert.equal(listCall?.params.includes('%Daikin\\_1%'), true);
  });
});
