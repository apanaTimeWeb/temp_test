// RESPONSIBILITY: Query controller for manager branch expenses (Rules 9, 12, 48, 83, 116, 117).
// FLOW: HTTP GET -> ManagerAccountingExpensesQueryController -> Service -> ApiSuccess | RAG projection

import { Controller, Get, HttpCode, HttpStatus, Query, Req, SetMetadata, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '@/backend-manager/manager-core/manager-guards/manager-jwt-auth.guard.js';
import { RolesGuard } from '@/backend-manager/manager-core/manager-guards/manager-roles.guard.js';
import { CoreFeatureEntitlementGuard } from '@/core/feature-governance/core-feature-entitlement.guard.js';
import { RequireFeature } from '@/core/feature-governance/core-require-feature.decorator.js';
import { CorePlanCapabilityGuard } from '@/core/feature-governance/core-plan-capability.guard.js';
import { RequirePlanCapability } from '@/core/feature-governance/core-require-plan-capability.decorator.js';
import { ManagerRole, Roles } from '@/backend-manager/manager-core/manager-decorators/manager-roles.decorator.js';
import { ManagerTenantId } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';

import { MANAGER_EXPENSES_RATE_TIERS } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-constants/manager-accounting-expenses.constants.js';
import { ManagerExpensesQueryDto } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-dto/manager-accounting-expenses.dto.js';
import { mapManagerAccountingExpensesListToRag } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-mappers/manager-accounting-expenses-rag.mapper.js';
import { ManagerAccountingExpensesService } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-services/manager-accounting-expenses.service.js';

import type { ApiSuccess } from '@/core/types/api-response.types.js';
import type { ManagerTenantContext } from '@/backend-manager/manager-core/manager-decorators/manager-tenant-id.decorator.js';
import type { ManagerAccountingExpenseDomain } from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-domain/manager-accounting-expenses.domain.js';
import type {
  ManagerExpenseCategoryItem,
  ManagerExpensesActorContext,
  ManagerExpensesExportResult,
} from '@/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-types/manager-accounting-expenses.types.js';

interface ManagerQueryRequest {
  readonly tenantContext?: ManagerTenantContext;
  readonly user?: { branchId?: string; actorId?: string; sub?: string; roles?: string[]; role?: string };
}

function extractActor(req?: ManagerQueryRequest): ManagerExpensesActorContext {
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
export class ManagerAccountingExpensesQueryController {
  constructor(private readonly service: ManagerAccountingExpensesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List branch expenses and petty cash requests' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Paginated branch expenses list' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async listExpenses(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerExpensesQueryDto,
  ): Promise<ApiSuccess<ManagerAccountingExpenseDomain[]> | unknown> {
    const res = await this.service.listExpenses(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAccountingExpensesListToRag(res) : res;
  }

  @Get('categories')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'List active expense categories configured by library Admin' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active expense categories list' })
  async listCategories(
    @ManagerTenantId() libraryId: string | undefined,
    @Query('format') format?: 'json' | 'rag',
  ): Promise<ApiSuccess<ManagerExpenseCategoryItem[]> | unknown> {
    const res = await this.service.listCategories(libraryId);
    return format === 'rag' ? mapManagerAccountingExpensesListToRag(res) : res;
  }

  @Get('branch-context')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.READ)
  @ApiOperation({ summary: 'Get active branch context for expenses creation' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Active branch UUID' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  async getBranchContext(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerExpensesQueryDto,
  ): Promise<ApiSuccess<{ branchId: string | null }> | unknown> {
    const res = await this.service.getBranchContext(libraryId, extractActor(req), query.branchId);
    return query.format === 'rag' ? mapManagerAccountingExpensesListToRag(res) : res;
  }

  @Get('export-csv')
  @UseGuards(CorePlanCapabilityGuard)
  @RequirePlanCapability('exportAccess')
  @HttpCode(HttpStatus.OK)
  @SetMetadata('rateLimitTier', MANAGER_EXPENSES_RATE_TIERS.EXPORT)
  @ApiOperation({ summary: 'Export branch expenses as formula-safe CSV' })
  @ApiResponse({ status: HttpStatus.OK, description: 'CSV export payload' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters' })
  @ApiResponse({ status: HttpStatus.UNAUTHORIZED, description: 'Missing or invalid JWT' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient role or branch scope violation' })
  async exportCsv(
    @ManagerTenantId() libraryId: string | undefined,
    @Req() req: ManagerQueryRequest,
    @Query() query: ManagerExpensesQueryDto,
  ): Promise<ApiSuccess<ManagerExpensesExportResult> | unknown> {
    const res = await this.service.exportCsv(libraryId, query, extractActor(req));
    return query.format === 'rag' ? mapManagerAccountingExpensesListToRag(res) : res;
  }
}
