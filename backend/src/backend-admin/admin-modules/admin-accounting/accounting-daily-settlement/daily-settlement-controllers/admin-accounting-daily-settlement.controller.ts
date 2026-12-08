// RESPONSIBILITY: Query & command controllers for daily settlements (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';
import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';
import {
  AdminAccountingDailySettlementCreateDto,
  AdminAccountingDailySettlementVerifyDto,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement.dto.js';
import { AdminAccountingDailySettlementService } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-services/admin-accounting-daily-settlement.service.js';

@ApiTags('Admin Accounting - Daily Settlement')
@Controller(['api/v1/admin/accounting/daily-settlement', 'api/v1/admin/accounts/daily-settlements'])
export class AdminAccountingDailySettlementQueryController {
  constructor(private readonly service: AdminAccountingDailySettlementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List daily cash/UPI settlements' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listSettlements(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain[]>> {
    return this.service.listSettlements(gymId, branchId);
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Get daily settlement KPI summary' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  getKpis(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<Record<string, unknown>>> {
    return this.service.getKpis(gymId, branchId) as Promise<ApiSuccess<Record<string, unknown>>>;
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Get single daily cash settlement detail' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getSettlementById(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.getSettlementById(gymId, id);
  }
}

@ApiTags('Admin Accounting - Daily Settlement')
@Controller(['api/v1/admin/accounting/daily-settlement', 'api/v1/admin/accounts/daily-settlements'])
export class AdminAccountingDailySettlementCommandController {
  constructor(private readonly service: AdminAccountingDailySettlementService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Submit a daily branch cash settlement' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createSettlement(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminAccountingDailySettlementCreateDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.createSettlement(gymId, body);
  }

  @Patch(':id/verify')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Approve or flag discrepancy on a settlement' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  verifySettlement(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminAccountingDailySettlementVerifyDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.verifySettlement(gymId, id, body);
  }

  @Patch(':id/approve')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Approve a pending daily cash settlement' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  approveSettlement(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminAccountingDailySettlementVerifyDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.verifySettlement(gymId, id, { ...body, status: 'APPROVED' });
  }

  @Patch(':id/flag-discrepancy')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Flag cash discrepancy on a daily cash settlement' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  flagDiscrepancy(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminAccountingDailySettlementVerifyDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.verifySettlement(gymId, id, { ...body, status: 'DISCREPANCY_FLAGGED' });
  }
}
