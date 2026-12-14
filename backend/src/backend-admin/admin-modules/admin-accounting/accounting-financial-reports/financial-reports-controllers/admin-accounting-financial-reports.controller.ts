// RESPONSIBILITY: Query controller for accounting financial P&L reports (Rule 48).
// FLOW: HTTP request -> AdminAccountingFinancialReportsQueryController -> AdminAccountingFinancialReportsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminAccountingFinancialReportsListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-mappers/admin-accounting-financial-reports-rag.mapper.js';
import { ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-constants/admin-accounting-financial-reports.constants.js';
import { AdminAccountingFinancialReportQueryDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-dto/admin-accounting-financial-reports.dto.js';
import { AdminAccountingFinancialReportsService } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-services/admin-accounting-financial-reports.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingFinancialReportDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-domain/admin-accounting-financial-reports.domain.js';

@ApiTags('Admin Accounting - Financial Reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/accounting/reports/financial')
export class AdminAccountingFinancialReportsQueryController {
  constructor(private readonly service: AdminAccountingFinancialReportsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER)
  @ApiOperation({ summary: 'Get aggregated P&L financial report (income, expenses, refunds, category breakdown)' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'startDate', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'endDate', required: false, description: 'YYYY-MM-DD' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getFinancialReport(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingFinancialReportQueryDto,
  ): Promise<ApiSuccess<AdminAccountingFinancialReportDomain> | unknown> {
    const res = await this.service.getFinancialReport(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query?.branchId),
      query?.startDate,
      query?.endDate,
    );
    return query?.format === 'rag' ? mapAdminAccountingFinancialReportsListToRag([res.data]) : res;
  }
}
