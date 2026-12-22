// RESPONSIBILITY: Command controller for manager daily cash settlements (Rules 0G, 9, 12, 48, 83, 103, 116).
// FLOW: HTTP POST -> ManagerAccountingDailySettlementCommandController -> Service -> ApiSuccess

import { Body, Controller, HttpCode, HttpStatus, Param, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_DAILY_SETTLEMENT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';
import { SettleManagerShiftDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';
import { ManagerAccountingDailySettlementService } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-services/manager-accounting-daily-settlement.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerDailySettlementDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type { ManagerDailySettlementActorContext } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-types/manager-accounting-daily-settlement.types.js';

interface ManagerCommandRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractVerifiedActor(req?: ManagerCommandRequest): ManagerDailySettlementActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Accounting - Daily Settlements')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:accounting-daily-settlement')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/accounts/daily-settlements')
export class ManagerAccountingDailySettlementCommandController {
  constructor(private readonly service: ManagerAccountingDailySettlementService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @ApiParam({ name: 'shift', description: 'Shift name (1-80 characters)', example: 'Morning' })
  @Post(':shift/settle')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Submit daily cash handover settlement for a shift' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Shift settlement persisted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error or missing Idempotency-Key' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active branch not found in authenticated library' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Settlement already approved or duplicate shift conflict' })
  settleShift(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Param('shift') shift: string,
    @Body() dto: SettleManagerShiftDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain>> {
    // Verified JWT actor/branch NEVER overridden by client dto.managerId or dto.branchId (Rule 0G, Rule 15)
    return this.service.settleShift(libraryId, shift, dto, extractVerifiedActor(req));
  }
}
