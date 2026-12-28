// RESPONSIBILITY: Unit specification covering 8 states, actor auth, int4/date bounds, row locking, audit, outbox, and RAG projection.
// FLOW: node --test -> admin-members-coupons.spec.ts -> service/repo/mapper assertions

import { existsSync, readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { Logger } from '@nestjs/common';

import { ADMINMEMBERSCOUPONS_8_STATES } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-tests/fixtures/admin-members-coupons-8states.fixture.js';
import { createAdminMembersCouponsHarness } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-tests/harness/admin-members-coupons.harness.js';
import { mapAdminMembersCouponsListToRag } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons-rag.mapper.js';
import { escapeCouponLikePattern, formatCouponDateOnly, isValidCouponCalendarDate } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-mappers/admin-members-coupons.mapper.js';
import { AdminMembersCouponsRepository } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-repositories/admin-members-coupons.repository.js';
import { AdminMembersCouponsService } from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-services/admin-members-coupons.service.js';
import {
  AdminMembersCouponsConflictException,
  AdminMembersCouponsNotFoundException,
  AdminMembersCouponsTransactionFailedException,
  AdminMembersCouponsUnauthorizedException,
  AdminMembersCouponsValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-coupons/coupons-exceptions/admin-members-coupons.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const COUPON_ID = '22222222-2222-4222-8222-222222222222';
const ACTOR_ID = '55555555-5555-4555-8555-555555555555';

function sampleCoupon(overrides: Record<string, unknown> = {}) {
  return {
    id: COUPON_ID, library_id: LIB_ID, code: 'FLAT500', discount_type: 'FLAT', discount_value: 500,
    currency: 'INR', used_count: 5, max_uses: 50, valid_until: '2027-12-31',
    branch_applicability: 'All Branches', status: 'ACTIVE', created_at: new Date('2026-04-01T10:00:00Z'),
    ...overrides,
  };
}

function makeDs(queryFn: (sql: string, params?: unknown[]) => Promise<unknown>): DataSource {
  const manager = { query: queryFn } as unknown as EntityManager;
  return { isInitialized: true, manager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager) } as unknown as DataSource;
}

describe('AdminMembersCoupons unit suite', () => {
  it('provides 8 canonical states, pagination harness, local date formatting, calendar check, and LIKE escaping', () => {
    assert.equal(Object.keys(ADMINMEMBERSCOUPONS_8_STATES).length, 8);
    assert.equal(createAdminMembersCouponsHarness().buildMeta(50, 2, 25).totalPages, 2);
    assert.equal(formatCouponDateOnly(new Date(Date.UTC(2026, 11, 31, 0, 0, 0))), '2026-12-31');
    assert.equal(isValidCouponCalendarDate('2026-02-28'), true);
    assert.equal(isValidCouponCalendarDate('2026-02-29'), false);
    assert.equal(escapeCouponLikePattern('WIN%_\\'), 'WIN\\%\\_\\\\');
  });

  it('strips PII (including snake_case tenant/branch keys) and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminMembersCouponsListToRag([
      { ...ADMINMEMBERSCOUPONS_8_STATES.populated.items[0], library_id: LIB_ID, branch_id: 'b-1', tenant_id: 't-1', branch_name: 'Main' },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag[0].source, 'admin-members-coupons');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('library_id' in rag[0].metadata, false);
    assert.equal('branch_id' in rag[0].metadata, false);
    assert.equal('tenant_id' in rag[0].metadata, false);
    assert.equal('branch_name' in rag[0].metadata, false);
  });

  it('lists with ESCAPE backslash, deterministic tiebreaker, currencyCode/amountUnit, and EXHAUSTED derivation', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('COUNT(*)')) return [{ total: '2' }];
      return [sampleCoupon(), sampleCoupon({ id: '33333333-3333-4333-8333-333333333333', code: 'MAXED10', used_count: 20, max_uses: 20 })];
    });
    const service = new AdminMembersCouponsService(ds, new AdminMembersCouponsRepository());
    await assert.rejects(() => service.listCoupons(undefined), AdminMembersCouponsValidationException);
    const res = await service.listCoupons(LIB_ID, 'ACTIVE', 1, 20, '50%_off', 'North_Wing');
    assert.equal(res.data[0].currencyCode, 'INR');
    assert.equal(res.data[0].amountUnit, 'major');
    assert.equal(res.data[1].status, 'EXHAUSTED');
    assert.equal(calls.some((c) => c.sql.includes("ESCAPE '\\'") && c.sql.includes('ORDER BY created_at DESC, id DESC')), true);
    assert.equal(calls.some((c) => c.sql.includes('valid_until::text AS valid_until')), true);
  });

  it('enforces 401 actor auth, validates PERCENT<=100 & calendar date, and writes audit+outbox on create', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.startsWith('INSERT INTO public.admin_coupons')) return [[sampleCoupon({ code: 'NEW10' })], 1];
      return [];
    });
    const service = new AdminMembersCouponsService(ds, new AdminMembersCouponsRepository());
    const actor = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

    await assert.rejects(() => service.createCoupon(LIB_ID, { code: 'NEW10', discountType: 'PERCENT', discountValue: 10, validUntil: '2027-12-31' }), AdminMembersCouponsUnauthorizedException);
    await assert.rejects(() => service.createCoupon(LIB_ID, { code: 'BAD150', discountType: 'PERCENT', discountValue: 150, validUntil: '2027-12-31' }, actor), AdminMembersCouponsValidationException);
    await assert.rejects(() => service.createCoupon(LIB_ID, { code: 'BADDT', discountType: 'FLAT', discountValue: 50, validUntil: '2026-02-29' }, actor), AdminMembersCouponsValidationException);

    const created = await service.createCoupon(LIB_ID, { code: 'new10', discountType: 'PERCENTAGE', discountValue: 10, validUntil: '2027-12-31' }, actor);
    assert.equal(created.statusCode, 201);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.admin_coupons') && c.sql.includes('valid_until::text AS valid_until')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.audit_logs')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('MEMBER.COUPON.CREATED') && c.params[5] === 1), true);
  });

  it('locks row FOR UPDATE, rejects maxUses < usedCount (400), handles 404/delete/audit/outbox, and maps PG error codes', async () => {
    let found = false;
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      if (sql.includes('FOR UPDATE')) return found ? [sampleCoupon({ used_count: 5 })] : [];
      if (sql.startsWith('UPDATE public.admin_coupons') && sql.includes('deleted_at =')) return [[{ id: COUPON_ID }], 1];
      if (sql.startsWith('UPDATE public.admin_coupons')) return [[sampleCoupon({ status: String(params[2]), max_uses: params[3] ?? 50 })], 1];
      return [];
    });
    const service = new AdminMembersCouponsService(ds, new AdminMembersCouponsRepository());
    const actor = { actorId: ACTOR_ID, actorRole: 'ADMIN' };

    await assert.rejects(() => service.updateCoupon(LIB_ID, COUPON_ID, { status: 'DISABLED' }), AdminMembersCouponsUnauthorizedException);
    await assert.rejects(() => service.updateCoupon(LIB_ID, COUPON_ID, { status: 'DISABLED' }, actor), AdminMembersCouponsNotFoundException);
    found = true;
    await assert.rejects(() => service.updateCoupon(LIB_ID, COUPON_ID, { maxUses: 3 }, actor), AdminMembersCouponsValidationException);

    const updated = await service.updateCoupon(LIB_ID, COUPON_ID, { status: 'DISABLED', maxUses: 10 }, actor);
    assert.equal(updated.data.status, 'DISABLED');
    const deleted = await service.deleteCoupon(LIB_ID, COUPON_ID, actor);
    assert.equal(deleted.data.deleted, true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('MEMBER.COUPON.UPDATED')), true);
    assert.equal(calls.some((c) => c.sql.includes('INSERT INTO public.outbox_events') && c.params.includes('MEMBER.COUPON.DELETED')), true);

    const logged: string[] = [];
    const origLoggerError = Logger.prototype.error;
    Logger.prototype.error = function (msg: unknown) { logged.push(String(msg)); };
    try {
      const repo = new AdminMembersCouponsRepository();
      await assert.rejects(() => new AdminMembersCouponsService(makeDs(async () => { throw { code: '23505' }; }), repo).listCoupons(LIB_ID), AdminMembersCouponsConflictException);
      await assert.rejects(() => new AdminMembersCouponsService(makeDs(async () => { throw { code: '22003' }; }), repo).listCoupons(LIB_ID), AdminMembersCouponsValidationException);
      await assert.rejects(() => new AdminMembersCouponsService(makeDs(async () => { throw new Error('boom secret-token'); }), repo).listCoupons(LIB_ID), AdminMembersCouponsTransactionFailedException);
    } finally {
      Logger.prototype.error = origLoggerError;
    }
    assert.equal(logged.some((m) => m.includes('MEMBERS_COUPONS_DB_ERROR') && m.includes('pgCode=23505')), true);
    assert.equal(logged.some((m) => m.includes('MEMBERS_COUPONS_DB_ERROR') && m.includes('name=Error pgCode=none')), true);
    assert.equal(logged.some((m) => m.includes('secret-token')), false);
  });

  it('computes tenant-tz coupon KPIs with mutually exclusive FILTER counts and branch scoping', async () => {
    const calls: Array<{ sql: string; params: unknown[] }> = [];
    const ds = makeDs(async (sql, params = []) => {
      calls.push({ sql, params });
      return [{ total: '10', active: '4', expired: '3', disabled: '2', exhausted: '1', total_used: '75' }];
    });
    const service = new AdminMembersCouponsService(ds, new AdminMembersCouponsRepository());

    await assert.rejects(() => service.getKpis(undefined), AdminMembersCouponsValidationException);
    await assert.rejects(() => service.getKpis(LIB_ID, 'invalid-branch'), AdminMembersCouponsValidationException);

    const res = await service.getKpis(LIB_ID);
    assert.deepEqual(res.data, { total: 10, active: 4, expired: 3, disabled: 2, exhausted: 1, totalUsed: 75 });
    assert.equal(res.statusCode, 200);
    assert.match(calls[0].sql, /WITH tenant_tz AS/);
    assert.match(calls[0].sql, /NOW\(\) AT TIME ZONE tenant_tz\.tz/);
    assert.match(calls[0].sql, /COUNT\(\*\) FILTER/);
    assert.match(calls[0].sql, /c\.deleted_at IS NULL/);
    assert.match(calls[0].sql, /admin_coupons_status_enum/);
    assert.equal(calls[0].sql.includes("'Asia/Kolkata'"), false);
    assert.deepEqual(calls[0].params, [LIB_ID, 'Asia/Kolkata']);

    const branchId = '66666666-6666-4666-8666-666666666666';
    await service.getKpis(LIB_ID, branchId);
    assert.match(calls[1].sql, /public\.branches b/);
    assert.deepEqual(calls[1].params, [LIB_ID, 'Asia/Kolkata', branchId]);

    await service.getKpis(LIB_ID, undefined, 'North Wing');
    assert.deepEqual(calls[2].params, [LIB_ID, 'Asia/Kolkata', 'north wing']);

    const enUrl = new URL('../../coupons-locales/en/admin-members-coupons-messages.json', import.meta.url);
    const hiUrl = new URL('../../coupons-locales/hi/admin-members-coupons-messages.json', import.meta.url);
    const enMsgs = JSON.parse(readFileSync(existsSync(enUrl) ? enUrl : new URL(enUrl.href.replace('/dist/', '/src/')), 'utf8')) as { ADMIN: Record<string, string> };
    const hiMsgs = JSON.parse(readFileSync(existsSync(hiUrl) ? hiUrl : new URL(hiUrl.href.replace('/dist/', '/src/')), 'utf8')) as { ADMIN: Record<string, string> };
    assert.equal(Boolean(enMsgs.ADMIN.MEMBERS_COUPONS_KPIS_RETRIEVED), true);
    assert.equal(Boolean(hiMsgs.ADMIN.MEMBERS_COUPONS_KPIS_RETRIEVED), true);
  });
});
