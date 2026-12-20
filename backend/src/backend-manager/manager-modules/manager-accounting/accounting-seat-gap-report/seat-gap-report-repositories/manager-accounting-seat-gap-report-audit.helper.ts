// RESPONSIBILITY: Helper for redacted audit_logs and canonical outbox_events persistence on seat-gap status toggles (Rules 8A.1, 30, 50).
// FLOW: ManagerAccountingSeatGapReportService -> seat-gap-report-audit.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  MANAGER_SEAT_GAP_EVENTS,
  MANAGER_SEAT_GAP_OUTBOX_SCHEMA_VERSION,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-constants/manager-accounting-seat-gap-report.constants.js';

import type { EntityManager } from 'typeorm';
import type { ManagerSeatGapStatusUpdateOutcome } from '@/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-types/manager-accounting-seat-gap-report.types.js';

const DEFAULT_BUSINESS_TZ = 'Asia/Kolkata';

/**
 * Resolves the tenant's YYYY-MM-DD business date from `public.libraries.timezone` (Rule 124).
 */
export async function resolveSeatGapBusinessDate(manager: EntityManager, libraryId: string): Promise<string> {
  const rows = (await manager.query(
    `SELECT COALESCE(NULLIF(BTRIM(timezone), ''), $2) AS tz
       FROM public.libraries
      WHERE id = $1::uuid AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, DEFAULT_BUSINESS_TZ],
  )) as Array<{ tz?: string | null }>;
  const tz = rows[0]?.tz?.trim() || DEFAULT_BUSINESS_TZ;
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_BUSINESS_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }
}

/**
 * Inserts a redacted audit_logs row and registered outbox_events row atomically inside the active transaction.
 */
export async function recordSeatGapAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly actorId: string;
    readonly actorRole: string;
    readonly requestId: string;
    readonly outcome: ManagerSeatGapStatusUpdateOutcome;
  },
): Promise<void> {
  const { outcome } = input;
  const eventType =
    outcome.resourceType === 'admin_shifts'
      ? MANAGER_SEAT_GAP_EVENTS.SHIFT_UPDATED
      : MANAGER_SEAT_GAP_EVENTS.SEAT_STATUS_UPDATED;

  await manager.query(
    `INSERT INTO public.audit_logs (
      id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id,
      request_id, library_id, old_value, new_value, detail
    ) VALUES (
      $1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', $5, $6::text,
      $7::uuid, $8::uuid, $9::jsonb, $10::jsonb, $11
    )`,
    [
      randomUUID(),
      input.actorId,
      input.actorRole,
      outcome.resourceType === 'admin_shifts' ? 'SEAT_GAP_SHIFT_STATUS_UPDATED' : 'SEAT_GAP_SEAT_STATUS_UPDATED',
      outcome.resourceType,
      outcome.id,
      input.requestId,
      input.libraryId,
      JSON.stringify({ status: outcome.previousStatus }),
      JSON.stringify({ branchId: outcome.branchId, status: outcome.status }),
      `Updated ${outcome.resourceType} status to ${outcome.status} via seat gap report`,
    ],
  );

  await manager.query(
    `INSERT INTO public.outbox_events (
      id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
    ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, $6::int, clock_timestamp(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      eventType,
      outcome.id,
      JSON.stringify({
        eventName: eventType,
        eventVersion: MANAGER_SEAT_GAP_OUTBOX_SCHEMA_VERSION,
        tenantScope: { libraryId: input.libraryId, branchId: outcome.branchId },
        aggregateId: outcome.id,
        occurredAt: new Date().toISOString(),
        correlationId: input.requestId,
        resourceType: outcome.resourceType,
        status: outcome.status,
      }),
      MANAGER_SEAT_GAP_OUTBOX_SCHEMA_VERSION,
    ],
  );
}
