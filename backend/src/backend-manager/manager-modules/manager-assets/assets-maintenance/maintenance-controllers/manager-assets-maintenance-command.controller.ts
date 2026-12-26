// RESPONSIBILITY: Command controller for manager asset maintenance logs (Rules 0G, 9, 12, 48, 83, 103, 116).
// FLOW: HTTP POST/PATCH/DELETE -> ManagerAssetsMaintenanceCommandController -> Service -> ApiSuccess

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_ASSETS_MAINTENANCE_RATE_TIERS } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-constants/manager-assets-maintenance.constants.js';
import {
  CreateManagerAssetMaintenanceDto,
  UpdateManagerAssetMaintenanceStatusDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.js';
import { ManagerAssetsMaintenanceService } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-services/manager-assets-maintenance.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerAssetMaintenanceDomain } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-domain/manager-assets-maintenance.domain.js';
import type { ManagerAssetMaintenanceActorContext } from '@/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-types/manager-assets-maintenance.types.js';

interface ManagerCommandRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractVerifiedActor(req?: ManagerCommandRequest): ManagerAssetMaintenanceActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Assets - Maintenance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:assets-maintenance')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/assets/maintenance')
export class ManagerAssetsMaintenanceCommandController {
  constructor(private readonly service: ManagerAssetsMaintenanceService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Report an asset issue and mark asset UNDER_REPAIR' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Maintenance log created' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Asset not found in tenant/branch scope' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Asset retired/disposed' })
  createLog(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Body() dto: CreateManagerAssetMaintenanceDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    return this.service.createLog(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @ApiParam({ name: 'id', description: 'Maintenance log UUID' })
  @Patch(':id/status')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update maintenance log status, link expense, and restore asset to OPERATIONAL when completed' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Maintenance log updated' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Log not found in tenant/branch scope' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Already completed' })
  updateStatus(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateManagerAssetMaintenanceStatusDto,
  ): Promise<ApiSuccess<ManagerAssetMaintenanceDomain>> {
    return this.service.updateStatus(libraryId, id, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @ApiParam({ name: 'id', description: 'Maintenance log UUID' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_MAINTENANCE_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft delete a non-completed maintenance ticket log' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Maintenance log soft-deleted' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Completed maintenance log cannot be deleted' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Log not found in tenant/branch scope' })
  deleteLog(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    return this.service.deleteLog(libraryId, id, extractVerifiedActor(req));
  }
}
