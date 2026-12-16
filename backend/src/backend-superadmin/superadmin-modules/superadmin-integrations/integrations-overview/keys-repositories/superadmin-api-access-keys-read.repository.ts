// RESPONSIBILITY: Persists and queries superadmin API access keys in PostgreSQL (no runtime DDL, no in-memory Map fallback).
// FLOW: SuperadminApiAccessKeysService -> SuperadminApiAccessKeysReadRepository -> PostgreSQL (public.superadmin_api_access_keys_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import type { SuperadminApiAccessKeyStatus } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-constants/superadmin-api-access-keys-constants.js';
import { SuperadminApiAccessKeysInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-exceptions/superadmin-api-access-keys-exceptions.js';
import type { ApiAccessKeyMetadataRecord } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-types/superadmin-api-access-keys-record.types.js';
import {
  appendIntegrationsAuditAndOutbox,
  runInIntegrationsTransaction,
} from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/integrations-overview-audit.helper.js';

export interface ApiAccessKeysListFilter {
  libraryId?: string;
  status?: SuperadminApiAccessKeyStatus;
}

const API_KEY_SELECT_COLUMNS =
  'id, library_id, label, key_prefix, scopes, ip_allowlist, rate_limit_rpm, last_used_at, status, created_at';

interface ApiAccessKeyRow {
  readonly id: string;
  readonly library_id: string;
  readonly label: string;
  readonly key_prefix: string;
  readonly scopes: readonly string[] | string;
  readonly ip_allowlist: readonly string[] | string | null;
  readonly rate_limit_rpm: number | null;
  readonly last_used_at: string | null;
  readonly status: ApiAccessKeyMetadataRecord['status'];
  readonly created_at: Date | string;
}

function parseJsonArrayOrUndefined(val: readonly string[] | string | null | undefined): readonly string[] | undefined {
  if (val == null) return undefined;
  return typeof val === 'string' ? (JSON.parse(val) as readonly string[]) : Array.isArray(val) ? val : undefined;
}

function mapApiAccessKeyRow(row: ApiAccessKeyRow): ApiAccessKeyMetadataRecord {
  const scopes = parseJsonArrayOrUndefined(row.scopes) ?? [];
  const ipAllowlist = parseJsonArrayOrUndefined(row.ip_allowlist);
  return {
    id: row.id,
    libraryId: row.library_id,
    label: row.label,
    keyPrefix: row.key_prefix,
    scopes,
    ...(ipAllowlist !== undefined ? { ipAllowlist } : {}),
    ...(row.rate_limit_rpm != null ? { rateLimitRpm: Number(row.rate_limit_rpm) } : {}),
    ...(row.last_used_at != null ? { lastUsedAt: row.last_used_at } : {}),
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

/**
 * Authoritative PostgreSQL repository for superadmin API access key metadata records.
 */
@Injectable()
export class SuperadminApiAccessKeysReadRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminApiAccessKeysInternalException(
        'PostgreSQL DataSource is not initialized for API access keys',
      );
    }
    return this.dataSource;
  }

  /**
   * Lists active/revoked API access keys matching optional libraryId and status filters.
   */
  async findAllAsync(filter?: ApiAccessKeysListFilter): Promise<ApiAccessKeyMetadataRecord[]> {
    const ds = this.assertReady();
    const conditions: string[] = ['deleted_at IS NULL'];
    const params: string[] = [];

    if (filter?.libraryId) {
      params.push(filter.libraryId);
      conditions.push(`library_id = $${params.length}`);
    }
    if (filter?.status) {
      params.push(filter.status);
      conditions.push(`status = $${params.length}`);
    }

    try {
      const rows = (await ds.query(
        `SELECT ${API_KEY_SELECT_COLUMNS} FROM public.superadmin_api_access_keys_records WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC`,
        params,
      )) as ApiAccessKeyRow[];
      return rows.map((r) => mapApiAccessKeyRow(r));
    } catch (error: unknown) {
      if (error instanceof SuperadminApiAccessKeysInternalException) throw error;
      throw new SuperadminApiAccessKeysInternalException('Failed to list API access keys from PostgreSQL');
    }
  }

  /**
   * Finds a single non-deleted API access key record by ID.
   */
  async findByIdAsync(keyId: string): Promise<ApiAccessKeyMetadataRecord | undefined> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${API_KEY_SELECT_COLUMNS} FROM public.superadmin_api_access_keys_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [keyId],
      )) as ApiAccessKeyRow[];
      return rows[0] ? mapApiAccessKeyRow(rows[0]) : undefined;
    } catch (error: unknown) {
      if (error instanceof SuperadminApiAccessKeysInternalException) throw error;
      throw new SuperadminApiAccessKeysInternalException('Failed to fetch API access key from PostgreSQL');
    }
  }

  /**
   * Inserts or updates an API access key metadata record in PostgreSQL with transactional audit + outbox.
   */
  async saveAsync(
    record: ApiAccessKeyMetadataRecord,
    actor?: { actorId?: string; roleId?: string; operation?: string },
  ): Promise<ApiAccessKeyMetadataRecord> {
    const ds = this.assertReady();
    try {
      const saved = await runInIntegrationsTransaction(ds, async (exec) => {
        const rows = (await exec(
          `INSERT INTO public.superadmin_api_access_keys_records (
             id, library_id, label, key_prefix, key_hash, scopes, ip_allowlist,
             rate_limit_rpm, last_used_at, status, created_at, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, $9, $10, $11::timestamptz, NOW())
           ON CONFLICT (id) DO UPDATE SET
             library_id = EXCLUDED.library_id,
             label = EXCLUDED.label,
             key_prefix = EXCLUDED.key_prefix,
             key_hash = COALESCE(EXCLUDED.key_hash, public.superadmin_api_access_keys_records.key_hash),
             scopes = EXCLUDED.scopes,
             ip_allowlist = EXCLUDED.ip_allowlist,
             rate_limit_rpm = EXCLUDED.rate_limit_rpm,
             last_used_at = EXCLUDED.last_used_at,
             status = EXCLUDED.status,
             updated_at = NOW(),
             deleted_at = NULL
           RETURNING ${API_KEY_SELECT_COLUMNS}`,
          [
            record.id,
            record.libraryId,
            record.label,
            record.keyPrefix,
            record.keyHash ?? null,
            JSON.stringify(record.scopes ?? []),
            record.ipAllowlist ? JSON.stringify(record.ipAllowlist) : null,
            record.rateLimitRpm ?? null,
            record.lastUsedAt ?? null,
            record.status,
            record.createdAt,
          ],
        )) as ApiAccessKeyRow[];
        await appendIntegrationsAuditAndOutbox(exec, {
          actorId: actor?.actorId,
          actorRole: actor?.roleId,
          operation: actor?.operation ?? 'API_ACCESS_KEY_UPSERT',
          eventType:
            record.status === 'REVOKED'
              ? 'superadmin.api_access_key.revoked'
              : 'superadmin.api_access_key.saved',
          resourceType: 'api_access_key',
          resourceId: record.id,
          newValue: {
            id: record.id,
            libraryId: record.libraryId,
            label: record.label,
            keyPrefix: record.keyPrefix,
            status: record.status,
          },
        });
        return rows[0] ? mapApiAccessKeyRow(rows[0]) : record;
      });
      const { keyHash: _omit, ...safeRecord } = saved;
      return safeRecord;
    } catch (error: unknown) {
      if (error instanceof SuperadminApiAccessKeysInternalException) throw error;
      throw new SuperadminApiAccessKeysInternalException('Failed to persist API access key in PostgreSQL');
    }
  }
}
