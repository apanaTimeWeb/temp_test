// RESPONSIBILITY: Command controller for public password reset (Rule 44, Rule 48, Rule 103, Rule 116).
// FLOW: HTTP POST /auth/reset-password -> PublicAuthPasswordResetCommandController -> PublicAuthPasswordResetService

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res, SetMetadata, UseFilters, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CoreRateLimitTierGuard } from '@/core/http/guards/core-rate-limit-tier.guard.js';

import { Public } from '@/backend-public-auth/public-auth-core/public-auth-decorators/public-auth-public.decorator.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';

import { PUBLIC_AUTH_PASSWORD_RESET_RATE_TIER } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-constants/public-auth-password-reset.constants.js';
import { PublicAuthPasswordResetRequestDto } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-dto/public-auth-password-reset-request.dto.js';
import { PublicAuthPasswordResetResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-dto/public-auth-password-reset-response.dto.js';
import { PublicAuthPasswordResetValidationException } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-exceptions/public-auth-password-reset.exceptions.js';
import { PublicAuthPasswordResetService } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-services/public-auth-password-reset.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

interface HeaderWriterResponse {
  setHeader(name: string, value: string): void;
}

/**
 * Exposes `POST /api/v1/auth/reset-password` (and legacy alias `POST /auth/reset-password` for `next.config.mjs` rewrite).
 */
@ApiTags('Public Auth - Password Reset')
@Public()
@UseGuards(CoreRateLimitTierGuard)
@UseFilters(PublicAuthHttpExceptionFilter)
@Controller(['api/v1/auth', 'auth'])
export class PublicAuthPasswordResetCommandController {
  constructor(private readonly service: PublicAuthPasswordResetService) {}

  /**
   * Verifies 6-digit OTP, updates password hash, and revokes all active sessions.
   * @param idempotencyKey Primary `Idempotency-Key` header.
   * @param xIdempotencyKey Alternate `X-Idempotency-Key` header.
   * @param body Validated `PublicAuthPasswordResetRequestDto`.
   * @param response Optional Express-compatible response for setting `X-Cache: IDEMPOTENCY_HIT` and `X-Request-Id`.
   * @param requestIdHeader Optional caller `X-Request-Id` correlation UUID.
   */
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_PASSWORD_RESET_RATE_TIER)
  @ApiOperation({ summary: 'Verify 6-digit OTP, reset password, and revoke active sessions' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiHeader({ name: 'X-Request-Id', required: false, description: 'Optional UUIDv4 request correlation header' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Password reset succeeded or replayed', type: PublicAuthPasswordResetResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid, expired, or exhausted OTP' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key conflict' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Rate limit exceeded' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Password reset transaction failure' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async resetPassword(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthPasswordResetRequestDto,
    @Res({ passthrough: true }) response?: HeaderWriterResponse,
    @Headers('x-request-id') requestIdHeader?: string,
  ): Promise<ApiSuccess<PublicAuthPasswordResetResponseDto>> {
    const primary = idempotencyKey === undefined ? undefined : idempotencyKey.trim();
    const alternate = xIdempotencyKey === undefined ? undefined : xIdempotencyKey.trim();
    if (primary !== undefined && alternate !== undefined && primary !== alternate) {
      throw new PublicAuthPasswordResetValidationException('Conflicting Idempotency-Key headers', {
        idempotencyKey: ['Idempotency-Key and X-Idempotency-Key must match when both are provided'],
      });
    }

    const effectiveKey = primary !== undefined ? primary : alternate;
    let replayed = false;
    const result = await this.service.resetPassword(body, effectiveKey, {
      requestId: requestIdHeader?.trim(),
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
}
