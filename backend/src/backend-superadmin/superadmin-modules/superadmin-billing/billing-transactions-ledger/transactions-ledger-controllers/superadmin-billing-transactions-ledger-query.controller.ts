// RESPONSIBILITY: HTTP boundary of billing-transactions-ledger: serves GET /superadmin/billing/transactions-ledger; verifies the actor via guards and delegates to SuperadminBillingTransactionsLedgerQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminBillingTransactionsLedgerQueryController -> SuperadminBillingTransactionsLedgerQueryService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import {
  SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION,
  SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.js';
import { SuperadminBillingTransactionsLedgerQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-services/superadmin-billing-transactions-ledger-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - billing-transactions-ledger')
@Controller([SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_ROUTE_PREFIX, `api/v1/${SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_ROUTE_PREFIX}`])
export class SuperadminBillingTransactionsLedgerQueryController {
  constructor(
    private readonly queryService: SuperadminBillingTransactionsLedgerQueryService,
  ) {}

  @ApiOperation({ summary: 'GET billing-transactions-ledger (root)' })
  @Get()
  getProjection(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.queryService.execute(resolveVerifiedSuperadminActor(req));
  }
}
