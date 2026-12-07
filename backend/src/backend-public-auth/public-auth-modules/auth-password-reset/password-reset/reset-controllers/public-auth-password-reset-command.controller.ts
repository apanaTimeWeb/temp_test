// RESPONSIBILITY: Command controller for public password reset (Rule 48, Rule 116).
// FLOW: HTTP POST /auth/reset-password -> PublicAuthPasswordResetCommandController -> Service
import { Body, Controller, Headers, HttpCode, HttpStatus, Post, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { PUBLIC_AUTH_PASSWORD_RESET_RATE_TIER } from '../reset-constants/public-auth-password-reset.constants.ts';
import { PublicAuthPasswordResetRequestDto } from '../reset-dto/public-auth-password-reset-request.dto.ts';
import { PublicAuthPasswordResetResponseDto } from '../reset-dto/public-auth-password-reset-response.dto.ts';
import { PublicAuthPasswordResetService } from '../reset-services/public-auth-password-reset.service.ts';

@ApiTags('Public Auth - Password Reset')
@Controller('auth')
export class PublicAuthPasswordResetCommandController {
  constructor(private readonly service: PublicAuthPasswordResetService) {}

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', PUBLIC_AUTH_PASSWORD_RESET_RATE_TIER)
  @ApiOperation({ summary: 'Verify 6-digit OTP, reset password, and revoke active sessions' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Password reset succeeded', type: PublicAuthPasswordResetResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid, expired, or exhausted OTP' })
  resetPassword(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: PublicAuthPasswordResetRequestDto,
  ): Promise<ApiSuccess<PublicAuthPasswordResetResponseDto>> {
    return this.service.resetPassword(body, idempotencyKey);
  }
}
