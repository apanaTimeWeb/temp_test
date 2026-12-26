// RESPONSIBILITY: Helper for redacted audit_logs and canonical outbox_events persistence plus settlement payload builders (Rules 8A.1, 30, 50).
// FLOW: ManagerAccountingDailySettlementService -> daily-settlement-audit.helper.ts -> PostgreSQL

import { randomUUID } from 'node:crypto';

import {
  MANAGER_DAILY_SETTLEMENT_EVENTS,
  MANAGER_DAILY_SETTLEMENT_OUTBOX_SCHEMA_VERSION,
  ManagerDailySettlementStatus,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';

import type { EntityManager } from 'typeorm';
import type { ManagerDailySettlementPersistResult } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-types/manager-accounting-daily-settlement.types.js';

/**
 * Persists a redacted audit_logs row and canonical registered outbox_events row atomically inside the active transaction.
 */
export async function recordSettlementAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly libraryId: string;
    readonly branchId: string;
    readonly actorId: string;
    readonly actorRole: string;
    readonly requestId: string;
    readonly persisted: ManagerDailySettlementPersistResult;
  },
): Promise<void> {
  const { settlement, isUpdate, previousStatus } = input.persisted;
  const eventType =
    settlement.status === ManagerDailySettlementStatus.DISCREPANCY_FLAGGED
      ? MANAGER_DAILY_SETTLEMENT_EVENTS.DISCREPANCY_FLAGGED
      : MANAGER_DAILY_SETTLEMENT_EVENTS.CREATED;

  await manager.query(
    `INSERT INTO public.audit_logs (
      id, actor_id, actor_role, operation, occurred_at, outcome, resource_type, resource_id,
      request_id, library_id, old_value, new_value, detail
    ) VALUES (
      $1::uuid, $2::uuid, $3, $4, clock_timestamp(), 'SUCCESS', 'admin_daily_settlements', $5::text,
      $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
    )`,
    [
      randomUUID(),
      input.actorId,
      input.actorRole,
      isUpdate ? 'DAILY_SETTLEMENT_UPDATED' : 'DAILY_SETTLEMENT_CREATED',
      settlement.id,
      input.requestId,
      input.libraryId,
      previousStatus ? JSON.stringify({ status: previousStatus }) : null,
      JSON.stringify({
        branchId: input.branchId,
        settlementDate: settlement.settlementDate,
        shiftName: settlement.shiftName,
        expectedClosingCashMinor: settlement.expectedClosingCashMinor,
        actualHandoverCashMinor: settlement.actualHandoverCashMinor,
        differenceMinor: settlement.differenceMinor,
        status: settlement.status,
      }),
      `Manager daily settlement ${isUpdate ? 'updated' : 'submitted'} for shift ${settlement.shiftName}`,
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
      settlement.id,
      JSON.stringify({
        eventName: eventType,
        eventVersion: MANAGER_DAILY_SETTLEMENT_OUTBOX_SCHEMA_VERSION,
        tenantScope: { libraryId: input.libraryId, branchId: input.branchId },
        aggregateId: settlement.id,
        occurredAt: new Date().toISOString(),
        correlationId: input.requestId,
        actorId: input.actorId,
        libraryId: input.libraryId,
        branchId: input.branchId,
        settlementId: settlement.id,
        settlementDate: settlement.settlementDate,
        shiftName: settlement.shiftName,
        status: settlement.status,
        resolutionAction: null,
        differenceMinor: settlement.differenceMinor,
        retainedFloatMinor: settlement.retainedFloatMinor ?? 0,
        currency: settlement.currency,
      }),
      MANAGER_DAILY_SETTLEMENT_OUTBOX_SCHEMA_VERSION,
    ],
  );
}
