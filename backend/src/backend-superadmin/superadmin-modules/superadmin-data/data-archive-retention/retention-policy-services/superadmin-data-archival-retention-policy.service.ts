// RESPONSIBILITY: Application service for data-archival-retention-policy: enforces RBAC, validates retention invariants, and delegates persistence to local read/write repositories.
// FLOW: Controllers -> SuperadminDataArchivalRetentionPolicyService -> Read/Write Repositories

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import {
  ArchiveRecordFilterSchema,
  LegalHoldToggleSchema,
  PolicyFormatQuerySchema,
  RetentionPolicySchema,
  RetentionRuleInputSchema,
  type SuperadminDataArchivalActor,
  formatZodIssues,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-dto/superadmin-data-archival-retention-policy.dto.js';
import {
  SuperadminDataArchivalRetentionPolicyInternalException,
  SuperadminDataArchivalRetentionPolicyNotFoundException,
  SuperadminDataArchivalRetentionPolicyValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';
import {
  type ArchivedRecordItemView,
  type OverviewStatsRecord,
  type RetentionPolicyRecord,
  type RetentionRuleRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read-helpers.js';
import { SuperadminDataArchivalRetentionPolicyReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-read.repository.js';
import { SuperadminDataArchivalRetentionPolicyWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-archive-retention/retention-policy-repositories/superadmin-data-archival-retention-policy-write.repository.js';

/**
 * Application service for superadmin data archival retention policies, rules, and legal holds.
 */
@Injectable()
export class SuperadminDataArchivalRetentionPolicyService {
  constructor(
    @Optional() private readonly readRepository?: SuperadminDataArchivalRetentionPolicyReadRepository,
    @Optional() private readonly writeRepository?: SuperadminDataArchivalRetentionPolicyWriteRepository,
  ) {}

  private assertReadRepository(): SuperadminDataArchivalRetentionPolicyReadRepository {
    if (!this.readRepository) {
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Retention policy read repository is not available');
    }
    return this.readRepository;
  }

  private assertWriteRepository(): SuperadminDataArchivalRetentionPolicyWriteRepository {
    if (!this.writeRepository) {
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Retention policy write repository is not available');
    }
    return this.writeRepository;
  }

  /** Returns the current retention policy from PostgreSQL (or KPI-only RAG projection). */
  async getPolicy(
    actor: SuperadminDataArchivalActor,
    rawFormat?: string,
  ): Promise<
    | RetentionPolicyRecord
    | { format: 'rag'; module: 'superadmin-data-archival-retention-policy'; document: string }
  > {
    assertSuperadminActor(actor, 'superadmin.data_archival.view', 'DATA_ARCHIVAL.FORBIDDEN');
    const parsedFormat = PolicyFormatQuerySchema.safeParse(rawFormat);
    if (!parsedFormat.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(formatZodIssues(parsedFormat.error));
    }
    const policy = await this.assertReadRepository().getPolicyAsync();
    if (parsedFormat.data === 'rag') {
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

  /** Validates and persists retention policy updates. */
  async updatePolicy(actor: SuperadminDataArchivalActor, rawInput: unknown): Promise<RetentionPolicyRecord> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const parsed = RetentionPolicySchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(formatZodIssues(parsed.error));
    }
    const next: RetentionPolicyRecord = { ...parsed.data, updatedAt: new Date().toISOString() };
    return this.assertWriteRepository().savePolicyAsync(next, actor.actorId);
  }

  /** Lists persisted retention rules from PostgreSQL. */
  async listRules(actor: SuperadminDataArchivalActor): Promise<{ total: number; items: RetentionRuleRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.data_archival.view', 'DATA_ARCHIVAL.FORBIDDEN');
    const items = await this.assertReadRepository().listRulesAsync();
    return { total: items.length, items };
  }

  /** Creates a persisted retention rule in PostgreSQL. */
  async createRule(actor: SuperadminDataArchivalActor, rawInput: unknown): Promise<RetentionRuleRecord> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const parsed = RetentionRuleInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(formatZodIssues(parsed.error));
    }
    const retentionPeriodDays = parsed.data.retentionPeriodDays ?? parsed.data.archiveAfterDays ?? 365;
    const archiveAfterDays = parsed.data.archiveAfterDays ?? retentionPeriodDays;
    const purgeAfterDays = parsed.data.purgeAfterDays ?? Math.min(3650, Math.max(90, archiveAfterDays * 2));
    const legalHoldEnabled = parsed.data.legalHoldEnabled ?? parsed.data.postRetentionAction === 'LEGAL_HOLD';
    const isEnabled = parsed.data.isEnabled ?? !legalHoldEnabled;
    const rule: RetentionRuleRecord = {
      id: randomUUID(),
      entityType: parsed.data.entityType ?? 'SECURITY_AUDIT_TRAILS',
      description: parsed.data.description ?? 'Configured archival retention rule',
      retentionPeriodDays,
      postRetentionAction: parsed.data.postRetentionAction ?? (legalHoldEnabled ? 'LEGAL_HOLD' : 'ARCHIVE_TO_COLD_STORAGE'),
      targetStorageTier: parsed.data.targetStorageTier ?? 'COLD_GLACIER_VAULT',
      isEnabled,
      autoPurgeSchedule: parsed.data.autoPurgeSchedule ?? 'MONTHLY',
      archiveAfterDays,
      purgeAfterDays,
      legalHoldEnabled,
      updatedAt: new Date().toISOString(),
    };
    return this.assertWriteRepository().saveRuleAsync(rule, actor.actorId);
  }

  /** Updates an existing retention rule by ID while preserving unspecified fields. */
  async updateRule(actor: SuperadminDataArchivalActor, id: string, rawInput: unknown): Promise<RetentionRuleRecord> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const cleanId = id.trim();
    if (!cleanId) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException('ARCHIVAL.RULE_ID.REQUIRED');
    }
    const parsed = RetentionRuleInputSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(formatZodIssues(parsed.error));
    }
    const existing = await this.assertReadRepository().findRuleByIdAsync(cleanId);
    if (!existing) {
      throw new SuperadminDataArchivalRetentionPolicyNotFoundException(cleanId);
    }
    const retentionPeriodDays =
      parsed.data.retentionPeriodDays ?? parsed.data.archiveAfterDays ?? existing?.retentionPeriodDays ?? 365;
    const archiveAfterDays = parsed.data.archiveAfterDays ?? retentionPeriodDays;
    const purgeAfterDays =
      parsed.data.purgeAfterDays ??
      (existing?.purgeAfterDays && existing.purgeAfterDays >= archiveAfterDays
        ? existing.purgeAfterDays
        : Math.min(3650, Math.max(90, archiveAfterDays * 2)));
    const legalHoldEnabled =
      parsed.data.legalHoldEnabled ??
      (parsed.data.postRetentionAction !== undefined
        ? parsed.data.postRetentionAction === 'LEGAL_HOLD'
        : (existing?.legalHoldEnabled ?? false));
    const isEnabled = parsed.data.isEnabled ?? existing?.isEnabled ?? !legalHoldEnabled;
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
      nextRunAt: existing?.nextRunAt ?? null,
      archiveAfterDays,
      purgeAfterDays,
      legalHoldEnabled,
      updatedAt: new Date().toISOString(),
    };
    return this.assertWriteRepository().saveRuleAsync(rule, actor.actorId);
  }

  /** Queues an unarchive operation for a record ID unless statutory legal hold is active. */
  async unarchiveRecord(
    actor: SuperadminDataArchivalActor,
    recordId: string,
  ): Promise<{ success: boolean; recordId: string; status: string; actorId: string }> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    const cleanId = recordId.trim();
    if (!cleanId) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException('ARCHIVAL.RECORD_ID.REQUIRED');
    }
    const readRepo = this.assertReadRepository();
    if (!(await readRepo.archiveRecordExistsAsync(cleanId))) {
      throw new SuperadminDataArchivalRetentionPolicyNotFoundException(cleanId);
    }
    const existingAction = await readRepo.getRecordActionAsync(cleanId);
    if (existingAction?.legalHold) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(
        'Cannot unarchive record while statutory legal hold is active',
        'DATA_ARCHIVAL.LEGAL_HOLD.ACTIVE',
      );
    }
    await this.assertWriteRepository().saveRecordActionAsync({
      recordId: cleanId,
      status: 'UNARCHIVED',
      legalHold: false,
      updatedAt: new Date().toISOString(),
      actorId: actor.actorId,
    });
    return { success: true, recordId: cleanId, status: 'UNARCHIVED', actorId: actor.actorId };
  }

  /** Evaluates active retention rules and archives metadata snapshots into superadmin_archive_records (non-destructive). */
  async runArchivalSweep(actor: SuperadminDataArchivalActor): Promise<{
    scannedRules: number;
    archivedRecords: number;
    skippedLegalHold: number;
    executedAt: string;
  }> {
    assertSuperadminActor(actor, 'superadmin.data_archival.manage', 'DATA_ARCHIVAL.FORBIDDEN');
    return this.assertWriteRepository().runArchivalSweepAsync(actor.actorId);
  }

  /** Sets or toggles legal hold on an archived record and persists its state. */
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
      throw new SuperadminDataArchivalRetentionPolicyValidationException(formatZodIssues(parsed.error));
    }
    const readRepo = this.assertReadRepository();
    if (!(await readRepo.archiveRecordExistsAsync(cleanId))) {
      throw new SuperadminDataArchivalRetentionPolicyNotFoundException(cleanId);
    }
    const existingAction = await readRepo.getRecordActionAsync(cleanId);
    const legalHold = parsed.data.legalHold ?? !(existingAction?.legalHold ?? false);
    await this.assertWriteRepository().saveRecordActionAsync({
      recordId: cleanId,
      status: existingAction?.status ?? 'ARCHIVED',
      legalHold,
      reason: parsed.data.reason,
      updatedAt: new Date().toISOString(),
      actorId: actor.actorId,
    });
    return { success: true, recordId: cleanId, legalHold, isLegalHold: legalHold, actorId: actor.actorId };
  }

  /** Returns retention overview metrics combined with active policy values (preserves real zeros). */
  async getOverview(actor: SuperadminDataArchivalActor): Promise<RetentionPolicyRecord & OverviewStatsRecord> {
    assertSuperadminActor(actor, 'superadmin.data_archival.view', 'DATA_ARCHIVAL.FORBIDDEN');
    const repo = this.assertReadRepository();
    const [policy, stats] = await Promise.all([repo.getPolicyAsync(), repo.getOverviewStatsAsync()]);
    return { ...policy, ...stats };
  }

  /** Lists archived records from PostgreSQL with allowlisted filter validation. */
  async listArchiveRecords(
    actor: SuperadminDataArchivalActor,
    rawFilters?: { entityType?: string; storageTier?: string },
  ): Promise<{ total: number; items: ArchivedRecordItemView[] }> {
    assertSuperadminActor(actor, 'superadmin.data_archival.view', 'DATA_ARCHIVAL.FORBIDDEN');
    const parsed = ArchiveRecordFilterSchema.safeParse(rawFilters ?? {});
    if (!parsed.success) {
      throw new SuperadminDataArchivalRetentionPolicyValidationException(formatZodIssues(parsed.error));
    }
    const items = await this.assertReadRepository().listArchiveRecordsAsync(parsed.data);
    return { total: items.length, items };
  }
}
