// RESPONSIBILITY: Query & command controllers for daily settlements (Rule 48).
// FLOW: HTTP request -> AdminAccountingDailySettlementQueryController -> AdminAccountingDailySettlementService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminAccountingDailySettlementListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement-rag.mapper.js';
import { ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';
import { AdminAccountingDailySettlementListQueryDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement.dto.js';
import { AdminAccountingDailySettlementService } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-services/admin-accounting-daily-settlement.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingDailySettlementDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

@ApiTags('Admin Accounting - Daily Settlement')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/accounting/daily-settlement', 'api/v1/admin/accounts/daily-settlements'])
export class AdminAccountingDailySettlementQueryController {
  constructor(private readonly service: AdminAccountingDailySettlementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List daily cash/UPI settlements' })
  @ApiResponse({ status: 200, description: 'Daily settlements listed successfully.' })
  @ApiResponse({ status: 400, description: 'Invalid libraryId or branchId UUID.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ['PENDING_APPROVAL', 'APPROVED', 'DISCREPANCY_FLAGGED'] })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async listSettlements(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingDailySettlementListQueryDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain[]> | unknown> {
    const res = await this.service.listSettlements(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query?.branchId),
      query,
    );
    return query?.format === 'rag' ? mapAdminAccountingDailySettlementListToRag(res.data) : res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Get daily settlement KPI summary' })
  @ApiResponse({ status: 200, description: 'Daily settlement KPIs retrieved.' })
  @ApiResponse({ status: 400, description: 'Invalid libraryId or branchId UUID.' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  getKpis(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<Record<string, unknown>>> {
    return this.service.getKpis(libraryId, resolveAuthorizedBranchId(tenantContext, branchId)) as Promise<ApiSuccess<Record<string, unknown>>>;
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Get single daily cash settlement detail' })
  @ApiResponse({ status: 200, description: 'Daily cash settlement retrieved.' })
  @ApiResponse({ status: 404, description: 'Settlement not found.' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getSettlementById(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain>> {
    return this.service.getSettlementById(libraryId, id, tenantContext?.branchId);
  }
}
