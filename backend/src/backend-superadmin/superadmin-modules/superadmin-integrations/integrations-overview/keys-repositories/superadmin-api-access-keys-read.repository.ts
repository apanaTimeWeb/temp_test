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
      conditions.push(`payload->>'libraryId' = $${params.length}`);
    }
    if (filter?.status) {
      params.push(filter.status);
      conditions.push(`payload->>'status' = $${params.length}`);
    }

    try {
      const rows = (await ds.query(
        `SELECT payload FROM public.superadmin_api_access_keys_records WHERE ${conditions.join(' AND ')} ORDER BY updated_at DESC`,
        params,
      )) as Array<{ payload: ApiAccessKeyMetadataRecord }>;
      return rows.map((r) => {
        const { keyHash: _omit, ...safeRecord } = r.payload;
        return safeRecord;
      });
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
        `SELECT payload FROM public.superadmin_api_access_keys_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [keyId],
      )) as Array<{ payload: ApiAccessKeyMetadataRecord }>;
      const payload = rows[0]?.payload;
      if (!payload) return undefined;
      const { keyHash: _omit, ...safeRecord } = payload;
      return safeRecord;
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
          `INSERT INTO public.superadmin_api_access_keys_records (id, payload, updated_at)
           VALUES ($1, $2::jsonb, NOW())
           ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()
           RETURNING payload`,
          [record.id, JSON.stringify(record)],
        )) as Array<{ payload?: ApiAccessKeyMetadataRecord }>;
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
        return rows[0]?.payload ?? record;
      });
      const { keyHash: _omit, ...safeRecord } = saved;
      return safeRecord;
    } catch (error: unknown) {
      if (error instanceof SuperadminApiAccessKeysInternalException) throw error;
      throw new SuperadminApiAccessKeysInternalException('Failed to persist API access key in PostgreSQL');
    }
  }
}
