// RESPONSIBILITY: Thin query controller for manager seats matrix with verified actor and envelope RAG (Rule 48).
// FLOW: HTTP GET -> ManagerSeatsMatrixQueryController -> ManagerSeatsMatrixService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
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
import { MANAGER_SEATS_MATRIX_RATE_TIERS } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import { ManagerSeatsMatrixQueryDto } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import { mapManagerSeatsMatrixListToRag } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-mappers/manager-seats-matrix-rag.mapper.js';
import { ManagerSeatsMatrixService } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  ManagerSeatMatrixItemDomain,
  ManagerSeatsAllocationRowDomain,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type {
  ManagerSeatsMatrixActorContext,
  SeatMatrixCandidateRow,
  SeatMatrixHistoryItem,
  SeatMatrixShiftRow,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractActor(req: AuthenticatedRequest): ManagerSeatsMatrixActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Seats - Matrix')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:seats-matrix')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/seats/matrix')
export class ManagerSeatsMatrixQueryController {
  constructor(private readonly service: ManagerSeatsMatrixService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get visual seat matrix with occupant and expiry status' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated seat matrix envelope or PII-free RAG projection' })
  async getSeatMatrix(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatsMatrixQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain[]> | unknown> {
    const result = await this.service.getSeatMatrix(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerSeatsMatrixListToRag(result) : result;
  }

  @Get('allocations')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active member seat, shift, and locker allocations' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated allocations envelope or PII-free RAG projection' })
  async listAllocations(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatsMatrixQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSeatsAllocationRowDomain[]> | unknown> {
    const result = await this.service.listAllocations(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerSeatsMatrixListToRag(result) : result;
  }

  @Get('candidates')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active branch students available for seat allocation' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active candidate students list envelope' })
  async listCandidates(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatsMatrixQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<SeatMatrixCandidateRow[]> | unknown> {
    const result = await this.service.listCandidates(libraryId, query.branchId, extractActor(req), query);
    return query.format === 'rag' ? mapManagerSeatsMatrixListToRag(result) : result;
  }

  @Get('shifts')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active configured branch shifts for seat matrix filters and rosters' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active branch shifts envelope' })
  listBranchShifts(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerSeatsMatrixQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<SeatMatrixShiftRow[]>> {
    return this.service.listBranchShifts(libraryId, query.branchId, extractActor(req));
  }

  @Get(':seatId/history')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List real persisted allocation history for a seat' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Seat allocation history envelope' })
  listSeatHistory(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('seatId', new ParseUUIDPipe()) seatId: string,
    @Query() query: ManagerSeatsMatrixQueryDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<SeatMatrixHistoryItem[]>> {
    return this.service.listSeatHistory(libraryId, seatId, query.branchId, extractActor(req), query);
  }
}
