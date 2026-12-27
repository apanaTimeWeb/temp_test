// RESPONSIBILITY: Atomic audit log and registered outbox event writer for fee collection mutations.
// FLOW: ManagerFinanceCollectFeeRepository -> manager-finance-collect-fee-audit.helper.ts -> PostgreSQL (audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

import { MANAGER_COLLECT_FEE_EVENTS } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-constants/manager-finance-collect-fee.constants.js';

import type { EntityManager } from 'typeorm';
import type { ManagerCollectFeeActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-types/manager-finance-collect-fee.types.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toUuidOrNull(value: string | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim().toLowerCase();
  return UUID_RE.test(trimmed) ? trimmed : null;
}

/**
 * Records a redacted audit_logs entry and registered FINANCE.PAYMENT.CREATED outbox event inside the transaction.
 */
export async function recordPaymentAuditAndOutbox(
  manager: EntityManager,
  input: {
    readonly actor: ManagerCollectFeeActorContext;
    readonly libraryId: string;
    readonly paymentId: string;
    readonly memberId: string;
    readonly detail: string;
    readonly oldValue: Readonly<Record<string, unknown>>;
    readonly newValue: Readonly<Record<string, unknown>>;
    readonly payload: Readonly<Record<string, unknown>>;
  },
): Promise<void> {
  const actorId = toUuidOrNull(input.actor.actorId);
  const requestId = toUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       'admin_payments', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
     )`,
    [
      randomUUID(),
      actorId,
      input.actor.actorRole ?? null,
      'FINANCE_COLLECT_FEE',
      input.paymentId,
      requestId,
      input.libraryId,
      JSON.stringify(input.oldValue),
      JSON.stringify(input.newValue),
      input.detail,
    ],
  );

  await manager.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version,
       available_at, attempt_count, status
     ) VALUES ($1::uuid, $2::uuid, $3, $4::uuid, $5::jsonb, 1, NOW(), 0, 'PENDING')`,
    [
      randomUUID(),
      randomUUID(),
      MANAGER_COLLECT_FEE_EVENTS.PAYMENT_CREATED,
      input.paymentId,
      JSON.stringify({
        libraryId: input.libraryId,
        memberId: input.memberId,
        actorId,
        requestId,
        ...input.payload,
      }),
    ],
  );
}

/**
 * Records a dedicated audit_logs entry when fee collection auto-reinstates a SUSPENDED member
 * so Auto-Suspend's monthly auto-restored counter counts real member restorations accurately.
 */
export async function recordMemberAutoReinstatedAudit(
  manager: EntityManager,
  input: {
    readonly actor: ManagerCollectFeeActorContext;
    readonly libraryId: string;
    readonly branchId: string;
    readonly memberId: string;
    readonly paymentId: string;
    readonly receiptNumber: string;
    readonly previousStatus: string;
  },
): Promise<void> {
  const actorId = toUuidOrNull(input.actor.actorId);
  const requestId = toUuidOrNull(input.actor.requestId);

  await manager.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, library_id, old_value, new_value, detail
     ) VALUES (
       $1::uuid, $2::uuid, $3, $4, NOW(), 'SUCCESS',
       'admin_members', $5::text, $6::uuid, $7::uuid, $8::jsonb, $9::jsonb, $10
     )`,
    [
      randomUUID(),
      actorId,
      input.actor.actorRole ?? null,
      'MEMBER_AUTO_REINSTATED',
      input.memberId,
      requestId,
      input.libraryId,
      JSON.stringify({ status: input.previousStatus, branchId: input.branchId }),
      JSON.stringify({
        status: 'ACTIVE',
        branchId: input.branchId,
        paymentId: input.paymentId,
        receiptNumber: input.receiptNumber,
      }),
      `Auto-reinstated suspended member on fee collection receipt ${input.receiptNumber}`,
    ],
  );
}
