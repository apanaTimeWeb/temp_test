// RESPONSIBILITY: HTTP boundary of billing-transactions-ledger with DTO validation, OpenAPI metadata, and ?format=rag projection.
// FLOW: HTTP request -> SuperadminJwtAuthGuard -> SuperadminRolesGuard -> SuperadminValidationPipe -> SuperadminBillingTransactionsLedgerQueryController -> SuperadminBillingTransactionsLedgerQueryService

import { Controller, Get, HttpStatus, Query, Req, UseGuards, UsePipes } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.js';
import { SuperadminBillingTransactionsLedgerFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-dto/superadmin-billing-transactions-ledger-filter.dto.js';
import { SuperadminBillingTransactionsLedgerProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-dto/superadmin-billing-transactions-ledger-projection-response.dto.js';
import { SuperadminBillingTransactionsLedgerRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-mappers/superadmin-billing-transactions-ledger-rag.mapper.js';
import { SuperadminBillingTransactionsLedgerQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-services/superadmin-billing-transactions-ledger-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiTags('Superadmin - billing-transactions-ledger')
@Controller([
  SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_ROUTE_PREFIX}`,
])
export class SuperadminBillingTransactionsLedgerQueryController {
  constructor(
    private readonly queryService: SuperadminBillingTransactionsLedgerQueryService,
  ) {}

  @ApiOperation({ summary: 'GET billing-transactions-ledger (root)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Transactions ledger projection (or RAG document when ?format=rag).',
    type: SuperadminBillingTransactionsLedgerProjectionResponseDto,
  })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid query parameters.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Insufficient superadmin permissions.' })
  @Get()
  async getProjection(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query() filter: SuperadminBillingTransactionsLedgerFilterDto,
  ): Promise<
    | SuperadminBillingTransactionsLedgerProjectionResponseDto
    | { format: 'rag'; module: string; total: number; document: string }
  > {
    const result = await this.queryService.execute(resolveVerifiedSuperadminActor(req), filter);
    if (filter?.format === 'rag') {
      return SuperadminBillingTransactionsLedgerRagMapper.toRagDocument([
        result.projection as unknown as Record<string, unknown>,
      ]);
    }
    return result;
  }
}
