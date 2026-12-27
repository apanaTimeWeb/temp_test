// RESPONSIBILITY: Thin command controller for manager seats matrix with verified actor and idempotency (Rule 48).
// FLOW: HTTP mutation -> ManagerSeatsMatrixCommandController -> ManagerSeatsMatrixService -> response envelope

import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  SetMetadata,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { MANAGER_SEATS_MATRIX_RATE_TIERS } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-constants/manager-seats-matrix.constants.js';
import {
  AllocateManagerSeatDto,
  CreateManagerMatrixSeatDto,
  SwapManagerMatrixSeatsDto,
  UpdateManagerMatrixSeatDto,
} from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-dto/manager-seats-matrix.dto.js';
import { ManagerSeatsMatrixService } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-services/manager-seats-matrix.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerSeatMatrixItemDomain } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-domain/manager-seats-matrix.domain.js';
import type { ManagerSeatsMatrixActorContext } from '@/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-types/manager-seats-matrix.types.js';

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
export class ManagerSeatsMatrixCommandController {
  constructor(private readonly service: ManagerSeatsMatrixService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a physical study seat in the branch matrix' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Created seat matrix item' })
  createSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerMatrixSeatDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.createSeat(libraryId, dto, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('allocate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Allocate or transfer a seat for a member and log allocation history' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated allocated seat item' })
  allocateSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: AllocateManagerSeatDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.allocateSeat(libraryId, dto, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post('swap')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Relocate a member or mutually swap two seats atomically' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated target seat item after swap/relocation' })
  swapSeats(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: SwapManagerMatrixSeatsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.swapSeats(libraryId, dto, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':seatId')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update seat zone/wing or maintenance status' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated seat matrix item' })
  updateSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('seatId', new ParseUUIDPipe()) seatId: string,
    @Body() dto: UpdateManagerMatrixSeatDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.updateSeat(libraryId, seatId, dto, extractActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':seatId/release')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_SEATS_MATRIX_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release a seat and close active seat allocation history' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Released seat matrix item' })
  releaseSeat(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('seatId', new ParseUUIDPipe()) seatId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerSeatMatrixItemDomain>> {
    return this.service.releaseSeat(libraryId, seatId, extractActor(req));
  }
}
