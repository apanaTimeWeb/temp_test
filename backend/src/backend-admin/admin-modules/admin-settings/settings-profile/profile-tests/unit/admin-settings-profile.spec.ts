// RESPONSIBILITY: Unit specification covering 8 states, pagination, RAG envelope, actor auth, SQL contracts, audit/outbox, and error mapping for admin-settings-profile (Rule 11, Gate 8-9).

import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { randomBytes, scryptSync } from 'node:crypto';

import { ADMINSETTINGSPROFILE_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-tests/fixtures/admin-settings-profile-8states.fixture.js';
import { createAdminSettingsProfileHarness } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-tests/harness/admin-settings-profile.harness.js';
import { AdminSettingsProfileQueryController } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-controllers/admin-settings-profile-query.controller.js';
import { mapAdminSettingsProfileListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile-rag.mapper.js';
import { AdminSettingsProfileMapper } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-mappers/admin-settings-profile.mapper.js';
import { AdminSettingsProfileMasterReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-master-read.repository.js';
import { AdminSettingsProfileReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-read.repository.js';
import { AdminSettingsProfileSubscriptionRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-subscription.repository.js';
import { AdminSettingsProfileWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-repositories/admin-settings-profile-write.repository.js';
import { AdminSettingsProfileService } from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-services/admin-settings-profile.service.js';
import {
  AdminSettingsProfileConflictException,
  AdminSettingsProfileNotFoundException,
  AdminSettingsProfileUnauthorizedException,
  AdminSettingsProfileValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-profile/profile-exceptions/admin-settings-profile.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const USER_ID = '22222222-2222-4222-8222-222222222222';
const SESSION_ID = '33333333-3333-4333-8333-333333333333';
const ACTOR = { actorId: USER_ID, actorRole: 'ADMIN' };

describe('AdminSettingsProfile unit suite', () => {
  it('provides all 8 canonical fixture states and pagination metadata', () => {
    assert.equal(Object.keys(ADMINSETTINGSPROFILE_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSPROFILE_8_STATES.empty.total, 0);
    const harness = createAdminSettingsProfileHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII including licenseKey and preserves response envelope on ?format=rag', async () => {
    const ragList = mapAdminSettingsProfileListToRag([
      {
        id: LIB_ID, libraryId: LIB_ID, libraryName: 'Takshila Central Library', contactEmail: 'owner@takshila.org',
        contactPhone: '+919876543210', ipAddress: '192.0.2.10', licenseKey: 'LIC-SECRET-123',
        businessTimezone: 'Asia/Kolkata',
        nested: { library_id: LIB_ID, contact_email: 'hidden@takshila.org', ok: true },
      },
    ]) as Array<{ title: string; metadata: Record<string, unknown> }>;

    assert.equal(ragList[0].title, 'admin-settings-profile-0');
    assert.equal('libraryId' in ragList[0].metadata, false);
    assert.equal('contactEmail' in ragList[0].metadata, false);
    assert.equal('contactPhone' in ragList[0].metadata, false);
    assert.equal('ipAddress' in ragList[0].metadata, false);
    assert.equal('licenseKey' in ragList[0].metadata, false);
    const nested = ragList[0].metadata.nested as Record<string, unknown>;
    assert.equal('library_id' in nested, false);
    assert.equal('contact_email' in nested, false);
    assert.equal(nested.ok, true);
    assert.equal(ragList[0].metadata.businessTimezone, 'Asia/Kolkata');

    const ctrl = new AdminSettingsProfileQueryController({
      getProfile: async () => ({
        success: true, statusCode: 200, message: 'ADMIN.SETTINGS_PROFILE_RETRIEVED', requestId: USER_ID,
        data: { id: LIB_ID, libraryName: 'Takshila', contactEmail: 'a@b.co', licenseKey: 'LIC-1', businessTimezone: 'Asia/Kolkata' },
      }),
    } as unknown as AdminSettingsProfileService);
    const envRes = (await ctrl.getProfile(LIB_ID, { format: 'rag' })) as { success: boolean; format: string; data: { metadata: Record<string, unknown> } };
    assert.equal(envRes.success, true);
    assert.equal(envRes.format, 'rag');
    assert.equal('licenseKey' in envRes.data.metadata, false);
    assert.equal('contactEmail' in envRes.data.metadata, false);
  });

  it('getProfile validates libraryId, attaches signedInAccount when actor supplied, and falls back to libraries metadata', async () => {
    const mapper = new AdminSettingsProfileMapper();
    const readRepo = {
      findByLibraryId: async () => null,
      findLibraryFallback: async () => ({ id: LIB_ID, name: 'Takshila Central Library', contact_email: 'owner@takshila.org', contact_phone: '+919876543210' }),
      findSignedInAccount: async () => ({ id: USER_ID, displayName: 'Asha Admin', email: 'asha@takshila.org', username: 'asha', role: 'ADMIN' }),
    } as unknown as AdminSettingsProfileReadRepository;
    const service = new AdminSettingsProfileService(
      { isInitialized: true, manager: {} } as unknown as DataSource,
      readRepo, {} as AdminSettingsProfileWriteRepository, mapper, {} as AdminSettingsProfileSubscriptionRepository,
    );

    await assert.rejects(() => service.getProfile('invalid'), AdminSettingsProfileValidationException);
    const res = await service.getProfile(LIB_ID, ACTOR);
    assert.equal(res.success, true);
    assert.equal(res.data.libraryName, 'Takshila Central Library');
    assert.equal(res.data.initials, 'TC');
    assert.deepEqual(res.data.signedInAccount, { id: USER_ID, displayName: 'Asha Admin', email: 'asha@takshila.org', username: 'asha', role: 'ADMIN' });
  });

  it('updateProfile requires actor, locks row, validates logoUrl, writes audit/outbox, and maps PG 23505 to 409', async () => {
    const mapper = new AdminSettingsProfileMapper();
    const events: string[] = [];
    let auditCount = 0;
    let locked = false;
    const readRepo = {
      findForUpdate: async () => { locked = true; return null; },
    } as unknown as AdminSettingsProfileReadRepository;
    const writeRepo = {
      upsertProfile: async (_m: EntityManager, input: Record<string, unknown>) => mapper.toDomain({
        id: LIB_ID, library_id: LIB_ID, library_name: String(input.libraryName), initials: String(input.initials),
        contact_email: String(input.contactEmail), contact_phone: String(input.contactPhone),
        business_timezone: 'Asia/Kolkata', currency_code: 'INR', logo_url: input.logoUrl ? String(input.logoUrl) : null,
        bio: input.bio ? String(input.bio) : null, license_key: null, saas_subscription_status: 'Active',
        saas_plan_id: null, saas_subscription_id: null, platform_config_default_id: null, updated_at: new Date().toISOString(),
      }),
      writeAuditLog: async () => { auditCount += 1; },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { events.push(e.eventType); },
    } as unknown as AdminSettingsProfileWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({ query: async () => [] } as unknown as EntityManager),
    } as unknown as DataSource;
    const service = new AdminSettingsProfileService(ds, readRepo, writeRepo, mapper, {} as AdminSettingsProfileSubscriptionRepository);

    await assert.rejects(() => service.updateProfile(LIB_ID, { libraryName: 'A' }), AdminSettingsProfileUnauthorizedException);
    await assert.rejects(
      () => service.updateProfile(LIB_ID, { libraryName: 'A', contactEmail: 'a@b.co', contactPhone: '12345', logoUrl: 'javascript:alert(1)' }, ACTOR),
      AdminSettingsProfileValidationException,
    );
    await assert.rejects(
      () => service.updateProfile(LIB_ID, { libraryName: 'A', contactEmail: 'a@b.co', contactPhone: '12345', currencyCode: 'ZZZ' }, ACTOR),
      AdminSettingsProfileValidationException,
    );

    const res = await service.updateProfile(
      LIB_ID,
      { libraryName: 'Takshila Study Hall', contactEmail: 'ADMIN@takshila.org', contactPhone: '+919876543210', bio: '  Updated bio  ', logoUrl: 'https://cdn.example.com/logo.png' },
      ACTOR,
    );
    assert.equal(locked, true);
    assert.equal(res.data.initials, 'TS');
    assert.equal(res.data.bio, 'Updated bio');
    assert.equal(res.data.contactEmail, 'admin@takshila.org');
    assert.equal(auditCount, 1);
    assert.deepEqual(events, ['ADMIN.SETTINGS_PROFILE.UPDATED']);

    const conflictService = new AdminSettingsProfileService(
      ds, readRepo,
      { ...writeRepo, upsertProfile: async () => { throw { driverError: { code: '23505' } }; } } as unknown as AdminSettingsProfileWriteRepository,
      mapper, {} as AdminSettingsProfileSubscriptionRepository,
    );
    await assert.rejects(
      () => conflictService.updateProfile(LIB_ID, { libraryName: 'X', contactEmail: 'a@b.co', contactPhone: '123456' }, ACTOR),
      AdminSettingsProfileConflictException,
    );
  });

  it('changePassword enforces actor, validates rules, verifies scrypt, and writes audit/outbox', async () => {
    const mapper = new AdminSettingsProfileMapper();
    const salt = randomBytes(16).toString('hex');
    const hash = `${salt}:${scryptSync('OldPass123', salt, 64).toString('hex')}`;
    const events: string[] = [];
    let auditCount = 0;
    let updatedHash = '';
    const readRepo = {
      findUserForPasswordChange: async () => ({ id: USER_ID, email: 'admin@takshila.org', password_hash: hash }),
    } as unknown as AdminSettingsProfileReadRepository;
    const outboxPayloads: Array<{ eventType: string; payload: Record<string, unknown> }> = [];
    const writeRepo = {
      updateUserPassword: async (_m: EntityManager, _u: string, nextHash: string) => { updatedHash = nextHash; },
      writeAuditLog: async () => { auditCount += 1; },
      writeOutboxEvent: async (_m: EntityManager, e: { eventType: string; payload: Record<string, unknown> }) => {
        events.push(e.eventType);
        outboxPayloads.push(e);
      },
    } as unknown as AdminSettingsProfileWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({ query: async () => [] } as unknown as EntityManager),
    } as unknown as DataSource;
    const service = new AdminSettingsProfileService(ds, readRepo, writeRepo, mapper, {} as AdminSettingsProfileSubscriptionRepository);

    await assert.rejects(() => service.changePassword(undefined, {}), AdminSettingsProfileUnauthorizedException);
    await assert.rejects(
      () => service.changePassword(ACTOR, { currentPassword: 'OldPass123', newPassword: 'NewPass123', confirmPassword: 'OtherPass123' }),
      AdminSettingsProfileValidationException,
    );
    await assert.rejects(
      () => service.changePassword(ACTOR, { currentPassword: 'OldPass123', newPassword: 'OldPass123', confirmPassword: 'OldPass123' }),
      AdminSettingsProfileValidationException,
    );
    await assert.rejects(
      () => service.changePassword(ACTOR, { currentPassword: 'Wrong123', newPassword: 'NewPass123', confirmPassword: 'NewPass123' }),
      AdminSettingsProfileValidationException,
    );

    const ok = await service.changePassword(ACTOR, { currentPassword: 'OldPass123', newPassword: 'NewPass123!Aa', confirmPassword: 'NewPass123!Aa' }, LIB_ID);
    assert.equal(ok.data.updated, true);
    assert.ok(updatedHash.includes(':'));
    assert.equal(auditCount, 1);
    assert.deepEqual(events, ['ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED']);
    assert.equal(outboxPayloads[0]?.payload.mustChangePassword, false);
  });

  it('revokeSession enforces actor, throws 404 when absent, and emits audit/outbox when revoked', async () => {
    const mapper = new AdminSettingsProfileMapper();
    const events: string[] = [];
    let auditCount = 0;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({ query: async () => [] } as unknown as EntityManager),
    } as unknown as DataSource;
    const notFoundService = new AdminSettingsProfileService(
      ds, {} as AdminSettingsProfileReadRepository,
      { revokeUserSession: async () => null } as unknown as AdminSettingsProfileWriteRepository,
      mapper, {} as AdminSettingsProfileSubscriptionRepository,
    );
    await assert.rejects(() => notFoundService.revokeSession(undefined, SESSION_ID), AdminSettingsProfileUnauthorizedException);
    await assert.rejects(() => notFoundService.revokeSession(ACTOR, SESSION_ID, LIB_ID), AdminSettingsProfileNotFoundException);

    const okService = new AdminSettingsProfileService(
      ds, {} as AdminSettingsProfileReadRepository,
      {
        revokeUserSession: async () => ({ id: SESSION_ID }),
        writeAuditLog: async () => { auditCount += 1; },
        writeOutboxEvent: async (_m: EntityManager, e: { eventType: string }) => { events.push(e.eventType); },
      } as unknown as AdminSettingsProfileWriteRepository,
      mapper, {} as AdminSettingsProfileSubscriptionRepository,
    );
    const res = await okService.revokeSession(ACTOR, SESSION_ID, LIB_ID);
    assert.equal(res.data.id, SESSION_ID);
    assert.equal(auditCount, 1);
    assert.deepEqual(events, ['ADMIN.SETTINGS_PROFILE.SESSION_REVOKED']);
  });

  it('repositories match live PG unique index, deterministic ordering, and surface DB errors without silent swallows', async () => {
    const sqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        sqls.push(sql);
        if (sql.includes('INSERT INTO public.admin_profile_settings')) {
          return [[{
            id: LIB_ID, library_id: LIB_ID, library_name: 'Lib', initials: 'LI',
            contact_email: 'a@b.co', contact_phone: '123456', business_timezone: 'Asia/Kolkata',
            currency_code: 'INR', logo_url: null, bio: null, license_key: null,
            saas_subscription_status: 'Active', saas_plan_id: null, saas_subscription_id: null,
            platform_config_default_id: null, updated_at: new Date().toISOString(),
          }]];
        }
        return [];
      },
    } as unknown as EntityManager;

    const mapper = new AdminSettingsProfileMapper();
    const readRepo = new AdminSettingsProfileReadRepository(mapper);
    const writeRepo = new AdminSettingsProfileWriteRepository(mapper);
    await readRepo.listUserSessions(manager, USER_ID);
    await readRepo.listUserLoginHistory(manager, USER_ID);
    await readRepo.findForUpdate(manager, LIB_ID);
    await writeRepo.upsertProfile(manager, {
      libraryId: LIB_ID, libraryName: 'Lib', contactEmail: 'a@b.co', contactPhone: '123456',
      businessTimezone: 'Asia/Kolkata', currencyCode: 'INR',
    });

    assert.ok(sqls[0].includes('ORDER BY last_seen_at DESC, id DESC'));
    assert.ok(sqls[1].includes('ORDER BY occurred_at DESC, id DESC'));
    assert.ok(sqls[2].includes('FOR UPDATE'));
    assert.ok(sqls[3].includes('SELECT currency_code FROM public.admin_profile_settings'));
    assert.ok(sqls[4].includes('ON CONFLICT (library_id) WHERE deleted_at IS NULL'));

    // SEC-06: Reject currency mutation when non-deleted financial records exist.
    const lockedCurrencyManager = {
      query: async (sql: string) => {
        if (sql.includes('SELECT currency_code')) return [{ currency_code: 'INR' }];
        if (sql.includes('admin_payments') && sql.includes('admin_expenses')) return [{ has_records: true }];
        return [];
      },
    } as unknown as EntityManager;
    await assert.rejects(
      () => writeRepo.upsertProfile(lockedCurrencyManager, {
        libraryId: LIB_ID, libraryName: 'Lib', contactEmail: 'a@b.co', contactPhone: '123456',
        businessTimezone: 'Asia/Kolkata', currencyCode: 'USD',
      }),
      AdminSettingsProfileConflictException,
    );

    const outboxCalls: Array<{ sql: string; params: unknown[] }> = [];
    const pwSqls: string[] = [];
    const pwManager = {
      query: async (sql: string, params: unknown[] = []) => {
        pwSqls.push(sql);
        if (sql.includes('outbox_events')) outboxCalls.push({ sql, params });
        if (sql.includes('UPDATE public.users')) return [{ id: USER_ID }];
        return [];
      },
    } as unknown as EntityManager;
    await writeRepo.updateUserPassword(pwManager, USER_ID, 'h');
    await writeRepo.writeOutboxEvent(pwManager, { eventType: 'ADMIN.SETTINGS_PROFILE.UPDATED', aggregateId: LIB_ID, payload: { libraryId: LIB_ID } });
    assert.ok(pwSqls.some((s) => s.includes('UPDATE public.users')));
    assert.ok(pwSqls.every((s) => !s.includes('superadmin_users_directory_records')));
    assert.equal(outboxCalls.length, 1);
    assert.equal(outboxCalls[0].sql.includes('$6::int'), true);
    assert.equal(outboxCalls[0].params[5], 1);

    const failingManager = { query: async () => { throw new Error('DB_BOOM'); } } as unknown as EntityManager;
    await assert.rejects(() => readRepo.findLibraryFallback(failingManager, LIB_ID), /DB_BOOM/);
    await assert.rejects(() => writeRepo.updateUserPassword(failingManager, USER_ID, 'h'), /DB_BOOM/);
    const subRepo = new AdminSettingsProfileSubscriptionRepository(readRepo);
    await assert.rejects(() => subRepo.findSubscriptionSummary(failingManager, LIB_ID), /DB_BOOM/);
  });

  it('findSubscriptionSummary exposes admin/storage/seat/locker quotas honestly and excludes MANUAL_FREE_WEB from messages', async () => {
    const subSqls: string[] = [];
    const manager = {
      query: async (sql: string) => {
        subSqls.push(sql);
        if (sql.includes('superadmin_saas_subscriptions')) {
          return [{
            status: 'ACTIVE', is_expired: false, billing_cycle: 'MONTHLY', starts_at: new Date().toISOString(),
            expires_at: new Date(Date.now() + 86_400_000 * 10).toISOString(), recurring_amount_minor: '99900',
            currency: 'INR', auto_renewal: true, plan_name: 'Pro', branch_limit: 2, member_limit: 100,
            admin_limit: 3, staff_limit: 5, seat_limit: 50, locker_limit: 2, storage_limit_bytes: '1073741824',
            sms_credits: 100, whatsapp_credits: 200,
            support_level: 'PRIORITY', api_access: true, export_access: true, advanced_reports: true, backup_policy: 'DAILY',
          }];
        }
        if (sql.includes('used_lockers')) {
          return [{ used_branches: 1, used_members: 40, used_admins: 2, used_seats: 20, used_lockers: 3, used_staff: 2, used_messages: 10 }];
        }
        return [];
      },
    } as unknown as EntityManager;
    const readRepo = { findByLibraryId: async () => null } as unknown as AdminSettingsProfileReadRepository;
    const subRepo = new AdminSettingsProfileSubscriptionRepository(readRepo);
    const summary = await subRepo.findSubscriptionSummary(manager, LIB_ID);

    assert.ok(subSqls.some((s) => s.includes('p.seat_limit') && s.includes('p.locker_limit') && s.includes('p.admin_limit') && s.includes('p.storage_limit_bytes')));
    assert.ok(subSqls.some((s) => s.includes('public.admin_lockers')));
    assert.ok(subSqls.some((s) => s.includes('public.role_user_assignments') && s.includes("'LIBRARY_OWNER'")));
    assert.ok(subSqls.some((s) => s.includes("'MANUAL_FREE_WEB'")));
    assert.equal(summary.provider, 'Managed Subscription');
    assert.deepEqual(summary.quotas.seats, { used: 20, total: 50, limit: 50, isUnlimited: false, isExceeded: false, overBy: 0 });
    assert.deepEqual(summary.quotas.lockers, { used: 3, total: 2, limit: 2, isUnlimited: false, isExceeded: true, overBy: 1 });
    assert.ok(subSqls.some((s) => s.includes("status::text IN ('ACTIVE', 'SUSPENDED', 'PENDING')")));
    assert.deepEqual(summary.quotas.admins, { used: 2, total: 3, limit: 3, isUnlimited: false, isExceeded: false, overBy: 0 });
    assert.deepEqual(summary.quotas.storageBytes, { used: 0, total: 1073741824, limit: 1073741824, isUnlimited: false, isExceeded: false, overBy: 0, isTracked: true });
  });

  it('enforces split-DB separation between TENANT_DB and MASTER_DB read repositories (AD-U03-B15)', async () => {
    const mapper = new AdminSettingsProfileMapper();
    const masterReadRepo = new AdminSettingsProfileMasterReadRepository(mapper);
    const readRepo = new AdminSettingsProfileReadRepository(mapper, masterReadRepo);
    const activeTxManager = {
      queryRunner: { isTransactionActive: true },
      query: async () => [],
    } as unknown as EntityManager;

    await assert.rejects(
      () => readRepo.findLibraryFallback(activeTxManager, LIB_ID),
      /SPLIT_DB\.CROSS_TRANSACTION_READ_FORBIDDEN/,
    );
    await assert.rejects(
      () => masterReadRepo.listUserSessions(activeTxManager, USER_ID),
      /SPLIT_DB\.CROSS_TRANSACTION_READ_FORBIDDEN/,
    );
    await assert.rejects(
      () => masterReadRepo.listUserLoginHistory(activeTxManager, USER_ID),
      /SPLIT_DB\.CROSS_TRANSACTION_READ_FORBIDDEN/,
    );
    await assert.rejects(
      () => readRepo.findSignedInAccount(activeTxManager, USER_ID, 'ADMIN'),
      /SPLIT_DB\.CROSS_TRANSACTION_READ_FORBIDDEN/,
    );

    const tenantSqls: string[] = [];
    const masterSqls: string[] = [];
    const tenantMgr = { query: async (sql: string) => { tenantSqls.push(sql); return []; } } as unknown as EntityManager;
    const masterMgr = { query: async (sql: string) => { masterSqls.push(sql); return []; } } as unknown as EntityManager;
    await readRepo.findByLibraryId(tenantMgr, LIB_ID);
    await readRepo.findLibraryFallback(masterMgr, LIB_ID);
    assert.ok(tenantSqls.every((s) => s.includes('admin_profile_settings')));
    assert.ok(masterSqls.every((s) => s.includes('public.libraries') && !s.includes('admin_profile_settings')));
  });

  it('keeps EN and HI error/message catalogs in 1:1 parity', () => {
    for (const kind of ['errors', 'messages'] as const) {
      const en = JSON.parse(readFileSync(`src/backend-admin/admin-modules/admin-settings/settings-profile/profile-locales/en/admin-settings-profile-${kind}.json`, 'utf8')) as Record<string, string>;
      const hi = JSON.parse(readFileSync(`src/backend-admin/admin-modules/admin-settings/settings-profile/profile-locales/hi/admin-settings-profile-${kind}.json`, 'utf8')) as Record<string, string>;
      assert.deepEqual(Object.keys(en).sort(), Object.keys(hi).sort());
    }
  });
});
