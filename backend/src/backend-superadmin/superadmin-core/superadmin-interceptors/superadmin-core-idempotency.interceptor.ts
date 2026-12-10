// RESPONSIBILITY: Enforces Idempotency-Key header on backend-superadmin POST mutations (Rule 103).
// FLOW: callers in superadmin-core -> SuperadminIdempotencyInterceptor

import {
  BadRequestException,
  Injectable,
  type CallHandler,
  type ExecutionContext,
  type NestInterceptor,
} from '@nestjs/common';

import { of, tap, type Observable } from 'rxjs';

interface CachedResponse {
  readonly expiresAt: number;
  readonly body: unknown;
}

@Injectable()
export class SuperadminIdempotencyInterceptor implements NestInterceptor {
  private readonly cache = new Map<string, CachedResponse>();

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<{
      method?: string;
      url?: string;
      headers?: Record<string, string | string[] | undefined>;
      user?: { actorId?: string };
    }>();

    if (request?.method !== 'POST') {
      return next.handle();
    }

    const rawKey = request?.headers?.['idempotency-key'];
    const key = Array.isArray(rawKey) ? rawKey[0] : rawKey;
    if (!key || typeof key !== 'string' || key.trim().length < 8) {
      throw new BadRequestException('IDEMPOTENCY.KEY_REQUIRED');
    }

    const actorId = request?.user?.actorId ?? 'superadmin';
    const cacheKey = `${actorId}:${request.url ?? ''}:${key.trim()}`;
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return of(cached.body);
    }

    return next.handle().pipe(
      tap((body) => {
        this.cache.set(cacheKey, {
          expiresAt: Date.now() + 5 * 60 * 1000,
          body,
        });
      }),
    );
  }
}
