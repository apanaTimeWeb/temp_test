// RESPONSIBILITY: Query & Command controllers for manager branch expenses (Rule 48).
// FLOW: HTTP -> Controller -> Service
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post, Query, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { mapManagerAccountingExpensesListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses-rag.mapper.js';
import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { ApiSuccess } from '@/core/types/api-response.types.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import { MANAGER_EXPENSES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';
import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import {
  CreateManagerExpenseDto,
  ManagerExpensesQueryDto,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-dto/manager-accounting-expenses.dto.js';
import { ManagerAccountingExpensesService } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-services/manager-accounting-expenses.service.js';

@ApiTags('Manager Accounting - Expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/accounts/expenses')
export class ManagerAccountingExpensesQueryController {
  constructor(private readonly service: ManagerAccountingExpensesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch expenses and petty cash requests' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  listExpenses(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerExpensesQueryDto,
  ): Promise<ApiSuccess<ManagerAccountingExpenseDomain[]>> {
    return this.service.listExpenses(gymId, query);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export branch expenses as CSV' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  exportCsv(
    @ManagerTenantId() gymId: string | undefined,
    @Query() query: ManagerExpensesQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(gymId, query);
  }
}

@ApiTags('Manager Accounting - Expenses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('MANAGER', 'BRANCH_MANAGER', 'ADMIN')
@Controller('api/v1/manager/accounts/expenses')
export class ManagerAccountingExpensesCommandController {
  constructor(private readonly service: ManagerAccountingExpensesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a branch expense or petty cash voucher' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  createExpense(
    @ManagerTenantId() gymId: string | undefined,
    @Body() dto: CreateManagerExpenseDto,
  ): Promise<ApiSuccess<ManagerAccountingExpenseDomain>> {
    return this.service.createExpense(gymId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft delete a branch expense record' })
  @ApiHeader({ name: 'x-library-id', required: true, description: 'Library (Tenant) UUID' })
  deleteExpense(
    @ManagerTenantId() gymId: string | undefined,
    @Param('id') id: string,
  ): Promise<ApiSuccess<{ id: string; deleted: boolean }>> {
    return this.service.deleteExpense(gymId, id);
  }
}
