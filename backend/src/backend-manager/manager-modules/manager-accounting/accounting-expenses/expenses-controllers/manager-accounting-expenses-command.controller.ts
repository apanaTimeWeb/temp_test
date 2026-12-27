// RESPONSIBILITY: Command controller for manager branch expenses (Rules 0G, 9, 12, 48, 83, 103, 116).
// FLOW: HTTP POST/DELETE -> ManagerAccountingExpensesCommandController -> Service -> ApiSuccess

import { Body, Controller, Delete, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Req, SetMetadata, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { IdempotencyInterceptor } from '@/backend-manager/manager-core/manager-interceptors/manager-idempotency.interceptor.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_EXPENSES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';
import { CreateManagerExpenseDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-dto/manager-accounting-expenses.dto.js';
import { ManagerAccountingExpensesService } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-services/manager-accounting-expenses.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import type {
  ManagerExpenseDeleteResult,
  ManagerExpensesActorContext,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-types/manager-accounting-expenses.types.js';

interface ManagerCommandRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractVerifiedActor(req?: ManagerCommandRequest): ManagerExpensesActorContext {
  return {
    actorId: req?.tenantContext?.actorId ?? req?.user?.actorId ?? req?.user?.sub,
    branchId: req?.tenantContext?.branchId ?? req?.user?.branchId,
    roles: req?.tenantContext?.roles ?? req?.user?.roles ?? (req?.user?.role ? [req.user.role] : undefined),
    actorRole: req?.tenantContext?.roles?.[0] ?? req?.user?.role ?? req?.user?.roles?.[0],
  };
}

@ApiTags('Manager Accounting - Expenses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
@RequireFeature('manager:accounting-expenses')
@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)
@Controller('api/v1/manager/accounts/expenses')
export class ManagerAccountingExpensesCommandController {
  constructor(private readonly service: ManagerAccountingExpensesService) {}

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Create a branch expense or petty cash voucher' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Expense persisted in PENDING_APPROVAL status' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation error or invalid category/mode' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Active branch not found in authenticated library' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Duplicate expense or voucher conflict' })
  createExpense(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Body() dto: CreateManagerExpenseDto,
  ): Promise<ApiSuccess<ManagerAccountingExpenseDomain>> {
    return this.service.createExpense(libraryId, dto, extractVerifiedActor(req));
  }

  @UseInterceptors(IdempotencyInterceptor)
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUIDv4 idempotency key for safe retries' })
  @ApiParam({ name: 'id', description: 'Expense UUID' })
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.WRITE)
  @ApiOperation({ summary: 'Soft delete a PENDING_APPROVAL branch expense record' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Expense soft-deleted' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid UUID or missing Idempotency-Key' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Expense not found in tenant/branch scope' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Approved/rejected expense cannot be deleted' })
  deleteExpense(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerCommandRequest,
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ApiSuccess<ManagerExpenseDeleteResult>> {
    return this.service.deleteExpense(libraryId, id, extractVerifiedActor(req));
  }
}
