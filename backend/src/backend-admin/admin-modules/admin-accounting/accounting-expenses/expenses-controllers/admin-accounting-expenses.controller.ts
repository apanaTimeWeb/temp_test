// RESPONSIBILITY: Query & command controllers for accounting expenses (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapAdminAccountingExpensesListToRag } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-mappers/admin-accounting-expenses-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-admin/admin-core/admin-guards/admin-roles.guard.js';
import { Roles } from '@/backend-admin/admin-core/admin-decorators/admin-roles.decorator.js';
import { AdminTenantId } from '@/backend-admin/admin-core/admin-decorators/admin-tenant-context.decorator.js';
import { IdempotencyInterceptor } from '@/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ADMIN_ACCOUNTING_EXPENSES_RATE_TIER } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-constants/admin-accounting-expenses.constants.js';
import type {
  AdminAccountingExpenseCategoryDomain,
  AdminAccountingExpenseDomain,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-domain/admin-accounting-expenses.domain.js';
import {
  AdminAccountingExpenseApprovalDto,
  AdminAccountingExpenseCreateDto,
} from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-dto/admin-accounting-expenses.dto.js';
import { AdminAccountingExpensesService } from '@/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-services/admin-accounting-expenses.service.js';

@ApiTags('Admin Accounting - Expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
@Controller('api/v1/admin/accounting/expenses')
export class AdminAccountingExpensesQueryController {
  constructor(private readonly service: AdminAccountingExpensesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'List branch operating expenses' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiQuery({ name: 'branchId', required: false })
  listExpenses(
    @AdminTenantId() gymId?: string,
    @Query('branchId') branchId?: string,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain[]>> {
    return this.service.listExpenses(gymId, branchId);
  }

  @Get('categories')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'List expense categories' })
  @ApiHeader({ name: 'x-library-id', required: true })
  listCategories(@AdminTenantId() gymId?: string): Promise<ApiSuccess<AdminAccountingExpenseCategoryDomain[]>> {
    return this.service.listCategories(gymId);
  }
}

@ApiTags('Admin Accounting - Expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'LIBRARY_OWNER')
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
    @AdminTenantId() gymId: string | undefined,
    @Body() body: AdminAccountingExpenseCreateDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    return this.service.createExpense(gymId, body);
  }

  @Patch(':id/approval')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', ADMIN_ACCOUNTING_EXPENSES_RATE_TIER)
  @ApiOperation({ summary: 'Approve or reject a petty-cash expense request' })
  @ApiHeader({ name: 'x-library-id', required: true })
  @ApiParam({ name: 'id', format: 'uuid' })
  approveOrReject(
    @AdminTenantId() gymId: string | undefined,
    @Param('id') id: string,
    @Body() body: AdminAccountingExpenseApprovalDto,
  ): Promise<ApiSuccess<AdminAccountingExpenseDomain>> {
    return this.service.approveOrReject(gymId, id, body);
  }
}
