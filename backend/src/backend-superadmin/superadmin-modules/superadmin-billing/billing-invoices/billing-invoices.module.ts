// RESPONSIBILITY: NestJS module wiring for billing-invoices: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> BillingInvoicesModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminBillingInvoicesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-controllers/superadmin-billing-invoices-command.controller.js';
import { SuperadminBillingInvoicesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-controllers/superadmin-billing-invoices-query.controller.js';
import { SuperadminBillingInvoicesFinancialLedgerEntryMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-financial-ledger-entry.mapper.js';
import { SuperadminBillingInvoicesRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-rag.mapper.js';
import { SuperadminBillingInvoicesResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-response.mapper.js';
import { SuperadminBillingInvoicesAutoGenerateRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-auto-generate.repository.js';
import { SuperadminBillingInvoicesCreditNoteAndPaymentRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-credit-note-and-payment.repository.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { SuperadminBillingInvoicesAutoGenerateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-auto-generate.service.js';
import { SuperadminBillingInvoicesAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-authorization.service.js';
import { SuperadminBillingInvoicesCreditNoteIssueService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-credit-note-issue.service.js';
import { SuperadminBillingInvoicesInvoiceCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-create.service.js';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-detail-query.service.js';
import { SuperadminBillingInvoicesInvoiceListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-list-query.service.js';
import { SuperadminBillingInvoicesInvoiceUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-update.service.js';
import { SuperadminBillingInvoicesOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-orchestrator.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';

@Module({
  controllers: [
    SuperadminBillingInvoicesQueryController,
    SuperadminBillingInvoicesCommandController,
  ],
  providers: [
    SuperadminBillingInvoicesSearchRepository,
    SuperadminBillingInvoicesCreditNoteAndPaymentRepository,
    SuperadminBillingInvoicesAutoGenerateRepository,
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
    SuperadminBillingInvoicesAutoGenerateService,
    SuperadminBillingInvoicesOrchestratorService,
  ],
  exports: [
    SuperadminBillingInvoicesOrchestratorService,
    SuperadminBillingInvoicesSearchRepository,
  ],
})
export class BillingInvoicesModule {}
