// RESPONSIBILITY: Command controller for public password recovery requests (Rule 44, Rule 48, Rule 103, Rule 116).
// FLOW: HTTP POST /auth/forgot-password -> PublicAuthPasswordRecoveryCommandController -> PublicAuthPasswordRecoveryService

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res, SetMetadata, UseFilters, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CoreRateLimitTierGuard } from '@/core/http/guards/core-rate-limit-tier.guard.js';

import { Public } from '@/backend-public-auth/public-auth-core/public-auth-decorators/public-auth-public.decorator.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';

import { PUBLIC_AUTH_PASSWORD_RECOVERY_RATE_TIER } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-constants/public-auth-password-recovery.constants.js';
import { PublicAuthPasswordRecoveryRequestDto } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-dto/public-auth-password-recovery-request.dto.js';
import { PublicAuthPasswordRecoveryResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-dto/public-auth-password-recovery-response.dto.js';
import { PublicAuthPasswordRecoveryValidationException } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-exceptions/public-auth-password-recovery.exceptions.js';
import { PublicAuthPasswordRecoveryService } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-services/public-auth-password-recovery.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

interface HeaderWriterResponse {
  setHeader(name: string, value: string): void;
}

/**
 * Exposes `POST /api/v1/auth/forgot-password` (and legacy alias `POST /auth/forgot-password` for `next.config.mjs` rewrite).
 */
@ApiTags('Public Auth - Password Recovery')
@Public()
@UseGuards(CoreRateLimitTierGuard)
@UseFilters(PublicAuthHttpExceptionFilter)
@Controller(['api/v1/auth', 'auth'])
export class PublicAuthPasswordRecoveryCommandController {
  constructor(private readonly service: PublicAuthPasswordRecoveryService) {}

  /**
   * Handles enumeration-safe password recovery OTP requests with optional UUIDv4 idempotency.
   * @param idempotencyKey Primary `Idempotency-Key` header.
   * @param xIdempotencyKey Alternate `X-Idempotency-Key` header.
   * @param body Validated `PublicAuthPasswordRecoveryRequestDto`.
   * @param response Optional Express-compatible response for setting `X-Cache: IDEMPOTENCY_HIT` and `X-Request-Id`.
   * @param requestIdHeader Optional caller `X-Request-Id` correlation UUID.
   */
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_PASSWORD_RECOVERY_RATE_TIER)
  @ApiOperation({ summary: 'Request enumeration-safe password recovery OTP' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiHeader({ name: 'X-Request-Id', required: false, description: 'Optional UUIDv4 request correlation header' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Recovery request accepted or replayed', type: PublicAuthPasswordRecoveryResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key reused with a different identity' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Rate limit exceeded' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Recovery transaction failure' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async requestRecovery(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthPasswordRecoveryRequestDto,
    @Res({ passthrough: true }) response?: HeaderWriterResponse,
    @Headers('x-request-id') requestIdHeader?: string,
  ): Promise<ApiSuccess<PublicAuthPasswordRecoveryResponseDto>> {
    const primary = idempotencyKey === undefined ? undefined : idempotencyKey.trim();
    const alternate = xIdempotencyKey === undefined ? undefined : xIdempotencyKey.trim();
    if (primary !== undefined && alternate !== undefined && primary !== alternate) {
      throw new PublicAuthPasswordRecoveryValidationException('Conflicting Idempotency-Key headers', {
        idempotencyKey: ['Idempotency-Key and X-Idempotency-Key must match when both are provided'],
      });
    }

    const effectiveKey = primary !== undefined ? primary : alternate;
    let replayed = false;
    const result = await this.service.requestRecovery(body, effectiveKey, {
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
