// RESPONSIBILITY: Shared types, status calculation, and transactional audit/outbox helpers for messaging-wallets-credit-overview.
// FLOW: SuperadminMessagingWalletsCreditOverviewRepository -> credit-overview-helpers.ts -> PostgreSQL (users, audit_logs, outbox_events)

import { randomUUID } from 'node:crypto';

export interface CreditBalanceRow {
  readonly channel: 'SMS' | 'WHATSAPP' | 'EMAIL';
  readonly available_credits: number | string;
  readonly reserved_credits: number | string;
  readonly low_balance_threshold: number | string;
}

export interface TenantMessagingWalletRecord {
  readonly id: string;
  readonly tenant: string;
  readonly code: string;
  readonly plan: string;
  readonly balance: number;
  readonly waCredits: number;
  readonly smsCredits: number;
  readonly monthlySpend: number;
  readonly status: 'Healthy' | 'Low' | 'Critical';
  readonly updatedAt: string | null;
}

export interface TenantWalletAuditContext {
  readonly actorId: string;
  readonly actorRole: string;
}

export interface QueryExecutorLike {
  query(sql: string, params?: unknown[]): Promise<unknown>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function computeWalletStatus(balance: number): 'Healthy' | 'Low' | 'Critical' {
  return balance >= 500 ? 'Healthy' : balance >= 100 ? 'Low' : 'Critical';
}

export async function writeWalletTopUpAuditAndOutbox(
  executor: QueryExecutorLike,
  params: {
    libraryId: string;
    amountInr: number;
    additionalWaCredits: number;
    prev: Record<string, unknown>;
    balanceInr: number;
    waCredits: number;
    audit: TenantWalletAuditContext;
  },
): Promise<void> {
  const requestId = randomUUID();
  const eventId = randomUUID();
  let resolvedActorId: string | null = null;
  if (UUID_REGEX.test(params.audit.actorId)) {
    const userRows = (await executor.query(
      'SELECT id FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1',
      [params.audit.actorId],
    )) as Array<{ id: string }>;
    if (Array.isArray(userRows) && userRows.length > 0) {
      resolvedActorId = params.audit.actorId;
    }
  }

  let resolvedLibraryId: string | null = null;
  if (UUID_REGEX.test(params.libraryId)) {
    const libRows = (await executor.query(
      'SELECT id FROM public.libraries WHERE id = $1::uuid LIMIT 1',
      [params.libraryId],
    )) as Array<{ id: string }>;
    if (Array.isArray(libRows) && libRows.length > 0) {
      resolvedLibraryId = params.libraryId;
    }
  }

  await executor.query(
    `INSERT INTO public.audit_logs (
       id, actor_id, actor_role, operation, occurred_at, outcome,
       resource_type, resource_id, request_id, old_value, new_value, library_id
     )
     VALUES (gen_random_uuid(), $1, $2, 'COMMUNICATION.WALLET.TOP_UP', CURRENT_TIMESTAMP, 'SUCCESS', 'MESSAGING_WALLET', $3::uuid, $4, $5::jsonb, $6::jsonb, $7::uuid)`,
    [
      resolvedActorId,
      params.audit.actorRole,
      params.libraryId,
      requestId,
      JSON.stringify(params.prev),
      JSON.stringify({ amountInr: params.amountInr, additionalWaCredits: params.additionalWaCredits, balance: params.balanceInr, waCredits: params.waCredits }),
      resolvedLibraryId,
    ],
  );

  await executor.query(
    `INSERT INTO public.outbox_events (
       id, event_id, event_type, aggregate_id, payload, schema_version, available_at, attempt_count, status
     )
     VALUES (gen_random_uuid(), $1, 'COMMUNICATION.WALLET.TOP_UP', $2::uuid, $3::jsonb, 1, CURRENT_TIMESTAMP, 0, 'PENDING')`,
    [
      eventId,
      params.libraryId,
      JSON.stringify({ libraryId: params.libraryId, amountInr: params.amountInr, additionalWaCredits: params.additionalWaCredits, balanceInr: params.balanceInr }),
    ],
  );
}
