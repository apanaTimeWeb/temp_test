// RESPONSIBILITY: Query controller handling daily settlement list, KPI summary, and detail reads with RAG projections (Rule 48, Rule 117).
// FLOW: HTTP Request -> JwtAuthGuard -> RolesGuard -> AdminAccountingDailySettlementQueryController -> Service

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import {
  ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER,
  ADMIN_ACCOUNTING_SETTLEMENT_STATUSES,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-constants/admin-accounting-daily-settlement.constants.js';
import {
  AdminAccountingDailySettlementDetailQueryDto,
  AdminAccountingDailySettlementKpisQueryDto,
  AdminAccountingDailySettlementListQueryDto,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-dto/admin-accounting-daily-settlement-query.dto.js';
import { mapAdminAccountingDailySettlementListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-mappers/admin-accounting-daily-settlement-rag.mapper.js';
import { AdminAccountingDailySettlementService } from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-services/admin-accounting-daily-settlement.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAccountingDailySettlementDomain,
  AdminAccountingDailySettlementKpisDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-domain/admin-accounting-daily-settlement.domain.js';

@ApiTags('Admin Accounting - Daily Settlement')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:accounting-daily-settlement')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller(['api/v1/admin/accounting/daily-settlement', 'api/v1/admin/accounts/daily-settlements'])
export class AdminAccountingDailySettlementQueryController {
  constructor(private readonly service: AdminAccountingDailySettlementService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'List daily cash/UPI settlements' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Daily settlements listed successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or UUID.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ADMIN_ACCOUNTING_SETTLEMENT_STATUSES })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async listSettlements(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingDailySettlementListQueryDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain[]> | unknown> {
    const res = await this.service.listSettlements(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId), query);
    return query?.format === 'rag' ? mapAdminAccountingDailySettlementListToRag(res) : res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Get daily settlement KPI summary' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Daily settlement KPIs retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid libraryId or branchId UUID.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getKpis(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingDailySettlementKpisQueryDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementKpisDomain> | unknown> {
    const res = await this.service.getKpis(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId), query);
    return query?.format === 'rag' ? mapAdminAccountingDailySettlementListToRag(res) : res;
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_SETTLEMENT_RATE_TIER)
  @ApiOperation({ summary: 'Get single daily cash settlement detail' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Daily cash settlement retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid settlement UUID.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Settlement not found.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getSettlementById(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query?: AdminAccountingDailySettlementDetailQueryDto,
  ): Promise<ApiSuccess<AdminAccountingDailySettlementDomain> | unknown> {
    const res = await this.service.getSettlementById(libraryId, id, tenantContext?.branchId);
    return query?.format === 'rag' ? mapAdminAccountingDailySettlementListToRag(res) : res;
  }
}
