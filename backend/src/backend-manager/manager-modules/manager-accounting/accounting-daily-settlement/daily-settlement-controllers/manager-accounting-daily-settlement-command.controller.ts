// RESPONSIBILITY: Command controller for manager daily cash settlements (Rule 48).
// FLOW: HTTP POST request -> ManagerAccountingDailySettlementCommandController -> ManagerAccountingDailySettlementService -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Param, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_DAILY_SETTLEMENT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';
import { SettleManagerShiftDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';
import { ManagerAccountingDailySettlementService } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-services/manager-accounting-daily-settlement.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerDailySettlementDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';

@ApiTags('Manager Accounting - Daily Settlements')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/accounts/daily-settlements')
export class ManagerAccountingDailySettlementCommandController {
  constructor(private readonly service: ManagerAccountingDailySettlementService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':shift/settle')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Submit daily cash handover settlement for a shift' })
  settleShift(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: { tenantContext?: { branchId?: string; actorId?: string }; user?: { branchId?: string; actorId?: string; sub?: string } },
    @Param('shift') shift: string,
    @Body() dto: SettleManagerShiftDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain>> {
    const resolvedBranchId = dto.branchId ?? req?.tenantContext?.branchId ?? req?.user?.branchId;
    const resolvedManagerId = dto.managerId ?? req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub;
    return this.service.settleShift(libraryId, shift, {
      ...dto,
      ...(resolvedBranchId ? { branchId: resolvedBranchId } : {}),
      ...(resolvedManagerId ? { managerId: resolvedManagerId } : {}),
    });
  }
}
