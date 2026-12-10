// RESPONSIBILITY: Query & command controllers for auto-suspend (Rule 48).
// FLOW: HTTP request -> AdminFinanceAutoSuspendQueryController -> AdminFinanceAutoSuspendService -> response envelope

import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Put, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { mapAdminFinanceAutoSuspendListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-mappers/admin-finance-auto-suspend-rag.mapper.js';
import { ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';
import { AdminFinanceAutoSuspendUpsertDto } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-dto/admin-finance-auto-suspend.dto.js';
import { AdminFinanceAutoSuspendService } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-services/admin-finance-auto-suspend.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminFinanceAutoSuspendRuleDomain } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-domain/admin-finance-auto-suspend.domain.js';

@ApiTags('Admin Finance - Auto Suspend')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/finance/auto-suspend')
export class AdminFinanceAutoSuspendQueryController {
  constructor(private readonly service: AdminFinanceAutoSuspendService) {}

  @Get('rules')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_FINANCE_AUTO_SUSPEND_RATE_TIER)
  @ApiOperation({ summary: 'List branch auto-suspend policies' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async listRules(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
    @Query('format') format?: string,
  ): Promise<ApiSuccess<AdminFinanceAutoSuspendRuleDomain[]> | unknown> {
    const res = await this.service.listRules(libraryId, resolveAuthorizedBranchId(tenantContext, branchId));
    return format === 'rag' ? mapAdminFinanceAutoSuspendListToRag(res.data) : res;
  }
}
