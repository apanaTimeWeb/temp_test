// RESPONSIBILITY: Thin query controller for seat history with verified actor, Swagger, and envelope RAG.
// FLOW: HTTP GET -> ManagerSeatsHistoryQueryController -> ManagerSeatsHistoryService

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { MANAGER_SEATS_HISTORY_RATE_TIER } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-constants/manager-seats-history.constants.js';
import { ManagerSeatsHistoryQueryDto } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-dto/manager-seats-history.dto.js';
import { mapManagerSeatsHistoryListToRag } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-mappers/manager-seats-history-rag.mapper.js';
import { ManagerSeatsHistoryService } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-services/manager-seats-history.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSeatsHistoryRowDomain } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-domain/manager-seats-history.domain.js';
import type { ManagerSeatsHistoryActorContext } from '@/backend-manager/manager-modules/manager-seats/seats-history/history-types/manager-seats-history.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerSeatsHistoryActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Seats - History')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:seats-history')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/seats/history')
export class ManagerSeatsHistoryQueryController {
  constructor(private readonly service: ManagerSeatsHistoryService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'List historical seat allocation, transfer, and release records' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated seat history envelope (or PII-free RAG projection)' })
  async listHistory(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatsHistoryQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSeatsHistoryRowDomain[]> | unknown> {
    const result = await this.service.listHistory(libraryId, query, extractVerifiedActor(req));
    if (query.format === 'rag') {
      return mapManagerSeatsHistoryListToRag(result);
    }
    return result;
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_HISTORY_RATE_TIER)
  @ApiOperation({ summary: 'List active branch shifts for seat history filtering' })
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
}
