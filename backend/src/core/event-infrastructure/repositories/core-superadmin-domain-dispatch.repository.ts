// RESPONSIBILITY: Claim committed SUPERADMIN_DOMAIN_EVENT_TYPES outbox rows and persist dispatch results atomically.
// FLOW: SuperadminDomainOutboxDispatchService -> CoreSuperadminDomainDispatchRepository -> public.outbox_events (SKIP LOCKED)

import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';
import {
  assertRegisteredEvent,
  SUPERADMIN_DOMAIN_EVENT_TYPES,
  type SuperadminDomainEventType,
} from '@/core/event-registry.constants.js';
import type { EventWriteTransaction } from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';

export const LEGACY_SUPERADMIN_EVENT_ALIASES: Readonly<Record<string, SuperadminDomainEventType>> = Object.freeze({
  'superadmin.branches.created': 'BRANCHES.BRANCH.CREATED',
  'superadmin.features.tenant_override.saved': 'FEATURES.TENANT_OVERRIDE.SAVED',
  'superadmin.libraries.onboarding.saved': 'LIBRARIES.ONBOARDING.SAVED',
  'superadmin.settings.branding.update': 'SETTINGS.BRANDING.UPDATED',
  'superadmin.settings.general.update': 'SETTINGS.GENERAL.UPDATED',
  'superadmin.settings.library_configuration.update': 'SETTINGS.LIBRARY_CONFIG.UPDATED',
  'superadmin.users.security_accounts.mfa_reset': 'USERS.SECURITY_ACCOUNT.MFA_RESET',
});

export interface ClaimedSuperadminDomainEvent {
  readonly id: string;
  readonly eventId: string;
  readonly eventType: SuperadminDomainEventType;
  readonly legacyEventType?: string;
  readonly aggregateId: string;
  readonly schemaVersion: number;
  readonly payload: Record<string, unknown>;
  readonly attemptCount: number;
}

export interface PoisonSuperadminDomainEvent {
  readonly id: string;
  readonly attemptCount: number;
  readonly poison: true;
}

type OutboxRow = {
  id?: unknown;
  event_id?: unknown;
  event_type?: unknown;
  aggregate_id?: unknown;
  schema_version?: unknown;
  payload?: unknown;
  attempt_count?: unknown;
};

export class CoreSuperadminDomainDispatchRepository {
  constructor(private readonly masterDatabase: string) {
    invariant(databaseName(masterDatabase), 'EVENT.SUPERADMIN_DISPATCH.CONFIG_INVALID');
  }

  async claim(
    tx: EventWriteTransaction,
  ): Promise<Readonly<ClaimedSuperadminDomainEvent | PoisonSuperadminDomainEvent> | null> {
    const active = (): void =>
      invariant(tx.queryRunner?.isTransactionActive === true, 'EVENT.SUPERADMIN_DISPATCH.TRANSACTION_REQUIRED');
    active();

    const db = (await tx.query(
      "SELECT current_database() AS name, current_setting('transaction_read_only', true) AS read_only",
    )) as Array<{ name?: unknown; read_only?: unknown }>;
    active();
    invariant(
      Array.isArray(db) && db.length === 1 && db[0]?.name === this.masterDatabase && db[0]?.read_only === 'off',
      'EVENT.SUPERADMIN_DISPATCH.DATABASE_MISMATCH',
    );

    const rows = (await tx.query(
      `SELECT id::text AS id,
              event_id::text AS event_id,
              event_type,
              aggregate_id::text AS aggregate_id,
              schema_version,
              payload,
              attempt_count
       FROM public.outbox_events
       WHERE status = 'PENDING'
         AND published_at IS NULL
         AND available_at <= CURRENT_TIMESTAMP
         AND event_type = ANY($1::text[])
         AND current_database() = $2
       ORDER BY available_at ASC, created_at ASC, id ASC
       LIMIT 1
       FOR UPDATE SKIP LOCKED`,
      [[...SUPERADMIN_DOMAIN_EVENT_TYPES, ...Object.keys(LEGACY_SUPERADMIN_EVENT_ALIASES)], this.masterDatabase],
    )) as OutboxRow[];
    active();
    invariant(Array.isArray(rows) && rows.length <= 1, 'EVENT.SUPERADMIN_DISPATCH.ROW_INVALID');
    if (rows.length === 0) return null;

    const row = rows[0];
    invariant(
      uuid(row.id) && Number.isInteger(row.attempt_count) && Number(row.attempt_count) >= 0 && Number(row.attempt_count) <= 2147483647,
      'EVENT.SUPERADMIN_DISPATCH.ROW_INVALID',
    );

    const attemptCount = Number(row.attempt_count);
    const schemaVersion = Number(row.schema_version ?? 1);
    const rawEventType = typeof row.event_type === 'string' ? row.event_type : '';
    const legacyAlias = Object.hasOwn(LEGACY_SUPERADMIN_EVENT_ALIASES, rawEventType)
      ? LEGACY_SUPERADMIN_EVENT_ALIASES[rawEventType]
      : undefined;
    const canonicalEventType = legacyAlias ?? rawEventType;
    let isValid =
      uuid(row.event_id) &&
      uuid(row.aggregate_id) &&
      canonicalEventType.length > 0 &&
      attemptCount < 2147483647 &&
      row.payload !== null &&
      typeof row.payload === 'object' &&
      !Array.isArray(row.payload);

    if (isValid) {
      try {
        assertRegisteredEvent(canonicalEventType, schemaVersion);
      } catch {
        isValid = false;
      }
    }

    if (!isValid) {
      return Object.freeze({ id: String(row.id), attemptCount, poison: true as const });
    }

    return Object.freeze({
      id: String(row.id),
      eventId: String(row.event_id),
      eventType: canonicalEventType as SuperadminDomainEventType,
      ...(legacyAlias ? { legacyEventType: rawEventType } : {}),
      aggregateId: String(row.aggregate_id),
      schemaVersion,
      payload: Object.freeze({ ...(row.payload as Record<string, unknown>) }),
      attemptCount,
    });
  }

  async complete(
    tx: EventWriteTransaction,
    row: Pick<ClaimedSuperadminDomainEvent, 'id' | 'attemptCount'>,
    status: 'PENDING' | 'PUBLISHED' | 'DEAD_LETTER',
    attempt: number,
    delayMs: number,
  ): Promise<void> {
    const active = (): void =>
      invariant(tx.queryRunner?.isTransactionActive === true, 'EVENT.SUPERADMIN_DISPATCH.TRANSACTION_REQUIRED');
    active();
    invariant(
      uuid(row.id) &&
        Number.isInteger(attempt) &&
        attempt === Math.min(row.attemptCount + 1, 2147483647) &&
        Number.isInteger(delayMs) &&
        delayMs >= 1000 &&
        delayMs <= 86400000 &&
        ['PENDING', 'PUBLISHED', 'DEAD_LETTER'].includes(status),
      'EVENT.SUPERADMIN_DISPATCH.RECEIPT_INVALID',
    );

    const changed = (await tx.query(
      `WITH changed AS (
         UPDATE public.outbox_events
         SET status = $2,
             attempt_count = $3,
             published_at = CASE WHEN $2 = 'PUBLISHED' THEN CURRENT_TIMESTAMP ELSE NULL END,
             available_at = CASE WHEN $2 = 'PENDING' THEN CURRENT_TIMESTAMP + ($4::bigint * interval '1 millisecond') ELSE available_at END,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1::uuid
           AND status = 'PENDING'
           AND attempt_count = $5
           AND published_at IS NULL
         RETURNING id
       )
       SELECT id::text AS id FROM changed`,
      [row.id, status, attempt, delayMs, row.attemptCount],
    )) as Array<{ id?: unknown }>;
    active();
    invariant(
      Array.isArray(changed) && changed.length === 1 && changed[0]?.id === row.id,
      'EVENT.SUPERADMIN_DISPATCH.RECEIPT_INVALID',
    );
  }
}
