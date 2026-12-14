// RESPONSIBILITY: Query & Command controllers for manager branch asset register (Rule 48).
// FLOW: HTTP request -> ManagerAssetsRegisterQueryController -> ManagerAssetsRegisterService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerAssetsRegisterListToRag } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-mappers/manager-assets-register-rag.mapper.js';
import { MANAGER_ASSETS_REGISTER_RATE_TIERS } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.js';
import { ManagerAssetsRegisterQueryDto } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-dto/manager-assets-register.dto.js';
import { ManagerAssetsRegisterService } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-services/manager-assets-register.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAssetRegisterDomain } from '@/backend-manager/manager-modules/manager-assets/assets-register/register-domain/manager-assets-register.domain.js';

@ApiTags('Manager Assets - Register')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/assets/register')
export class ManagerAssetsRegisterQueryController {
  constructor(private readonly service: ManagerAssetsRegisterService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch assets in register' })
  async listAssets(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAssetsRegisterQueryDto,
  ): Promise<ApiSuccess<ManagerAssetRegisterDomain[]> | unknown> {
    const res = await this.service.listAssets(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerAssetsRegisterListToRag(res.data);
    }
    return res;
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_ASSETS_REGISTER_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export branch asset register as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAssetsRegisterQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
