// RESPONSIBILITY: Query & Command controllers for manager finance auto-suspend (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerFinanceAutoSuspendListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-mappers/manager-finance-auto-suspend-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_AUTO_SUSPEND_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import type { ManagerFinanceAutoSuspendItemDomain } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';
import {
  ManagerAutoSuspendActionDto,
  ManagerAutoSuspendQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-dto/manager-finance-auto-suspend.dto.js';
import { ManagerFinanceAutoSuspendService } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-services/manager-finance-auto-suspend.service.js';

@ApiTags('Manager Finance - Auto Suspend')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/finance/auto-suspend')
export class ManagerFinanceAutoSuspendQueryController {
  constructor(private readonly service: ManagerFinanceAutoSuspendService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List members flagged for auto-suspend or currently suspended' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listQueue(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAutoSuspendQueryDto,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendItemDomain[]>> {
    return this.service.listQueue(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export auto-suspend queue as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerAutoSuspendQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Finance - Auto Suspend')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/finance/auto-suspend')
export class ManagerFinanceAutoSuspendCommandController {
  constructor(private readonly service: ManagerFinanceAutoSuspendService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/suspend')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Suspend a member and apply branch seat-release policy' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  suspendMember(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() _dto: ManagerAutoSuspendActionDto,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendItemDomain>> {
    return this.service.suspendMember(gymId, id);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/reinstate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Reinstate a suspended member back to ACTIVE status' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  reinstateMember(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() _dto: ManagerAutoSuspendActionDto,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendItemDomain>> {
    return this.service.reinstateMember(gymId, id);
  }
}
