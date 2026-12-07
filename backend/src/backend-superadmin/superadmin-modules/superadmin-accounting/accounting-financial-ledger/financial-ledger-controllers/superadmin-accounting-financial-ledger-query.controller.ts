import { Controller, Get, Headers, Query } from '@nestjs/common';
import { SuperadminAccountingFinancialLedgerQueryService } from '../financial-ledger-services/superadmin-accounting-financial-ledger-query.service.ts';

@Controller('superadmin/accounting/financial-ledger')
export class SuperadminAccountingFinancialLedgerQueryController {
  constructor(private readonly queryService: SuperadminAccountingFinancialLedgerQueryService) {}

  @Get('journals')
  listJournals(
    @Headers() headers: Record<string, string | undefined>,
    @Query('libraryId') libraryId?: string,
  ) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.accounting.ledger.view'];
    return this.queryService.listJournals(
      {
        actorId: headers['x-actor-id'] ?? 'superadmin-system',
        roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
        permissions,
      },
      libraryId,
    );
  }
}
