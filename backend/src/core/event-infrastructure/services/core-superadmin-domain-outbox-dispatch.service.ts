// RESPONSIBILITY: Drain committed SUPERADMIN_DOMAIN_EVENT_TYPES outbox events into Redis Streams with bounded retry, DLQ, and optional consumer hooks.
// FLOW: CoreResourceChangeOutboxWorker -> SuperadminDomainOutboxDispatchService -> Redis Stream (XADD) -> optional consumer hook

import { Logger } from '@nestjs/common';
import { databaseName, invariant } from '@/core/database/database-policy.js';
import {
  CoreSuperadminDomainDispatchRepository,
  type ClaimedSuperadminDomainEvent,
} from '@/core/event-infrastructure/repositories/core-superadmin-domain-dispatch.repository.js';
import type { EventWriteTransaction } from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
import { DEFAULT_OUTBOX_STREAM_MAXLEN, type DispatchResult } from '@/core/event-infrastructure/services/core-resource-change-outbox-dispatch.service.js';
import type { RedisLeaseCommandPort } from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';

interface Source {
  readonly isInitialized: boolean;
  readonly options: { readonly type: string };
  transaction<T>(isolation: 'READ COMMITTED', work: (tx: EventWriteTransaction) => Promise<T>): Promise<T>;
}

export interface SuperadminDomainOutboxConfig {
  readonly masterDatabase: string;
  readonly streamKey: string;
  readonly maxAttempts: number;
  readonly retryBaseMs: number;
  readonly retryMaxMs: number;
  readonly streamMaxLen?: number;
}

export type SuperadminDomainEventConsumer = (event: Readonly<ClaimedSuperadminDomainEvent>) => Promise<void> | void;

export class SuperadminDomainOutboxDispatchService {
  private readonly logger = new Logger(SuperadminDomainOutboxDispatchService.name);
  private readonly config: Readonly<SuperadminDomainOutboxConfig & { readonly streamMaxLen: number }>;
  private readonly repository: CoreSuperadminDomainDispatchRepository;

  constructor(
    private readonly source: Source,
    private readonly redis: RedisLeaseCommandPort,
    input: SuperadminDomainOutboxConfig,
    private readonly consumer?: SuperadminDomainEventConsumer,
  ) {
    const c = { ...input, streamMaxLen: input.streamMaxLen ?? DEFAULT_OUTBOX_STREAM_MAXLEN };
    invariant(
      databaseName(c.masterDatabase) &&
        /^[a-z][a-z0-9:_-]{0,127}$/.test(c.streamKey) &&
        Number.isSafeInteger(c.maxAttempts) &&
        c.maxAttempts >= 1 &&
        c.maxAttempts <= 20 &&
        Number.isSafeInteger(c.retryBaseMs) &&
        c.retryBaseMs >= 1000 &&
        Number.isSafeInteger(c.retryMaxMs) &&
        c.retryMaxMs >= c.retryBaseMs &&
        c.retryMaxMs <= 86400000 &&
        Number.isSafeInteger(c.streamMaxLen) &&
        c.streamMaxLen >= 100 &&
        c.streamMaxLen <= 10000000,
      'EVENT.SUPERADMIN_DISPATCH.CONFIG_INVALID',
    );
    this.config = Object.freeze(c);
    this.repository = new CoreSuperadminDomainDispatchRepository(c.masterDatabase);
  }

  async dispatchOne(): Promise<DispatchResult> {
    const c = this.config;
    invariant(this.source.isInitialized && this.source.options.type === 'postgres', 'EVENT.SUPERADMIN_DISPATCH.DATABASE_MISMATCH');

    let claimedForConsumer: Readonly<ClaimedSuperadminDomainEvent> | null = null;
    const outcome = await this.source.transaction('READ COMMITTED', async (tx) => {
      const active = (): void =>
        invariant(tx.queryRunner?.isTransactionActive === true, 'EVENT.SUPERADMIN_DISPATCH.TRANSACTION_REQUIRED');
      active();

      const row = await this.repository.claim(tx);
      active();
      if (row === null) return 'EMPTY' as const;

      const attempt = Math.min(row.attemptCount + 1, 2147483647);
      if ('poison' in row) {
        await this.repository.complete(tx, row, 'DEAD_LETTER', attempt, c.retryBaseMs);
        active();
        return 'DEAD_LETTER' as const;
      }

      let status: DispatchResult = 'PUBLISHED';
      if (attempt > c.maxAttempts) {
        status = 'DEAD_LETTER';
      } else {
        try {
          const reply = await this.redis.sendCommand([
            'XADD',
            c.streamKey,
            'MAXLEN',
            '~',
            String(c.streamMaxLen),
            '*',
            'event_id',
            row.eventId,
            'event_type',
            row.eventType,
            'schema_version',
            String(row.schemaVersion),
            'aggregate_id',
            row.aggregateId,
            ...(row.legacyEventType ? ['legacy_event_type', row.legacyEventType] : []),
            'payload',
            JSON.stringify(row.payload),
          ]);
          invariant(
            typeof reply === 'string' && /^[0-9]+-[0-9]+$/.test(reply),
            'EVENT.SUPERADMIN_DISPATCH.REDIS_REPLY_INVALID',
          );
          claimedForConsumer = row;
        } catch {
          status = attempt >= c.maxAttempts ? 'DEAD_LETTER' : 'RETRY_SCHEDULED';
        }
      }

      active();
      const delayMs = Math.min(c.retryMaxMs, c.retryBaseMs * 2 ** Math.min(attempt - 1, 20));
      await this.repository.complete(tx, row, status === 'RETRY_SCHEDULED' ? 'PENDING' : status, attempt, delayMs);
      active();
      return status;
    });

    const dispatchedEvent = claimedForConsumer as Readonly<ClaimedSuperadminDomainEvent> | null;
    if (outcome === 'PUBLISHED' && dispatchedEvent && this.consumer) {
      try {
        await this.consumer(dispatchedEvent);
      } catch (err) {
        // Event is already durably committed in Redis Stream; log consumer error without rolling back dispatch.
        this.logger.warn(`SUPERADMIN_OUTBOX_CONSUMER_ERROR eventId=${dispatchedEvent.eventId} type=${dispatchedEvent.eventType} err=${err instanceof Error ? err.message : 'unknown'}`);
      }
    }

    return outcome;
  }
}
