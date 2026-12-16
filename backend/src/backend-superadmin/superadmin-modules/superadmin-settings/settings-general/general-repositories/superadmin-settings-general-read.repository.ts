// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin general settings, audit logs, and outbox events.
// FLOW: SuperadminSettingsGeneralService -> SuperadminSettingsGeneralReadRepository -> PostgreSQL (superadmin_settings_general_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminSettingsGeneralInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-general/general-exceptions/superadmin-settings-general-exceptions.js';

export interface SuperadminSettingsGeneralRecord {
  readonly generalConfig: {
    readonly platformName: string;
    readonly platformLogoUrl: string;
    readonly faviconUrl: string;
    readonly supportEmail: string;
    readonly supportPhone: string;
    readonly currency: 'INR (₹)' | 'USD ($)' | 'AED (د.إ)' | 'EUR (€)' | 'GBP (£)';
    readonly timezone: 'Asia/Kolkata' | 'UTC' | 'America/New_York' | 'Europe/London' | 'Asia/Dubai';
    readonly defaultLanguage: 'en' | 'hi' | 'fr' | 'es' | 'de' | 'ar' | 'nl';
  };
  readonly branchDefaults: Record<string, unknown>;
  readonly securityPolicy: Record<string, unknown>;
  readonly uploadRestrictions: Record<string, unknown>;
  readonly maintenance: Record<string, unknown>;
  readonly dataRetention: Record<string, unknown>;
  readonly subscriptionGrace: Record<string, unknown>;
  readonly apiConfig: Record<string, unknown>;
  readonly gstTaxConfig?: Record<string, unknown>;
  readonly updatedAt: string;
}

export interface GeneralSettingsAuditMeta {
  readonly actorId: string;
  readonly roleId?: string;
  readonly requestId?: string;
  readonly ipAddress?: string;
}

const DEFAULT_SETTINGS_KEY = 'default';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeAuditMeta(meta: GeneralSettingsAuditMeta): {
  requestId: string | null;
  actorRole: string;
  ipAddress: string | null;
} {
  const requestId = meta.requestId && UUID_REGEX.test(meta.requestId) ? meta.requestId : null;
  const actorRole = meta.roleId?.trim() || 'SUPERADMIN';
  const ipCandidate = meta.ipAddress?.trim() || '';
  const ipAddress =
    ipCandidate.length > 0 && isIP(ipCandidate) !== 0 && !ipCandidate.includes('%') ? ipCandidate : null;
  return { requestId, actorRole, ipAddress };
}

@Injectable()
export class SuperadminSettingsGeneralReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSettingsGeneralInternalException(
      'SETTINGS.GENERAL.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for general settings.',
    );
  }

  hasLiveDatabase(): boolean {
    return Boolean(this.dataSource?.isInitialized);
  }

  private async resolveAuditableActorId(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    actorId: string,
  ): Promise<string | null> {
    if (!UUID_REGEX.test(actorId)) return null;
    const rows = (await tx.query(
      `SELECT 1 FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<Record<string, unknown>>;
    return rows.length > 0 ? actorId : null;
  }

  private async appendAuditAndOutbox(
    tx: { query(sql: string, params?: unknown[]): Promise<unknown> },
    operation: string,
    meta: GeneralSettingsAuditMeta,
    state: SuperadminSettingsGeneralRecord,
  ): Promise<void> {
    const auditableActorId = await this.resolveAuditableActorId(tx, meta.actorId);
    const auditMeta = normalizeAuditMeta(meta);
    const auditSummary = {
      platformName: state.generalConfig.platformName,
      currency: state.generalConfig.currency,
      timezone: state.generalConfig.timezone,
      defaultLanguage: state.generalConfig.defaultLanguage,
      maintenanceEnabled: Boolean(state.maintenance?.enabled),
      updatedAt: state.updatedAt,
    };

    await tx.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, new_value, ip_address
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
         'GENERAL_SETTINGS', $5, $6::uuid, $7::jsonb, $8::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        auditMeta.actorRole,
        operation,
        DEFAULT_SETTINGS_KEY,
        auditMeta.requestId,
        JSON.stringify(auditSummary),
        auditMeta.ipAddress,
      ],
    );

    const outboxAggregateId = auditableActorId ?? randomUUID();

    await tx.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload,
         schema_version, available_at, attempt_count, status
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb,
         1, CURRENT_TIMESTAMP, 0, 'PENDING'
       )`,
      [
        randomUUID(),
        randomUUID(),
        `superadmin.settings.general.${operation.toLowerCase()}`,
        outboxAggregateId,
        JSON.stringify({
          resourceId: DEFAULT_SETTINGS_KEY,
          actorId: meta.actorId,
          ...auditSummary,
        }),
      ],
    );
  }

  /**
   * @description Reads persisted general settings from PostgreSQL.
   */
  async getGeneralAsync(): Promise<SuperadminSettingsGeneralRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_settings_general_records
         WHERE settings_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_SETTINGS_KEY],
      )) as Array<{ payload: SuperadminSettingsGeneralRecord }>;
      return rows[0]?.payload ?? null;
    } catch (err) {
      if (err instanceof SuperadminSettingsGeneralInternalException) throw err;
      throw new SuperadminSettingsGeneralInternalException(
        'SETTINGS.GENERAL.QUERY_FAILED',
        'Failed to query general settings from PostgreSQL.',
      );
    }
  }

  /**
   * @description Atomically upserts general settings and records audit log + outbox event in PostgreSQL.
   */
  async saveGeneralAsync(
    state: SuperadminSettingsGeneralRecord,
    operation = 'UPDATE',
    auditMeta?: GeneralSettingsAuditMeta,
  ): Promise<SuperadminSettingsGeneralRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_settings_general_records (settings_key, payload, updated_at, deleted_at)
           VALUES ($1, $2::jsonb, NOW(), NULL)
           ON CONFLICT (settings_key) DO UPDATE SET
             payload = EXCLUDED.payload,
             updated_at = NOW(),
             deleted_at = NULL`,
          [DEFAULT_SETTINGS_KEY, JSON.stringify(state)],
        );

        await this.appendAuditAndOutbox(
          tx,
          operation,
          auditMeta ?? { actorId: 'system', roleId: 'SUPERADMIN' },
          state,
        );
      });
      return state;
    } catch (err) {
      if (err instanceof SuperadminSettingsGeneralInternalException) throw err;
      throw new SuperadminSettingsGeneralInternalException(
        'SETTINGS.GENERAL.PERSIST_FAILED',
        'Failed to persist general settings in PostgreSQL.',
      );
    }
  }
}
