// RESPONSIBILITY: Enforces Idempotency-Key header and payload-conflict protection on backend-superadmin mutations (Rule 103).
// FLOW: callers in superadmin-core -> SuperadminIdempotencyInterceptor

import { createHash, randomUUID } from 'node:crypto';

import {
  BadRequestException, ConflictException, ForbiddenException, HttpStatus, Injectable, Optional,
  ServiceUnavailableException, type CallHandler, type ExecutionContext, type NestInterceptor,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { from, lastValueFrom, of, tap, type Observable } from 'rxjs';
import type { DataSource } from 'typeorm';

interface CachedResponse {
  readonly expiresAt: number;
  readonly payloadHash: string;
  readonly body: unknown;
}

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH']);
const MAX_CACHE_ENTRIES = 1000;
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toDeterministicUuid(value: string): string {
  if (UUID_V4_REGEX.test(value)) {
    return value.toLowerCase();
  }
  const hex = createHash('sha256').update(value).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

@Injectable()
export class SuperadminIdempotencyInterceptor implements NestInterceptor {
  private readonly testFallbackCache = new Map<string, CachedResponse>();

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      method?: string;
      url?: string;
      body?: unknown;
      headers?: Record<string, string | string[] | undefined>;
      user?: { actorId?: string };
    }>();

    const method = (request?.method ?? '').toUpperCase();
    if (!MUTATION_METHODS.has(method)) {
      return next.handle();
    }

    const rawKey = request?.headers?.['idempotency-key'] ?? request?.headers?.['x-idempotency-key'];
    const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;
    if (!key || typeof key !== 'string' || key.trim().length < 8) {
      throw new BadRequestException('IDEMPOTENCY.KEY_REQUIRED');
    }

    const trimmedKey = key.trim();
    const rawActorId = request?.user?.actorId?.trim();
    const endpointKey = `${method}:${request.url ?? ''}`;
    const payloadHash = createHash('sha256')
      .update(JSON.stringify(request?.body ?? null))
      .digest('hex');

    if (this.dataSource?.isInitialized) {
      if (!rawActorId) {
        throw new ForbiddenException('IDEMPOTENCY.ACTOR_REQUIRED');
      }
      return from(
        this.executeDurableIdempotency(rawActorId, endpointKey, trimmedKey, payloadHash, next),
      );
    }

    if (process.env.NODE_ENV === 'production') {
      throw new ServiceUnavailableException('IDEMPOTENCY.DATABASE_UNAVAILABLE');
    }

    // Unit-test harness mode when DataSource is absent outside production.
    const actorId = rawActorId ?? 'superadmin';
    const cacheKey = `${actorId}:${endpointKey}:${trimmedKey}`;
    const now = Date.now();
    const cached = this.testFallbackCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      if (cached.payloadHash !== payloadHash) {
        throw new ConflictException('IDEMPOTENCY.PAYLOAD_CONFLICT');
      }
      return of(cached.body);
    }

    if (this.testFallbackCache.size >= MAX_CACHE_ENTRIES) {
      for (const [k, entry] of this.testFallbackCache.entries()) {
        if (entry.expiresAt <= now) {
          this.testFallbackCache.delete(k);
        }
      }
      if (this.testFallbackCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = this.testFallbackCache.keys().next().value;
        if (oldestKey !== undefined) {
          this.testFallbackCache.delete(oldestKey);
        }
      }
    }

    return next.handle().pipe(
      tap((body) => {
        this.testFallbackCache.set(cacheKey, {
          expiresAt: Date.now() + 5 * 60 * 1000,
          payloadHash,
          body,
        });
      }),
    );
  }

  private async executeDurableIdempotency(
    actorId: string,
    endpointKey: string,
    idempotencyKey: string,
    payloadHash: string,
    next: CallHandler,
  ): Promise<unknown> {
    const ds = this.dataSource!;
    const keyUuid = toDeterministicUuid(idempotencyKey);
    const scopeKey = `superadmin:${actorId}`;

    // Resolve an authoritative UUID in public.users to satisfy FK_idempotency_keys_users_actor_id.
    const actorCandidate = UUID_V4_REGEX.test(actorId) ? actorId.toLowerCase() : null;
    const actorRows = (await ds.query(
      `SELECT id
       FROM public.users
       WHERE deleted_at IS NULL
         AND ($1::uuid IS NOT NULL AND id = $1::uuid)
       LIMIT 1`,
      [actorCandidate],
    )) as Array<{ id: string }>;

    const durableActorId = actorRows[0]?.id ?? null;
    if (!durableActorId) {
      throw new ForbiddenException('IDEMPOTENCY.ACTOR_NOT_FOUND');
    }

    return ds.transaction('READ COMMITTED', async (manager) => {
      const reservationId = randomUUID();
      await manager.query(
        `INSERT INTO public.idempotency_keys (
           id, actor_id, tenant_scope_key, endpoint_key, idempotency_key,
           request_fingerprint, status, expires_at
         )
         VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', CURRENT_TIMESTAMP + INTERVAL '24 hours')
         ON CONFLICT (actor_id, tenant_scope_key, endpoint_key, idempotency_key) DO NOTHING`,
        [reservationId, durableActorId, scopeKey, endpointKey, keyUuid, payloadHash],
      );

      const lockedRows = (await manager.query(
        `SELECT id, request_fingerprint, status, response_payload
         FROM public.idempotency_keys
         WHERE actor_id = $1 AND tenant_scope_key = $2 AND endpoint_key = $3 AND idempotency_key = $4
         FOR UPDATE`,
        [durableActorId, scopeKey, endpointKey, keyUuid],
      )) as Array<{
        id: string;
        request_fingerprint: string;
        status: string;
        response_payload: unknown;
      }>;

      const existing = lockedRows[0];
      if (!existing) {
        throw new ConflictException('IDEMPOTENCY.RESERVATION_MISSING');
      }

      if (existing.request_fingerprint !== payloadHash) {
        throw new ConflictException('IDEMPOTENCY.PAYLOAD_CONFLICT');
      }

      if (existing.status === 'COMPLETED' && existing.response_payload !== null) {
        return existing.response_payload;
      }

      const result = await lastValueFrom(next.handle());
      await manager.query(
        `UPDATE public.idempotency_keys
         SET status = 'COMPLETED',
             response_status = $3,
             response_payload = $2::jsonb,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1`,
        [existing.id, JSON.stringify(result ?? null), HttpStatus.OK],
      );

      return result;
    });
  }
}
