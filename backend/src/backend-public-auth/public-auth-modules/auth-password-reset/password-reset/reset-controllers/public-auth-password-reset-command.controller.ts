// RESPONSIBILITY: Command controller for public password reset (Rule 48, Rule 116).
// FLOW: HTTP POST /auth/reset-password -> PublicAuthPasswordResetCommandController -> Service

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, SetMetadata, UseFilters } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Public } from '@/backend-public-auth/public-auth-core/public-auth-decorators/public-auth-public.decorator.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';

import { PUBLIC_AUTH_PASSWORD_RESET_RATE_TIER } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-constants/public-auth-password-reset.constants.js';
import { PublicAuthPasswordResetRequestDto } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-dto/public-auth-password-reset-request.dto.js';
import { PublicAuthPasswordResetResponseDto } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-dto/public-auth-password-reset-response.dto.js';
import { PublicAuthPasswordResetService } from '@/backend-public-auth/public-auth-modules/auth-password-reset/password-reset/reset-services/public-auth-password-reset.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Public Auth - Password Reset')
@Public()
@UseFilters(PublicAuthHttpExceptionFilter)
@Controller('auth')
export class PublicAuthPasswordResetCommandController {
  constructor(private readonly service: PublicAuthPasswordResetService) {}

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_PASSWORD_RESET_RATE_TIER)
  @ApiOperation({ summary: 'Verify 6-digit OTP, reset password, and revoke active sessions' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Password reset succeeded', type: PublicAuthPasswordResetResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid, expired, or exhausted OTP' })
  resetPassword(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthPasswordResetRequestDto,
  ): Promise<ApiSuccess<PublicAuthPasswordResetResponseDto>> {
    return this.service.resetPassword(body, idempotencyKey?.trim() || xIdempotencyKey?.trim());
  }
}
