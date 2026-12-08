// RESPONSIBILITY: Query & command controllers for assets register (Rule 48).
import { Body, Controller, Delete, Get, Headers, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_ASSETS_REGISTER_RATE_TIER } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.js';
import type {
  AdminAssetDomain,
  AdminAssetsRegisterKpisDomain,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-domain/admin-assets-register.domain.js';
import {
  AdminAssetsRegisterCreateDto,
  AdminAssetsRegisterUpdateAmcDto,
  AdminAssetsRegisterUpdateDto,
} from '@/backend-admin/admin-modules/admin-assets/assets-register/register-dto/admin-assets-register.dto.js';
import { AdminAssetsRegisterService } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register.service.js';

@ApiTags('Admin Assets - Register')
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
  listAssets(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('amcStatus') amcStatus?: string,
  ): Promise<ApiSuccess<AdminAssetDomain[]>> {
    return this.service.listAssets(gymId, branchId, category, status, amcStatus);
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Get asset register KPI summary (counts, AMC status, book value)' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  getKpis(
    @Headers('x-library-id') gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminAssetsRegisterKpisDomain>> {
    return this.service.getKpis(gymId, branchId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Get single asset details' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getAssetById(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    return this.service.getAssetById(gymId, id);
  }
}

@ApiTags('Admin Assets - Register')
@Controller('api/v1/admin/assets')
export class AdminAssetsRegisterCommandController {
  constructor(private readonly service: AdminAssetsRegisterService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Register a new branch asset' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createAsset(
    @Headers('x-library-id') gymId: string | undefined,
    @Body() body: AdminAssetsRegisterCreateDto,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    return this.service.createAsset(gymId, body);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Update asset details, condition status, or service dates' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateAsset(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminAssetsRegisterUpdateDto,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    return this.service.updateAsset(gymId, id, body);
  }

  @Patch(':id/amc')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Update asset AMC / warranty & preventative service schedule' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  updateAmc(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminAssetsRegisterUpdateAmcDto,
  ): Promise<ApiSuccess<AdminAssetDomain>> {
    return this.service.updateAmc(gymId, id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ASSETS_REGISTER_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete an asset from the register' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteAsset(
    @Headers('x-library-id') gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteAsset(gymId, id);
  }
}
