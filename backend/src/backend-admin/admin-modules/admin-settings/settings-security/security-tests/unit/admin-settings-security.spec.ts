// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-settings-security (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSSECURITY_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-tests/fixtures/admin-settings-security-8states.fixture.js';
import { createAdminSettingsSecurityHarness } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-tests/harness/admin-settings-security.harness.js';
import { mapAdminSettingsSecurityListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-mappers/admin-settings-security-rag.mapper.js';
import { AdminSettingsSecurityReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-read.repository.js';
import { AdminSettingsSecurityWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-repositories/admin-settings-security-write.repository.js';
import { AdminSettingsSecurityService } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-services/admin-settings-security.service.js';
import { AdminSettingsSecurityValidationException } from '@/backend-admin/admin-modules/admin-settings/settings-security/security-exceptions/admin-settings-security.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminSettingsSecurity unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINSETTINGSSECURITY_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSSECURITY_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminSettingsSecurityHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminSettingsSecurityListToRag(ADMINSETTINGSSECURITY_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-settings-security');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('getPolicy returns default policy when none persisted and upsertPolicy merges existing values', async () => {
    let existingPolicy: Record<string, unknown> | null = null;
    const readRepo = {
      findPolicyByLibraryId: async () => existingPolicy,
    } as unknown as AdminSettingsSecurityReadRepository;
    const writeRepo = {
      upsertPolicy: async (_m: EntityManager, input: Record<string, unknown>) => ({
        id: LIB_ID,
        ...input,
        updatedAt: new Date().toISOString(),
      }),
    } as unknown as AdminSettingsSecurityWriteRepository;
    const ds = {
      isInitialized: true,
      manager: {},
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminSettingsSecurityService(ds, readRepo, writeRepo);

    const def = await service.getPolicy(LIB_ID);
    assert.equal(def.data.sessionTimeoutMinutes, 60);
    assert.equal(def.data.mfaRequired, false);

    existingPolicy = {
      id: LIB_ID,
      libraryId: LIB_ID,
      mfaRequired: true,
      sessionTimeoutMinutes: 30,
      maxFailedAttempts: 3,
      ipAllowlist: ['10.0.0.1'],
      updatedAt: new Date().toISOString(),
    };
    const updated = await service.upsertPolicy(LIB_ID, { sessionTimeoutMinutes: 45 });
    assert.equal(updated.data.mfaRequired, true);
    assert.equal(updated.data.sessionTimeoutMinutes, 45);
    assert.deepEqual(updated.data.ipAllowlist, ['10.0.0.1']);
  });

  it('listFraudAlerts validates UUID/pagination and returns canonical meta', async () => {
    const readRepo = {
      listFraudAlerts: async () => ({ items: [], total: 0 }),
    } as unknown as AdminSettingsSecurityReadRepository;
    const writeRepo = {} as AdminSettingsSecurityWriteRepository;
    const ds = { isInitialized: true, manager: {} } as unknown as DataSource;
    const service = new AdminSettingsSecurityService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.listFraudAlerts('bad'), AdminSettingsSecurityValidationException);
    await assert.rejects(() => service.listFraudAlerts(LIB_ID, BRANCH_ID, { limit: 500 }), AdminSettingsSecurityValidationException);

    const res = await service.listFraudAlerts(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(res.success, true);
    assert.equal(res.meta?.total, 0);
    assert.equal(res.meta?.limit, 25);
  });

  it('redacts extended PII keys and IP allowlist in RAG projection', () => {
    const rag = mapAdminSettingsSecurityListToRag([
      {
        id: LIB_ID,
        actionTitle: 'MFA Policy Update',
        userEmail: 'manager@library.org',
        actorEmail: 'admin@library.org',
        account: 'manager@library.org',
        ipAddress: '203.0.113.5',
        ipAllowlist: ['203.0.113.0/24'],
        mfaRequired: true,
      },
    ]) as Array<{ title: string; metadata: Record<string, unknown> }>;

    assert.equal(rag[0].title, 'MFA Policy Update');
    assert.equal('userEmail' in rag[0].metadata, false);
    assert.equal('actorEmail' in rag[0].metadata, false);
    assert.equal('account' in rag[0].metadata, false);
    assert.equal('ipAddress' in rag[0].metadata, false);
    assert.equal('ipAllowlist' in rag[0].metadata, false);
    assert.equal(rag[0].metadata.mfaRequired, true);
  });

  it('enforces self-lockout guard in updateUserStatus and validates revokeSession existence', async () => {
    const SESSION_ID = '33333333-3333-4333-8333-333333333333';
    const USER_ID = '44444444-4444-4444-8444-444444444444';
    const readRepo = {} as AdminSettingsSecurityReadRepository;
    const writeRepo = {
      revokeSession: async () => null,
      updateUserLockStatus: async (_m: EntityManager, input: { targetUserId: string; status: 'ACTIVE' | 'LOCKED' }) => ({
        id: input.targetUserId,
        displayName: 'Branch Manager',
        email: 'bm@library.org',
        role: 'Branch Manager',
        status: input.status,
        lockedAt: input.status === 'LOCKED' ? new Date().toISOString() : null,
        lockReason: null,
      }),
    } as unknown as AdminSettingsSecurityWriteRepository;
    const ds = {
      isInitialized: true,
      transaction: async <T>(fn: (m: EntityManager) => Promise<T>) => fn({} as EntityManager),
    } as unknown as DataSource;
    const service = new AdminSettingsSecurityService(ds, readRepo, writeRepo);

    await assert.rejects(() => service.revokeSession(LIB_ID, SESSION_ID, USER_ID), { name: 'AdminSettingsSecurityNotFoundException' });
    await assert.rejects(
      () => service.updateUserStatus(LIB_ID, USER_ID, USER_ID, { status: 'LOCKED', reason: 'Self lock test' }),
      AdminSettingsSecurityValidationException,
    );

    const lockedOther = await service.updateUserStatus(LIB_ID, USER_ID, '55555555-5555-4555-8555-555555555555', {
      status: 'LOCKED',
      reason: 'Compromised credentials',
    });
    assert.equal(lockedOther.success, true);
    assert.equal(lockedOther.data.status, 'LOCKED');
  });
});
