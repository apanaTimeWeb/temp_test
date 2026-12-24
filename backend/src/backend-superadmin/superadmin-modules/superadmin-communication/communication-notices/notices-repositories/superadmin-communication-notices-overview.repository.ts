// RESPONSIBILITY: Persists and queries superadmin communication notices in PostgreSQL with author resolution, priority/category, role sync, and bell alert integration.
// FLOW: SuperadminCommunicationNoticesService -> SuperadminCommunicationNoticesOverviewRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { NOTICE_DEFAULT_CATEGORY, normalizeNoticePriority } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-record.schema.js';
import { SuperadminCommunicationNoticesInternalException, SuperadminCommunicationNoticesNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-exceptions/superadmin-communication-notices-exceptions.js';
import {
  mapNoticeRow, NOTICE_RETURNING_COLUMNS, NOTICE_SELECT_WITH_AUTHOR_SQL, resolveNoticeAuthorNameAsync,
  unwrapNoticeRows, writeNoticeAuditAndOutboxAsync, type CommunicationNoticeRow, type QueryRunnerLike,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-overview-helpers.js';
import { softDeleteSyncedAdminNoticesAsync, syncNoticeToAdminNoticesAsync } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-sync.helper.js';
import type { CommunicationNoticeAuditContext, CommunicationNoticeRecord, CommunicationNoticeTargetLibrary } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

const SAVE_NOTICE_SQL = `INSERT INTO public.superadmin_communication_notices_records (
    id, title, message, valid_till, priority, category, target_libraries_count,
    audience_scope, target_library_ids, target_roles, delivery_channels,
    status, posted_by, created_at, last_broadcast_at, updated_at
  ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11::jsonb, $12, $13, $14::timestamptz, $15::timestamptz, NOW())
  ON CONFLICT (id) DO UPDATE SET
    title = EXCLUDED.title, message = EXCLUDED.message, valid_till = EXCLUDED.valid_till,
    priority = EXCLUDED.priority, category = EXCLUDED.category,
    target_libraries_count = EXCLUDED.target_libraries_count, audience_scope = EXCLUDED.audience_scope,
    target_library_ids = EXCLUDED.target_library_ids, target_roles = EXCLUDED.target_roles,
    delivery_channels = EXCLUDED.delivery_channels, status = EXCLUDED.status,
    posted_by = EXCLUDED.posted_by, last_broadcast_at = EXCLUDED.last_broadcast_at, updated_at = NOW()
  WHERE public.superadmin_communication_notices_records.deleted_at IS NULL
  RETURNING ${NOTICE_RETURNING_COLUMNS}`;

/** Authoritative PostgreSQL repository for superadmin communication notices. */
@Injectable()
export class SuperadminCommunicationNoticesOverviewRepository {
  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReady(): DataSource {
    if (!this.dataSource?.isInitialized) {
      throw new SuperadminCommunicationNoticesInternalException('PostgreSQL DataSource is not initialized for communication notices');
    }
    return this.dataSource;
  }

  /** Lists non-deleted communication notices with author display names and bounded limit. */
  async findAllAsync(): Promise<CommunicationNoticeRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${NOTICE_SELECT_WITH_AUTHOR_SQL}
           FROM public.superadmin_communication_notices_records n
           LEFT JOIN public.users u ON u.id::text = n.posted_by AND u.deleted_at IS NULL
          WHERE n.deleted_at IS NULL ORDER BY n.updated_at DESC, n.id DESC LIMIT 200`,
      )) as CommunicationNoticeRow[];
      return rows.map((r) => mapNoticeRow(r));
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to query communication notices from PostgreSQL');
    }
  }

  /** Finds a non-deleted communication notice by ID including resolved author display name. */
  async findByIdAsync(id: string): Promise<CommunicationNoticeRecord | undefined> {
    if (!id || !id.trim()) return undefined;
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${NOTICE_SELECT_WITH_AUTHOR_SQL}
           FROM public.superadmin_communication_notices_records n
           LEFT JOIN public.users u ON u.id::text = n.posted_by AND u.deleted_at IS NULL
          WHERE n.deleted_at IS NULL AND n.id = $1 LIMIT 1`,
        [id.trim()],
      )) as CommunicationNoticeRow[];
      return rows[0] ? mapNoticeRow(rows[0]) : undefined;
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to fetch communication notice from PostgreSQL');
    }
  }

  /** Soft-deletes a communication notice and its mirrored admin_notices/bell rows atomically. */
  async softDeleteAsync(id: string, audit?: CommunicationNoticeAuditContext): Promise<boolean> {
    if (!id || !id.trim()) return false;
    const ds = this.assertReady();
    try {
      const executeDelete = async (executor: QueryRunnerLike): Promise<boolean> => {
        const result = (await executor.query(
          `UPDATE public.superadmin_communication_notices_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
          [id.trim()],
        )) as unknown[];
        const updatedRows = unwrapNoticeRows<{ id: string }>(result);
        const deleted = updatedRows.length > 0;
        if (deleted) await softDeleteSyncedAdminNoticesAsync(executor, id.trim());
        if (deleted && audit) await writeNoticeAuditAndOutboxAsync(executor, id.trim(), audit);
        return deleted;
      };
      return audit && typeof ds.transaction === 'function' ? await ds.transaction((m) => executeDelete(m)) : await executeDelete(ds);
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to soft-delete communication notice in PostgreSQL');
    }
  }

  /** Lists registered libraries available for notice audience targeting (read-only lookup). */
  async listTargetLibrariesAsync(): Promise<CommunicationNoticeTargetLibrary[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT id::text AS id, name, code, city, status FROM public.libraries WHERE deleted_at IS NULL ORDER BY name ASC, id ASC LIMIT 200`,
      )) as Array<Record<string, unknown>>;
      return rows.map((row) => ({
        id: String(row.id ?? ''), name: String(row.name ?? ''), code: String(row.code ?? ''),
        city: String(row.city ?? ''), status: String(row.status ?? 'ACTIVE'),
      }));
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to query target libraries from PostgreSQL');
    }
  }

  /** Inserts or updates an active notice without resurrecting soft-deleted rows; commits sync/bell/audit/outbox atomically. */
  async saveAsync(
    record: CommunicationNoticeRecord,
    audit?: CommunicationNoticeAuditContext,
    options: { markUnreadBell?: boolean } = {},
  ): Promise<CommunicationNoticeRecord> {
    const ds = this.assertReady();
    try {
      const executeSave = async (executor: QueryRunnerLike): Promise<CommunicationNoticeRecord> => {
        const rows = unwrapNoticeRows<CommunicationNoticeRow>(
          await executor.query(SAVE_NOTICE_SQL, [
            record.id, record.title, record.message, record.validTill,
            normalizeNoticePriority(record.priority), record.category?.trim() || NOTICE_DEFAULT_CATEGORY,
            Number(record.targetLibrariesCount ?? 0), record.audienceScope,
            JSON.stringify(record.targetLibraryIds ?? []),
            JSON.stringify(record.targetRoles ?? ['ADMIN', 'MANAGER']),
            JSON.stringify(record.deliveryChannels ?? ['IN_APP']),
            record.status, record.postedBy ?? null, record.createdAt, record.lastBroadcastAt ?? null,
          ]),
        );
        if (!rows[0]) throw new SuperadminCommunicationNoticesNotFoundException(record.id);
        const mapped = mapNoticeRow(rows[0]);
        const postedByName = await resolveNoticeAuthorNameAsync(executor, mapped.postedBy);
        const syncResult = await syncNoticeToAdminNoticesAsync(executor, mapped, options);
        if (audit) await writeNoticeAuditAndOutboxAsync(executor, mapped.id, audit);
        return { ...mapped, ...(postedByName !== undefined ? { postedByName } : {}), inAppBellSynced: syncResult.inAppBellSynced };
      };
      return audit && typeof ds.transaction === 'function' ? await ds.transaction((m) => executeSave(m)) : await executeSave(ds);
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException || error instanceof SuperadminCommunicationNoticesNotFoundException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to persist communication notice in PostgreSQL');
    }
  }
}
