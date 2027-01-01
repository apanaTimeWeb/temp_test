// RESPONSIBILITY: Enforces durable PostgreSQL Idempotency-Key + replay + conflict protection on backend-superadmin mutations (Rule 103).
// FLOW: HTTP Mutation -> SuperadminIdempotencyInterceptor -> public.idempotency_keys -> Controller

import { createHash, randomUUID } from 'node:crypto';

import {
  BadRequestException, ConflictException, ForbiddenException, HttpStatus, Injectable, Optional,
  ServiceUnavailableException, type CallHandler, type ExecutionContext, type NestInterceptor,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { catchError, from, of, switchMap, tap, throwError, type Observable } from 'rxjs';

import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import type { DataSource } from 'typeorm';

interface CachedResponse { readonly expiresAt: number; readonly statusCode: number; readonly payloadHash: string; readonly body: unknown; }
interface StoredIdempotencyRow { readonly id: string; readonly request_fingerprint: string; readonly status: string; readonly response_status: number | null; readonly response_payload: unknown; }
interface HttpResponseLike { statusCode?: number; status?(code: number): unknown; setHeader?(name: string, value: string): void; }

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const MAX_CACHE_ENTRIES = 1000;
const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const SENSITIVE_RESPONSE_KEYS = new Set(['password', 'temporarypassword', 'secret', 'apikey', 'accesstoken', 'refreshtoken', 'token', 'codes', 'recoverycodes', 'clientsecret']);

function redactResponsePayload(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => redactResponsePayload(item));
  if (!value || typeof value !== 'object') return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_RESPONSE_KEYS.has(k.toLowerCase())) {
      out[k] = '[REDACTED]';
    } else {
      out[k] = redactResponsePayload(v);
    }
  }
  return out;
}

function toDeterministicUuid(value: string): string {
  if (UUID_V4_REGEX.test(value)) return value.toLowerCase();
  const hex = createHash('sha256').update(value).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function readHeaderValue(headers: Record<string, string | string[] | undefined> | undefined, name: string): string | undefined {
  const raw = headers?.[name];
  return (Array.isArray(raw) ? raw[0] : raw)?.trim();
}

@Injectable()
export class SuperadminIdempotencyInterceptor implements NestInterceptor {
  private readonly testFallbackCache = new Map<string, CachedResponse>();

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<{ method?: string; url?: string; body?: unknown; headers?: Record<string, string | string[] | undefined>; user?: { actorId?: string } }>();
    const response = typeof http.getResponse === 'function' ? (http.getResponse<HttpResponseLike>() ?? undefined) : undefined;

    const method = (request?.method ?? '').toUpperCase();
    if (!MUTATION_METHODS.has(method)) return next.handle();

    const primary = readHeaderValue(request?.headers, 'idempotency-key');
    const alias = readHeaderValue(request?.headers, 'x-idempotency-key');
    if (primary && alias && primary !== alias) throw new BadRequestException('IDEMPOTENCY.KEY_CONFLICT');
    const key = primary || alias;
    if (!key || key.length < 8) throw new BadRequestException('IDEMPOTENCY.KEY_REQUIRED');

    const rawActorId = request?.user?.actorId?.trim();
    const path = (request.url ?? '').split('?')[0] ?? '';
    const endpointKey = `${method}:${path}`;
    const payloadHash = createHash('sha256').update(JSON.stringify(request?.body ?? null)).digest('hex');

    if (this.dataSource?.isInitialized) {
      if (!rawActorId) throw new ForbiddenException('IDEMPOTENCY.ACTOR_REQUIRED');
      return this.executeDurable(rawActorId, endpointKey, key, payloadHash, response, next);
    }
    if (process.env.NODE_ENV === 'production') throw new ServiceUnavailableException('IDEMPOTENCY.DATABASE_UNAVAILABLE');

    // Unit-test harness mode when DataSource is absent outside production.
    const cacheKey = `${rawActorId ?? 'superadmin'}:${endpointKey}:${key}`;
    const now = Date.now();
    const cached = this.testFallbackCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      if (cached.payloadHash !== payloadHash) throw new ConflictException('IDEMPOTENCY.PAYLOAD_CONFLICT');
      response?.setHeader?.('X-Cache', 'IDEMPOTENCY_HIT');
      response?.status?.(cached.statusCode);
      return of(cached.body);
    }
    this.evictExpiredIfFull(now);
    return next.handle().pipe(
      tap((body) => {
        this.testFallbackCache.set(cacheKey, { expiresAt: Date.now() + 300_000, statusCode: response?.statusCode ?? HttpStatus.OK, payloadHash, body });
      }),
    );
  }

  private evictExpiredIfFull(now: number): void {
    if (this.testFallbackCache.size < MAX_CACHE_ENTRIES) return;
    for (const [k, entry] of this.testFallbackCache.entries()) {
      if (entry.expiresAt <= now) this.testFallbackCache.delete(k);
    }
    if (this.testFallbackCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.testFallbackCache.keys().next().value;
      if (oldestKey !== undefined) this.testFallbackCache.delete(oldestKey);
    }
  }

  private executeDurable(
    actorId: string, endpointKey: string, idempotencyKey: string, payloadHash: string,
    response: HttpResponseLike | undefined, next: CallHandler,
  ): Observable<unknown> {
    const ds = this.dataSource!;
    return from(this.reserveOrReplay(ds, actorId, `superadmin:${actorId}`, endpointKey, toDeterministicUuid(idempotencyKey), payloadHash)).pipe(
      switchMap((result) => {
        if (result.replayed) {
          response?.setHeader?.('X-Cache', 'IDEMPOTENCY_HIT');
          response?.status?.(result.statusCode);
          return of(result.body);
        }
        return next.handle().pipe(
          switchMap((body) => from(ds.query(
            `UPDATE public.idempotency_keys
                SET status = 'COMPLETED', response_status = $2, response_payload = $3::jsonb, updated_at = CURRENT_TIMESTAMP
              WHERE id = $1::uuid`,
            [result.reservationId, response?.statusCode ?? HttpStatus.OK, JSON.stringify(redactResponsePayload(body ?? null))],
          )).pipe(switchMap(() => of(body)))),
          catchError((err: unknown) => from(ds.query(
            `DELETE FROM public.idempotency_keys WHERE id = $1::uuid AND status = 'PENDING'`,
            [result.reservationId],
          )).pipe(switchMap(() => throwError(() => err)))),
        );
      }),
    );
  }

  private async reserveOrReplay(
    ds: DataSource, actorId: string, scopeKey: string, endpointKey: string, keyUuid: string, payloadHash: string,
  ): Promise<{ replayed: true; statusCode: number; body: unknown } | { replayed: false; reservationId: string }> {
    const actorCandidate = UUID_V4_REGEX.test(actorId) ? actorId.toLowerCase() : null;
    const actorRows = (await ds.query(
      `SELECT id FROM public.users WHERE deleted_at IS NULL AND ($1::uuid IS NOT NULL AND id = $1::uuid) LIMIT 1`,
      [actorCandidate],
    )) as Array<{ id: string }>;
    const durableActorId = actorRows[0]?.id ?? null;
    if (!durableActorId) throw new ForbiddenException('IDEMPOTENCY.ACTOR_NOT_FOUND');

    const reservationId = randomUUID();
    const inserted = extractReturningRows(await ds.query(
      `INSERT INTO public.idempotency_keys (id, actor_id, tenant_scope_key, endpoint_key, idempotency_key, request_fingerprint, status, expires_at)
       VALUES ($1::uuid, $2::uuid, $3, $4, $5::uuid, $6, 'PENDING', CURRENT_TIMESTAMP + INTERVAL '24 hours')
       ON CONFLICT (actor_id, tenant_scope_key, endpoint_key, idempotency_key) DO NOTHING
       RETURNING id::text AS id`,
      [reservationId, durableActorId, scopeKey, endpointKey, keyUuid, payloadHash],
    ));
    if (inserted.length === 1) return { replayed: false, reservationId };

    const rows = (await ds.query(
      `SELECT id::text AS id, request_fingerprint, status, response_status, response_payload
         FROM public.idempotency_keys
        WHERE actor_id = $1::uuid AND tenant_scope_key = $2 AND endpoint_key = $3 AND idempotency_key = $4::uuid
          AND (expires_at IS NULL OR expires_at > CURRENT_TIMESTAMP)
        LIMIT 1`,
      [durableActorId, scopeKey, endpointKey, keyUuid],
    )) as StoredIdempotencyRow[];
    const existing = rows[0];
    if (!existing) {
      const purged = extractReturningRows(await ds.query(
        `DELETE FROM public.idempotency_keys
          WHERE actor_id = $1::uuid AND tenant_scope_key = $2 AND endpoint_key = $3 AND idempotency_key = $4::uuid
            AND expires_at IS NOT NULL AND expires_at <= CURRENT_TIMESTAMP
          RETURNING id::text AS id`,
        [durableActorId, scopeKey, endpointKey, keyUuid],
      ));
      if (purged.length === 1) {
        const retryInserted = extractReturningRows(await ds.query(
          `INSERT INTO public.idempotency_keys (id, actor_id, tenant_scope_key, endpoint_key, idempotency_key, request_fingerprint, status, expires_at)
           VALUES ($1::uuid, $2::uuid, $3, $4, $5::uuid, $6, 'PENDING', CURRENT_TIMESTAMP + INTERVAL '24 hours')
           ON CONFLICT (actor_id, tenant_scope_key, endpoint_key, idempotency_key) DO NOTHING
           RETURNING id::text AS id`,
          [reservationId, durableActorId, scopeKey, endpointKey, keyUuid, payloadHash],
        ));
        if (retryInserted.length === 1) return { replayed: false, reservationId };
      }
      throw new ConflictException('IDEMPOTENCY.IN_PROGRESS');
    }
    if (existing.request_fingerprint.trim() !== payloadHash) throw new ConflictException('IDEMPOTENCY.PAYLOAD_CONFLICT');
    if (existing.status === 'COMPLETED') {
      return { replayed: true, statusCode: existing.response_status ?? HttpStatus.OK, body: existing.response_payload };
    }
    throw new ConflictException('IDEMPOTENCY.IN_PROGRESS');
  }
}
