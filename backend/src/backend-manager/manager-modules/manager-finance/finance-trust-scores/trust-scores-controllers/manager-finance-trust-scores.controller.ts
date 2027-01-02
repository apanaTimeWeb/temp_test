// RESPONSIBILITY: Thin query controller for trust scores with verified actor scope, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerFinanceTrustScoresQueryController -> ManagerFinanceTrustScoresService -> ApiSuccess envelope

import { BadRequestException, Controller, Get, HttpCode, HttpStatus, Param, PipeTransform, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { MANAGER_TRUST_SCORES_RATE_TIER } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-constants/manager-finance-trust-scores.constants.js';
import { ManagerTrustScoresQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-dto/manager-finance-trust-scores.dto.js';
import { mapManagerFinanceTrustScoresListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-mappers/manager-finance-trust-scores-rag.mapper.js';
import { ManagerFinanceTrustScoresService } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-services/manager-finance-trust-scores.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceTrustScoreDomain } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-domain/manager-finance-trust-scores.domain.js';
import type { ManagerTrustScoreActorContext } from '@/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-types/manager-finance-trust-scores.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerTrustScoreActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

const SMART_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
class SmartIdParamPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    const clean = (value ?? '').trim();
    if (!SMART_ID_RE.test(clean)) {
      throw new BadRequestException('Invalid smartId format');
    }
    return clean;
  }
}

@ApiTags('Manager Finance - Trust Scores')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:finance-trust-scores')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/trust-scores')
export class ManagerFinanceTrustScoresQueryController {
  constructor(private readonly service: ManagerFinanceTrustScoresService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'List member trust scores and reliability badges' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated trust scores envelope (or RAG projection)' })
  async listTrustScores(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerTrustScoresQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain[]> | unknown> {
    const result = await this.service.listTrustScores(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerFinanceTrustScoresListToRag(result);
    }
    return result;
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'List active branch shifts for trust score filtering' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active branch shifts list' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  listShifts(
    @ManagerTenantId() libraryId: string | undefined,
    @Query('branchId') branchId: string | undefined,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<Array<{ id: string; name: string; startTime: string; endTime: string }>>> {
    return this.service.listBranchShifts(libraryId, branchId, extractVerifiedActor(req));
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'Export member trust scores as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Formula-safe CSV export payload' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerTrustScoresQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query, extractVerifiedActor(req));
  }

  @Get(':smartId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_TRUST_SCORES_RATE_TIER)
  @ApiOperation({ summary: 'Get trust score detail by smartId or member UUID' })
  @ApiParam({ name: 'smartId', description: 'Member code or UUID' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Member trust score detail envelope' })
  getBySmartId(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('smartId', SmartIdParamPipe) smartId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerFinanceTrustScoreDomain>> {
    return this.service.getBySmartId(libraryId, smartId, extractVerifiedActor(req));
  }
}
