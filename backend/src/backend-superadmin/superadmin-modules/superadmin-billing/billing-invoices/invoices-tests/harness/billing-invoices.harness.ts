// RESPONSIBILITY: Standalone harness for billing-invoices (offline test execution).
// FLOW: unit tests -> billing-invoices.harness.ts -> seeded in-memory state

import { createBillingInvoicesCoreStubs } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/contracts/core-contracts.stub.js';
import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SuperadminBillingInvoicesFinancialLedgerEntryMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-financial-ledger-entry.mapper.js';
import { SuperadminBillingInvoicesRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-rag.mapper.js';
import { SuperadminBillingInvoicesResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-mappers/superadmin-billing-invoices-response.mapper.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { SuperadminBillingInvoicesAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-authorization.service.js';
import { SuperadminBillingInvoicesCreditNoteIssueService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-credit-note-issue.service.js';
import { SuperadminBillingInvoicesInvoiceCreateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-create.service.js';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-detail-query.service.js';
import { SuperadminBillingInvoicesInvoiceListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-list-query.service.js';
import { SuperadminBillingInvoicesInvoiceUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-invoice-update.service.js';
import { SuperadminBillingInvoicesOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-orchestrator.service.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.js';
import { seedBillingInvoicesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-tests/harness/billing-invoices.seed.js';

import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

export function createBillingInvoicesHarness() {
  const repository = new SuperadminBillingInvoicesSearchRepository();
  seedBillingInvoicesRepository(repository);

  const stubs = createBillingInvoicesCoreStubs();
  const auth = new SuperadminBillingInvoicesAuthorizationService();
  const ledgerMapper = new SuperadminBillingInvoicesFinancialLedgerEntryMapper();
  const responseMapper = new SuperadminBillingInvoicesResponseMapper(ledgerMapper);
  const ragMapper = new SuperadminBillingInvoicesRagMapper();

  const orchestrator = new SuperadminBillingInvoicesOrchestratorService(
    new SuperadminBillingInvoicesInvoiceListQueryService(auth, repository, responseMapper, ragMapper),
    new SuperadminBillingInvoicesInvoiceDetailQueryService(auth, repository, responseMapper),
    new SuperadminBillingInvoicesInvoiceCreateService(
      auth,
      repository,
      responseMapper,
      stubs.idempotency,
      stubs.audit,
      stubs.outbox,
    ),
    new SuperadminBillingInvoicesInvoiceUpdateService(
      auth,
      repository,
      responseMapper,
      stubs.idempotency,
      stubs.audit,
      stubs.outbox,
    ),
    new SuperadminBillingInvoicesCreditNoteIssueService(
      auth,
      repository,
      responseMapper,
      stubs.idempotency,
      stubs.audit,
      stubs.outbox,
    ),
    new SuperadminBillingInvoicesPaymentFailurePolicyUpdateService(
      auth,
      repository,
      stubs.audit,
      stubs.outbox,
    ),
  );

  const superadminActor: SuperadminBillingActorContext = {
    actorId: '00000000-0000-4000-8000-000000000021',
    sessionId: '00000000-0000-4000-8000-000000000022',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_BILLING_INVOICES_PERMISSIONS),
    requestId: '00000000-0000-4000-8000-000000000023',
  };

  return {
    orchestrator,
    repository,
    stubs,
    superadminActor,
  };
}
