// RESPONSIBILITY: Opt-in NestJS guard enforcing @SetMetadata('rateLimitTier', ...) via CORE_RATE_LIMIT_TIER_MAP and CorePlatformRateLimitService.
// FLOW: @SetMetadata('rateLimitTier', tier) -> CoreRateLimitTierGuard -> resolveCoreRateLimitTier(tier) -> CorePlatformRateLimitService -> 429

import { createHash, randomUUID } from 'node:crypto';
import { HttpException, HttpStatus, Inject, Injectable, Optional, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { uuid } from '@/core/database/database-policy.js';
import { resolveCoreRateLimitTier } from '@/core/http/constants/core-rate-limit-tiers.constants.js';
import { CorePlatformRateLimitService } from '@/core/http/services/core-platform-rate-limit.service.js';

export const RATE_LIMIT_TIER_METADATA_KEY = 'rateLimitTier';

interface RateLimitedRequest {
  readonly requestId?: string;
  readonly method?: string;
  readonly ip?: string;
  readonly headers?: Record<string, string | string[] | undefined>;
  readonly route?: { readonly path?: string };
  readonly socket?: { readonly remoteAddress?: string };
  readonly tenantContext?: { readonly actorId?: unknown };
  readonly user?: { readonly actorId?: unknown; readonly sub?: unknown };
}

function readRateLimitTier(reflector: Reflector | undefined, context: ExecutionContext): unknown {
  if (reflector && typeof reflector.getAllAndOverride === 'function') {
    return reflector.getAllAndOverride<unknown>(RATE_LIMIT_TIER_METADATA_KEY, [context.getHandler(), context.getClass()]);
  }
  const handlerMeta: unknown = Reflect.getMetadata(RATE_LIMIT_TIER_METADATA_KEY, context.getHandler());
  return handlerMeta !== undefined ? handlerMeta : Reflect.getMetadata(RATE_LIMIT_TIER_METADATA_KEY, context.getClass());
}

function resolveActorKey(req: RateLimitedRequest | undefined, routeKey: string, clientIp: string): string {
  for (const candidate of [req?.tenantContext?.actorId, req?.user?.actorId, req?.user?.sub]) {
    if (uuid(candidate)) return candidate;
  }
  const hex = createHash('sha256').update(`${clientIp}:${routeKey}`).digest('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function resolveClientIp(req: RateLimitedRequest | undefined): string {
  // SEC-12: Trust Express-computed req.ip (governed by `trust proxy`) rather than raw spoofable x-forwarded-for.
  return req?.ip?.trim() || req?.socket?.remoteAddress?.trim() || 'unknown-client';
}

function resolveRouteKey(req: RateLimitedRequest | undefined, context: ExecutionContext): string {
  return `${(req?.method ?? 'GET').toUpperCase()}:${req?.route?.path ?? `${context.getClass().name}.${context.getHandler().name}`}`;
}

@Injectable()
export class CoreRateLimitTierGuard implements CanActivate {
  constructor(
    @Optional() private readonly reflector?: Reflector,
    @Optional() @Inject(CorePlatformRateLimitService) private readonly rateLimit?: CorePlatformRateLimitService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const metadataTier = readRateLimitTier(this.reflector, context);
    if (metadataTier === undefined || metadataTier === null) return true;
    const req = context.switchToHttp().getRequest<RateLimitedRequest>();
    const requestId = req?.requestId ?? randomUUID();
    if (!this.rateLimit) {
      if (process.env.NODE_ENV?.trim().toLowerCase() === 'production') {
        throw new HttpException(
          {
            success: false,
            message: 'Rate limit service temporarily unavailable',
            data: null,
            error: 'SERVICE_UNAVAILABLE',
            errorCode: 'RATE_LIMIT.BACKEND.UNAVAILABLE',
            statusCode: HttpStatus.SERVICE_UNAVAILABLE,
            requestId,
          },
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
      return true;
    }

    const bucket = resolveCoreRateLimitTier(metadataTier);
    const clientIp = resolveClientIp(req);
    const routeKey = resolveRouteKey(req, context);
    const actorKey = resolveActorKey(req, routeKey, clientIp);

    try {
      await this.rateLimit.consume(bucket, actorKey, `${clientIp}:${routeKey}`);
      return true;
    } catch (error) {
      const exceeded = error instanceof Error && error.message === 'RATE_LIMIT.REQUEST.EXCEEDED';
      const statusCode = exceeded ? HttpStatus.TOO_MANY_REQUESTS : HttpStatus.SERVICE_UNAVAILABLE;
      throw new HttpException(
        {
          success: false,
          message: exceeded ? 'Too many requests' : 'Rate limit service temporarily unavailable',
          data: null,
          error: exceeded ? 'TOO_MANY_REQUESTS' : 'SERVICE_UNAVAILABLE',
          errorCode: exceeded ? 'RATE_LIMIT.REQUEST.EXCEEDED' : 'RATE_LIMIT.BACKEND.UNAVAILABLE',
          statusCode,
          requestId,
        },
        statusCode,
      );
    }
  }
}
