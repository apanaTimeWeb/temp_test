// RESPONSIBILITY: HTTP boundary of security-ip-firewall: serves POST / and DELETE /:id; verifies actor via guards and delegates to service (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityIpFirewallCommandController -> SuperadminSecurityIpFirewallService -> SuperadminResponseInterceptor

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import {
  Body,
  Controller,
  Delete,
  HttpStatus,
  Param,
  Post,
  Req,
  UseFilters,
  UseGuards,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityIpFirewallService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

import type { IpFirewallRuleRecord } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-types/superadmin-security-ip-firewall-record.types.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-ip-firewall')
@Controller(['superadmin/security/ip-firewall', 'api/v1/superadmin/security/ip-firewall'])
export class SuperadminSecurityIpFirewallCommandController {
  constructor(private readonly service: SuperadminSecurityIpFirewallService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'POST security-ip-firewall (root)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional UUID v4 idempotency key.' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'IP firewall rule created.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid IP/CIDR rule payload.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Rule or idempotency conflict.' })
  @Post()
  add(@Req() req: ReqShape, @Body() body: unknown): Promise<IpFirewallRuleRecord> {
    return this.service.addRule(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'DELETE security-ip-firewall (:id)' })
  @ApiParam({ name: 'id', description: 'IP firewall rule identifier.' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional UUID v4 idempotency key.' })
  @ApiResponse({ status: HttpStatus.OK, description: 'IP firewall rule removed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid rule ID.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'IP firewall rule not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Idempotency conflict.' })
  @Delete(':id')
  remove(@Req() req: ReqShape, @Param('id') id: string): Promise<{ deleted: true; id: string }> {
    return this.service.removeRule(this.extractActor(req), id);
  }
}
