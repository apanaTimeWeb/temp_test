// RESPONSIBILITY: Command controller for public account registration (Rule 44, Rule 48, Rule 103, Rule 116).
// FLOW: HTTP POST /auth/signup -> PublicAuthAccountRegistrationCommandController -> PublicAuthAccountRegistrationService

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, Res, SetMetadata, UseFilters, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { CoreRateLimitTierGuard } from '@/core/http/guards/core-rate-limit-tier.guard.js';

import { Public } from '@/backend-public-auth/public-auth-core/public-auth-decorators/public-auth-public.decorator.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';

import { PUBLIC_AUTH_REGISTRATION_RATE_TIER } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';
import { PublicAuthRegistrationRequestDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-registration-request.dto.js';
import { PublicAuthOnboardingLibraryRequestDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-onboarding-library-request.dto.js';
import { PublicAuthRegistrationResponseDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-registration-response.dto.js';
import { PublicAuthRegistrationValidationException } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-exceptions/public-auth-registration.exceptions.js';
import { PublicAuthAccountRegistrationService } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-services/public-auth-account-registration.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

interface HeaderWriterResponse {
  setHeader(name: string, value: string): void;
}

/**
 * Exposes `POST /api/v1/auth/signup` (and legacy alias `POST /auth/signup` for `next.config.mjs` rewrite).
 */
@ApiTags('Public Auth - Account Registration')
@Public()
@UseGuards(CoreRateLimitTierGuard)
@UseFilters(PublicAuthHttpExceptionFilter)
@Controller(['api/v1/auth', 'auth'])
export class PublicAuthAccountRegistrationCommandController {
  constructor(private readonly service: PublicAuthAccountRegistrationService) {}

  /**
   * Handles public library-owner signup with payload-bound UUIDv4 idempotency and replay header propagation.
   * @param idempotencyKey Primary `Idempotency-Key` header.
   * @param xIdempotencyKey Alternate `X-Idempotency-Key` header.
   * @param body Validated `PublicAuthRegistrationRequestDto`.
   * @param response Optional Express-compatible response for setting `X-Cache: IDEMPOTENCY_HIT` and `X-Request-Id`.
   * @param requestIdHeader Optional caller `X-Request-Id` correlation UUID.
   */
  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_REGISTRATION_RATE_TIER)
  @ApiOperation({ summary: 'Register a new library owner account' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key per signup intent' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiHeader({ name: 'X-Request-Id', required: false, description: 'Optional UUIDv4 request correlation header' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Registration created or replayed', type: PublicAuthRegistrationResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Email, phone, or idempotency key conflict' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Rate limit exceeded' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Role provisioning or transaction failure' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  async register(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthRegistrationRequestDto,
    @Res({ passthrough: true }) response?: HeaderWriterResponse,
    @Headers('x-request-id') requestIdHeader?: string,
  ): Promise<ApiSuccess<PublicAuthRegistrationResponseDto>> {
    const primary = idempotencyKey === undefined ? undefined : idempotencyKey.trim();
    const alternate = xIdempotencyKey === undefined ? undefined : xIdempotencyKey.trim();
    if (primary !== undefined && alternate !== undefined && primary !== alternate) {
      throw new PublicAuthRegistrationValidationException('Conflicting Idempotency-Key headers', {
        idempotencyKey: ['Idempotency-Key and X-Idempotency-Key must match when both are provided'],
      });
    }

    const effectiveKey = primary !== undefined ? primary : alternate;
    let replayed = false;
    const result = await this.service.register(body, effectiveKey, {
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

  /** Links a newly self-registered admin (`library_id IS NULL`) to a freshly created DRAFT library (SEC-10). */
  @Post('onboarding/library')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_REGISTRATION_RATE_TIER)
  @ApiOperation({ summary: 'Provision and link a DRAFT library for an unlinked self-signup owner' })
  @ApiHeader({ name: 'X-Request-Id', required: false, description: 'Optional UUIDv4 request correlation header' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'DRAFT library created and linked to caller role assignment' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error or account already linked' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid or expired access token' })
  async provisionOnboardingLibrary(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: PublicAuthOnboardingLibraryRequestDto,
    @Headers('x-request-id') requestIdHeader?: string,
  ) {
    return this.service.provisionOnboardingLibrary(authorization, body, requestIdHeader?.trim());
  }
}
