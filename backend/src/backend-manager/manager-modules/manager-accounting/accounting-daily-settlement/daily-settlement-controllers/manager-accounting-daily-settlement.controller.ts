// RESPONSIBILITY: Query & Command controllers for manager daily cash settlements (Rule 48).
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_DAILY_SETTLEMENT_RATE_TIERS } from '../daily-settlement-constants/manager-accounting-daily-settlement.constants.ts';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
} from '../daily-settlement-domain/manager-accounting-daily-settlement.domain.ts';
import {
  ManagerDailySettlementQueryDto,
  SettleManagerShiftDto,
} from '../daily-settlement-dto/manager-accounting-daily-settlement.dto.ts';
import { ManagerAccountingDailySettlementService } from '../daily-settlement-services/manager-accounting-daily-settlement.service.ts';

@ApiTags('Manager Accounting - Daily Settlements')
@Controller('api/v1/manager/accounts/daily-settlements')
export class ManagerAccountingDailySettlementQueryController {
  constructor(private readonly service: ManagerAccountingDailySettlementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List shift-wise daily cash settlement records' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listSettlements(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain[]>> {
    return this.service.listSettlements(gymId, query);
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get daily cash, UPI, expense, and expected closing KPIs' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  getKpis(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementKpisDomain>> {
    return this.service.getKpis(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export daily settlements as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Accounting - Daily Settlements')
@Controller('api/v1/manager/accounts/daily-settlements')
export class ManagerAccountingDailySettlementCommandController {
  constructor(private readonly service: ManagerAccountingDailySettlementService) {}

  @Post(':shift/settle')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Submit daily cash handover settlement for a shift' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  settleShift(
    @ManagerTenantId() gymId: string | undefined,
    @Param('shift') shift: string,
    @Body() dto: SettleManagerShiftDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain>> {
    return this.service.settleShift(gymId, shift, dto);
  }
}
