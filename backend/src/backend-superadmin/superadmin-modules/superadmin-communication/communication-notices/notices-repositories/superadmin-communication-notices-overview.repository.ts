// RESPONSIBILITY: Persists and queries superadmin communication notices in PostgreSQL (no runtime DDL, no in-memory Map fallback).
// FLOW: SuperadminCommunicationNoticesService -> SuperadminCommunicationNoticesOverviewRepository -> PostgreSQL (public.superadmin_communication_notices_records)

import { randomUUID } from 'node:crypto';

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import { SuperadminCommunicationNoticesInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-exceptions/superadmin-communication-notices-exceptions.js';
import type {
  CommunicationNoticeAuditContext,
  CommunicationNoticeRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-types/superadmin-communication-notices-record.types.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const NOTICE_SELECT_COLUMNS =
  'id, title, message, valid_till, target_libraries_count, status, posted_by, created_at, last_broadcast_at';

interface CommunicationNoticeRow {
  readonly id: string;
  readonly title: string;
  readonly message: string;
  readonly valid_till: string;
  readonly target_libraries_count: number;
  readonly status: CommunicationNoticeRecord['status'];
  readonly posted_by: string | null;
  readonly created_at: Date | string;
  readonly last_broadcast_at: Date | string | null;
}

function toIsoStringRequired(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : String(value);
}

function toIsoStringOptional(value: Date | string | null | undefined): string | undefined {
  if (value == null) return undefined;
  return value instanceof Date ? value.toISOString() : String(value);
}

function mapNoticeRow(row: CommunicationNoticeRow): CommunicationNoticeRecord {
  const lastBroadcastAt = toIsoStringOptional(row.last_broadcast_at);
  return {
    id: row.id,
    title: row.title,
    message: row.message,
    validTill: row.valid_till,
    targetLibrariesCount: Number(row.target_libraries_count ?? 0),
    status: row.status,
    ...(row.posted_by != null ? { postedBy: row.posted_by } : {}),
    createdAt: toIsoStringRequired(row.created_at),
    ...(lastBroadcastAt !== undefined ? { lastBroadcastAt } : {}),
  };
}

interface QueryRunnerLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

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
   * Lists all non-deleted communication notices ordered by updated_at DESC.
   */
  async findAllAsync(): Promise<CommunicationNoticeRecord[]> {
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${NOTICE_SELECT_COLUMNS} FROM public.superadmin_communication_notices_records WHERE deleted_at IS NULL ORDER BY updated_at DESC`,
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
    const ds = this.assertReady();
    try {
      const rows = (await ds.query(
        `SELECT ${NOTICE_SELECT_COLUMNS} FROM public.superadmin_communication_notices_records WHERE deleted_at IS NULL AND id = $1 LIMIT 1`,
        [id],
      )) as CommunicationNoticeRow[];
      return rows[0] ? mapNoticeRow(rows[0]) : undefined;
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to fetch communication notice from PostgreSQL');
    }
  }

  private async writeAuditAndOutboxAsync(
    executor: QueryRunnerLike,
    resourceId: string,
    audit: CommunicationNoticeAuditContext,
  ): Promise<void> {
    const requestId = audit.requestId && UUID_REGEX.test(audit.requestId) ? audit.requestId : randomUUID();
    const eventId = randomUUID();
    const validResourceId = UUID_REGEX.test(resourceId) ? resourceId : null;
    const resolvedAggregateId = validResourceId ?? randomUUID();

    let resolvedActorId: string | null = null;
    if (UUID_REGEX.test(audit.actorId)) {
      const userRows = (await executor.query(
        `SELECT id FROM public.users WHERE id = $1::uuid LIMIT 1`,
        [audit.actorId],
      )) as Array<{ id: string }>;
      if (Array.isArray(userRows) && userRows.length > 0) {
        resolvedActorId = audit.actorId;
      }
    }

    const oldJson = audit.oldValue ? JSON.stringify(audit.oldValue) : null;
    const newJson = JSON.stringify(
      audit.newValue ?? { resourceId, actorId: audit.actorId },
    );

    await executor.query(
      `INSERT INTO public.audit_logs (
         id, actor_id, actor_role, operation, occurred_at, outcome,
         resource_type, resource_id, request_id, old_value, new_value, ip_address, library_id
       )
       VALUES (gen_random_uuid(), $1, $2, $3, CURRENT_TIMESTAMP, 'SUCCESS', 'NOTICE', $4, $5, $6::jsonb, $7::jsonb, $8, NULL)`,
      [
        resolvedActorId,
        audit.actorRole,
        audit.operation,
        validResourceId,
        requestId,
        oldJson,
        newJson,
        audit.ipAddress ?? null,
      ],
    );

    await executor.query(
      `INSERT INTO public.outbox_events (
         id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
       )
       VALUES (gen_random_uuid(), $1, $2, $3, $4::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
      [
        eventId,
        audit.operation,
        resolvedAggregateId,
        JSON.stringify({
          resourceId,
          actorId: audit.actorId,
          operation: audit.operation,
          newValue: audit.newValue ?? null,
        }),
      ],
    );
  }

  /**
   * Soft-deletes a communication notice by ID and persists audit/outbox entries when audit context is provided.
   */
  async softDeleteAsync(id: string, audit?: CommunicationNoticeAuditContext): Promise<boolean> {
    const ds = this.assertReady();
    try {
      const executeDelete = async (executor: QueryRunnerLike): Promise<boolean> => {
        const result = (await executor.query(
          `UPDATE public.superadmin_communication_notices_records SET deleted_at = NOW(), updated_at = NOW() WHERE id = $1 AND deleted_at IS NULL RETURNING id`,
          [id],
        )) as unknown[];
        const updatedRows = Array.isArray(result[0])
          ? (result[0] as Array<{ id: string }>)
          : (result as Array<{ id: string }>);
        const deleted = updatedRows.length > 0;
        if (deleted && audit) {
          await this.writeAuditAndOutboxAsync(executor, id, audit);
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
   * Inserts or updates a communication notice in PostgreSQL and records audit/outbox entries when audit context is provided.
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
             id, title, message, valid_till, target_libraries_count, status,
             posted_by, created_at, last_broadcast_at, updated_at
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz, $9::timestamptz, NOW())
           ON CONFLICT (id) DO UPDATE SET
             title = EXCLUDED.title,
             message = EXCLUDED.message,
             valid_till = EXCLUDED.valid_till,
             target_libraries_count = EXCLUDED.target_libraries_count,
             status = EXCLUDED.status,
             posted_by = EXCLUDED.posted_by,
             last_broadcast_at = EXCLUDED.last_broadcast_at,
             updated_at = NOW(),
             deleted_at = NULL
           RETURNING ${NOTICE_SELECT_COLUMNS}`,
          [
            record.id,
            record.title,
            record.message,
            record.validTill,
            Number(record.targetLibrariesCount ?? 0),
            record.status,
            record.postedBy ?? null,
            record.createdAt,
            record.lastBroadcastAt ?? null,
          ],
        )) as CommunicationNoticeRow[];
        const saved = rows[0] ? mapNoticeRow(rows[0]) : record;
        if (audit) {
          await this.writeAuditAndOutboxAsync(executor, saved.id, audit);
        }
        return saved;
      };

      if (audit && typeof ds.transaction === 'function') {
        return await ds.transaction((manager) => executeSave(manager));
      }
      return await executeSave(ds);
    } catch (error: unknown) {
      if (error instanceof SuperadminCommunicationNoticesInternalException) throw error;
      throw new SuperadminCommunicationNoticesInternalException('Failed to persist communication notice in PostgreSQL');
    }
  }
}
