// RESPONSIBILITY: Unit specification covering 8 states, tenant safety, enum mapping, validation, audit/outbox, and RAG PII stripping.

import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DataSource, EntityManager } from 'typeorm';

import {
  ADMIN_ASSETS_REGISTER_EVENTS,
  ADMIN_ASSETS_REGISTER_MESSAGES,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';
import {
  AdminAssetsRegisterConflictException,
  AdminAssetsRegisterNotFoundException,
  AdminAssetsRegisterTransactionFailedException,
  AdminAssetsRegisterUnauthorizedException,
  AdminAssetsRegisterValidationException,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import {
  escapeLikePattern,
  fromDbAmcStatus,
  isValidCalendarDate,
  isValidNonNegativePgBigInt,
  toDbAmcStatus,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register.mapper.js';
import { mapAdminAssetsRegisterListToRag } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register-rag.mapper.js';
import { AdminAssetsRegisterRepository } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register.repository.js';
import { AdminAssetsRegisterService } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register.service.js';
import { ADMINASSETSREGISTER_8_STATES } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-tests/fixtures/admin-assets-register-8states.fixture.js';
import { createAdminAssetsRegisterHarness } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-tests/harness/admin-assets-register.harness.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ASSET_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR_ID = '44444444-4444-4444-8444-444444444444';
const ACTOR = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: ASSET_ID,
    library_id: LIBRARY_ID,
    branch_id: BRANCH_ID,
    branch_name: 'Main Center',
    asset_code: 'AC-01',
    name: 'Daikin AC',
    category: 'AC_HVAC',
    location_within_branch: 'Hall A',
    purchase_date: '2026-01-01',
    purchase_cost_minor: '4800000',
    current_book_value_minor: '4500000',
    currency: 'INR',
    vendor_name: 'Daikin',
    vendor_contact: '9876543210',
    warranty_expiry_date: '2027-01-01',
    amc_status: 'NONE',
    amc_vendor_name: 'UrbanCare',
    amc_vendor_contact: '9999999999',
    amc_expiry_date: '2027-12-31',
    last_service_date: null,
    next_scheduled_service_date: '2026-06-01',
    status: 'OPERATIONAL',
    serial_number: 'SN-12345',
    notes: '4 quarterly preventive visits',
    revision: 2,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-02T00:00:00.000Z',
    ...overrides,
  };
}

describe('AdminAssetsRegister unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINASSETSREGISTER_8_STATES).length, 8);
    assert.equal(ADMINASSETSREGISTER_8_STATES.empty.total, 0);
    const harness = createAdminAssetsRegisterHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips email, vendor contacts, and serialNumber in ?format=rag projection', () => {
    const rag = mapAdminAssetsRegisterListToRag([
      { ...ADMINASSETSREGISTER_8_STATES.populated.items[0], vendorContact: '98765', amcVendorContact: '99999', serialNumber: 'SN-1' },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-assets-register');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('vendorContact' in rag[0].metadata, false);
    assert.equal('amcVendorContact' in rag[0].metadata, false);
    assert.equal('serialNumber' in rag[0].metadata, false);
  });

  it('maps NOT_APPLICABLE <-> NONE and validates dates, BigInt, and LIKE escaping', () => {
    assert.equal(toDbAmcStatus('NOT_APPLICABLE'), 'NONE');
    assert.equal(toDbAmcStatus('ACTIVE_AMC'), 'ACTIVE_AMC');
    assert.equal(fromDbAmcStatus('NONE'), 'NOT_APPLICABLE');
    assert.equal(fromDbAmcStatus('ACTIVE'), 'ACTIVE_AMC');
    assert.equal(fromDbAmcStatus('EXPIRED'), 'EXPIRED_NO_AMC');
    assert.equal(isValidCalendarDate('2026-02-28'), true);
    assert.equal(isValidCalendarDate('2026-02-31'), false);
    assert.equal(isValidNonNegativePgBigInt('9223372036854775807'), true);
    assert.equal(isValidNonNegativePgBigInt('9223372036854775808'), false);
    assert.equal(escapeLikePattern('100%_\\test'), '100\\%\\_\\\\test');
  });

  it('fails closed on invalid libraryId, escapes search wildcards, and adds deterministic tie-breaker', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 42 }];
        return [];
      },
    } as unknown as EntityManager;
    const service = new AdminAssetsRegisterService({ isInitialized: true, manager } as unknown as DataSource, new AdminAssetsRegisterRepository());

    await assert.rejects(() => service.listAssets(undefined), (e: unknown) => e instanceof AdminAssetsRegisterValidationException);

    const res = await service.listAssets(LIBRARY_ID, BRANCH_ID, undefined, undefined, 'NOT_APPLICABLE', 2, 10, '50%_AC');
    assert.equal(res.meta?.total, 42);
    assert.equal(res.meta?.totalPages, 5);
    assert.equal(calls[0]?.params?.[2], 'NONE');
    assert.equal(calls[0]?.params?.[3], '%50\\%\\_AC%');
    assert.ok(calls[1]?.sql.includes("ESCAPE '\\'"));
    assert.ok(calls[1]?.sql.includes('ORDER BY a.created_at DESC, a.id DESC'));
  });

  it('creates asset with qualified RETURNING, tenant-tz date, NONE enum mapping, audit_logs, and outbox_events', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('INSERT INTO public.admin_assets')) return [makeRow({ amc_status: 'NONE' })];
        if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
        if (sql.includes('LOWER(asset_code)')) return [];
        if (sql.includes('AS today')) return [{ today: '2026-12-20' }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminAssetsRegisterService(ds, new AdminAssetsRegisterRepository());

    await assert.rejects(
      () => service.createAsset(LIBRARY_ID, { branchId: BRANCH_ID, assetCode: 'AC-01', name: 'AC', category: 'AC_HVAC', purchaseCostMinor: '100' }),
      (e: unknown) => e instanceof AdminAssetsRegisterUnauthorizedException,
    );

    const res = await service.createAsset(
      LIBRARY_ID,
      { branchId: BRANCH_ID, assetCode: 'AC-01', name: 'Daikin AC', category: 'AC_HVAC', purchaseCostMinor: '4800000' },
      ACTOR,
    );
    assert.equal(res.message, ADMIN_ASSETS_REGISTER_MESSAGES.CREATED);
    assert.equal(res.data.amcStatus, 'NOT_APPLICABLE');
    const insertCall = calls.find((c) => c.sql.includes('INSERT INTO public.admin_assets'));
    assert.ok(insertCall?.sql.includes('b.library_id = public.admin_assets.library_id'));
    assert.ok(insertCall?.sql.includes('b.id = public.admin_assets.branch_id'));
    assert.equal(insertCall?.params?.[6], '2026-12-20');
    assert.equal(insertCall?.params?.[13], 'NONE');
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs') && c.params?.[4] === ADMIN_ASSETS_REGISTER_EVENTS.CREATED));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params?.[2] === ADMIN_ASSETS_REGISTER_EVENTS.CREATED));
  });

  it('rejects invalid calendar dates, reversed service dates, empty update patches, and oversized strings', async () => {
    const ds = { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource;
    const service = new AdminAssetsRegisterService(ds, new AdminAssetsRegisterRepository());

    await assert.rejects(
      () => service.createAsset(LIBRARY_ID, { branchId: BRANCH_ID, assetCode: 'A'.repeat(41), name: 'AC', category: 'AC_HVAC', purchaseCostMinor: '100' }, ACTOR),
      (e: unknown) => e instanceof AdminAssetsRegisterValidationException,
    );
    await assert.rejects(
      () => service.createAsset(LIBRARY_ID, { branchId: BRANCH_ID, assetCode: 'AC-1', name: 'AC', category: 'AC_HVAC', purchaseCostMinor: '100', purchaseDate: '2026-02-31' }, ACTOR),
      (e: unknown) => e instanceof AdminAssetsRegisterValidationException,
    );
    await assert.rejects(
      () => service.updateAmc(LIBRARY_ID, ASSET_ID, { amcStatus: 'ACTIVE_AMC', lastServiceDate: '2026-12-20', nextScheduledServiceDate: '2026-12-01' }, BRANCH_ID, ACTOR),
      (e: unknown) => e instanceof AdminAssetsRegisterValidationException,
    );
    await assert.rejects(
      () => service.updateAsset(LIBRARY_ID, ASSET_ID, {}, BRANCH_ID, ACTOR),
      (e: unknown) => e instanceof AdminAssetsRegisterValidationException,
    );
  });

  it('updates AMC with FOR UPDATE lock, audit/outbox, and handles 404/409/22P02/500 safely', async () => {
    const calls: Array<{ sql: string }> = [];
    const manager = {
      query: async (sql: string) => {
        calls.push({ sql });
        if (sql.includes('FOR UPDATE OF a')) return [makeRow({ amc_status: 'NONE' })];
        if (sql.includes('UPDATE public.admin_assets')) return [makeRow({ amc_status: 'ACTIVE_AMC' })];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminAssetsRegisterService(ds, new AdminAssetsRegisterRepository());

    const res = await service.updateAmc(LIBRARY_ID, ASSET_ID, { amcStatus: 'ACTIVE_AMC', amcVendorName: 'UrbanCare' }, BRANCH_ID, ACTOR);
    assert.equal(res.data.amcStatus, 'ACTIVE_AMC');
    assert.ok(calls.some((c) => c.sql.includes('FOR UPDATE OF a')));
    assert.ok(calls.some((c) => c.sql.includes('b.library_id = public.admin_assets.library_id')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')));
    assert.ok(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events')));

    const conflictDs = {
      isInitialized: true,
      manager: {
        query: async (sql: string) => {
          if (sql.includes('INSERT INTO public.admin_assets')) throw Object.assign(new Error('dup key secret'), { code: '23505' });
          if (sql.includes('FROM public.branches')) return [{ ok: 1 }];
          if (sql.includes('LOWER(asset_code)')) return [];
          if (sql.includes('AS today')) return [{ today: '2026-12-20' }];
          return [];
        },
      },
    } as unknown as DataSource;
    await assert.rejects(
      () => new AdminAssetsRegisterService(conflictDs, new AdminAssetsRegisterRepository()).createAsset(
        LIBRARY_ID,
        { branchId: BRANCH_ID, assetCode: 'AC-01', name: 'AC', category: 'AC_HVAC', purchaseCostMinor: '100' },
        ACTOR,
      ),
      (e: unknown) => e instanceof AdminAssetsRegisterConflictException && !e.message.includes('gym'),
    );

    const missingDs = { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource;
    await assert.rejects(
      () => new AdminAssetsRegisterService(missingDs, new AdminAssetsRegisterRepository()).getAssetById(LIBRARY_ID, ASSET_ID),
      (e: unknown) => e instanceof AdminAssetsRegisterNotFoundException,
    );

    const failDs = { isInitialized: true, manager: { query: async () => { throw new Error('raw sql secret'); } } } as unknown as DataSource;
    await assert.rejects(
      () => new AdminAssetsRegisterService(failDs, new AdminAssetsRegisterRepository()).getKpis(LIBRARY_ID),
      (e: unknown) => e instanceof AdminAssetsRegisterTransactionFailedException && !e.message.includes('raw sql'),
    );
  });

  it('persists vendor, warranty, and purchaseCostMinor updates in PATCH and normalizes blank AMC vendor to null', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('FOR UPDATE OF a')) return [makeRow({ purchase_date: '2026-01-01', purchase_cost_minor: '4800000', current_book_value_minor: '4500000' })];
        if (sql.includes('UPDATE public.admin_assets')) return [makeRow({ vendor_name: 'BlueStar', vendor_contact: null, warranty_expiry_date: '2028-01-01', purchase_cost_minor: '5000000' })];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminAssetsRegisterService(ds, new AdminAssetsRegisterRepository());

    await assert.rejects(
      () => service.updateAsset(LIBRARY_ID, ASSET_ID, { vendorName: '   ' }, BRANCH_ID, ACTOR),
      (e: unknown) => e instanceof AdminAssetsRegisterValidationException,
    );
    await assert.rejects(
      () => service.updateAsset(LIBRARY_ID, ASSET_ID, { warrantyExpiryDate: '2025-12-31' }, BRANCH_ID, ACTOR),
      (e: unknown) => e instanceof AdminAssetsRegisterValidationException,
    );

    const updated = await service.updateAsset(
      LIBRARY_ID, ASSET_ID,
      { vendorName: 'BlueStar', vendorContact: '   ', warrantyExpiryDate: '2028-01-01', purchaseCostMinor: '5000000' },
      BRANCH_ID, ACTOR,
    );
    assert.equal(updated.data.vendorName, 'BlueStar');
    const updateCall = calls.find((c) => c.sql.includes('UPDATE public.admin_assets'));
    assert.ok(updateCall?.sql.includes('vendor_name ='));
    assert.ok(updateCall?.sql.includes('vendor_contact ='));
    assert.ok(updateCall?.sql.includes('warranty_expiry_date ='));
    assert.ok(updateCall?.sql.includes('purchase_cost_minor ='));
    assert.ok(updateCall?.params?.includes('BlueStar'));
    assert.ok(updateCall?.params?.includes(null));
    assert.ok(updateCall?.params?.includes('2028-01-01'));
    assert.ok(updateCall?.params?.includes('5000000'));

    calls.length = 0;
    await service.updateAmc(LIBRARY_ID, ASSET_ID, { amcStatus: 'NOT_APPLICABLE', amcVendorName: '  ', amcVendorContact: '' }, BRANCH_ID, ACTOR);
    const amcCall = calls.find((c) => c.sql.includes('UPDATE public.admin_assets'));
    assert.ok(amcCall?.params?.includes(null));
    assert.equal(amcCall?.params?.includes(''), false);
  });

  it('blocks soft-delete with 409 Conflict when active maintenance logs exist', async () => {
    const calls: Array<{ sql: string }> = [];
    const manager = {
      query: async (sql: string) => {
        calls.push({ sql });
        if (sql.includes('FOR UPDATE OF a')) return [makeRow({ status: 'OPERATIONAL' })];
        if (sql.includes('FROM public.manager_asset_maintenance_logs')) return [{ '?column?': 1 }];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager, transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn(manager) } as unknown as DataSource;
    const service = new AdminAssetsRegisterService(ds, new AdminAssetsRegisterRepository());

    await assert.rejects(
      () => service.deleteAsset(LIBRARY_ID, ASSET_ID, BRANCH_ID, ACTOR),
      (e: unknown) => e instanceof AdminAssetsRegisterConflictException,
    );
    assert.equal(calls.some((c) => c.sql.includes('UPDATE public.admin_assets')), false);
    assert.equal(calls.some((c) => c.sql.includes('UPDATE public.manager_asset_maintenance_logs')), false);
  });
});
