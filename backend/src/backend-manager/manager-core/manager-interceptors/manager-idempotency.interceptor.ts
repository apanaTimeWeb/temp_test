// RESPONSIBILITY: Durable UUIDv4 Idempotency-Key interceptor with canonical payload hash, replay header, and bounded test fallback (Rule 103).
// FLOW: HTTP mutation -> IdempotencyInterceptor -> PostgreSQL public.manager_idempotency_keys -> Controller

import { createHash } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { from, of, throwError, type Observable } from 'rxjs';
import { catchError, finalize, switchMap } from 'rxjs/operators';

import type { DataSource } from 'typeorm';
import type { IdempotencyScope } from '@/core/idempotency/domain/core-idempotency-request.domain.js';
import type { RetryLease } from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';

export const MANAGER_IDEMPOTENCY_REDIS_LEASE = Symbol('MANAGER_IDEMPOTENCY_REDIS_LEASE');
export interface ManagerIdempotencyLeasePort {
  acquire(scope: IdempotencyScope): Promise<RetryLease>;
}
const UUID_ANY_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CachedResponse {
  readonly expiresAt: number;
  readonly payloadHash: string;
  readonly body: unknown;
}

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_OFFLINE_CACHE = 500;
const OFFLINE_TTL_MS = 5 * 60 * 1000;

function canonicalJsonStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value ?? null);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJsonStringify(item)).join(',')}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => a.localeCompare(b));
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJsonStringify(v)}`).join(',')}}`;
}

/**
 * Enforces retry-safe UUIDv4 `Idempotency-Key` handling across mutating manager endpoints.
 * Relies on the applied migration `ManagerCoreIdempotencyCreateTable1796600000029` (no runtime DDL).
 */
@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(IdempotencyInterceptor.name);
  private readonly offlineCache = new Map<string, CachedResponse>();
  private readonly inFlight = new Set<string>();

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() @Inject(MANAGER_IDEMPOTENCY_REDIS_LEASE) private readonly redisLease?: ManagerIdempotencyLeasePort,
  ) {}

  private pruneOfflineCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.offlineCache.entries()) {
      if (entry.expiresAt <= now) this.offlineCache.delete(key);
    }
    while (this.offlineCache.size >= MAX_OFFLINE_CACHE) {
      const oldestKey = this.offlineCache.keys().next().value;
      if (oldestKey === undefined) break;
      this.offlineCache.delete(oldestKey);
    }
  }

  private setReplayHeader(context: ExecutionContext): void {
    const response = context.switchToHttp().getResponse<{ setHeader?: (name: string, value: string) => void }>();
    if (typeof response?.setHeader === 'function') {
      response.setHeader('X-Cache', 'IDEMPOTENCY_HIT');
    }
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      method?: string;
      url?: string;
      body?: unknown;
      file?: { buffer?: Buffer; originalname?: string; mimetype?: string; size?: number };
      headers?: Record<string, string | string[] | undefined>;
      tenantContext?: { libraryId?: string; branchId?: string; actorId?: string };
    }>();

    const method = request?.method?.toUpperCase();
    if (!method || !MUTATION_METHODS.has(method)) {
      return next.handle();
    }

    const rawKey = request?.headers?.['idempotency-key'] ?? request?.headers?.['x-idempotency-key'];
    const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;
    const trimmedKey = typeof key === 'string' ? key.trim().toLowerCase() : '';
    if (!UUID_V4_RE.test(trimmedKey)) {
      throw new BadRequestException({
        error: 'BAD_REQUEST',
        errorCode: 'IDEMPOTENCY.KEY.INVALID',
        message: 'IDEMPOTENCY.KEY_REQUIRED',
      });
    }

    const tenantId = request?.tenantContext?.libraryId ?? 'anonymous';
    const branchId = request?.tenantContext?.branchId ?? 'all';
    const actorId = request?.tenantContext?.actorId ?? 'anonymous';
    const rawUrl = request?.url ?? '';
    const qIndex = rawUrl.indexOf('?');
    const endpoint = `${method}:${qIndex >= 0 ? rawUrl.slice(0, qIndex) : rawUrl}`;
    const sortedQueryEntries = qIndex >= 0
      ? Array.from(new URLSearchParams(rawUrl.slice(qIndex + 1)).entries()).sort(([ak, av], [bk, bv]) =>
          ak.localeCompare(bk) || av.localeCompare(bv),
        )
      : [];
    const cacheKey = `${tenantId}:${branchId}:${actorId}:${endpoint}:${trimmedKey}`;
    const fileDigest = request.file?.buffer
      ? { sha256: createHash('sha256').update(request.file.buffer).digest('hex'), size: request.file.size ?? request.file.buffer.length, mime: request.file.mimetype ?? '' }
      : undefined;
    const payloadHash = createHash('sha256')
      .update(canonicalJsonStringify({ body: request.body ?? {}, query: sortedQueryEntries, ...(fileDigest ? { file: fileDigest } : {}) }))
      .digest('hex');

    if (this.inFlight.has(cacheKey)) {
      throw new ConflictException({
        error: 'CONFLICT',
        errorCode: 'IDEMPOTENCY.REQUEST.IN_PROGRESS',
        message: 'IDEMPOTENCY.REQUEST.IN_PROGRESS',
      });
    }

    const usePg = Boolean(this.dataSource?.isInitialized);
    if (!usePg && process.env.NODE_ENV === 'production') {
      throw new ServiceUnavailableException({
        error: 'SERVICE_UNAVAILABLE',
        errorCode: 'SYSTEM.DEPENDENCY.UNAVAILABLE',
        message: 'IDEMPOTENCY.DATABASE_UNAVAILABLE',
      });
    }
    if (!usePg) {
      const memCached = this.offlineCache.get(cacheKey);
      if (memCached && memCached.expiresAt > Date.now()) {
        if (memCached.payloadHash !== payloadHash) {
          throw new ConflictException({
            error: 'CONFLICT',
            errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
            message: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
          });
        }
        this.setReplayHeader(context);
        return of(memCached.body);
      }
    }

    this.inFlight.add(cacheKey);

    let activeLease: RetryLease | undefined;
    const acquireLease = async (): Promise<void> => {
      if (!this.redisLease || !UUID_ANY_RE.test(actorId) || !UUID_ANY_RE.test(tenantId)) return;
      const opHash = createHash('sha256').update(endpoint).digest('hex').slice(0, 32);
      try {
        activeLease = await this.redisLease.acquire({
          actorId: actorId.toLowerCase(),
          scopeKey: tenantId.toLowerCase(),
          operation: `mgr.${opHash}`,
          key: trimmedKey,
        });
      } catch (err: unknown) {
        if (err instanceof Error && err.message === 'IDEMPOTENCY.LEASE.BUSY') {
          throw new ConflictException({
            error: 'CONFLICT',
            errorCode: 'IDEMPOTENCY.REQUEST.IN_PROGRESS',
            message: 'IDEMPOTENCY.REQUEST.IN_PROGRESS',
          });
        }
        if (process.env.NODE_ENV === 'production') {
          throw new ServiceUnavailableException({
            error: 'SERVICE_UNAVAILABLE',
            errorCode: 'SYSTEM.DEPENDENCY.UNAVAILABLE',
            message: 'IDEMPOTENCY.LEASE_UNAVAILABLE',
          });
        }
        this.logger.warn({ event: 'IDEMPOTENCY.REDIS_LEASE_FALLBACK', endpoint });
      }
    };

    const lookupPg = async (): Promise<{ hit: boolean; body?: unknown }> => {
      await acquireLease();
      if (!usePg || !this.dataSource) return { hit: false };
      const rows = (await this.dataSource.query(
        `SELECT payload_hash, response_body FROM public.manager_idempotency_keys WHERE cache_key = $1 AND expires_at > NOW() LIMIT 1`,
        [cacheKey],
      )) as Array<{ payload_hash: string; response_body: unknown }>;
      if (rows[0]) {
        if (rows[0].payload_hash !== payloadHash) {
          throw new ConflictException({
            error: 'CONFLICT',
            errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
            message: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
          });
        }
        return { hit: true, body: rows[0].response_body };
      }
      return { hit: false };
    };

    const persistResponse = async (body: unknown): Promise<unknown> => {
      if (usePg && this.dataSource) {
        await this.dataSource.query(
          `INSERT INTO public.manager_idempotency_keys (cache_key, actor_id, library_id, branch_id, endpoint, idempotency_key, payload_hash, response_body, expires_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, NOW() + INTERVAL '24 hours')
           ON CONFLICT (cache_key) DO UPDATE
             SET payload_hash = EXCLUDED.payload_hash,
                 response_body = EXCLUDED.response_body,
                 expires_at = EXCLUDED.expires_at
           WHERE public.manager_idempotency_keys.expires_at <= NOW()`,
          [cacheKey, actorId, tenantId, branchId === 'all' ? null : branchId, endpoint, trimmedKey, payloadHash, JSON.stringify(body ?? null)],
        );
      } else {
        this.pruneOfflineCache();
        this.offlineCache.set(cacheKey, { expiresAt: Date.now() + OFFLINE_TTL_MS, payloadHash, body });
      }
      return body;
    };

    return from(lookupPg()).pipe(
      switchMap((res) => {
        if (res.hit) {
          this.setReplayHeader(context);
          return of(res.body);
        }
        return next.handle().pipe(switchMap((body) => from(persistResponse(body))));
      }),
      catchError((err: unknown) => throwError(() => err)),
      finalize(() => {
        this.inFlight.delete(cacheKey);
        if (activeLease) {
          void activeLease.release().catch((err: unknown) => {
            this.logger.warn({ event: 'IDEMPOTENCY.REDIS_LEASE_RELEASE_FAILED', reason: err instanceof Error ? err.message : 'unknown' });
          });
        }
      }),
    );
  }
}
