// RESPONSIBILITY: Query & Command controllers for manager branch expenses (Rule 48).
// FLOW: HTTP request -> ManagerAccountingExpensesQueryController -> ManagerAccountingExpensesService -> response envelope

import { Controller, Get, HttpCode, HttpStatus, Query, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { mapManagerAccountingExpensesListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses-rag.mapper.js';
import { MANAGER_EXPENSES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';
import { ManagerExpensesQueryDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-dto/manager-accounting-expenses.dto.js';
import { ManagerAccountingExpensesService } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-services/manager-accounting-expenses.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';

@ApiTags('Manager Accounting - Expenses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/accounts/expenses')
export class ManagerAccountingExpensesQueryController {
  constructor(private readonly service: ManagerAccountingExpensesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch expenses and petty cash requests' })
  async listExpenses(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerExpensesQueryDto,
  ): Promise<ApiSuccess<ManagerAccountingExpenseDomain[]> | unknown> {
    const res = await this.service.listExpenses(libraryId, query);
    if (query.format === 'rag') {
      return mapManagerAccountingExpensesListToRag(res.data);
    }
    return res;
  }

  @Get('branch-context')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active branch context for expenses creation' })
  getBranchContext(
    @ManagerTenantId() libraryId: string | undefined,
  ): Promise<ApiSuccess<{ branchId: string | null }>> {
    return this.service.getBranchContext(libraryId);
  }

  @Get('export-csv')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Export branch expenses as CSV' })
  exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Query() query: ManagerExpensesQueryDto,
  ): Promise<ApiSuccess<{ filename: string; csv: string; count: number }>> {
    return this.service.exportCsv(libraryId, query);
  }
}
