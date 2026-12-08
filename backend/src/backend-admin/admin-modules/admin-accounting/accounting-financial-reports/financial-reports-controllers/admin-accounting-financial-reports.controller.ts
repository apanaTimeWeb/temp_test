// RESPONSIBILITY: Query controller for accounting financial P&L reports (Rule 48).
import { Controller, Get, Headers, HttpCode, HttpStatus, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_ACCOUNTING_FINANCIAL_REPORTS_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-constants/admin-accounting-financial-reports.constants.js';
import type { AdminAccountingFinancialReportDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-domain/admin-accounting-financial-reports.domain.js';
import { AdminAccountingFinancialReportsService } from '@/backend-admin/admin-modules/admin-accounting/accounting-financial-reports/financial-reports-services/admin-accounting-financial-reports.service.js';

@ApiTags('Admin Accounting - Financial Reports')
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
  getFinancialReport(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ): Promise<ApiSuccess<AdminAccountingFinancialReportDomain>> {
    return this.service.getFinancialReport(gymId, branchId, startDate, endDate);
  }
}
