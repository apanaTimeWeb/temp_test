// RESPONSIBILITY: Application service for data-archival-retention-policy: enforces RBAC, validates retention invariants, and delegates persistence to SuperadminDataArchivalRetentionPolicyReadRepository.
// FLOW: Controllers -> SuperadminDataArchivalRetentionPolicyService -> SuperadminDataArchivalRetentionPolicyReadRepository

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  SuperadminDataArchivalRetentionPolicyInternalException,
  SuperadminDataArchivalRetentionPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';
import {
  type RetentionPolicyRecord,
  type RetentionRuleRecord,
  SuperadminDataArchivalRetentionPolicyReadRepository,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.js';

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

export const RetentionRuleInputSchema = z
  .object({
    ruleId: z.string().trim().max(120).optional(),
    id: z.string().trim().max(120).optional(),
    entityType: z.string().trim().max(100).optional(),
    description: z.string().trim().max(500).optional(),
    retentionPeriodDays: z.coerce.number().int().min(30).max(3650).optional(),
    postRetentionAction: z.enum(['ARCHIVE_TO_COLD_STORAGE', 'HARD_PURGE', 'LEGAL_HOLD']).optional(),
    targetStorageTier: z.enum(['HOT_POSTGRES', 'WARM_S3_STANDARD', 'COLD_GLACIER_VAULT']).optional(),
    isEnabled: z.boolean().optional(),
    autoPurgeSchedule: z.string().trim().max(50).optional(),
    archiveAfterDays: z.coerce.number().int().min(30).max(3650).optional(),
    purgeAfterDays: z.coerce.number().int().min(90).max(3650).optional(),
    legalHoldEnabled: z.boolean().optional(),
  })
  .strict()
  .refine(
    (v) => v.archiveAfterDays !== undefined || v.retentionPeriodDays !== undefined,
    { message: 'Either archiveAfterDays or retentionPeriodDays must be provided' },
  )
  .refine(
    (v) => {
      const archiveDays = v.archiveAfterDays ?? v.retentionPeriodDays ?? 365;
      const purgeDays = v.purgeAfterDays ?? Math.min(3650, Math.max(90, archiveDays * 2));
      return purgeDays >= archiveDays;
    },
    { message: 'purgeAfterDays must be greater than or equal to archiveAfterDays' },
  );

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
    return this.assertRepository().savePolicyAsync(next, actor.actorId);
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
    const parsed = RetentionRuleInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(parsed.error.message);
    }
    const retentionPeriodDays = parsed.data.retentionPeriodDays ?? parsed.data.archiveAfterDays ?? 365;
    const archiveAfterDays = parsed.data.archiveAfterDays ?? retentionPeriodDays;
    const purgeAfterDays = parsed.data.purgeAfterDays ?? Math.min(3650, Math.max(90, archiveAfterDays * 2));
    const isEnabled = parsed.data.isEnabled ?? !(parsed.data.legalHoldEnabled ?? false);
    const legalHoldEnabled = parsed.data.legalHoldEnabled ?? parsed.data.postRetentionAction === 'LEGAL_HOLD';
    const rule: RetentionRuleRecord = {
      id: randomUUID(),
      entityType: parsed.data.entityType ?? 'SECURITY_AUDIT_TRAILS',
      description: parsed.data.description ?? 'Configured archival retention rule',
      retentionPeriodDays,
      postRetentionAction: parsed.data.postRetentionAction ?? 'ARCHIVE_TO_COLD_STORAGE',
      targetStorageTier: parsed.data.targetStorageTier ?? 'COLD_GLACIER_VAULT',
      isEnabled,
      autoPurgeSchedule: parsed.data.autoPurgeSchedule ?? 'MONTHLY',
      archiveAfterDays,
      purgeAfterDays,
      legalHoldEnabled,
      updatedAt: new Date().toISOString(),
    };
    return this.assertRepository().saveRuleAsync(rule, actor.actorId);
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
    const parsed = RetentionRuleInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(parsed.error.message);
    }
    const repo = this.assertRepository();
    const existing = typeof repo.findRuleByIdAsync === 'function' ? await repo.findRuleByIdAsync(cleanId) : null;
    const retentionPeriodDays =
      parsed.data.retentionPeriodDays ?? parsed.data.archiveAfterDays ?? existing?.retentionPeriodDays ?? 365;
    const archiveAfterDays = parsed.data.archiveAfterDays ?? retentionPeriodDays;
    const purgeAfterDays =
      parsed.data.purgeAfterDays ?? Math.min(3650, Math.max(90, archiveAfterDays * 2));
    const isEnabled = parsed.data.isEnabled ?? existing?.isEnabled ?? !(parsed.data.legalHoldEnabled ?? false);
    const legalHoldEnabled =
      parsed.data.legalHoldEnabled ?? parsed.data.postRetentionAction === 'LEGAL_HOLD';
    const rule: RetentionRuleRecord = {
      id: cleanId,
      entityType: parsed.data.entityType ?? existing?.entityType ?? 'SECURITY_AUDIT_TRAILS',
      description: parsed.data.description ?? existing?.description ?? 'Configured archival retention rule',
      retentionPeriodDays,
      postRetentionAction: parsed.data.postRetentionAction ?? existing?.postRetentionAction ?? 'ARCHIVE_TO_COLD_STORAGE',
      targetStorageTier: parsed.data.targetStorageTier ?? existing?.targetStorageTier ?? 'COLD_GLACIER_VAULT',
      isEnabled,
      legalHoldCount: existing?.legalHoldCount ?? 0,
      autoPurgeSchedule: parsed.data.autoPurgeSchedule ?? existing?.autoPurgeSchedule ?? 'MONTHLY',
      lastRunAt: existing?.lastRunAt ?? null,
      nextRunAt: existing?.nextRunAt ?? new Date(Date.now() + 86400000).toISOString(),
      archiveAfterDays,
      purgeAfterDays,
      legalHoldEnabled,
      updatedAt: new Date().toISOString(),
    };
    return repo.saveRuleAsync(rule, actor.actorId);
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
    const repo = this.assertRepository();
    const existingAction = typeof repo.getRecordActionAsync === 'function' ? await repo.getRecordActionAsync(cleanId) : null;
    if (existingAction?.legalHold) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(
        'Cannot unarchive record while statutory legal hold is active',
      );
    }
    const now = new Date().toISOString();
    await repo.saveRecordActionAsync({
      recordId: cleanId,
      status: 'QUEUED_UNARCHIVE',
      legalHold: false,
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
    const repo = this.assertRepository();
    const existingAction = typeof repo.getRecordActionAsync === 'function' ? await repo.getRecordActionAsync(cleanId) : null;
    const legalHold = parsed.data.legalHold ?? !(existingAction?.legalHold ?? false);
    await repo.saveRecordActionAsync({
      recordId: cleanId,
      status: existingAction?.status ?? 'ARCHIVED',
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
