// RESPONSIBILITY: HTTP boundary of billing-outstanding-revenue-reports with DTO validation, OpenAPI metadata, and ?format=rag projection.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminBillingOutstandingRevenueReportsQueryController -> SuperadminBillingOutstandingRevenueReportsQueryService

import { Controller, Get, HttpStatus, Query, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import { SuperadminBillingOutstandingRevenueReportsFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-filter.dto.js';
import { SuperadminBillingOutstandingRevenueReportsProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-projection-response.dto.js';
import { SuperadminBillingOutstandingRevenueReportsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-mappers/superadmin-billing-outstanding-revenue-reports-rag.mapper.js';
import { SuperadminBillingOutstandingRevenueReportsQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-services/superadmin-billing-outstanding-revenue-reports-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - billing-outstanding-revenue-reports')
@Controller([
  SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_BILLING_OUTSTANDING_REPORTS_ROUTE_PREFIX}`,
])
export class SuperadminBillingOutstandingRevenueReportsQueryController {
  constructor(
    private readonly queryService: SuperadminBillingOutstandingRevenueReportsQueryService,
  ) {}

  @ApiOperation({ summary: 'GET billing-outstanding-revenue-reports (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Outstanding revenue projection (or RAG document when ?format=rag).',
    type: SuperadminBillingOutstandingRevenueReportsProjectionResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  async getProjection(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() filter: SuperadminBillingOutstandingRevenueReportsFilterDto,
  ): Promise<
    | SuperadminBillingOutstandingRevenueReportsProjectionResponseDto
    | { format: 'rag'; module: string; total: number; document: string }
  > {
    const result = await this.queryService.execute(resolveVerifiedSuperadminActor(req), filter);
    if (filter?.format === 'rag') {
      return SuperadminBillingOutstandingRevenueReportsRagMapper.toRagDocument([
        result.projection as unknown as Record<string, unknown>,
      ]);
    }
    return result;
  }
}
