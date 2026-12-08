// RESPONSIBILITY: Query & Command controllers for manager branch asset register (Rule 48).
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '../../../../../core/types/api-response.types.ts';
import { ManagerTenantId } from '../../../../manager-core/manager-decorators/manager-tenant-id.decorator.ts';
import { MANAGER_ASSETS_REGISTER_RATE_TIERS } from '../register-constants/manager-assets-register.constants.ts';
import type { ManagerAssetRegisterDomain } from '../register-domain/manager-assets-register.domain.ts';
import {
  CreateManagerAssetDto,
  ManagerAssetsRegisterQueryDto,
  UpdateManagerAssetDto,
} from '../register-dto/manager-assets-register.dto.ts';
import { ManagerAssetsRegisterService } from '../register-services/manager-assets-register.service.ts';

@ApiTags('Manager Assets - Register')
@Controller('api/v1/manager/assets/register')
export class ManagerAssetsRegisterQueryController {
  constructor(private readonly service: ManagerAssetsRegisterService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch assets in register' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listAssets(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAssetsRegisterQueryDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain[]>> {
    return this.service.listAssets(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export branch asset register as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAssetsRegisterQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Assets - Register')
@Controller('api/v1/manager/assets/register')
export class ManagerAssetsRegisterCommandController {
  constructor(private readonly service: ManagerAssetsRegisterService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Register a new branch asset' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createAsset(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerAssetDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain>> {
    return this.service.createAsset(gymId, dto);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Update a branch asset record' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  updateAsset(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() dto: UpdateManagerAssetDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain>> {
    return this.service.updateAsset(gymId, id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft delete a branch asset record' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  deleteAsset(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    return this.service.deleteAsset(gymId, id);
  }
}
