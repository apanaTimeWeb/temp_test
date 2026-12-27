// RESPONSIBILITY: Thin command controller for lockers with verified actor scope and idempotency (Rule 48, 103).
// FLOW: HTTP POST/PATCH -> ManagerLockersManagementCommandController -> ManagerLockersManagementService -> envelope

import { Body, Controller, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import {
  ManagerTenantId,
  type ManagerTenantContext,
} from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { MANAGER_LOCKERS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-constants/manager-lockers-management.constants.js';
import {
  AllotManagerLockerDto,
  CreateManagerLockerDto,
  ReportLostLockerKeyDto,
} from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-dto/manager-lockers-management.dto.js';
import { ManagerLockersManagementService } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-services/manager-lockers-management.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerLockerItemDomain } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-domain/manager-lockers-management.domain.js';
import type { ManagerLockerActorContext } from '@/backend-manager/manager-modules/manager-lockers/lockers-management/management-types/manager-lockers-management.types.js';

interface AuthenticatedRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { actorId?: string; sub?: string; branchId?: string; roles?: string[] };
  readonly requestId?: string;
}

function extractVerifiedActor(req: AuthenticatedRequest): ManagerLockerActorContext {
  const roles = req.tenantContext?.roles ?? req.user?.roles ?? [];
  return {
    actorId: req.tenantContext?.actorId ?? req.user?.actorId ?? req.user?.sub,
    actorBranchId: req.tenantContext?.branchId ?? req.user?.branchId,
    actorRole: roles[0],
    requestId: req.requestId,
  };
}

@ApiTags('Manager Lockers - Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:lockers-management')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/lockers')
export class ManagerLockersManagementCommandController {
  constructor(private readonly service: ManagerLockersManagementService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a physical locker in the branch' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Created locker envelope' })
  createLocker(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerLockerDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.createLocker(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':lockerId/allot')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Allot an available locker to a member' })
  @ApiParam({ name: 'lockerId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Allotted locker envelope' })
  allotLocker(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('lockerId', new ParseUUIDPipe()) lockerId: string,
    @Body() dto: AllotManagerLockerDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.allotLocker(libraryId, lockerId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':lockerId/release')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Release an occupied locker back to available inventory' })
  @ApiParam({ name: 'lockerId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Released locker envelope' })
  releaseLocker(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('lockerId', new ParseUUIDPipe()) lockerId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.releaseLocker(libraryId, lockerId, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Patch(':lockerId/report-lost-key')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_LOCKERS_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Report a lost locker key and create an optional fine for the occupant' })
  @ApiParam({ name: 'lockerId', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Updated locker envelope' })
  reportLostKey(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('lockerId', new ParseUUIDPipe()) lockerId: string,
    @Body() dto: ReportLostLockerKeyDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ApiSuccess<ManagerLockerItemDomain>> {
    return this.service.reportLostKey(libraryId, lockerId, dto, extractVerifiedActor(req));
  }
}
