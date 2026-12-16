// RESPONSIBILITY: Query & command controllers for accounting expenses (Rule 48).
// FLOW: HTTP request -> AdminAccountingExpensesCommandController -> AdminAccountingExpensesService -> response envelope

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, Patch, Post, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { AdminRole, Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId, AdminTenantScope, resolveAuthorizedBranchId, type AdminTenantContext } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';

import { ADMIN_ACCOUNTING_EXPENSES_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import {
  AdminAccountingExpenseApprovalDto,
  AdminAccountingExpenseCreateDto,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses.dto.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { AdminAccountingExpenseDomain } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';

@ApiTags('Admin Accounting - Expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
@Controller('api/v1/admin/accounting/expenses')
export class AdminAccountingExpensesCommandController {
  constructor(private readonly service: AdminAccountingExpensesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Record an operating expense' })
  @ApiHeader({ name: 'x-library-id', required: true })
  createExpense(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Body() body: AdminAccountingExpenseCreateDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    const authorizedBranchId = resolveAuthorizedBranchId(tenantContext, body?.branchId);
    const payload = authorizedBranchId ? { ...body, branchId: authorizedBranchId } : body;
    return this.service.createExpense(libraryId, payload);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Patch(':id/approval')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Approve or reject a petty-cash expense request' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  approveOrReject(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminAccountingExpenseApprovalDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    return this.service.approveOrReject(libraryId, id, body, tenantContext?.branchId, tenantContext?.actorId);
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Unique idempotency key for safe retries' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Soft-delete an expense record' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  deleteExpense(
    @AdminTenantScope() tenantContext: AdminTenantContext | undefined,
    @AdminTenantId() libraryId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string }>> {
    return this.service.deleteExpense(libraryId, id, tenantContext?.branchId);
  }
}
