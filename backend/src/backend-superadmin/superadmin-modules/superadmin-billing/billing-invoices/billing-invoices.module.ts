import { Module } from '@nestjs/common';
import { SuperadminBillingInvoicesCommandController } from './invoices-controllers/superadmin-billing-invoices-command.controller.ts';
import { SuperadminBillingInvoicesQueryController } from './invoices-controllers/superadmin-billing-invoices-query.controller.ts';
import { SuperadminBillingInvoicesFinancialLedgerEntryMapper } from './invoices-mappers/superadmin-billing-invoices-financial-ledger-entry.mapper.ts';
import { SuperadminBillingInvoicesRagMapper } from './invoices-mappers/superadmin-billing-invoices-rag.mapper.ts';
import { SuperadminBillingInvoicesResponseMapper } from './invoices-mappers/superadmin-billing-invoices-response.mapper.ts';
import { SuperadminBillingInvoicesSearchRepository } from './invoices-repositories/superadmin-billing-invoices-search.repository.ts';
import { SuperadminBillingInvoicesAuthorizationService } from './invoices-services/superadmin-billing-invoices-authorization.service.ts';
import { SuperadminBillingInvoicesCreditNoteIssueService } from './invoices-services/superadmin-billing-invoices-credit-note-issue.service.ts';
import { SuperadminBillingInvoicesInvoiceCreateService } from './invoices-services/superadmin-billing-invoices-invoice-create.service.ts';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from './invoices-services/superadmin-billing-invoices-invoice-detail-query.service.ts';
import { SuperadminBillingInvoicesInvoiceListQueryService } from './invoices-services/superadmin-billing-invoices-invoice-list-query.service.ts';
import { SuperadminBillingInvoicesInvoiceUpdateService } from './invoices-services/superadmin-billing-invoices-invoice-update.service.ts';
import { SuperadminBillingInvoicesOrchestratorService } from './invoices-services/superadmin-billing-invoices-orchestrator.service.ts';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from './invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.ts';

@Module({
  controllers: [
    SuperadminBillingInvoicesQueryController,
    SuperadminBillingInvoicesCommandController,
  ],
  providers: [
    SuperadminBillingInvoicesSearchRepository,
    SuperadminBillingInvoicesFinancialLedgerEntryMapper,
    SuperadminBillingInvoicesResponseMapper,
    SuperadminBillingInvoicesRagMapper,
    SuperadminBillingInvoicesAuthorizationService,
    SuperadminBillingInvoicesInvoiceListQueryService,
    SuperadminBillingInvoicesInvoiceDetailQueryService,
    SuperadminBillingInvoicesInvoiceCreateService,
    SuperadminBillingInvoicesInvoiceUpdateService,
    SuperadminBillingInvoicesCreditNoteIssueService,
    SuperadminBillingInvoicesPaymentFailurePolicyUpdateService,
    SuperadminBillingInvoicesOrchestratorService,
  ],
  exports: [
    SuperadminBillingInvoicesOrchestratorService,
    SuperadminBillingInvoicesSearchRepository,
  ],
})
export class BillingInvoicesModule {}
