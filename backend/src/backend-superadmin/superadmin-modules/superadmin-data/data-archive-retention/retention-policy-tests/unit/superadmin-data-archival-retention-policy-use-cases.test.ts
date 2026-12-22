// RESPONSIBILITY: Behavioral unit tests for data-archive-retention invariants, legal-hold safety, soft-delete protection, and fail-closed repositories.

import assert from 'node:assert/strict';
import test from 'node:test';

import { ForbiddenException } from '@nestjs/common';
import type { DataSource } from 'typeorm';

import {
  SuperadminDataArchivalRetentionPolicyConflictException,
  SuperadminDataArchivalRetentionPolicyInternalException,
  SuperadminDataArchivalRetentionPolicyNotFoundException,
  SuperadminDataArchivalRetentionPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';
import {
  type ArchiveRecordActionState,
  type OverviewStatsRecord,
  type RetentionPolicyRecord,
  type RetentionRuleRecord,
  hydrateRule,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read-helpers.js';
import { SuperadminDataArchivalRetentionPolicyReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.js';
import { SuperadminDataArchivalRetentionPolicyWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-write.repository.js';
import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

const ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000099',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.data_archival.view', 'superadmin.data_archival.manage'],
};

function createRepoDoubles(initialStats?: OverviewStatsRecord) {
  let policy: RetentionPolicyRecord = {
    archiveAfterDays: 365,
    purgeAfterDays: 1095,
    legalHoldEnabled: false,
    updatedAt: '2026-06-01T00:00:00.000Z',
  };
  const rules = new Map<string, RetentionRuleRecord>();
  const actions = new Map<string, ArchiveRecordActionState>();
  const stats: OverviewStatsRecord = initialStats ?? {
    totalArchivedCount: 0,
    totalArchivedRecords: 0,
    totalColdStorageBytes: 0,
    activeRetentionRulesCount: 0,
    activeLegalHoldsCount: 0,
  };
  const readRepo = {
    getPolicyAsync: async () => policy,
    listRulesAsync: async () => Array.from(rules.values()),
    findRuleByIdAsync: async (ruleId: string) => rules.get(ruleId) ?? null,
    getRecordActionAsync: async (recordId: string) => actions.get(recordId) ?? null,
    getOverviewStatsAsync: async () => stats,
    listArchiveRecordsAsync: async () => [],
  } as unknown as SuperadminDataArchivalRetentionPolicyReadRepository;
  const writeRepo = {
    savePolicyAsync: async (next: RetentionPolicyRecord) => {
      policy = next;
      return policy;
    },
    saveRuleAsync: async (rule: RetentionRuleRecord) => {
      rules.set(rule.id, rule);
      return rule;
    },
    saveRecordActionAsync: async (action: ArchiveRecordActionState) => {
      actions.set(action.recordId, action);
      return action;
    },
  } as unknown as SuperadminDataArchivalRetentionPolicyWriteRepository;
  return { readRepo, writeRepo };
}

test('data-archive-retention updates policy, rules, preserves fields on partial PATCH, and enforces legal holds', async () => {
  const { readRepo, writeRepo } = createRepoDoubles();
  const service = new SuperadminDataArchivalRetentionPolicyService(readRepo, writeRepo);

  await assert.rejects(
    () => service.updatePolicy(ACTOR, { archiveAfterDays: 365, purgeAfterDays: 90, legalHoldEnabled: false }),
    SuperadminDataArchivalRetentionPolicyValidationException,
  );
  const updated = await service.updatePolicy(ACTOR, { archiveAfterDays: 180, purgeAfterDays: 730, legalHoldEnabled: true });
  assert.equal(updated.legalHoldEnabled, true);

  const rule = await service.createRule(ACTOR, {
    archiveAfterDays: 90,
    purgeAfterDays: 500,
    postRetentionAction: 'LEGAL_HOLD',
  });
  assert.equal(rule.legalHoldEnabled, true);
  assert.equal(rule.isEnabled, false);
  assert.equal((await service.listRules(ACTOR)).total, 1);

  const updatedRule = await service.updateRule(ACTOR, rule.id, {
    retentionPeriodDays: 120,
    targetStorageTier: 'COLD_GLACIER_VAULT',
    isEnabled: true,
  });
  assert.equal(updatedRule.archiveAfterDays, 120);
  assert.equal(updatedRule.purgeAfterDays, 500);
  assert.equal(updatedRule.legalHoldEnabled, true);

  const heldOn = await service.legalHoldRecord(ACTOR, 'rec-1', { reason: 'Statutory hold review' });
  assert.equal(heldOn.legalHold, true);
  await assert.rejects(() => service.unarchiveRecord(ACTOR, 'rec-1'), SuperadminDataArchivalRetentionPolicyValidationException);

  const heldOff = await service.legalHoldRecord(ACTOR, 'rec-1', { legalHold: false, reason: 'Released' });
  assert.equal(heldOff.legalHold, false);
  assert.equal((await service.unarchiveRecord(ACTOR, 'rec-1')).status, 'QUEUED_UNARCHIVE');

  const overview = await service.getOverview(ACTOR);
  assert.equal(overview.activeRetentionRulesCount, 0);
  assert.equal(overview.totalArchivedRecords, 0);

  const rag = await service.getPolicy(ACTOR, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
  await assert.rejects(() => service.getPolicy(ACTOR, 'xml'), SuperadminDataArchivalRetentionPolicyValidationException);
  await assert.rejects(
    () => service.listArchiveRecords(ACTOR, { entityType: 'BAD_TYPE' }),
    SuperadminDataArchivalRetentionPolicyValidationException,
  );
  await assert.rejects(
    () => service.getPolicy({ actorId: ACTOR.actorId, roleId: 'VIEWER', permissions: [] }),
    ForbiddenException,
  );
});

test('hydrateRule derives isEnabled as inverse of legalHoldEnabled when omitted', () => {
  const active = hydrateRule({ id: 'r1', archiveAfterDays: 90, legalHoldEnabled: false });
  assert.equal(active.isEnabled, true);
  const held = hydrateRule({ id: 'r2', archiveAfterDays: 90, postRetentionAction: 'LEGAL_HOLD' });
  assert.equal(held.legalHoldEnabled, true);
  assert.equal(held.isEnabled, false);
  assert.equal(held.updatedAt, null);
});

test('read repository fails closed on uninitialized DataSource and DB errors across legal-hold and rule queries', async () => {
  const uninitRepo = new SuperadminDataArchivalRetentionPolicyReadRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.getPolicyAsync(), SuperadminDataArchivalRetentionPolicyInternalException);

  const failingDs = { isInitialized: true, query: async () => { throw new Error('pg down'); } } as unknown as DataSource;
  const failingRead = new SuperadminDataArchivalRetentionPolicyReadRepository(failingDs);
  await assert.rejects(() => failingRead.findRuleByIdAsync('r-1'), SuperadminDataArchivalRetentionPolicyInternalException);
  await assert.rejects(() => failingRead.getRecordActionAsync('rec-1'), SuperadminDataArchivalRetentionPolicyInternalException);

  let callCount = 0;
  const canonicalFailDs = {
    isInitialized: true,
    query: async () => {
      callCount += 1;
      if (callCount <= 2) return [];
      throw new Error('canonical table unreachable');
    },
  } as unknown as DataSource;
  await assert.rejects(
    () => new SuperadminDataArchivalRetentionPolicyReadRepository(canonicalFailDs).listRulesAsync(),
    SuperadminDataArchivalRetentionPolicyInternalException,
  );
});

test('write repository refuses soft-delete resurrection, maps PG error codes, and writes text resource_id to audit_logs', async () => {
  const calls: Array<{ sql: string; params?: unknown[] }> = [];
  const emptyReturningDs = {
    isInitialized: true,
    transaction: async (cb: (m: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<unknown>) =>
      cb({ query: async (sql, params) => { calls.push({ sql, params }); return []; } }),
  } as unknown as DataSource;
  const writeRepo = new SuperadminDataArchivalRetentionPolicyWriteRepository(emptyReturningDs);
  await assert.rejects(
    () => writeRepo.savePolicyAsync({ archiveAfterDays: 90, purgeAfterDays: 365, legalHoldEnabled: false, updatedAt: null }, ACTOR.actorId),
    SuperadminDataArchivalRetentionPolicyNotFoundException,
  );
  assert.ok(!calls[0].sql.includes('deleted_at = NULL'));
  assert.ok(calls[0].sql.includes('deleted_at IS NULL'));

  const conflictDs = {
    isInitialized: true,
    query: async () => { throw { code: '23505' }; },
  } as unknown as DataSource;
  await assert.rejects(
    () => new SuperadminDataArchivalRetentionPolicyWriteRepository(conflictDs).saveRuleAsync(
      { id: 'r1', archiveAfterDays: 90, purgeAfterDays: 180, legalHoldEnabled: false, updatedAt: null },
      ACTOR.actorId,
    ),
    SuperadminDataArchivalRetentionPolicyConflictException,
  );

  const auditCalls: Array<{ sql: string; params?: unknown[] }> = [];
  const okDs = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      auditCalls.push({ sql, params });
      return sql.includes('RETURNING') ? [{ record_id: 'rec-abc', status: 'QUEUED_UNARCHIVE', legal_hold: false, actor_id: ACTOR.actorId }] : [];
    },
  } as unknown as DataSource;
  await new SuperadminDataArchivalRetentionPolicyWriteRepository(okDs).saveRecordActionAsync({
    recordId: 'rec-abc', status: 'QUEUED_UNARCHIVE', legalHold: false, updatedAt: null, actorId: ACTOR.actorId,
  });
  assert.equal(auditCalls[1].params?.[4], 'rec-abc');
  assert.ok(auditCalls[1].sql.includes('$5::text'));
});
