// RESPONSIBILITY: PostgreSQL persistence repository for data-archival-retention-policy (fail-closed, no runtime DDL, no in-memory state).
// FLOW: SuperadminDataArchivalRetentionPolicyService -> SuperadminDataArchivalRetentionPolicyReadRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminDataArchivalRetentionPolicyInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-exceptions/superadmin-data-archival-retention-policy-exceptions.js';

export interface RetentionPolicyRecord {
  readonly archiveAfterDays: number;
  readonly purgeAfterDays: number;
  readonly legalHoldEnabled: boolean;
  readonly updatedAt: string;
}

export interface RetentionRuleRecord {
  readonly id: string;
  readonly archiveAfterDays: number;
  readonly purgeAfterDays: number;
  readonly legalHoldEnabled: boolean;
  readonly updatedAt: string;
}

export interface ArchiveRecordActionState {
  readonly recordId: string;
  readonly status?: string;
  readonly legalHold?: boolean;
  readonly updatedAt: string;
  readonly actorId: string;
}

const DEFAULT_POLICY: RetentionPolicyRecord = {
  archiveAfterDays: 365,
  purgeAfterDays: 1095,
  legalHoldEnabled: false,
  updatedAt: '2026-06-01T00:00:00.000Z',
};

/**
 * Authoritative PostgreSQL repository for retention policies, rules, and archive record actions.
 */
@Injectable()
export class SuperadminDataArchivalRetentionPolicyReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminDataArchivalRetentionPolicyInternalException(
        'PostgreSQL DataSource is not initialized for data archival retention policy',
      );
    }
    return this.dataSource;
  }

  async getPolicyAsync(): Promise<RetentionPolicyRecord> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id = 'default' LIMIT 1`,
      )) as Array<{ payload: RetentionPolicyRecord }>;
      return rows[0]?.payload ?? DEFAULT_POLICY;
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to query retention policy from PostgreSQL');
    }
  }

  async savePolicyAsync(policy: RetentionPolicyRecord): Promise<RetentionPolicyRecord> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_data_archival_policies_records (id, payload, updated_at)
         VALUES ('default', $1::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [JSON.stringify(policy)],
      )) as Array<{ payload?: RetentionPolicyRecord }>;
      return rows[0]?.payload ?? policy;
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to persist retention policy in PostgreSQL');
    }
  }

  async listRulesAsync(): Promise<RetentionRuleRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_data_archival_policies_records WHERE deleted_at IS NULL AND id LIKE 'rule:%' ORDER BY updated_at DESC`,
      )) as Array<{ payload: RetentionRuleRecord }>;
      return rows.map((r) => r.payload);
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to list retention rules from PostgreSQL');
    }
  }

  async saveRuleAsync(rule: RetentionRuleRecord): Promise<RetentionRuleRecord> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_data_archival_policies_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [`rule:${rule.id}`, JSON.stringify(rule)],
      )) as Array<{ payload?: RetentionRuleRecord }>;
      return rows[0]?.payload ?? rule;
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to persist retention rule in PostgreSQL');
    }
  }

  async saveRecordActionAsync(action: ArchiveRecordActionState): Promise<ArchiveRecordActionState> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `INSERT INTO public.superadmin_data_archival_policies_records (id, payload, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
         RETURNING payload`,
        [`record:${action.recordId}`, JSON.stringify(action)],
      )) as Array<{ payload?: ArchiveRecordActionState }>;
      return rows[0]?.payload ?? action;
    } catch (error: unknown) {
      if (error instanceof SuperadminDataArchivalRetentionPolicyInternalException) throw error;
      throw new SuperadminDataArchivalRetentionPolicyInternalException('Failed to persist archive record action in PostgreSQL');
    }
  }
}
