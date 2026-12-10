// RESPONSIBILITY: Query & Command controllers for manager branch asset register (Rule 48).
// FLOW: HTTP request -> ManagerAssetsRegisterCommandController -> ManagerAssetsRegisterService -> response envelope

import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerAssetsRegisterListToRag } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-mappers/manager-assets-register-rag.mapper.js';
import { MANAGER_ASSETS_REGISTER_RATE_TIERS } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import {
  CreateManagerAssetDto,
  ManagerAssetsRegisterQueryDto,
  UpdateManagerAssetDto,
} from '@/backend-manager/manager-modules/manager-assets/assets-register/register-dto/manager-assets-register.dto.js';
import { ManagerAssetsRegisterService } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-services/manager-assets-register.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';

@ApiTags('Manager Assets - Register')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/assets/register')
export class ManagerAssetsRegisterCommandController {
  constructor(private readonly service: ManagerAssetsRegisterService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Register a new branch asset' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createAsset(
    @ManagerTenantId() libraryId: string | undefined,
    @Body() dto: CreateManagerAssetDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain>> {
    return this.service.createAsset(libraryId, dto);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update a branch asset record' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateAsset(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerAssetDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain>> {
    return this.service.updateAsset(libraryId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft delete a branch asset record' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  deleteAsset(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    return this.service.deleteAsset(libraryId, id);
  }
}
