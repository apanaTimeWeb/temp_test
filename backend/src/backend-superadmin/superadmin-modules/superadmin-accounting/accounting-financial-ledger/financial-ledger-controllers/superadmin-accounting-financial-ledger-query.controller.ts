// RESPONSIBILITY: HTTP boundary of accounting-financial-ledger: serves GET /superadmin/accounting/financial-ledger/journals; verifies the actor via guards and delegates to SuperadminAccountingFinancialLedgerQueryService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminAccountingFinancialLedgerQueryController -> SuperadminAccountingFinancialLedgerQueryService -> response envelope

import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';

import { SuperadminAccountingFinancialLedgerQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/financial-ledger-services/superadmin-accounting-financial-ledger-query.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - accounting-financial-ledger')
@Controller(['superadmin/accounting/financial-ledger', 'api/v1/superadmin/accounting/financial-ledger'])
export class SuperadminAccountingFinancialLedgerQueryController {
  constructor(private readonly queryService: SuperadminAccountingFinancialLedgerQueryService) {}

  @ApiOperation({ summary: 'GET accounting-financial-ledger (journals)' })
  @Get('journals')
  listJournals(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('libraryId') libraryId?: string,
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.queryService.listJournals(
      resolveVerifiedSuperadminActor(req),
      libraryId,
    );
  }
}
