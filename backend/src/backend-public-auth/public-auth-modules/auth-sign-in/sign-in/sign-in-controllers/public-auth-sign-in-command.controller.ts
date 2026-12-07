// RESPONSIBILITY: Command controller for public auth sign-in mutations (CQRS Lite Rule 48, Swagger Rule 116).
// FLOW: HTTP POST /auth/login -> PublicAuthSignInCommandController -> PublicAuthSignInService
import { Body, Controller, Headers, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { PublicAuthSignInRequestDto } from '../sign-in-dto/public-auth-sign-in-request.dto.ts';
import { PublicAuthSignInResponseDto } from '../sign-in-dto/public-auth-sign-in-response.dto.ts';
import { PublicAuthSignInService } from '../sign-in-services/public-auth-sign-in.service.ts';

/**
 * Handles public sign-in authentication commands.
 */
@ApiTags('Public Auth - Sign In')
@Controller('auth')
export class PublicAuthSignInCommandController {
  constructor(private readonly service: PublicAuthSignInService) {}

  /**
   * Authenticates a user with email, password, and requested workspace role context.
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate user and issue session' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'UUIDv4 idempotency key per user intent' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Sign-in succeeded', type: PublicAuthSignInResponseDto })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Invalid credentials' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Account inactive or role not assigned' })
  @ApiResponse({ status: HttpStatus.TOO_MANY_REQUESTS, description: 'Account temporarily locked' })
  login(
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: PublicAuthSignInRequestDto,
  ): Promise<ApiSuccess<PublicAuthSignInResponseDto>> {
    return this.service.login(body, idempotencyKey);
  }
}
