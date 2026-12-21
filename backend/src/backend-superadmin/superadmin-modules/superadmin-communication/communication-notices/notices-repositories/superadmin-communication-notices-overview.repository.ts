// RESPONSIBILITY: Persists and queries superadmin communication notices in PostgreSQL (no runtime DDL, no RAM fallback, no soft-delete resurrection).
// FLOW: SuperadminCommunicationNoticesService -> SuperadminCommunicationNoticesOverviewRepository -> PostgreSQL (public.superadmin_communication_notices_records)

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import {
  SuperadminCommunicationNoticesInternalException,
  SuperadminCommunicationNoticesNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-exceptions/superadmin-communication-notices-exceptions.js';
import {
  mapNoticeRow,
  NOTICE_SELECT_COLUMNS,
  writeNoticeAuditAndOutboxAsync,
  type CommunicationNoticeRow,
  type QueryRunnerLike,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview-helpers.js';
import {
  softDeleteSyncedAdminNoticesAsync,
  syncNoticeToAdminNoticesAsync,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-sync.helper.js';
import type {
  CommunicationNoticeAuditContext,
  CommunicationNoticeRecord,
  CommunicationNoticeTargetLibrary,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

/**
 * Authoritative PostgreSQL repository for superadmin communication notices.
 */
@Injectable()
export class SuperadminCommunicationNoticesOverviewRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminCommunicationNoticesInternalException(
        'PostgreSQL DataSource is not initialized for communication notices',
      );
    }
    return this.dataSource;
  }

  /**
   * Lists non-deleted communication notices with deterministic ordering and bounded limit.
   */
  async findAllAsync(): Promise<CommunicationNoticeRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${NOTICE_SELECT_COLUMNS} FROM public.superadmin_communication_notices_records WHERE deleted_at IS NULL ORDER BY updated_at DESC, id DESC LIMIT 200`,
      )) as CommunicationNoticeRow[];
      return rows.map((r) => mapNoticeRow(r));
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to query communication notices from PostgreSQL');
    }
  }

  /**
   * Finds a non-deleted communication notice by ID.
   */
  async findByIdAsync(id: string): Promise<CommunicationNoticeRecord | undefined> {
    if (!id || !id.trim()) return undefined;
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${NOTICE_SELECT_COLUMNS} FROM public.superadmin_communication_notices_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id.trim()],
      )) as CommunicationNoticeRow[];
      return rows[0] ? mapNoticeRow(rows[0]) : undefined;
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to fetch communication notice from PostgreSQL');
    }
  }

  /**
   * Soft-deletes a communication notice by ID and persists audit/outbox entries atomically when audit context is provided.
   */
  async softDeleteAsync(id: string, audit?: CommunicationNoticeAuditContext): Promise<boolean> {
    if (!id || !id.trim()) return false;
    const ds = this.assertReady();
    try {
      const executeDelete = async (executor: QueryRunnerLike): Promise<boolean> => {
        const result = (await executor.query(
          `UPDATE public.superadmin_communication_notices_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
          [id.trim()],
        )) as unknown[];
        const updatedRows = Array.isArray(result[0])
          ? (result[0] as Array<{ id: string }>)
          : (result as Array<{ id: string }>);
        const deleted = updatedRows.length > 0;
        if (deleted) {
          await softDeleteSyncedAdminNoticesAsync(executor, id.trim());
        }
        if (deleted && audit) {
          await writeNoticeAuditAndOutboxAsync(executor, id.trim(), audit);
        }
        return deleted;
      };
      if (audit && typeof ds.transaction === 'function') {
        return await ds.transaction((manager) => executeDelete(manager));
      }
      return await executeDelete(ds);
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to soft-delete communication notice in PostgreSQL');
    }
  }

  /**
   * Lists registered libraries available for notice audience targeting (read-only lookup against public.libraries).
   */
  async listTargetLibrariesAsync(): Promise<CommunicationNoticeTargetLibrary[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, name, code, city, status
         FROM public.libraries
         WHERE deleted_at IS NULL
         ORDER BY name ASC, id ASC
         LIMIT 200`,
      )) as Array<Record<string, unknown>>;
      return rows.map((row) => ({
        id: String(row.id ?? ''),
        name: String(row.name ?? ''),
        code: String(row.code ?? ''),
        city: String(row.city ?? ''),
        status: String(row.status ?? 'ACTIVE'),
      }));
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to query target libraries from PostgreSQL');
    }
  }

  /**
   * Inserts or updates an active notice without resurrecting soft-deleted rows; commits audit/outbox atomically.
   */
  async saveAsync(
    record: CommunicationNoticeRecord,
    audit?: CommunicationNoticeAuditContext,
  ): Promise<CommunicationNoticeRecord> {
    const ds = this.assertReady();
    try {
      const executeSave = async (executor: QueryRunnerLike): Promise<CommunicationNoticeRecord> => {
        const rows = (await executor.query(
          `INSERT INTO public.superadmin_communication_notices_records (
             id, title, message, valid_till, target_libraries_count,
             audience_scope, target_library_ids, target_roles, delivery_channels,
             status, posted_by, created_at, last_broadcast_at, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9::jsonb, $10, $11, $12::timestamptz, $13::timestamptz, NOW())
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             message = EXCLUDED.message,
             valid_till = EXCLUDED.valid_till,
             target_libraries_count = EXCLUDED.target_libraries_count,
             audience_scope = EXCLUDED.audience_scope,
             target_library_ids = EXCLUDED.target_library_ids,
             target_roles = EXCLUDED.target_roles,
             delivery_channels = EXCLUDED.delivery_channels,
             status = EXCLUDED.status,
             posted_by = EXCLUDED.posted_by,
             last_broadcast_at = EXCLUDED.last_broadcast_at,
             updated_at = NOW()
           WHERE public.superadmin_communication_notices_records.deleted_at IS NULL
           RETURNING ${NOTICE_SELECT_COLUMNS}`,
          [
            record.id,
            record.title,
            record.message,
            record.validTill,
            Number(record.targetLibrariesCount ?? 0),
            record.audienceScope,
            JSON.stringify(record.targetLibraryIds ?? []),
            JSON.stringify(record.targetRoles ?? ['ADMIN', 'MANAGER']),
            JSON.stringify(record.deliveryChannels ?? ['IN_APP']),
            record.status,
            record.postedBy ?? null,
            record.createdAt,
            record.lastBroadcastAt ?? null,
          ],
        )) as CommunicationNoticeRow[];
        if (!rows[0]) {
          throw new SuperadminCommunicationNoticesNotFoundException(record.id);
        }
        const saved = mapNoticeRow(rows[0]);
        await syncNoticeToAdminNoticesAsync(executor, saved);
        if (audit) {
          await writeNoticeAuditAndOutboxAsync(executor, saved.id, audit);
        }
        return saved;
      };
      if (audit && typeof ds.transaction === 'function') {
        return await ds.transaction((manager) => executeSave(manager));
      }
      return await executeSave(ds);
    } catch (error: unknown) {
      if (
        error instanceof SuperadminCommunicationNoticesInternalException ||
        error instanceof SuperadminCommunicationNoticesNotFoundException
      ) {
        throw error;
      }
      throw new SuperadminCommunicationNoticesInternalException('Failed to persist communication notice in PostgreSQL');
    }
  }
}
