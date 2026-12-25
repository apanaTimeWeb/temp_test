// RESPONSIBILITY: Drain committed AUTH_DOMAIN_EVENT_TYPES outbox events into Redis Streams with bounded retry and DLQ.
// FLOW: CoreResourceChangeOutboxWorker -> AuthDomainOutboxDispatchService -> Redis Stream (XADD)

import { databaseName, invariant } from '@/core/database/database-policy.js';
import { CoreAuthDomainDispatchRepository } from '@/core/event-infrastructure/repositories/core-auth-domain-dispatch.repository.js';
import type { EventWriteTransaction } from '@/core/event-infrastructure/repositories/core-resource-change-outbox.repository.js';
import { DEFAULT_OUTBOX_STREAM_MAXLEN, type DispatchResult } from '@/core/event-infrastructure/services/core-resource-change-outbox-dispatch.service.js';
import type { RedisLeaseCommandPort } from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';

interface Source {
  readonly isInitialized: boolean;
  readonly options: { readonly type: string };
  transaction<T>(isolation: 'READ COMMITTED', work: (tx: EventWriteTransaction) => Promise<T>): Promise<T>;
}

export interface AuthDomainOutboxConfig {
  readonly masterDatabase: string;
  readonly streamKey: string;
  readonly maxAttempts: number;
  readonly retryBaseMs: number;
  readonly retryMaxMs: number;
  readonly streamMaxLen?: number;
}

export class AuthDomainOutboxDispatchService {
  private readonly config: Readonly<AuthDomainOutboxConfig & { readonly streamMaxLen: number }>;
  private readonly repository: CoreAuthDomainDispatchRepository;

  constructor(private readonly source: Source, private readonly redis: RedisLeaseCommandPort, input: AuthDomainOutboxConfig) {
    const c = { ...input, streamMaxLen: input.streamMaxLen ?? DEFAULT_OUTBOX_STREAM_MAXLEN };
    invariant(
      databaseName(c.masterDatabase) && /^[a-z][a-z0-9:_-]{0,127}$/.test(c.streamKey) &&
        Number.isSafeInteger(c.maxAttempts) && c.maxAttempts >= 1 && c.maxAttempts <= 20 &&
        Number.isSafeInteger(c.retryBaseMs) && c.retryBaseMs >= 1000 &&
        Number.isSafeInteger(c.retryMaxMs) && c.retryMaxMs >= c.retryBaseMs && c.retryMaxMs <= 86400000 &&
        Number.isSafeInteger(c.streamMaxLen) && c.streamMaxLen >= 100 && c.streamMaxLen <= 10000000,
      'EVENT.AUTH_DISPATCH.CONFIG_INVALID',
    );
    this.config = Object.freeze(c);
    this.repository = new CoreAuthDomainDispatchRepository(c.masterDatabase);
  }

  async dispatchOne(): Promise<DispatchResult> {
    const c = this.config;
    invariant(this.source.isInitialized && this.source.options.type === 'postgres', 'EVENT.AUTH_DISPATCH.DATABASE_MISMATCH');
    return this.source.transaction('READ COMMITTED', async (tx) => {
      const active = (): void =>
        invariant(tx.queryRunner?.isTransactionActive === true, 'EVENT.AUTH_DISPATCH.TRANSACTION_REQUIRED');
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
            'XADD', c.streamKey, 'MAXLEN', '~', String(c.streamMaxLen), '*', 'event_id', row.eventId, 'event_type', row.eventType,
            'schema_version', String(row.schemaVersion), 'aggregate_id', row.aggregateId,
            'payload', JSON.stringify(row.payload),
          ]);
          invariant(typeof reply === 'string' && /^[0-9]+-[0-9]+$/.test(reply), 'EVENT.AUTH_DISPATCH.REDIS_REPLY_INVALID');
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
  }
}
