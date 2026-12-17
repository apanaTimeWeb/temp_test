// RESPONSIBILITY: Command controller for public auth sign-in mutations (CQRS Lite Rule 48, Swagger Rule 116).
// FLOW: HTTP POST /auth/login -> PublicAuthSignInCommandController -> PublicAuthSignInService

import { Body, Controller, Headers, HttpCode, HttpStatus, Post, SetMetadata, UseFilters } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { Public } from '@/backend-public-auth/public-auth-core/public-auth-decorators/public-auth-public.decorator.js';
import { PublicAuthHttpExceptionFilter } from '@/backend-public-auth/public-auth-core/public-auth-filters/public-auth-http-exception.filter.js';

import { PUBLIC_AUTH_SIGN_IN_RATE_TIER } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-constants/public-auth-sign-in.constants.js';
import {
  PublicAuthLogoutRequestDto,
  PublicAuthRefreshRequestDto,
} from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-refresh-request.dto.js';
import { PublicAuthSignInRequestDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-request.dto.js';
import { PublicAuthSignInResponseDto } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-dto/public-auth-sign-in-response.dto.js';
import { PublicAuthSignInService } from '@/backend-public-auth/public-auth-modules/auth-sign-in/sign-in/sign-in-services/public-auth-sign-in.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';

/**
 * Handles public sign-in, token refresh, and session logout authentication commands.
 */
@ApiTags('Public Auth - Sign In')
@Public()
@UseFilters(PublicAuthHttpExceptionFilter)
@Controller('auth')
export class PublicAuthSignInCommandController {
  constructor(private readonly service: PublicAuthSignInService) {}

  /**
   * Authenticates a user with email, password, and requested workspace role context.
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_SIGN_IN_RATE_TIER)
  @ApiOperation({ summary: 'Authenticate user and issue access + refresh session' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key per user intent' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Sign-in succeeded', type: PublicAuthSignInResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid credentials' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Account inactive or role not assigned' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency key conflict' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Account temporarily locked' })
  login(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthSignInRequestDto,
  ): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    return this.service.login(body, idempotencyKey?.trim() || xIdempotencyKey?.trim());
  }

  /**
   * Rotates a valid refresh token and issues a fresh short-lived access token.
   */
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Rotate refresh token and issue a fresh access token' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key per refresh intent' })
  @ApiHeader({ name: 'X-Idempotency-Key', required: false, description: 'Alternative UUIDv4 idempotency key header' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session refreshed', type: PublicAuthSignInResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid, expired, revoked, or reused refresh token' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Account inactive or role/tenant revoked' })
  refresh(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Headers('x-idempotency-key') xIdempotencyKey: string | undefined,
    @Body() body: PublicAuthRefreshRequestDto,
  ): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    return this.service.refresh(body, idempotencyKey?.trim() || xIdempotencyKey?.trim());
  }

  /**
   * Revokes the persistent session referenced by the supplied refresh token.
   */
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke persistent session for the supplied refresh token' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session revoked' })
  logout(@Body() body: PublicAuthLogoutRequestDto): Promise<ApiSuccess<{ signedOut: true }>> {
    return this.service.logout(body);
  }
}
