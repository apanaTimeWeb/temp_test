// RESPONSIBILITY: Query & Command controllers for manager finance auto-suspend (Rule 48).
// FLOW: HTTP request -> ManagerFinanceAutoSuspendQueryController -> ManagerFinanceAutoSuspendService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinanceAutoSuspendListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-mappers/manager-finance-auto-suspend-rag.mapper.js';
import { MANAGER_AUTO_SUSPEND_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import { ManagerAutoSuspendQueryDto } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-dto/manager-finance-auto-suspend.dto.js';
import { ManagerFinanceAutoSuspendService } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-services/manager-finance-auto-suspend.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceAutoSuspendListPayloadDomain } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';

@ApiTags('Manager Finance - Auto Suspend')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/finance/auto-suspend')
export class ManagerFinanceAutoSuspendQueryController {
  constructor(private readonly service: ManagerFinanceAutoSuspendService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List members flagged for auto-suspend or currently suspended' })
  async listQueue(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAutoSuspendQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendListPayloadDomain> | unknown> {
    const res = await this.service.listQueue(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerFinanceAutoSuspendListToRag(res.data.items);
    }
    return res;
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export auto-suspend queue as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerAutoSuspendQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
