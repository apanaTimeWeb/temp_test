// RESPONSIBILITY: Query controller for manager daily cash settlements (Rule 48).
// FLOW: HTTP GET request -> ManagerAccountingDailySettlementQueryController -> ManagerAccountingDailySettlementService -> ApiSuccess | RAG markdown

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerAccountingDailySettlementListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-mappers/manager-accounting-daily-settlement-rag.mapper.js';
import { MANAGER_DAILY_SETTLEMENT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';
import { ManagerDailySettlementQueryDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';
import { ManagerAccountingDailySettlementService } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-services/manager-accounting-daily-settlement.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';

@ApiTags('Manager Accounting - Daily Settlements')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/accounts/daily-settlements')
export class ManagerAccountingDailySettlementQueryController {
  constructor(private readonly service: ManagerAccountingDailySettlementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List shift-wise daily cash settlement records' })
  async listSettlements(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain[]> | unknown> {
    const res = await this.service.listSettlements(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerAccountingDailySettlementListToRag(res) as ApiSuccess<unknown>;
    }
    return res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get daily cash, UPI, expense, and expected closing KPIs' })
  getKpis(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementKpisDomain>> {
    return this.service.getKpis(libraryId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export daily settlements as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
