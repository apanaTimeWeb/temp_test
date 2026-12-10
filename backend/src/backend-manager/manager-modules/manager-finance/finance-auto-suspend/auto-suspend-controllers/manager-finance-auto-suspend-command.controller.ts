// RESPONSIBILITY: Query & Command controllers for manager finance auto-suspend (Rule 48).
// FLOW: HTTP request -> ManagerFinanceAutoSuspendCommandController -> ManagerFinanceAutoSuspendService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerFinanceAutoSuspendListToRag } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-mappers/manager-finance-auto-suspend-rag.mapper.js';
import { MANAGER_AUTO_SUSPEND_RATE_TIERS } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-constants/manager-finance-auto-suspend.constants.js';
import {
  ManagerAutoSuspendActionDto,
  ManagerAutoSuspendQueryDto,
} from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-dto/manager-finance-auto-suspend.dto.js';
import { ManagerFinanceAutoSuspendService } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-services/manager-finance-auto-suspend.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerFinanceAutoSuspendItemDomain } from '@/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-domain/manager-finance-auto-suspend.domain.js';

@ApiTags('Manager Finance - Auto Suspend')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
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
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() _dto: ManagerAutoSuspendActionDto,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendItemDomain>> {
    return this.service.suspendMember(libraryId, id);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post(':id/reinstate')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_AUTO_SUSPEND_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Reinstate a suspended member back to ACTIVE status' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  reinstateMember(
    @ManagerTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() _dto: ManagerAutoSuspendActionDto,
  ): Promise<ApiSuccess<ManagerFinanceAutoSuspendItemDomain>> {
    return this.service.reinstateMember(libraryId, id);
  }
}
