// RESPONSIBILITY: HTTP endpoints allowing SuperAdmin actors to enroll, verify, inspect, and disable their own personal TOTP 2FA.
// FLOW: HTTP request -> SuperadminSecurityMfaSelfController -> SuperadminSecurityMfaSelfRepository

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Get, HttpCode, HttpStatus, Post, Req, UseFilters, UseGuards, UseInterceptors } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityMfaSelfRepository } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-repositories/superadmin-security-mfa-self.repository.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

function readCode(body: unknown): string {
  if (!body || typeof body !== 'object') return '';
  const rec = body as { code?: unknown; totpCode?: unknown };
  const raw = rec.totpCode ?? rec.code;
  return typeof raw === 'string' ? raw.trim() : '';
}

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-mfa-self')
@Controller(['superadmin/security/mfa/self', 'api/v1/superadmin/security/mfa/self'])
export class SuperadminSecurityMfaSelfController {
  constructor(private readonly selfRepo: SuperadminSecurityMfaSelfRepository) {}

  @ApiOperation({ summary: 'GET personal TOTP 2FA status for the signed-in SuperAdmin' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Personal MFA status returned.' })
  @Get('status')
  getStatus(@Req() req: ReqShape) {
    const actor = resolveVerifiedSuperadminActor(req);
    return this.selfRepo.getStatus(actor.actorId);
  }

  @ApiOperation({ summary: 'POST begin personal TOTP 2FA enrollment (returns secretKey + otpauth QR payload)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Pending TOTP enrollment initialized.' })
  @HttpCode(HttpStatus.OK)
  @Post('setup')
  beginSetup(@Req() req: ReqShape) {
    const actor = resolveVerifiedSuperadminActor(req);
    const email = typeof req.user?.email === 'string' ? req.user.email : undefined;
    return this.selfRepo.beginSetup(actor.actorId, email);
  }

  @ApiOperation({ summary: 'POST verify 6-digit TOTP code and enable personal 2FA (returns 8 one-time backup codes)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Personal TOTP 2FA enabled.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid code or setup not started.' })
  @HttpCode(HttpStatus.OK)
  @Post('verify')
  verify(@Req() req: ReqShape, @Body() body: unknown) {
    const actor = resolveVerifiedSuperadminActor(req);
    return this.selfRepo.verifyAndEnable(actor.actorId, readCode(body));
  }

  @ApiOperation({ summary: 'POST disable personal TOTP 2FA (requires current 6-digit code when active)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Personal TOTP 2FA disabled.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid 6-digit authenticator code.' })
  @HttpCode(HttpStatus.OK)
  @Post('disable')
  disable(@Req() req: ReqShape, @Body() body: unknown) {
    const actor = resolveVerifiedSuperadminActor(req);
    const code = readCode(body);
    return this.selfRepo.disable(actor.actorId, code || undefined);
  }
}
