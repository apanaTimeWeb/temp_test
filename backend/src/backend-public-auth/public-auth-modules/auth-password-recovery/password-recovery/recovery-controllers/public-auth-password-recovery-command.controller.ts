// RESPONSIBILITY: Command controller for public password recovery requests (Rule 48, Rule 116).
// FLOW: HTTP POST /auth/forgot-password -> PublicAuthPasswordRecoveryCommandController -> Service

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, SetMetadata, UseFilters } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Public } from '@/backend-public-auth/public-auth-core/public-auth-decorators/public-auth-public.decorator.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';

import { PUBLIC_AUTH_PASSWORD_RECOVERY_RATE_TIER } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-constants/public-auth-password-recovery.constants.js';
import { PublicAuthPasswordRecoveryRequestDto } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-dto/public-auth-password-recovery-request.dto.js';
import { PublicAuthPasswordRecoveryResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-dto/public-auth-password-recovery-response.dto.js';
import { PublicAuthPasswordRecoveryService } from '@/backend-public-auth/public-auth-modules/auth-password-recovery/password-recovery/recovery-services/public-auth-password-recovery.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Public Auth - Password Recovery')
@Public()
@UseFilters(PublicAuthHttpExceptionFilter)
@Controller('auth')
export class PublicAuthPasswordRecoveryCommandController {
  constructor(private readonly service: PublicAuthPasswordRecoveryService) {}

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_PASSWORD_RECOVERY_RATE_TIER)
  @ApiOperation({ summary: 'Request enumeration-safe password recovery OTP' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Recovery request accepted', type: PublicAuthPasswordRecoveryResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  requestRecovery(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthPasswordRecoveryRequestDto,
  ): Promise<ApiSuccess<PublicAuthPasswordRecoveryResponseDto>> {
    return this.service.requestRecovery(body, idempotencyKey?.trim() || xIdempotencyKey?.trim());
  }
}
