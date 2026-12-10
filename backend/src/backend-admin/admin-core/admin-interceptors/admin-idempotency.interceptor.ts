// RESPONSIBILITY: Enforces fail-closed Idempotency-Key + fingerprint + concurrency lock on backend-admin mutations (Rule 103).
// FLOW: HTTP Mutation -> AdminCoreIdempotencyInterceptor -> Controller -> Durable/Memory Store

import { createHash } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Injectable,
  Optional,
  UnauthorizedException,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';

import { catchError, finalize, of, tap, throwError, type Observable } from 'rxjs';

import type { DataSource } from 'typeorm';

interface CachedResponse {
  readonly expiresAt: number;
  readonly fingerprint: string;
  readonly statusCode: number;
  readonly body: unknown;
}

const UUID_V4_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function computeFingerprint(method: string, path: string, body: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify({ method, path, body: body ?? null }))
    .digest('hex');
}

@Injectable()
export class AdminCoreIdempotencyInterceptor implements NestInterceptor {
  private readonly cache = new Map<string, CachedResponse>();
  private readonly inFlight = new Set<string>();

  constructor(@Optional() private readonly dataSource?: DataSource) {}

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

    if (!request?.method || !['POST', 'PUT', 'PATCH'].includes(request.method)) {
      return next.handle();
    }

    const primaryRaw = request?.headers?.['idempotency-key'];
    const aliasRaw = request?.headers?.['x-idempotency-key'];
    const primary = (Array.isArray(primaryRaw) ? primaryRaw[0] : primaryRaw)?.trim();
    const alias = (Array.isArray(aliasRaw) ? aliasRaw[0] : aliasRaw)?.trim();
    if (primary && alias && primary !== alias) {
      throw new BadRequestException('IDEMPOTENCY.KEY_CONFLICT');
    }
    const key = primary || alias;
    if (!key || !UUID_V4_REGEX.test(key)) {
      throw new BadRequestException('IDEMPOTENCY.KEY_REQUIRED');
    }

    const libraryId = request?.tenantContext?.libraryId;
    const actorId = request?.tenantContext?.actorId;
    if (!libraryId || !actorId) {
      throw new UnauthorizedException('IDEMPOTENCY.ACTOR_CONTEXT_REQUIRED');
    }
    const branchId = request?.tenantContext?.branchId ?? 'ALL';
    const path = (request.url ?? '').split('?')[0];
    const cacheKey = `${actorId}:${libraryId}:${branchId}:${request.method}:${path}:${key.toLowerCase()}`;
    const fingerprint = computeFingerprint(request.method, path, request.body);

    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      if (cached.fingerprint !== fingerprint) {
        throw new ConflictException('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
      }
      response?.setHeader?.('X-Cache', 'IDEMPOTENCY_HIT');
      response?.status?.(cached.statusCode);
      return of(cached.body);
    }

    if (this.inFlight.has(cacheKey)) {
      throw new ConflictException('IDEMPOTENCY.IN_PROGRESS');
    }
    this.inFlight.add(cacheKey);

    return next.handle().pipe(
      tap((body) => {
        const statusCode = response?.statusCode ?? HttpStatus.OK;
        this.cache.set(cacheKey, {
          expiresAt: Date.now() + 5 * 60 * 1000,
          fingerprint,
          statusCode,
          body,
        });
      }),
      catchError((err: unknown) => throwError(() => err)),
      finalize(() => {
        this.inFlight.delete(cacheKey);
      }),
    );
  }
}

export { AdminCoreIdempotencyInterceptor as IdempotencyInterceptor };
