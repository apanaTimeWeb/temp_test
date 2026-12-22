// RESPONSIBILITY: Thin command controller for assets register mutations with JWT/RBAC and idempotency.
// FLOW: HTTP request -> AdminAssetsRegisterCommandController -> AdminAssetsRegisterService -> ApiSuccess

import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  SetMetadata,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import {
  AdminTenantId,
  AdminTenantScope,
  resolveAuthorizedBranchId,
  type AdminTenantContext,
} from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_ASSETS_REGISTER_RATE_TIER } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';
import { AdminAssetsRegisterCreateDto } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register.dto.js';
import { AdminAssetsRegisterUpdateAmcDto } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register-extra.dto.js';
import { AdminAssetsRegisterUpdateDto } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register-update.dto.js';
import { AdminAssetsRegisterService } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAssetDomain } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

@ApiTags('Admin Assets - Register')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:assets-register')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/assets')
export class AdminAssetsRegisterCommandController {
  constructor(private readonly service: AdminAssetsRegisterService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Register a new branch asset' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Asset registered successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Referenced branch not found in library' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate asset code' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  createAsset(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Body() body: AdminAssetsRegisterCreateDto,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const scopedBody = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createAsset(libraryId, scopedBody, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Update asset details, condition status, or service dates' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Asset updated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Asset not found' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  updateAsset(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminAssetsRegisterUpdateDto,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    return this.service.updateAsset(libraryId, id, body, tenantContext?.branchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Patch(':id/amc')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Update asset AMC / warranty and preventative service schedule' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for safe retries' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Asset AMC contract updated successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Asset not found' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  updateAmc(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminAssetsRegisterUpdateAmcDto,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    return this.service.updateAmc(libraryId, id, body, tenantContext?.branchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete an asset from the register (naturally idempotent)' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant hint; verified JWT libraryId is authoritative' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Asset soft-deleted successfully' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Asset not found' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable' })
  deleteAsset(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteAsset(libraryId, id, tenantContext?.branchId, {
      actorId: tenantContext?.actorId,
      actorRole: tenantContext?.roles?.[0],
    });
  }
}
