// RESPONSIBILITY: HTTP boundary of security-ip-firewall: serves POST /superadmin/security/ip-firewall; verifies the actor via guards and delegates to SuperadminSecurityIpFirewallService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityIpFirewallCommandController -> SuperadminSecurityIpFirewallService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Param, Post, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - security-ip-firewall')
@Controller(['superadmin/security/ip-firewall', 'api/v1/superadmin/security/ip-firewall'])
export class SuperadminSecurityIpFirewallCommandController {
  constructor(private readonly service: SuperadminSecurityIpFirewallService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST security-ip-firewall (root)' })
  @ApiResponse({ status: 201, description: 'IP firewall rule created.' })
  @ApiResponse({ status: 400, description: 'Invalid IP/CIDR rule payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Post()
  add(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }, @Body() body: unknown) {
    return this.service.addRule(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'DELETE security-ip-firewall (:id)' })
  @ApiResponse({ status: 200, description: 'IP firewall rule removed.' })
  @ApiResponse({ status: 404, description: 'IP firewall rule not found.' })
  @Delete(':id')
  remove(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Param('id') id: string,
  ) {
    return this.service.removeRule(this.extractActor(req), id);
  }
}
