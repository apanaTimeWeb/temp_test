// RESPONSIBILITY: Enforces durable, actor/branch-scoped Idempotency-Key handling with in-flight locking and payload-mismatch detection (Rule 103).
// FLOW: HTTP mutation -> IdempotencyInterceptor -> PostgreSQL idempotency_keys (fallback Map in unit tests) -> Controller

import { createHash } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  Optional,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import { from, of, throwError, type Observable } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';

import type { DataSource } from 'typeorm';

interface CachedResponse {
  readonly expiresAt: number;
  readonly payloadHash: string;
  readonly body: unknown;
}

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly cache = new Map<string, CachedResponse>();
  private readonly inFlight = new Set<string>();
  private tableEnsured = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private async ensureTable(): Promise<void> {
    if (this.tableEnsured || !this.dataSource?.isInitialized) return;
    await this.dataSource.query(`
      CREATE TABLE IF NOT EXISTS public.manager_idempotency_keys (
        cache_key TEXT PRIMARY KEY,
        actor_id TEXT NOT NULL,
        library_id TEXT NOT NULL,
        branch_id TEXT,
        endpoint TEXT NOT NULL,
        idempotency_key TEXT NOT NULL,
        payload_hash TEXT NOT NULL,
        response_body JSONB NOT NULL,
        expires_at TIMESTAMPTZ NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    this.tableEnsured = true;
  }

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      method?: string;
      url?: string;
      body?: unknown;
      headers?: Record<string, string | string[] | undefined>;
      tenantContext?: { libraryId?: string; branchId?: string; actorId?: string };
    }>();

    if (!request?.method || !['POST', 'PUT', 'PATCH'].includes(request.method)) {
      return next.handle();
    }

    const rawKey = request?.headers?.['idempotency-key'] ?? request?.headers?.['x-idempotency-key'];
    const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;
    if (!key || typeof key !== 'string' || key.trim().length < 8) {
      throw new BadRequestException('IDEMPOTENCY.KEY_REQUIRED');
    }

    const tenantId = request?.tenantContext?.libraryId ?? 'anonymous';
    const branchId = request?.tenantContext?.branchId ?? 'all';
    const actorId = request?.tenantContext?.actorId ?? 'anonymous';
    const endpoint = `${request.method}:${request.url ?? ''}`;
    const trimmedKey = key.trim();
    const cacheKey = `${tenantId}:${branchId}:${actorId}:${endpoint}:${trimmedKey}`;
    const payloadHash = createHash('sha256').update(JSON.stringify(request.body ?? {})).digest('hex');

    if (this.inFlight.has(cacheKey)) {
      throw new ConflictException('IDEMPOTENCY.REQUEST.IN_PROGRESS');
    }

    const memCached = this.cache.get(cacheKey);
    if (memCached && memCached.expiresAt > Date.now()) {
      if (memCached.payloadHash !== payloadHash) {
        throw new ConflictException('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
      }
      return of(memCached.body);
    }

    this.inFlight.add(cacheKey);

    const checkAndExecute = async (): Promise<{ hit: boolean; body?: unknown }> => {
      if (this.dataSource?.isInitialized) {
        await this.ensureTable();
        const rows = (await this.dataSource.query(
          `SELECT payload_hash, response_body FROM public.manager_idempotency_keys WHERE cache_key = $1 AND expires_at > NOW() LIMIT 1`,
          [cacheKey],
        )) as Array<{ payload_hash: string; response_body: unknown }>;
        if (rows[0]) {
          if (rows[0].payload_hash !== payloadHash) {
            throw new ConflictException('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
          }
          return { hit: true, body: rows[0].response_body };
        }
      }
      return { hit: false };
    };

    return from(checkAndExecute()).pipe(
      switchMap((res) => {
        if (res.hit) {
          this.inFlight.delete(cacheKey);
          return of(res.body);
        }
        return next.handle().pipe(
          switchMap((body) =>
            from(
              (async () => {
                this.cache.set(cacheKey, {
                  expiresAt: Date.now() + 5 * 60 * 1000,
                  payloadHash,
                  body,
                });
                if (this.dataSource?.isInitialized) {
                  await this.dataSource.query(
                    `INSERT INTO public.manager_idempotency_keys (cache_key, actor_id, library_id, branch_id, endpoint, idempotency_key, payload_hash, response_body, expires_at)
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, NOW() + INTERVAL '24 hours')
                     ON CONFLICT (cache_key) DO NOTHING`,
                    [cacheKey, actorId, tenantId, branchId === 'all' ? null : branchId, endpoint, trimmedKey, payloadHash, JSON.stringify(body ?? null)],
                  );
                }
                this.inFlight.delete(cacheKey);
                return body;
              })(),
            ),
          ),
          catchError((err: unknown) => {
            this.inFlight.delete(cacheKey);
            return throwError(() => err);
          }),
        );
      }),
      catchError((err: unknown) => {
        this.inFlight.delete(cacheKey);
        return throwError(() => err);
      }),
    );
  }
}
