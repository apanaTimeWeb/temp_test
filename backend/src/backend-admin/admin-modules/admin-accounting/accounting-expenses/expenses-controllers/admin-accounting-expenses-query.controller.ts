// RESPONSIBILITY: Query & command controllers for accounting expenses (Rule 48).
// FLOW: HTTP request -> AdminAccountingExpensesQueryController -> AdminAccountingExpensesService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Param, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';

import { mapAdminAccountingExpensesListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-rag.mapper.js';
import { ADMIN_ACCOUNTING_EXPENSES_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import { AdminAccountingExpensesListQueryDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses.dto.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

@ApiTags('Admin Accounting - Expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/accounting/expenses')
export class AdminAccountingExpensesQueryController {
  constructor(private readonly service: AdminAccountingExpensesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'List branch operating expenses' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED'] })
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
    const res = await this.service.listExpenses(
      libraryId,
      resolveAuthorizedBranchId(tenantContext, query?.branchId),
      query,
    );
    return query?.format === 'rag' ? mapAdminAccountingExpensesListToRag(res.data) : res;
  }

  @Get('categories')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'List expense categories' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listCategories(@AdminTenantId() libraryId?: string): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain[]>> {
    return this.service.listCategories(libraryId);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Get single expense record by ID' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  getExpenseById(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    return this.service.getExpenseById(libraryId, id, tenantContext?.branchId);
  }
}
