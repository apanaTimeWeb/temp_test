// RESPONSIBILITY: Unit specification for admin-members-directory metadata options and renewal reminders (AD-U17-B14).

import 'reflect-metadata';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { AdminMembersDirectoryMetadataController } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory-metadata.controller.js';
import { AdminMembersDirectoryQueryController } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory-query.controller.js';
import { AdminMembersDirectoryCommandController } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-controllers/admin-members-directory-command.controller.js';
import {
  AdminMembersDirectoryConflictException,
  AdminMembersDirectoryNotFoundException,
  AdminMembersDirectoryUnauthorizedException,
  AdminMembersDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-exceptions/admin-members-directory.exceptions.js';
import { AdminMembersDirectoryMetadataRepository } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-metadata.repository.js';
import { AdminMembersDirectoryMetadataService } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-services/admin-members-directory-metadata.service.js';
import { MembersDirectoryModule } from '@/backend-admin/admin-modules/admin-members/members-directory/members-directory.module.js';
import { AdminCoreIdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { REQUIRE_FEATURE_METADATA_KEY } from '@/core/feature-governance/core-require-feature.decorator.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const MEMBER_ID = '33333333-3333-4333-8333-333333333333';
const OPTION_ID = '44444444-4444-4444-8444-444444444444';
const REMINDER_ID = '55555555-5555-4555-8555-555555555555';
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';

function makeDs(manager: EntityManager): DataSource {
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
}

describe('AdminMembersDirectoryMetadata unit suite (AD-U17-B14)', () => {
  it('registers MetadataController strictly before QueryController and CommandController with expected guards and interceptors', () => {
    const controllers = (Reflect.getMetadata('controllers', MembersDirectoryModule) ?? []) as unknown[];
    const metaIdx = controllers.indexOf(AdminMembersDirectoryMetadataController);
    const queryIdx = controllers.indexOf(AdminMembersDirectoryQueryController);
    const cmdIdx = controllers.indexOf(AdminMembersDirectoryCommandController);
    assert.ok(metaIdx >= 0 && queryIdx > metaIdx && cmdIdx > metaIdx, 'MetadataController must precede QueryController and CommandController');

    const guards = (Reflect.getMetadata('__guards__', AdminMembersDirectoryMetadataController) ?? []) as unknown[];
    assert.deepEqual(guards, [JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard]);
    assert.equal(Reflect.getMetadata(REQUIRE_FEATURE_METADATA_KEY, AdminMembersDirectoryMetadataController), 'admin:members-directory');

    for (const method of ['createMetadataOption', 'deleteMetadataOption', 'recordRenewalReminder'] as const) {
      const fn = AdminMembersDirectoryMetadataController.prototype[method];
      const interceptors = (Reflect.getMetadata('__interceptors__', fn) ?? []) as unknown[];
      assert.equal(interceptors.includes(AdminCoreIdempotencyInterceptor), true, `${method} must use AdminCoreIdempotencyInterceptor`);
    }
  });

  it('lists metadata options with tenant scoping, deleted_at guard, and optional kind validation', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        return [{ id: OPTION_ID, kind: 'CATEGORY', value: 'Competitive Exam', created_at: new Date('2026-12-25T10:00:00.000Z') }];
      },
    } as unknown as EntityManager;
    const svc = new AdminMembersDirectoryMetadataService(makeDs(manager), new AdminMembersDirectoryMetadataRepository());

    await assert.rejects(() => svc.listMetadataOptions(undefined), AdminMembersDirectoryValidationException);
    await assert.rejects(() => svc.listMetadataOptions(LIB_ID, 'INVALID'), AdminMembersDirectoryValidationException);

    const res = await svc.listMetadataOptions(LIB_ID, 'CATEGORY');
    assert.equal(res.statusCode, 200);
    assert.equal(res.success, true);
    assert.deepEqual(res.data, [{ id: OPTION_ID, kind: 'CATEGORY', value: 'Competitive Exam', createdAt: '2026-12-25T10:00:00.000Z' }]);
    assert.match(queries[0].sql, /deleted_at IS NULL/);
    assert.deepEqual(queries[0].params, [LIB_ID, 'CATEGORY']);
  });

  it('creates metadata option trimmed, enforces 401/400/409 CI duplicate and PG 23505, and writes audit_logs', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    let duplicateExists = false;
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('LOWER(value) = LOWER(')) return duplicateExists ? [{ id: OPTION_ID }] : [];
        if (sql.startsWith('INSERT INTO public.admin_member_metadata_options')) {
          return [{ id: OPTION_ID, kind: params[2], value: params[3], created_at: '2026-12-25T10:00:00.000Z' }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const svc = new AdminMembersDirectoryMetadataService(makeDs(manager), new AdminMembersDirectoryMetadataRepository());

    await assert.rejects(() => svc.createMetadataOption(LIB_ID, { kind: 'CATEGORY', value: 'UPSC' }), AdminMembersDirectoryUnauthorizedException);
    await assert.rejects(() => svc.createMetadataOption(LIB_ID, { kind: 'CATEGORY', value: '   ' }, { actorId: ACTOR_ID }), AdminMembersDirectoryValidationException);
    await assert.rejects(() => svc.createMetadataOption(LIB_ID, { kind: 'CATEGORY', value: 'x'.repeat(81) }, { actorId: ACTOR_ID }), AdminMembersDirectoryValidationException);
    await assert.rejects(() => svc.createMetadataOption(LIB_ID, { kind: 'OTHER', value: 'UPSC' }, { actorId: ACTOR_ID }), AdminMembersDirectoryValidationException);

    const created = await svc.createMetadataOption(LIB_ID, { kind: 'DEPARTMENT', value: '  Law Studies  ' }, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(created.statusCode, 201);
    assert.equal(created.data.value, 'Law Studies');
    assert.equal(created.data.kind, 'DEPARTMENT');
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs') && q.params[4] === 'ADMIN.MEMBERS_DIRECTORY.METADATA_OPTION_CREATED'), true);

    duplicateExists = true;
    await assert.rejects(() => svc.createMetadataOption(LIB_ID, { kind: 'DEPARTMENT', value: 'law studies' }, { actorId: ACTOR_ID }), AdminMembersDirectoryConflictException);

    const raceSvc = new AdminMembersDirectoryMetadataService(
      makeDs({
        query: async (sql: string) => {
          if (sql.includes('LOWER(value) = LOWER(')) return [];
          throw { code: '23505' };
        },
      } as unknown as EntityManager),
      new AdminMembersDirectoryMetadataRepository(),
    );
    await assert.rejects(() => raceSvc.createMetadataOption(LIB_ID, { kind: 'CATEGORY', value: 'Race' }, { actorId: ACTOR_ID }), AdminMembersDirectoryConflictException);
  });

  it('soft-deletes metadata option with audit_logs and returns 404 when missing', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    let found = true;
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.startsWith('UPDATE public.admin_member_metadata_options')) {
          return found ? [{ id: OPTION_ID, kind: 'CATEGORY', value: 'UPSC' }] : [];
        }
        return [];
      },
    } as unknown as EntityManager;
    const svc = new AdminMembersDirectoryMetadataService(makeDs(manager), new AdminMembersDirectoryMetadataRepository());

    await assert.rejects(() => svc.deleteMetadataOption(LIB_ID, OPTION_ID), AdminMembersDirectoryUnauthorizedException);
    const del = await svc.deleteMetadataOption(LIB_ID, OPTION_ID, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(del.statusCode, 200);
    assert.deepEqual(del.data, { deleted: true, id: OPTION_ID });
    assert.match(queries[0].sql, /SET deleted_at = NOW\(\)/);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs') && q.params[4] === 'ADMIN.MEMBERS_DIRECTORY.METADATA_OPTION_DELETED'), true);

    found = false;
    await assert.rejects(() => svc.deleteMetadataOption(LIB_ID, OPTION_ID, { actorId: ACTOR_ID }), AdminMembersDirectoryNotFoundException);
  });

  it('lists renewal reminders newest first capped at 500 scoped by library and optional branch', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        return [{ id: REMINDER_ID, member_id: MEMBER_ID, branch_id: BRANCH_ID, reminded_at: new Date('2026-12-25T11:00:00.000Z'), channel: 'SMS' }];
      },
    } as unknown as EntityManager;
    const svc = new AdminMembersDirectoryMetadataService(makeDs(manager), new AdminMembersDirectoryMetadataRepository());

    const res = await svc.listRenewalReminders(LIB_ID, BRANCH_ID);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.data, [{ id: REMINDER_ID, memberId: MEMBER_ID, branchId: BRANCH_ID, remindedAt: '2026-12-25T11:00:00.000Z', channel: 'SMS' }]);
    assert.match(queries[0].sql, /ORDER BY reminded_at DESC, id DESC/);
    assert.match(queries[0].sql, /LIMIT 500/);
    assert.deepEqual(queries[0].params, [LIB_ID, BRANCH_ID]);
  });

  it('records renewal reminder with member verification (404), default WHATSAPP channel, reminded_by, and audit_logs', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    let memberExists = true;
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM public.admin_members')) return memberExists ? [{ id: MEMBER_ID, branch_id: BRANCH_ID }] : [];
        if (sql.startsWith('INSERT INTO public.admin_member_renewal_reminders')) {
          return [{ id: REMINDER_ID, member_id: params[3], branch_id: params[2], reminded_at: '2026-12-25T11:05:00.000Z', channel: params[5] }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const svc = new AdminMembersDirectoryMetadataService(makeDs(manager), new AdminMembersDirectoryMetadataRepository());

    await assert.rejects(() => svc.recordRenewalReminder(LIB_ID, MEMBER_ID, {}), AdminMembersDirectoryUnauthorizedException);
    await assert.rejects(() => svc.recordRenewalReminder(LIB_ID, MEMBER_ID, { channel: 'PIGEON' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminMembersDirectoryValidationException);

    const defRes = await svc.recordRenewalReminder(LIB_ID, MEMBER_ID, undefined, BRANCH_ID, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(defRes.statusCode, 201);
    assert.equal(defRes.data.channel, 'WHATSAPP');
    assert.equal(defRes.data.branchId, BRANCH_ID);
    const ins = queries.find((q) => q.sql.startsWith('INSERT INTO public.admin_member_renewal_reminders'));
    assert.equal(ins?.params[4], ACTOR_ID);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs') && q.params[4] === 'ADMIN.MEMBERS_DIRECTORY.RENEWAL_REMINDER_RECORDED'), true);

    const smsRes = await svc.recordRenewalReminder(LIB_ID, MEMBER_ID, { channel: 'EMAIL' }, undefined, { actorId: ACTOR_ID });
    assert.equal(smsRes.data.channel, 'EMAIL');

    memberExists = false;
    await assert.rejects(() => svc.recordRenewalReminder(LIB_ID, MEMBER_ID, { channel: 'SMS' }, BRANCH_ID, { actorId: ACTOR_ID }), AdminMembersDirectoryNotFoundException);
  });
});
