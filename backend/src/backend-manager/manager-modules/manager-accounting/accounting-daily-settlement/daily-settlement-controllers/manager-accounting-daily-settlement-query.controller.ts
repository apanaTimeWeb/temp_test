// RESPONSIBILITY: Query controller for manager daily cash settlements (Rules 9, 12, 48, 83, 116, 117).
// FLOW: HTTP GET -> ManagerAccountingDailySettlementQueryController -> Service -> ApiSuccess | RAG projection

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_DAILY_SETTLEMENT_RATE_TIERS } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-constants/manager-accounting-daily-settlement.constants.js';
import { ManagerDailySettlementQueryDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-dto/manager-accounting-daily-settlement.dto.js';
import { mapManagerAccountingDailySettlementListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-mappers/manager-accounting-daily-settlement-rag.mapper.js';
import { ManagerAccountingDailySettlementService } from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-services/manager-accounting-daily-settlement.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type {
  ManagerDailySettlementDomain,
  ManagerDailySettlementKpisDomain,
  ManagerDailySettlementShiftOptionDomain,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-domain/manager-accounting-daily-settlement.domain.js';
import type {
  ManagerDailySettlementActorContext,
  ManagerDailySettlementExportResult,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-types/manager-accounting-daily-settlement.types.js';

interface ManagerQueryRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractActor(req?: ManagerQueryRequest): ManagerDailySettlementActorContext {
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
export class ManagerAccountingDailySettlementQueryController {
  constructor(private readonly service: ManagerAccountingDailySettlementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List shift-wise daily cash settlement records' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated daily settlements list' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listSettlements(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementDomain[]> | unknown> {
    const res = await this.service.listSettlements(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAccountingDailySettlementListToRag(res) : res;
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active branch shifts for daily settlement filtering and initiation' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active branch shift options' })
  async listActiveShifts(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementShiftOptionDomain[]> | unknown> {
    const res = await this.service.listActiveShifts(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAccountingDailySettlementListToRag(res) : res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get daily cash, UPI, expense, and expected closing KPIs' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Daily settlement KPI totals' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async getKpis(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementKpisDomain> | unknown> {
    const res = await this.service.getKpis(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAccountingDailySettlementListToRag(res) : res;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_DAILY_SETTLEMENT_RATE_TIERS.EXPORT)
  @ApiOperation({ summary: 'Export daily settlements as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV export payload' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerDailySettlementQueryDto,
  ): Promise<ApiSuccess<ManagerDailySettlementExportResult> | unknown> {
    const res = await this.service.exportCsv(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAccountingDailySettlementListToRag(res) : res;
  }
}
