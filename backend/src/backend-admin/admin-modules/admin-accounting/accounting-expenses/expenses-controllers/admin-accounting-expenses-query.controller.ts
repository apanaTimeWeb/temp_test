// RESPONSIBILITY: Query controller handling expense lists, categories, and detail reads with RAG projections (Rule 48, Rule 117).
// FLOW: HTTP Request -> JwtAuthGuard -> RolesGuard -> AdminAccountingExpensesQueryController -> Service

import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import {
  ADMIN_ACCOUNTING_EXPENSES_RATE_TIER,
  ADMIN_ACCOUNTING_EXPENSE_STATUSES,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import {
  AdminAccountingExpensesFormatQueryDto,
  AdminAccountingExpensesKpisQueryDto,
  AdminAccountingExpensesListQueryDto,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-query.dto.js';
import { mapAdminAccountingExpensesListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-rag.mapper.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
  AdminAccountingExpensesKpisDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

@ApiTags('Admin Accounting - Expenses')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:accounting-expenses')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/accounting/expenses')
export class AdminAccountingExpensesQueryController {
  constructor(private readonly service: AdminAccountingExpensesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'List branch operating expenses' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expenses listed successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter or UUID.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ADMIN_ACCOUNTING_EXPENSE_STATUSES })
  @ApiQuery({ name: 'categoryId', required: false })
  @ApiQuery({ name: 'categoryName', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async listExpenses(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingExpensesListQueryDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain[]> | unknown> {
    const res = await this.service.listExpenses(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId), query);
    return query?.format === 'rag' ? mapAdminAccountingExpensesListToRag(res) : res;
  }

  @Get('kpis')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Get currency-grouped expense KPI summary' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense KPIs retrieved successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid filter, date range, or UUID.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Authentication required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.SERVICE_UNAVAILABLE, description: 'Database unavailable.' })
  @ApiQuery({ name: 'branchId', required: false, format: 'uuid' })
  @ApiQuery({ name: 'categoryId', required: false, format: 'uuid' })
  @ApiQuery({ name: 'categoryName', required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'startDate', required: false })
  @ApiQuery({ name: 'endDate', required: false })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getExpenseKpis(
    @AdminTenantScope() tenantContext?: AdminTenantContext,
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingExpensesKpisQueryDto,
  ): Promise<ApiSuccess<AdminAccountingExpensesKpisDomain> | unknown> {
    const res = await this.service.getExpenseKpis(libraryId, resolveAuthorizedBranchId(tenantContext, query?.branchId), query);
    return query?.format === 'rag' ? mapAdminAccountingExpensesListToRag(res) : res;
  }

  @Get('categories')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'List expense categories' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense categories listed successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid libraryId UUID.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async listCategories(
    @AdminTenantId() libraryId?: string,
    @Query() query?: AdminAccountingExpensesFormatQueryDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain[]> | unknown> {
    const res = await this.service.listCategories(libraryId);
    return query?.format === 'rag' ? mapAdminAccountingExpensesListToRag(res) : res;
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Get single expense record by ID' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense record retrieved.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid expense UUID.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Expense not found.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  async getExpenseById(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query?: AdminAccountingExpensesFormatQueryDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain> | unknown> {
    const res = await this.service.getExpenseById(libraryId, id, tenantContext?.branchId);
    return query?.format === 'rag' ? mapAdminAccountingExpensesListToRag(res) : res;
  }
}
