// RESPONSIBILITY: Application service for data-archival-retention-policy: enforces RBAC, validates retention invariants, and delegates persistence to SuperadminDataArchivalRetentionPolicyReadRepository.
// FLOW: Controllers -> SuperadminDataArchivalRetentionPolicyService -> SuperadminDataArchivalRetentionPolicyReadRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminDataArchivalRetentionPolicyInternalException,
  SuperadminDataArchivalRetentionPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archival-retention-policy/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';
import {
  type RetentionPolicyRecord,
  type RetentionRuleRecord,
  SuperadminDataArchivalRetentionPolicyReadRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archival-retention-policy/retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.js';

export const RetentionPolicySchema = z
  .object({
    archiveAfterDays: z.coerce.number().int().min(30).max(3650),
    purgeAfterDays: z.coerce.number().int().min(90).max(3650),
    legalHoldEnabled: z.boolean(),
  })
  .strict()
  .refine((v) => v.purgeAfterDays >= v.archiveAfterDays, {
    message: 'purgeAfterDays must be greater than or equal to archiveAfterDays',
  });

export const LegalHoldToggleSchema = z
  .object({
    legalHold: z.boolean().optional(),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();

export interface SuperadminDataArchivalActor {
  actorId: string;
  roleId: string;
  permissions: readonly string[];
}

/**
 * Application service for superadmin data archival retention policies, rules, and legal holds.
 */
@Injectable()
export class SuperadminDataArchivalRetentionPolicyService {
  constructor(@Optional() private readonly repository?: SuperadminDataArchivalRetentionPolicyReadRepository) {}

  private assertRepository(): SuperadminDataArchivalRetentionPolicyReadRepository {
    if (!this.repository) {
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Retention policy repository is not available');
    }
    return this.repository;
  }

  /**
   * Returns the current retention policy from PostgreSQL (or RAG projection).
   */
  async getPolicy(
    actor: SuperadminDataArchivalActor,
    format?: 'json' | 'rag',
  ): Promise<
    | RetentionPolicyRecord
    | { format: 'rag'; module: 'superadmin-data-archival-retention-policy'; document: string }
  > {
    assertSuperadminActor(actor, 'superadmin.data_archival.view', 'DATA_ARCHIVAL.FORBIDDEN');
    const policy = await this.assertRepository().getPolicyAsync();
    if (format === 'rag') {
      return {
        format: 'rag',
        module: 'superadmin-data-archival-retention-policy',
        document: [
          '# Superadmin Data Archival Retention Policy',
          `- Archive After Days: ${policy.archiveAfterDays}`,
          `- Purge After Days: ${policy.purgeAfterDays}`,
          `- Legal Hold Enabled: ${policy.legalHoldEnabled}`,
        ].join('\n'),
      };
    }
    return policy;
  }

  /**
   * Validates and persists retention policy updates.
   */
  async updatePolicy(actor: SuperadminDataArchivalActor, rawInput: unknown): Promise<RetentionPolicyRecord> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const parsed = RetentionPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(parsed.error.message);
    }
    const next: RetentionPolicyRecord = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.assertRepository().savePolicyAsync(next);
  }

  /**
   * Lists persisted retention rules.
   */
  async listRules(actor: SuperadminDataArchivalActor): Promise<{ total: number; items: RetentionRuleRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.data_archival.view', 'DATA_ARCHIVAL.FORBIDDEN');
    const items = await this.assertRepository().listRulesAsync();
    return { total: items.length, items };
  }

  /**
   * Creates a persisted retention rule.
   */
  async createRule(actor: SuperadminDataArchivalActor, rawInput: unknown): Promise<RetentionRuleRecord> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const parsed = RetentionPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(parsed.error.message);
    }
    const rule: RetentionRuleRecord = {
      id: randomUUID(),
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.assertRepository().saveRuleAsync(rule);
  }

  /**
   * Updates an existing retention rule by ID.
   */
  async updateRule(actor: SuperadminDataArchivalActor, id: string, rawInput: unknown): Promise<RetentionRuleRecord> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const cleanId = id.trim();
    if (!cleanId) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException('ARCHIVAL.RULE_ID.REQUIRED');
    }
    const parsed = RetentionPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(parsed.error.message);
    }
    const rule: RetentionRuleRecord = {
      id: cleanId,
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    };
    return this.assertRepository().saveRuleAsync(rule);
  }

  /**
   * Queues an unarchive operation for a record ID and persists its state.
   */
  async unarchiveRecord(
    actor: SuperadminDataArchivalActor,
    recordId: string,
  ): Promise<{ success: boolean; recordId: string; status: string; actorId: string }> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const cleanId = recordId.trim();
    if (!cleanId) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException('ARCHIVAL.RECORD_ID.REQUIRED');
    }
    const now = new Date().toISOString();
    await this.assertRepository().saveRecordActionAsync({
      recordId: cleanId,
      status: 'QUEUED_UNARCHIVE',
      updatedAt: now,
      actorId: actor.actorId,
    });
    return { success: true, recordId: cleanId, status: 'QUEUED_UNARCHIVE', actorId: actor.actorId };
  }

  /**
   * Sets or toggles legal hold on an archived record and persists its state.
   */
  async legalHoldRecord(
    actor: SuperadminDataArchivalActor,
    recordId: string,
    rawBody?: unknown,
  ): Promise<{ success: boolean; recordId: string; legalHold: boolean; isLegalHold: boolean; actorId: string }> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const cleanId = recordId.trim();
    if (!cleanId) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException('ARCHIVAL.RECORD_ID.REQUIRED');
    }
    const parsed = LegalHoldToggleSchema.safeParse(rawBody ?? {});
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(parsed.error.message);
    }
    const legalHold = parsed.data.legalHold ?? true;
    await this.assertRepository().saveRecordActionAsync({
      recordId: cleanId,
      legalHold,
      reason: parsed.data.reason,
      updatedAt: new Date().toISOString(),
      actorId: actor.actorId,
    });
    return { success: true, recordId: cleanId, legalHold, isLegalHold: legalHold, actorId: actor.actorId };
  }

  /**
   * Returns retention overview metrics combined with active policy defaults.
   */
  async getOverview(actor: SuperadminDataArchivalActor) {
    assertSuperadminActor(actor, 'superadmin.data_archival.view', 'DATA_ARCHIVAL.FORBIDDEN');
    const repo = this.assertRepository();
    const [policy, stats] = await Promise.all([
      repo.getPolicyAsync(),
      typeof repo.getOverviewStatsAsync === 'function'
        ? repo.getOverviewStatsAsync()
        : Promise.resolve({
            totalArchivedCount: 0,
            totalArchivedRecords: 0,
            totalColdStorageBytes: 0,
            activeRetentionRulesCount: 1,
            activeLegalHoldsCount: 0,
          }),
    ]);
    return { ...policy, ...stats };
  }

  /**
   * Lists archived records from PostgreSQL.
   */
  async listArchiveRecords(actor: SuperadminDataArchivalActor, filters?: { entityType?: string; storageTier?: string }) {
    assertSuperadminActor(actor, 'superadmin.data_archival.view', 'DATA_ARCHIVAL.FORBIDDEN');
    const repo = this.assertRepository();
    const items = typeof repo.listArchiveRecordsAsync === 'function' ? await repo.listArchiveRecordsAsync(filters) : [];
    return { total: items.length, items };
  }
}
