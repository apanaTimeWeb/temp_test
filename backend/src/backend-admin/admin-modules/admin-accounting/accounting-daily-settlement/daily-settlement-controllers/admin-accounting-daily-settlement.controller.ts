// RESPONSIBILITY: Query & command controllers for daily settlements (Rule 48).
import { Body, Controller, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER } from '../daily-settlement-constants/admin-accounting-daily-settlement.constants.ts';
import type { AdminAccountingDailySettlementDomain } from '../daily-settlement-domain/admin-accounting-daily-settlement.domain.ts';
import {
  AdminAccountingDailySettlementCreateDto,
  AdminAccountingDailySettlementVerifyDto,
} from '../daily-settlement-dto/admin-accounting-daily-settlement.dto.ts';
import { AdminAccountingDailySettlementService } from '../daily-settlement-services/admin-accounting-daily-settlement.service.ts';

@ApiTags('Admin Accounting - Daily Settlement')
@Controller('api/v1/admin/accounting/daily-settlement')
export class AdminAccountingDailySettlementQueryController {
  constructor(private readonly service: AdminAccountingDailySettlementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List daily cash/UPI settlements' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listSettlements(
    @Headers('x-gym-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain[]>> {
    return this.service.listSettlements(gymId, branchId);
  }
}

@ApiTags('Admin Accounting - Daily Settlement')
@Controller('api/v1/admin/accounting/daily-settlement')
export class AdminAccountingDailySettlementCommandController {
  constructor(private readonly service: AdminAccountingDailySettlementService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Submit a daily branch cash settlement' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  createSettlement(
    @Headers('x-gym-id') gymId: string | undefined,
    @Body() body: AdminAccountingDailySettlementCreateDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.createSettlement(gymId, body);
  }

  @Patch(':id/verify')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Approve or flag discrepancy on a settlement' })
  @ApiHeader({ name: 'x-gym-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  verifySettlement(
    @Headers('x-gym-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminAccountingDailySettlementVerifyDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.verifySettlement(gymId, id, body);
  }
}
