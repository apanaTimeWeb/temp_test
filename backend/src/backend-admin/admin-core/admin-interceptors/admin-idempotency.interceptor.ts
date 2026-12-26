// RESPONSIBILITY: Enforces durable PostgreSQL Idempotency-Key + SHA-256 fingerprint + replay on backend-admin mutations (Rule 103).
// FLOW: HTTP Mutation -> AdminCoreIdempotencyInterceptor -> public.idempotency_keys -> Controller

import { createHash, randomUUID } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectDataSource } from '@nestjs/typeorm';

import { catchError, from, of, switchMap, throwError, type Observable } from 'rxjs';

import { extractReturningRows } from '@/backend-admin/admin-core/admin-utils/normalize-pg-rows.js';
import { SKIP_IDEMPOTENCY_PAYLOAD_STORAGE_KEY } from '@/backend-admin/admin-core/admin-decorators/admin-skip-idempotency-payload-storage.decorator.js';
import { redactIdempotencyResponsePayload } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency-response-redaction.helper.js';

import type { DataSource } from 'typeorm';

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function stableStringify(value: unknown): string {
  if (value === undefined) return '"__UNDEFINED__"';
  if (value === null) return 'null';
  if (typeof value === 'bigint') return JSON.stringify({ __bigint: String(value) });
  if (value instanceof Date) return JSON.stringify({ __date: Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString() });
  if (typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => stableStringify(v)).join(',')}]`;
  const rec = value as Record<string, unknown>;
  const sortedKeys = Object.keys(rec).sort();
  return `{${sortedKeys.map((k) => `${JSON.stringify(k)}:${stableStringify(rec[k])}`).join(',')}}`;
}

function canonicalizeUrlPathAndQuery(rawUrl: string): { path: string; canonicalQuery: string } {
  const [path = '', rawQuery = ''] = rawUrl.split('?');
  if (!rawQuery) return { path, canonicalQuery: '' };
  const params = new URLSearchParams(rawQuery);
  const sorted = [...params.entries()].sort(([a, av], [b, bv]) => (a === b ? av.localeCompare(bv) : a.localeCompare(b)));
  return { path, canonicalQuery: new URLSearchParams(sorted).toString() };
}

function computeFingerprint(method: string, path: string, canonicalQuery: string, body: unknown): string {
  return createHash('sha256')
    .update(stableStringify({ method, path, query: canonicalQuery, body: body ?? null }))
    .digest('hex');
}

interface StoredIdempotencyRow {
  readonly request_fingerprint: string;
  readonly status: string;
  readonly response_status: number | null;
  readonly response_payload: unknown;
}

@Injectable()
export class AdminCoreIdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AdminCoreIdempotencyInterceptor.name);

  constructor(
    @Optional() @InjectDataSource() private readonly dataSource?: DataSource,
    @Optional() private readonly reflector?: Reflector,
  ) { }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<{
      method?: string;
      url?: string;
      body?: unknown;
      headers?: Record<string, string | string[] | undefined>;
      tenantContext?: { libraryId?: string; actorId?: string; branchId?: string };
    }>();
    const response = http.getResponse<{
      statusCode?: number;
      status?(code: number): unknown;
      setHeader?(name: string, value: string): void;
    }>();

    if (!request?.method || !['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) {
      return next.handle();
    }

    const primaryRaw = request.headers?.['idempotency-key'];
    const aliasRaw = request.headers?.['x-idempotency-key'];
    const primary = (Array.isArray(primaryRaw) ? primaryRaw[0] : primaryRaw)?.trim();
    const alias = (Array.isArray(aliasRaw) ? aliasRaw[0] : aliasRaw)?.trim();
    if (primary && alias && primary !== alias) throw new BadRequestException('IDEMPOTENCY.KEY_CONFLICT');
    const key = (primary || alias)?.toLowerCase();
    if (!key || !UUID_V4_REGEX.test(key)) throw new BadRequestException('IDEMPOTENCY.KEY_REQUIRED');

    const libraryId = request.tenantContext?.libraryId?.trim().toLowerCase();
    const actorId = request.tenantContext?.actorId?.trim().toLowerCase();
    if (!libraryId || !actorId) throw new UnauthorizedException('IDEMPOTENCY.ACTOR_CONTEXT_REQUIRED');
    if (!this.dataSource?.isInitialized) throw new ServiceUnavailableException('IDEMPOTENCY.STORE_UNAVAILABLE');

    const ds = this.dataSource;
    const branchId = request.tenantContext?.branchId?.trim().toLowerCase() ?? 'ALL';
    const { path, canonicalQuery } = canonicalizeUrlPathAndQuery(request.url ?? '');
    const tenantScopeKey = `${libraryId}:${branchId}`;
    const endpointKey = `${request.method}:${path}`;
    const fingerprint = computeFingerprint(request.method, path, canonicalQuery, request.body);
    const scopeParams = [actorId, tenantScopeKey, endpointKey, key];
    const skipPayloadStorage = this.reflector?.getAllAndOverride<boolean>(SKIP_IDEMPOTENCY_PAYLOAD_STORAGE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]) === true;

    return from(this.reserveOrReplay(ds, scopeParams, fingerprint, skipPayloadStorage)).pipe(
      switchMap((result) => {
        if (result.replayed) {
          if (skipPayloadStorage) throw new ConflictException('IDEMPOTENCY.SECRET_NOT_REPLAYABLE');
          response?.setHeader?.('X-Cache', 'IDEMPOTENCY_HIT');
          response?.status?.(result.statusCode);
          return of(result.body);
        }
        return next.handle().pipe(
          catchError((err: unknown) =>
            from(
              ds.query(
                `DELETE FROM public.idempotency_keys
                  WHERE actor_id = $1::uuid AND tenant_scope_key = $2 AND endpoint_key = $3 AND idempotency_key = $4::uuid AND status = 'PENDING'`,
                scopeParams,
              ),
            ).pipe(switchMap(() => throwError(() => err))),
          ),
          switchMap((body) =>
            from(
              ds.query(
                `UPDATE public.idempotency_keys
                    SET status = 'COMPLETED', response_status = $5, response_payload = $6::jsonb, updated_at = NOW()
                  WHERE actor_id = $1::uuid AND tenant_scope_key = $2 AND endpoint_key = $3 AND idempotency_key = $4::uuid`,
                [
                  ...scopeParams,
                  response?.statusCode ?? HttpStatus.OK,
                  skipPayloadStorage ? null : JSON.stringify(redactIdempotencyResponsePayload(body ?? null)),
                ],
              ),
            ).pipe(
              catchError((err: unknown) => {
                this.logger.error(
                  `IDEMPOTENCY.COMPLETE_PERSIST_FAILED endpoint=${endpointKey} scope=${tenantScopeKey} key=${key} type=${err instanceof Error ? err.name : 'UnknownError'}`,
                );
                return of(body);
              }),
              switchMap(() => of(body)),
            ),
          ),
        );
      }),
    );
  }

  private async reserveOrReplay(
    ds: DataSource,
    scopeParams: string[],
    fingerprint: string,
    skipPayloadStorage = false,
  ): Promise<{ replayed: true; statusCode: number; body: unknown } | { replayed: false }> {
    const inserted = extractReturningRows(
      await ds.query(
        `INSERT INTO public.idempotency_keys
          (id, actor_id, tenant_scope_key, endpoint_key, idempotency_key, request_fingerprint, status, expires_at)
         VALUES ($1::uuid, $2::uuid, $3, $4, $5::uuid, $6, 'PENDING', NOW() + INTERVAL '24 hours')
         ON CONFLICT (actor_id, tenant_scope_key, endpoint_key, idempotency_key) DO NOTHING
         RETURNING id::text AS id`,
        [randomUUID(), ...scopeParams, fingerprint],
      ),
    );
    if (inserted.length === 1) return { replayed: false };

    const rows = (await ds.query(
      `SELECT request_fingerprint, status, response_status, response_payload, expires_at
         FROM public.idempotency_keys
        WHERE actor_id = $1::uuid AND tenant_scope_key = $2 AND endpoint_key = $3 AND idempotency_key = $4::uuid
        LIMIT 1`,
      scopeParams,
    )) as Array<StoredIdempotencyRow & { expires_at?: Date | string | null }>;
    const existing = rows[0];
    if (!existing) throw new ConflictException('IDEMPOTENCY.IN_PROGRESS');
    const expired = existing.expires_at ? Date.parse(String(existing.expires_at)) <= Date.now() : false;
    if (expired) {
      const resetRows = extractReturningRows(
        await ds.query(
          `UPDATE public.idempotency_keys
              SET request_fingerprint = $5, status = 'PENDING', response_status = NULL, response_payload = NULL,
                  expires_at = NOW() + INTERVAL '24 hours', updated_at = NOW()
            WHERE actor_id = $1::uuid AND tenant_scope_key = $2 AND endpoint_key = $3 AND idempotency_key = $4::uuid
              AND expires_at <= NOW()
            RETURNING id::text AS id`,
          [...scopeParams, fingerprint],
        ),
      );
      if (resetRows.length === 0) throw new ConflictException('IDEMPOTENCY.IN_PROGRESS');
      return { replayed: false };
    }
    if (existing.request_fingerprint.trim() !== fingerprint) {
      throw new ConflictException('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
    }
    if (existing.status === 'COMPLETED') {
      if (skipPayloadStorage) throw new ConflictException('IDEMPOTENCY.SECRET_NOT_REPLAYABLE');
      return {
        replayed: true,
        statusCode: existing.response_status ?? HttpStatus.OK,
        body: existing.response_payload,
      };
    }
    throw new ConflictException('IDEMPOTENCY.IN_PROGRESS');
  }
}

export { AdminCoreIdempotencyInterceptor as IdempotencyInterceptor };
