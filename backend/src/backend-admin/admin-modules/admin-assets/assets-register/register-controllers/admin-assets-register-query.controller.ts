// RESPONSIBILITY: Query & command controllers for assets register (Rule 48).
// FLOW: HTTP request -> AdminAssetsRegisterQueryController -> AdminAssetsRegisterService -> response envelope

import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, type AdminTenantContext, resolveAuthorizedBranchId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminAssetsRegisterListToRag } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register-rag.mapper.js';
import { ADMIN_ASSETS_REGISTER_RATE_TIER } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';
import {
  AdminAssetsRegisterCreateDto,
  AdminAssetsRegisterUpdateAmcDto,
  AdminAssetsRegisterUpdateDto,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register.dto.js';
import { AdminAssetsRegisterService } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAssetDomain,
  AdminAssetsRegisterKpisDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';

@ApiTags('Admin Assets - Register')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/assets')
export class AdminAssetsRegisterQueryController {
  constructor(private readonly service: AdminAssetsRegisterService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'List registered branch assets & equipment' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'status', required: false })
  @ApiQuery({ name: 'amcStatus', required: false })
  @ApiQuery({ name: 'format', required: false })
  async listAssets(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('amcStatus') amcStatus?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminAssetDomain[]> | unknown> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    const res = await this.service.listAssets(libraryId, authorizedBranchId, category, status, amcStatus);
    if (format === 'rag') {
      return mapAdminAssetsRegisterListToRag(res.data);
    }
    return res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Get asset register KPI summary (counts, AMC status, book value)' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  getKpis(
    @AdminTenantId() libraryId?: string,
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminAssetsRegisterKpisDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, branchId);
    return this.service.getKpis(libraryId, authorizedBranchId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Get single asset details' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'format', required: false })
  async getAssetById(
    @AdminTenantId() libraryId: string | undefined,
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @Param('id') id: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminAssetDomain> | unknown> {
    const res = await this.service.getAssetById(libraryId, id, tenantContext?.branchId);
    if (format === 'rag') {
      return mapAdminAssetsRegisterListToRag([res.data]);
    }
    return res;
  }
}
