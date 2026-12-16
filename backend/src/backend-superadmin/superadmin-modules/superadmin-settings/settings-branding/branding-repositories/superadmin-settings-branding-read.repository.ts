// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for superadmin branding settings, audit logs, and outbox events.
// FLOW: SuperadminSettingsBrandingService -> SuperadminSettingsBrandingReadRepository -> PostgreSQL (superadmin_settings_branding_records, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import type { DataSource } from 'typeorm';

import { SuperadminSettingsBrandingInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-branding/branding-exceptions/superadmin-settings-branding-exceptions.js';

export interface SuperadminSettingsBrandingRecord {
  readonly libraryName: string;
  readonly tagline: string;
  readonly primaryColor: string;
  readonly accentColor: string;
  readonly logoUrl?: string | null;
  readonly logoFileName?: string | null;
  readonly updatedAt: string;
}

export interface BrandingAuditMeta {
  readonly actorId: string;
  readonly roleId?: string;
  readonly requestId?: string;
  readonly ipAddress?: string;
}

const DEFAULT_BRANDING_KEY = 'default';
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const BRANDING_SELECT_COLUMNS =
  'library_name, tagline, primary_color, accent_color, logo_url, logo_file_name, updated_at';

interface BrandingRow {
  readonly library_name: string;
  readonly tagline: string;
  readonly primary_color: string;
  readonly accent_color: string;
  readonly logo_url: string | null;
  readonly logo_file_name: string | null;
  readonly updated_at: Date | string;
}

function mapBrandingRow(row: BrandingRow): SuperadminSettingsBrandingRecord {
  return {
    libraryName: row.library_name,
    tagline: row.tagline,
    primaryColor: row.primary_color,
    accentColor: row.accent_color,
    logoUrl: row.logo_url ?? null,
    logoFileName: row.logo_file_name ?? null,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : String(row.updated_at),
  };
}

function normalizeAuditMeta(meta: BrandingAuditMeta): {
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
export class SuperadminSettingsBrandingReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    throw new SuperadminSettingsBrandingInternalException(
      'SETTINGS.BRANDING.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for branding settings.',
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
    meta: BrandingAuditMeta,
    state: SuperadminSettingsBrandingRecord,
  ): Promise<void> {
    const auditableActorId = await this.resolveAuditableActorId(tx, meta.actorId);
    const auditMeta = normalizeAuditMeta(meta);
    const sanitizedAuditState = {
      libraryName: state.libraryName,
      tagline: state.tagline,
      primaryColor: state.primaryColor,
      accentColor: state.accentColor,
      hasLogo: Boolean(state.logoUrl),
      logoFileName: state.logoFileName ?? null,
      updatedAt: state.updatedAt,
    };

    await tx.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, new_value, ip_address
       ) VALUES (
         $1::uuid, $2::uuid, $3, $4, CURRENT_TIMESTAMP, 'SUCCESS',
         'BRANDING_SETTINGS', $5, $6::uuid, $7::jsonb, $8::inet
       )`,
      [
        randomUUID(),
        auditableActorId,
        auditMeta.actorRole,
        operation,
        DEFAULT_BRANDING_KEY,
        auditMeta.requestId,
        JSON.stringify(sanitizedAuditState),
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
        `superadmin.settings.branding.${operation.toLowerCase()}`,
        outboxAggregateId,
        JSON.stringify({
          resourceId: DEFAULT_BRANDING_KEY,
          actorId: meta.actorId,
          ...sanitizedAuditState,
        }),
      ],
    );
  }

  /**
   * @description Reads the persisted branding settings from PostgreSQL.
   */
  async getBrandingAsync(): Promise<SuperadminSettingsBrandingRecord | null> {
    const ds = this.assertReadableSource();
    try {
      const rows = (await ds.query(
        `SELECT ${BRANDING_SELECT_COLUMNS} FROM public.superadmin_settings_branding_records
         WHERE branding_key = $1 AND deleted_at IS NULL LIMIT 1`,
        [DEFAULT_BRANDING_KEY],
      )) as BrandingRow[];
      return rows[0] ? mapBrandingRow(rows[0]) : null;
    } catch (err) {
      if (err instanceof SuperadminSettingsBrandingInternalException) throw err;
      throw new SuperadminSettingsBrandingInternalException(
        'SETTINGS.BRANDING.QUERY_FAILED',
        'Failed to query branding settings from PostgreSQL.',
      );
    }
  }

  /**
   * @description Atomically upserts branding settings and appends audit log + outbox event in PostgreSQL.
   */
  async saveBrandingAsync(
    state: SuperadminSettingsBrandingRecord,
    auditMeta?: BrandingAuditMeta,
  ): Promise<SuperadminSettingsBrandingRecord> {
    const ds = this.assertReadableSource();
    try {
      await ds.transaction(async (tx) => {
        await tx.query(
          `INSERT INTO public.superadmin_settings_branding_records (
             branding_key, library_name, tagline, primary_color, accent_color,
             logo_url, logo_file_name, updated_at, deleted_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NULL)
           ON CONFLICT (branding_key) DO UPDATE SET
             library_name = EXCLUDED.library_name,
             tagline = EXCLUDED.tagline,
             primary_color = EXCLUDED.primary_color,
             accent_color = EXCLUDED.accent_color,
             logo_url = EXCLUDED.logo_url,
             logo_file_name = EXCLUDED.logo_file_name,
             updated_at = NOW(),
             deleted_at = NULL`,
          [
            DEFAULT_BRANDING_KEY,
            state.libraryName,
            state.tagline,
            state.primaryColor,
            state.accentColor,
            state.logoUrl ?? null,
            state.logoFileName ?? null,
          ],
        );

        await this.appendAuditAndOutbox(
          tx,
          'UPDATE',
          auditMeta ?? { actorId: 'system', roleId: 'SUPERADMIN' },
          state,
        );
      });
      return state;
    } catch (err) {
      if (err instanceof SuperadminSettingsBrandingInternalException) throw err;
      throw new SuperadminSettingsBrandingInternalException(
        'SETTINGS.BRANDING.PERSIST_FAILED',
        'Failed to persist branding settings in PostgreSQL.',
      );
    }
  }
}
