// RESPONSIBILITY: Command controller for public account registration (Rule 48, Rule 116).
// FLOW: HTTP POST /auth/signup -> PublicAuthAccountRegistrationCommandController -> Service

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, SetMetadata, UseFilters } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Public } from '@/backend-public-auth/public-auth-core/public-auth-decorators/public-auth-public.decorator.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';

import { PUBLIC_AUTH_REGISTRATION_RATE_TIER } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-constants/public-auth-registration.constants.js';
import { PublicAuthRegistrationRequestDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-registration-request.dto.js';
import { PublicAuthRegistrationResponseDto } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-dto/public-auth-registration-response.dto.js';
import { PublicAuthAccountRegistrationService } from '@/backend-public-auth/public-auth-modules/auth-account-registration/account-registration/registration-services/public-auth-account-registration.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

@ApiTags('Public Auth - Account Registration')
@Public()
@UseFilters(PublicAuthHttpExceptionFilter)
@Controller('auth')
export class PublicAuthAccountRegistrationCommandController {
  constructor(private readonly service: PublicAuthAccountRegistrationService) {}

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_REGISTRATION_RATE_TIER)
  @ApiOperation({ summary: 'Register a new library owner account' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key per signup intent' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Registration created', type: PublicAuthRegistrationResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Email or phone already registered' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  register(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthRegistrationRequestDto,
  ): Promise<ApiSuccess<PublicAuthRegistrationResponseDto>> {
    return this.service.register(body, idempotencyKey?.trim() || xIdempotencyKey?.trim());
  }
}
