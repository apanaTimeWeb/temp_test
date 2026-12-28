// RESPONSIBILITY: Command controller for public auth sign-in mutations (CQRS Lite Rule 48, Rule 103, Swagger Rule 116).
// FLOW: HTTP POST /auth/{login,refresh,logout} -> PublicAuthSignInCommandController -> PublicAuthSignInService

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Req, Res, SetMetadata, UseFilters, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CoreRateLimitTierGuard } from '@/core/http/guards/core-rate-limit-tier.guard.js';

import { Public } from '@/backend-public-auth/public-auth-core/public-auth-decorators/public-auth-public.decorator.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';

import { PUBLIC_AUTH_SIGN_IN_RATE_TIER } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import { resolveSignInIdempotencyHeaders } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-domain/public-auth-sign-in-validation.helper.js';
import {
  PublicAuthLogoutRequestDto,
  PublicAuthRefreshRequestDto,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-refresh-request.dto.js';
import { PublicAuthSignInRequestDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-request.dto.js';
import { PublicAuthSignInResponseDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-response.dto.js';
import { PublicAuthSignInService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

interface HeaderWriterResponse {
  setHeader(name: string, value: string): void;
}

/**
 * Handles public sign-in, token refresh, and session logout commands on `/api/v1/auth/*` (and legacy `/auth/*` alias).
 */
@ApiTags('Public Auth - Sign In')
@Public()
@UseGuards(CoreRateLimitTierGuard)
@UseFilters(PublicAuthHttpExceptionFilter)
@Controller(['api/v1/auth', 'auth'])
export class PublicAuthSignInCommandController {
  constructor(private readonly service: PublicAuthSignInService) {}

  /** Authenticates a user with email, password, and requested workspace role context. */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_SIGN_IN_RATE_TIER)
  @ApiOperation({ summary: 'Authenticate user and issue access + refresh session' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key per user intent' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiHeader({ name: 'X-Request-Id', required: false, description: 'Optional UUIDv4 request correlation header' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Sign-in succeeded or replayed', type: PublicAuthSignInResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid credentials' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Account inactive, library suspended, or role not assigned' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key conflict' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Account temporarily locked or rate limited' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Sign-in transaction failure' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async login(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthSignInRequestDto,
    @Res({ passthrough: true }) response?: HeaderWriterResponse,
    @Headers('x-request-id') requestIdHeader?: string,
    @Req() request?: { ip?: string; socket?: { remoteAddress?: string }; headers?: Record<string, string | string[] | undefined> },
    @Headers('user-agent') userAgentHeader?: string,
  ): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    const effectiveKey = resolveSignInIdempotencyHeaders(idempotencyKey, xIdempotencyKey);
    const reqUa = request?.headers?.['user-agent'];
    const effectiveUserAgent = userAgentHeader ?? (typeof reqUa === 'string' ? reqUa : Array.isArray(reqUa) ? reqUa[0] : undefined);
    let replayed = false;
    const result = await this.service.login(body, effectiveKey, {
      requestId: requestIdHeader?.trim(),
      ipAddress: request?.ip ?? request?.socket?.remoteAddress,
      userAgent: effectiveUserAgent,
      headers: request?.headers,
      onReplay: () => {
        replayed = true;
      },
    });
    if (response?.setHeader) {
      response.setHeader('X-Request-Id', result.requestId);
      if (replayed) response.setHeader('X-Cache', 'IDEMPOTENCY_HIT');
    }
    return result;
  }

  /** Rotates a valid refresh token and issues a fresh short-lived access token. */
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_SIGN_IN_RATE_TIER)
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh access token' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key per refresh intent' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiHeader({ name: 'X-Request-Id', required: false, description: 'Optional UUIDv4 request correlation header' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session refreshed or replayed', type: PublicAuthSignInResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid, expired, revoked, or reused refresh token' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Account inactive or role/tenant revoked' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key conflict' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Rate limit exceeded' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Refresh transaction failure' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async refresh(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthRefreshRequestDto,
    @Res({ passthrough: true }) response?: HeaderWriterResponse,
    @Headers('x-request-id') requestIdHeader?: string,
    @Req() request?: { ip?: string; socket?: { remoteAddress?: string } },
  ): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    const effectiveKey = resolveSignInIdempotencyHeaders(idempotencyKey, xIdempotencyKey);
    let replayed = false;
    const result = await this.service.refresh(body, effectiveKey, {
      requestId: requestIdHeader?.trim(),
      ipAddress: request?.ip ?? request?.socket?.remoteAddress,
      onReplay: () => {
        replayed = true;
      },
    });
    if (response?.setHeader) {
      response.setHeader('X-Request-Id', result.requestId);
      if (replayed) response.setHeader('X-Cache', 'IDEMPOTENCY_HIT');
    }
    return result;
  }

  /** Revokes the persistent session referenced by the supplied refresh token. */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke persistent session for the supplied refresh token' })
  @ApiHeader({ name: 'X-Request-Id', required: false, description: 'Optional UUIDv4 request correlation header' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session revoked' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  async logout(
    @Body() body: PublicAuthLogoutRequestDto,
    @Res({ passthrough: true }) response?: HeaderWriterResponse,
    @Headers('x-request-id') requestIdHeader?: string,
  ): Promise<ApiSuccess<{ signedOut: true }>> {
    const result = await this.service.logout(body, { requestId: requestIdHeader?.trim() });
    if (response?.setHeader) {
      response.setHeader('X-Request-Id', result.requestId);
    }
    return result;
  }
}
