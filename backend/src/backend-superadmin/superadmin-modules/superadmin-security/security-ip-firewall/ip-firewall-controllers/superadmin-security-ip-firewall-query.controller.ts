// RESPONSIBILITY: HTTP boundary of security-ip-firewall: serves GET /superadmin/security/ip-firewall; verifies actor via guards and delegates to service (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityIpFirewallQueryController -> SuperadminSecurityIpFirewallService -> SuperadminResponseInterceptor | RAG mapper

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, HttpStatus, Query, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-constants/superadmin-security-ip-firewall-constants.js';
import { SuperadminSecurityIpFirewallValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-exceptions/superadmin-security-ip-firewall-exceptions.js';
import { mapIpFirewallRulesToRagMarkdown } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-mappers/superadmin-security-ip-firewall-rag.mapper.js';
import {
  SuperadminSecurityIpFirewallService,
  type IpFirewallListResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-services/superadmin-security-ip-firewall.service.js';

type ReqShape = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-ip-firewall')
@Controller(['superadmin/security/ip-firewall', 'api/v1/superadmin/security/ip-firewall'])
export class SuperadminSecurityIpFirewallQueryController {
  constructor(private readonly service: SuperadminSecurityIpFirewallService) {}

  private extractActor(req: ReqShape) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET security-ip-firewall (root)' })
  @ApiQuery({ name: 'page', required: false, description: '1-based page number (max 10000).' })
  @ApiQuery({ name: 'limit', required: false, description: 'Items per page (max 100).' })
  @ApiQuery({ name: 'action', required: false, enum: ['ALL', 'ALLOW', 'BLOCK'] })
  @ApiQuery({ name: 'search', required: false, description: 'Optional CIDR or reason filter (max 128 chars).' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: HttpStatus.OK, description: 'IP firewall rules listed.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters or format.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Unauthorized.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.INTERNAL_SERVER_ERROR, description: 'Internal persistence error.' })
  @Get()
  async list(
    @Req() req: ReqShape,
    @Query() query: Record<string, unknown>,
  ): Promise<IpFirewallListResult | string> {
    const rawFormat = query?.format;
    if (rawFormat !== undefined && rawFormat !== 'json' && rawFormat !== 'rag') {
      throw new SuperadminSecurityIpFirewallValidationException(
        SUPERADMIN_SECURITY_IP_FIREWALL_CONSTANTS.ERROR_CODES.INVALID_FORMAT,
        'Query parameter format must be either "json" or "rag".',
        'errors.invalidFormat',
      );
    }
    const res = await this.service.listRules(this.extractActor(req), query);
    if (rawFormat === 'rag') {
      return mapIpFirewallRulesToRagMarkdown(res.items, res.counts);
    }
    return res;
  }
}
