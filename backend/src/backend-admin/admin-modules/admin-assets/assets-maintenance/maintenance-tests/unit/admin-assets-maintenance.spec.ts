// RESPONSIBILITY: Unit specification covering tenant safety, SQL hygiene, KPI BigInt sums, route precedence, and guards.
// FLOW: node:test -> admin-assets-maintenance.spec.ts

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import 'reflect-metadata';
import type { DataSource, EntityManager } from 'typeorm';

import { AdminAssetsDomainModule } from '@/backend-admin/admin-modules/admin-assets/admin-assets.module.js';
import { AssetsMaintenanceModule } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/assets-maintenance.module.js';
import { ADMIN_ASSETS_MAINTENANCE_MESSAGES } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-constants/admin-assets-maintenance.constants.js';
import { AdminAssetsMaintenanceQueryController } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-controllers/admin-assets-maintenance-query.controller.js';
import {
  AdminAssetsMaintenanceDatabaseUnavailableException,
  AdminAssetsMaintenanceQueryFailedException,
  AdminAssetsMaintenanceValidationException,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-exceptions/admin-assets-maintenance.exceptions.js';
import {
  escapeLikePattern,
  mapMaintenanceKpisRowToDomain,
  mapMaintenanceRowToDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-mappers/admin-assets-maintenance.mapper.js';
import { AdminAssetsMaintenanceReadRepository } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-repositories/admin-assets-maintenance-read.repository.js';
import { AdminAssetsMaintenanceService } from '@/backend-admin/admin-modules/admin-assets/assets-maintenance/maintenance-services/admin-assets-maintenance.service.js';
import { AssetsRegisterModule } from '@/backend-admin/admin-modules/admin-assets/assets-register/assets-register.module.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ASSET_ID = '33333333-3333-4333-8333-333333333333';
const LOG_ID = '44444444-4444-4444-8444-444444444444';

function makeSqlRow(overrides: Record<string, unknown> = {}) {
  return {
    id: LOG_ID,
    library_id: LIBRARY_ID,
    branch_id: BRANCH_ID,
    branch_name: 'Karol Bagh Central',
    asset_id: ASSET_ID,
    asset_code: 'AC-01',
    asset_name: 'Daikin 1.5T AC',
    expense_id: null,
    issue: 'Cooling coil leak',
    reported_date: '2026-12-20',
    scheduled_date: '2026-12-22',
    completed_date: null,
    vendor_name: 'CoolTech Services',
    cost_minor: '125000',
    currency: 'INR',
    status: 'IN_PROGRESS',
    priority: 'URGENT',
    maintenance_type: 'BREAKDOWN',
    auto_post_to_expenses: true,
    expense_payment_source: 'PETTY_CASH',
    revision: 1,
    created_at: '2026-12-20T08:30:00.000Z',
    updated_at: '2026-12-21T09:00:00.000Z',
    ...overrides,
  };
}

describe('AdminAssetsMaintenance unit suite', () => {
  it('registers AssetsMaintenanceModule BEFORE AssetsRegisterModule to avoid :id route collision', () => {
    const imports = Reflect.getMetadata('imports', AdminAssetsDomainModule) as unknown[];
    assert.ok(Array.isArray(imports));
    const maintIdx = imports.indexOf(AssetsMaintenanceModule);
    const regIdx = imports.indexOf(AssetsRegisterModule);
    assert.ok(maintIdx >= 0, 'AssetsMaintenanceModule must be imported');
    assert.ok(regIdx >= 0, 'AssetsRegisterModule must be imported');
    assert.ok(maintIdx < regIdx, 'AssetsMaintenanceModule must precede AssetsRegisterModule');

    const controllerPath = Reflect.getMetadata('path', AdminAssetsMaintenanceQueryController);
    assert.equal(controllerPath, 'api/v1/admin/assets/maintenance');

    const requiredFeature = Reflect.getMetadata('core:requiredFeature', AdminAssetsMaintenanceQueryController)
      ?? Reflect.getMetadata('requiredFeature', AdminAssetsMaintenanceQueryController)
      ?? Reflect.getMetadata('feature_key', AdminAssetsMaintenanceQueryController);
    const metaKeys = Reflect.getMetadataKeys(AdminAssetsMaintenanceQueryController);
    const hasFeatureMeta = metaKeys.some((k) => Reflect.getMetadata(k, AdminAssetsMaintenanceQueryController) === 'admin:assets-register');
    assert.ok(requiredFeature === 'admin:assets-register' || hasFeatureMeta, 'Must reuse @RequireFeature(admin:assets-register)');

    const guards = Reflect.getMetadata('__guards__', AdminAssetsMaintenanceQueryController) as unknown[];
    assert.equal(guards.length, 3);
  });

  it('escapes LIKE wildcards and maps SQL rows/KPIs cleanly', () => {
    assert.equal(escapeLikePattern('50%_coil\\leak'), '50\\%\\_coil\\\\leak');

    const mapped = mapMaintenanceRowToDomain(
      makeSqlRow({ reported_date: new Date('2026-12-20T00:00:00.000Z'), branch_name: '  ', asset_code: null }),
    );
    assert.equal(mapped.reportedDate, '2026-12-20');
    assert.equal(mapped.branchName, null);
    assert.equal(mapped.assetCode, null);
    assert.equal(mapped.costMinor, '125000');
    assert.equal(mapped.autoPostToExpenses, true);

    const kpis = mapMaintenanceKpisRowToDomain({
      total_logs: 12,
      pending_count: 4,
      in_progress_count: 3,
      completed_count: 5,
      completed_cost_minor: '900719925474099312',
      currency: 'INR',
    });
    assert.equal(kpis.completedCostMinor, '900719925474099312');
    assert.equal(kpis.totalLogs, 12);
  });

  it('fails closed on missing/invalid libraryId and branchId', async () => {
    const manager = { query: async () => [] } as unknown as EntityManager;
    const service = new AdminAssetsMaintenanceService(
      { isInitialized: true, manager } as unknown as DataSource,
      new AdminAssetsMaintenanceReadRepository(),
    );

    await assert.rejects(
      () => service.listLogs(undefined),
      (err: unknown) => err instanceof AdminAssetsMaintenanceValidationException,
    );
    await assert.rejects(
      () => service.listLogs('not-a-uuid'),
      (err: unknown) => err instanceof AdminAssetsMaintenanceValidationException,
    );
    await assert.rejects(
      () => service.getKpis(LIBRARY_ID, 'bad-branch-id'),
      (err: unknown) => err instanceof AdminAssetsMaintenanceValidationException,
    );
  });

  it('builds strictly tenant-scoped parameterized SQL with PENDING->OPEN parity and joins', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
        return [makeSqlRow()];
      },
    } as unknown as EntityManager;

    const service = new AdminAssetsMaintenanceService(
      { isInitialized: true, manager } as unknown as DataSource,
      new AdminAssetsMaintenanceReadRepository(),
    );

    const res = await service.listLogs(
      LIBRARY_ID,
      BRANCH_ID,
      'PENDING',
      'URGENT',
      'BREAKDOWN',
      '50%_coil',
      2,
      20,
    );

    assert.equal(res.success, true);
    assert.equal(res.message, ADMIN_ASSETS_MAINTENANCE_MESSAGES.LISTED);
    assert.equal(res.data.length, 1);
    assert.equal(res.meta?.total, 1);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 20);

    const listCall = calls.find((c) => c.sql.includes('ORDER BY'));
    assert.ok(listCall, 'Expected list query');
    assert.match(listCall.sql, /public\.manager_asset_maintenance_logs m/);
    assert.match(listCall.sql, /LEFT JOIN public\.branches b/);
    assert.match(listCall.sql, /LEFT JOIN public\.admin_assets a/);
    assert.match(listCall.sql, /m\.library_id = \$1::uuid AND m\.deleted_at IS NULL/);
    assert.match(listCall.sql, /m\.status::text IN \('PENDING', 'OPEN'\)/);
    assert.match(listCall.sql, /m\.priority = \$3::text/);
    assert.match(listCall.sql, /m\.maintenance_type = \$4::text/);
    assert.match(listCall.sql, /ESCAPE '\\'/);
    assert.match(listCall.sql, /LIMIT \$6::int OFFSET \$7::int/);
    assert.deepEqual(listCall.params, [LIBRARY_ID, BRANCH_ID, 'URGENT', 'BREAKDOWN', '%50\\%\\_coil%', 20, 20]);
  });

  it('computes BigInt-safe KPI sums and enforces branch scope', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        calls.push({ sql, params });
        return [{
          total_logs: 7,
          pending_count: 2,
          in_progress_count: 1,
          completed_count: 4,
          completed_cost_minor: '550000000000000000',
          currency: 'INR',
        }];
      },
    } as unknown as EntityManager;

    const service = new AdminAssetsMaintenanceService(
      { isInitialized: true, manager } as unknown as DataSource,
      new AdminAssetsMaintenanceReadRepository(),
    );
    const res = await service.getKpis(LIBRARY_ID, BRANCH_ID);

    assert.equal(res.success, true);
    assert.equal(res.message, ADMIN_ASSETS_MAINTENANCE_MESSAGES.KPIS_RETRIEVED);
    assert.equal(res.data.totalLogs, 7);
    assert.equal(res.data.pendingCount, 2);
    assert.equal(res.data.inProgressCount, 1);
    assert.equal(res.data.completedCount, 4);
    assert.equal(res.data.completedCostMinor, '550000000000000000');
    assert.equal(res.data.currency, 'INR');
    assert.match(calls[0].sql, /m\.library_id = \$1::uuid AND m\.deleted_at IS NULL AND m\.branch_id = \$3::uuid/);
    assert.match(calls[0].sql, /MIXED/);
    assert.deepEqual(calls[0].params, [LIBRARY_ID, 'INR', BRANCH_ID]);
  });

  it('handles uninitialized DataSource and generic DB failures safely without leaking SQL', async () => {
    const unreadyService = new AdminAssetsMaintenanceService(undefined, new AdminAssetsMaintenanceReadRepository());
    await assert.rejects(
      () => unreadyService.getKpis(LIBRARY_ID),
      (err: unknown) => err instanceof AdminAssetsMaintenanceDatabaseUnavailableException,
    );

    const failingManager = {
      query: async () => {
        throw new Error('relation "secret_internal" does not exist');
      },
    } as unknown as EntityManager;
    const failingService = new AdminAssetsMaintenanceService(
      { isInitialized: true, manager: failingManager } as unknown as DataSource,
      new AdminAssetsMaintenanceReadRepository(),
    );
    await assert.rejects(
      () => failingService.listLogs(LIBRARY_ID),
      (err: unknown) => {
        assert.ok(err instanceof AdminAssetsMaintenanceQueryFailedException);
        assert.equal(JSON.stringify(err.getResponse()).includes('secret_internal'), false);
        return true;
      },
    );
  });

  it('passes verified tenant/branch scope through controller to service', async () => {
    const captured: Array<{ libraryId?: string; branchId?: string }> = [];
    const mockService = {
      listLogs: async (libraryId?: string, branchId?: string) => {
        captured.push({ libraryId, branchId });
        return { success: true, message: 'OK', data: [], requestId: 'r1', statusCode: 200 };
      },
      getKpis: async (libraryId?: string, branchId?: string) => {
        captured.push({ libraryId, branchId });
        return {
          success: true,
          message: 'OK',
          data: { totalLogs: 0, pendingCount: 0, inProgressCount: 0, completedCount: 0, completedCostMinor: '0', currency: 'INR' },
          requestId: 'r2',
          statusCode: 200,
        };
      },
    } as unknown as AdminAssetsMaintenanceService;

    const controller = new AdminAssetsMaintenanceQueryController(mockService);
    await controller.listLogs(LIBRARY_ID, { libraryId: LIBRARY_ID, branchId: BRANCH_ID, role: 'ADMIN' } as never, {});
    await controller.getKpis(LIBRARY_ID, { libraryId: LIBRARY_ID, role: 'LIBRARY_OWNER' } as never, { branchId: BRANCH_ID });

    assert.deepEqual(captured, [
      { libraryId: LIBRARY_ID, branchId: BRANCH_ID },
      { libraryId: LIBRARY_ID, branchId: BRANCH_ID },
    ]);
  });
});
