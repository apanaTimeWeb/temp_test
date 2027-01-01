// RESPONSIBILITY: Command controller handling expense creation, approval/rejection, and soft-delete (Rule 48, Rule 103).
// FLOW: HTTP Request -> JwtAuthGuard -> RolesGuard -> IdempotencyInterceptor -> AdminAccountingExpensesCommandController -> Service

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_ACCOUNTING_EXPENSES_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import { AdminAccountingExpenseApprovalDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-approval.dto.js';
import { AdminAccountingExpenseCategoryCreateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-category-create.dto.js';
import { AdminAccountingExpenseCategorySeedDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-category-seed.dto.js';
import { AdminAccountingExpenseCategoryUpdateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-category-update.dto.js';
import { AdminAccountingExpenseCreateDto } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses-create.dto.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingExpenseCategoryDomain, AdminAccountingExpenseDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

@ApiTags('Admin Accounting - Expenses')
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('admin:accounting-expenses')
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/accounting/expenses')
export class AdminAccountingExpensesCommandController {
  constructor(private readonly service: AdminAccountingExpensesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @Post('categories')
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Create a custom expense category for the authenticated library' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for retry-safe mutations' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Expense category created.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Category name already exists.' })
  createCategory(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminAccountingExpenseCategoryCreateDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain>> {
    return this.service.createCategory(libraryId, body, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Post('categories/seed-defaults')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Idempotently seed starter default expense categories for the library' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for retry-safe mutations' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Default expense categories seeded.' })
  seedDefaultCategories(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminAccountingExpenseCategorySeedDto,
  ): Promise<ApiSuccess<{ createdCount: number; categories: AdminAccountingExpenseCategoryDomain[] }>> {
    return this.service.seedDefaultCategories(libraryId, body?.currency, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Patch('categories/:id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Update a custom expense category for the authenticated library' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for retry-safe mutations' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense category updated.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Category name already exists.' })
  updateCategory(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminAccountingExpenseCategoryUpdateDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain>> {
    return this.service.updateCategory(libraryId, id, body, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }

  @Delete('categories/:id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete an unused expense category for the authenticated library' })
  @ApiParam({ name: 'id', format: 'uuid' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense category soft-deleted.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Category is referenced by active expenses.' })
  deleteCategory(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteCategory(libraryId, id, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Record an operating expense' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for retry-safe mutations' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Operating expense recorded.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Branch or category not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate conflict.' })
  createExpense(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminAccountingExpenseCreateDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createExpense(libraryId, payload, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @Patch(':id/approval')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Approve or reject a petty-cash expense request' })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv4 idempotency key for retry-safe mutations' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense approval status updated.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Verified actor identity required.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Expense not found.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Expense already processed.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  approveOrReject(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: AdminAccountingExpenseApprovalDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    return this.service.approveOrReject(libraryId, id, body, tenantContext?.branchId, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete an expense record (naturally idempotent soft-delete)' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Optional idempotency key; soft-delete is naturally idempotent' })
  @ApiHeader({ name: 'x-library-id', required: false, description: 'Optional cross-check header; must match verified JWT libraryId when supplied' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense soft-deleted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Expense not found.' })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteExpense(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteExpense(libraryId, id, tenantContext?.branchId, tenantContext?.actorId, tenantContext?.roles?.[0]);
  }
}
