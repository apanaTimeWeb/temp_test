// RESPONSIBILITY: Enforces Idempotency-Key header and payload-conflict protection on backend-superadmin mutations (Rule 103).
// FLOW: callers in superadmin-core -> SuperadminIdempotencyInterceptor

import { createHash } from 'node:crypto';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';

import { of, tap, type Observable } from 'rxjs';

interface CachedResponse {
  readonly expiresAt: number;
  readonly payloadHash: string;
  readonly body: unknown;
}

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH']);
const MAX_CACHE_ENTRIES = 1000;

@Injectable()
export class SuperadminIdempotencyInterceptor implements NestInterceptor {
  private readonly cache = new Map<string, CachedResponse>();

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

    const actorId = request?.user?.actorId ?? 'superadmin';
    const cacheKey = `${actorId}:${method}:${request.url ?? ''}:${key.trim()}`;
    const payloadHash = createHash('sha256')
      .update(JSON.stringify(request?.body ?? null))
      .digest('hex');

    const now = Date.now();
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      if (cached.payloadHash !== payloadHash) {
        throw new ConflictException('IDEMPOTENCY.PAYLOAD_CONFLICT');
      }
      return of(cached.body);
    }

    if (this.cache.size >= MAX_CACHE_ENTRIES) {
      for (const [k, entry] of this.cache.entries()) {
        if (entry.expiresAt <= now) {
          this.cache.delete(k);
        }
      }
      if (this.cache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = this.cache.keys().next().value;
        if (oldestKey !== undefined) {
          this.cache.delete(oldestKey);
        }
      }
    }

    return next.handle().pipe(
      tap((body) => {
        this.cache.set(cacheKey, {
          expiresAt: Date.now() + 5 * 60 * 1000,
          payloadHash,
          body,
        });
      }),
    );
  }
}
