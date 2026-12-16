// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-assets-register (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import { AdminAssetsRegisterValidationException } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import { AdminAssetsRegisterRepository } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register.repository.js';
import { AdminAssetsRegisterService } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register.service.js';
import { ADMINASSETSREGISTER_8_STATES } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-tests/fixtures/admin-assets-register-8states.fixture.js';
import { createAdminAssetsRegisterHarness } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-tests/harness/admin-assets-register.harness.js';
import { mapAdminAssetsRegisterListToRag } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register-rag.mapper.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminAssetsRegister unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINASSETSREGISTER_8_STATES).length, 8);
    assert.equal(ADMINASSETSREGISTER_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminAssetsRegisterHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminAssetsRegisterListToRag(ADMINASSETSREGISTER_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-assets-register');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on invalid libraryId and returns paginated assets with tenant predicates', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 42 }];
        return [];
      },
    } as unknown as EntityManager;

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminAssetsRegisterService(ds, new AdminAssetsRegisterRepository());

    await assert.rejects(
      () => service.listAssets(undefined),
      (err: unknown) => err instanceof AdminAssetsRegisterValidationException,
    );

    const res = await service.listAssets(LIBRARY_ID, BRANCH_ID, undefined, undefined, undefined, 2, 10);
    assert.equal(res.meta?.total, 42);
    assert.equal(res.meta?.totalPages, 5);
    assert.equal(res.meta?.hasNextPage, true);
    assert.equal(res.meta?.hasPrevPage, true);
    assert.equal(calls[0]?.params?.[0], LIBRARY_ID);
    assert.equal(calls[0]?.params?.[1], BRANCH_ID);

    await service.listAssets(LIBRARY_ID, BRANCH_ID, undefined, undefined, undefined, 1, 50, 'DAIKIN');
    const searchCall = calls.find((c) => c.sql.includes('ILIKE'));
    assert.ok(searchCall);
    assert.ok(searchCall.sql.includes('a.asset_code ILIKE'));
    assert.equal(searchCall.sql.includes('a.asset_tag'), false);

    const amcManager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        return [
          {
            id: '33333333-3333-4333-8333-333333333333',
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
            amc_status: 'ACTIVE_AMC',
            amc_vendor_name: 'UrbanCare',
            amc_vendor_contact: '9999999999',
            amc_expiry_date: '2027-12-31',
            last_service_date: null,
            next_scheduled_service_date: '2026-06-01',
            status: 'OPERATIONAL',
            serial_number: null,
            notes: '4 quarterly preventive visits',
            revision: 2,
            created_at: '2026-01-01T00:00:00.000Z',
            updated_at: '2026-01-02T00:00:00.000Z',
          },
        ];
      },
    } as unknown as EntityManager;
    const amcService = new AdminAssetsRegisterService({ isInitialized: true, manager: amcManager } as unknown as DataSource, new AdminAssetsRegisterRepository());
    const amcRes = await amcService.updateAmc(
      LIBRARY_ID,
      '33333333-3333-4333-8333-333333333333',
      { amcStatus: 'ACTIVE_AMC', amcVendorName: 'UrbanCare', notes: '4 quarterly preventive visits' },
      BRANCH_ID,
    );
    assert.equal(amcRes.data.branchName, 'Main Center');
    assert.equal(amcRes.data.notes, '4 quarterly preventive visits');
  });

});
