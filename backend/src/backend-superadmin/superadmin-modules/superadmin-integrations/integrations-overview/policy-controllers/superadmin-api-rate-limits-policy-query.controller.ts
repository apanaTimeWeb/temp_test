// RESPONSIBILITY: HTTP query boundary of api-rate-limits-policy: serves GET /superadmin/api-rate-limits/policy with DTO validation and ?format=rag support.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminApiRateLimitsPolicyQueryController

import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_API_RATE_LIMITS_POLICY_ROUTE_PREFIXES } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-constants/superadmin-api-rate-limits-policy-constants.js';
import { SuperadminApiRateLimitsPolicyFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-dto/superadmin-api-rate-limits-policy-filter.dto.js';
import { SuperadminApiRateLimitsPolicyProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-dto/superadmin-api-rate-limits-policy-projection-response.dto.js';
import { SuperadminApiRateLimitsPolicyRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-mappers/superadmin-api-rate-limits-policy-rag.mapper.js';
import { SuperadminApiRateLimitsPolicyService } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-services/superadmin-api-rate-limits-policy.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseInterceptors(SuperadminResponseInterceptor)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiTags('Superadmin - api-rate-limits-policy')
@Controller([...SUPERADMIN_API_RATE_LIMITS_POLICY_ROUTE_PREFIXES])
export class SuperadminApiRateLimitsPolicyQueryController {
  constructor(private readonly service: SuperadminApiRateLimitsPolicyService) {}

  @ApiOperation({ summary: 'GET api-rate-limits-policy (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'List of API rate-limit policies (or RAG projection when ?format=rag).',
    type: SuperadminApiRateLimitsPolicyProjectionResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() filter: SuperadminApiRateLimitsPolicyFilterDto,
  ): Promise<
    | SuperadminApiRateLimitsPolicyProjectionResponseDto
    | { format: 'rag'; module: string; total: number; document: string }
  > {
    const res = await this.service.list(resolveVerifiedSuperadminActor(req), filter);
    if (filter?.format === 'rag') {
      return SuperadminApiRateLimitsPolicyRagMapper.toRagDocument(
        res.items as unknown as readonly Record<string, unknown>[],
      );
    }
    return res;
  }
}
