// RESPONSIBILITY: Query controller for manager membership renewals (Rule 48).
// FLOW: HTTP request -> ManagerFinanceRenewalsQueryController -> ManagerFinanceRenewalsService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinanceRenewalsListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-mappers/manager-finance-renewals-rag.mapper.js';
import { MANAGER_RENEWALS_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-constants/manager-finance-renewals.constants.js';
import { ManagerFinanceRenewalsListQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-dto/manager-finance-renewals.dto.js';
import { ManagerFinanceRenewalsService } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-services/manager-finance-renewals.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceRenewalRowDomain } from '@/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-domain/manager-finance-renewals.domain.js';

@ApiTags('Manager Finance - Renewals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/renewals')
export class ManagerFinanceRenewalsQueryController {
  constructor(private readonly service: ManagerFinanceRenewalsService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List memberships due for renewal or already expired' })
  async listRenewals(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinanceRenewalsListQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceRenewalRowDomain[]>> {
    const result = await this.service.listRenewals(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerFinanceRenewalsListToRag(result) as ApiSuccess<ManagerFinanceRenewalRowDomain[]>;
    }
    return result;
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_RENEWALS_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export upcoming and overdue renewals as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerFinanceRenewalsListQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
