// RESPONSIBILITY: Behavioral unit tests for data-archival-retention-policy invariants, lifecycle persistence, and fail-closed repository.

import assert from 'node:assert/strict';
import test from 'node:test';

import type { DataSource } from 'typeorm';

import {
  SuperadminDataArchivalRetentionPolicyInternalException,
  SuperadminDataArchivalRetentionPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';
import {
  type ArchiveRecordActionState,
  type RetentionPolicyRecord,
  type RetentionRuleRecord,
  SuperadminDataArchivalRetentionPolicyReadRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.js';
import { SuperadminDataArchivalRetentionPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-services/superadmin-data-archival-retention-policy.service.js';

function createInMemoryRetentionRepoDouble(): SuperadminDataArchivalRetentionPolicyReadRepository {
  let policy: RetentionPolicyRecord = {
    archiveAfterDays: 365,
    purgeAfterDays: 1095,
    legalHoldEnabled: false,
    updatedAt: '2026-06-01T00:00:00.000Z',
  };
  const rules = new Map<string, RetentionRuleRecord>();
  const actions = new Map<string, ArchiveRecordActionState>();
  return {
    getPolicyAsync: async () => policy,
    savePolicyAsync: async (next: RetentionPolicyRecord) => {
      policy = next;
      return policy;
    },
    listRulesAsync: async () => Array.from(rules.values()),
    saveRuleAsync: async (rule: RetentionRuleRecord) => {
      rules.set(rule.id, rule);
      return rule;
    },
    saveRecordActionAsync: async (action: ArchiveRecordActionState) => {
      actions.set(action.recordId, action);
      return action;
    },
    getRecordActionAsync: async (recordId: string) => actions.get(recordId) ?? null,
    findRuleByIdAsync: async (ruleId: string) => rules.get(ruleId) ?? null,
  } as unknown as SuperadminDataArchivalRetentionPolicyReadRepository;
}

test('data-archival-retention-policy updates policy, enforces purgeAfterDays >= archiveAfterDays, manages rules and legal holds', async () => {
  const service = new SuperadminDataArchivalRetentionPolicyService(createInMemoryRetentionRepoDouble());
  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: ['superadmin.data_archival.view', 'superadmin.data_archival.manage'],
  };

  await assert.rejects(
    () => service.updatePolicy(actor, { archiveAfterDays: 365, purgeAfterDays: 90, legalHoldEnabled: false }),
    SuperadminDataArchivalRetentionPolicyValidationException,
  );

  const updated = await service.updatePolicy(actor, {
    archiveAfterDays: 180,
    purgeAfterDays: 730,
    legalHoldEnabled: true,
  });
  assert.equal(updated.legalHoldEnabled, true);

  const rule = await service.createRule(actor, { archiveAfterDays: 90, purgeAfterDays: 365, legalHoldEnabled: false });
  assert.equal((await service.listRules(actor)).total, 1);
  const updatedRule = await service.updateRule(actor, rule.id, {
    retentionPeriodDays: 120,
    postRetentionAction: 'ARCHIVE_TO_COLD_STORAGE',
    targetStorageTier: 'COLD_GLACIER_VAULT',
    isEnabled: true,
  });
  assert.equal(updatedRule.archiveAfterDays, 120);
  assert.equal(updatedRule.retentionPeriodDays, 120);

  const heldOn = await service.legalHoldRecord(actor, 'rec-1', { reason: 'Statutory hold review' });
  assert.equal(heldOn.legalHold, true);

  await assert.rejects(
    () => service.unarchiveRecord(actor, 'rec-1'),
    SuperadminDataArchivalRetentionPolicyValidationException,
  );

  const heldOff = await service.legalHoldRecord(actor, 'rec-1', { legalHold: false, reason: 'Released' });
  assert.equal(heldOff.legalHold, false);

  const unarchived = await service.unarchiveRecord(actor, 'rec-1');
  assert.equal(unarchived.status, 'QUEUED_UNARCHIVE');

  const rag = await service.getPolicy(actor, 'rag');
  assert.ok('format' in rag && rag.format === 'rag');
});

test('data-archival-retention-policy repository fails closed when DataSource is unavailable', async () => {
  const uninitRepo = new SuperadminDataArchivalRetentionPolicyReadRepository({ isInitialized: false } as DataSource);
  await assert.rejects(() => uninitRepo.getPolicyAsync(), SuperadminDataArchivalRetentionPolicyInternalException);
});
