import { createBillingInvoicesCoreStubs } from '../../contracts/core-contracts.stub.ts';
import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '../../invoices-constants/superadmin-billing-invoices-constants.ts';
import { SuperadminBillingInvoicesFinancialLedgerEntryMapper } from '../../invoices-mappers/superadmin-billing-invoices-financial-ledger-entry.mapper.ts';
import { SuperadminBillingInvoicesRagMapper } from '../../invoices-mappers/superadmin-billing-invoices-rag.mapper.ts';
import { SuperadminBillingInvoicesResponseMapper } from '../../invoices-mappers/superadmin-billing-invoices-response.mapper.ts';
import { SuperadminBillingInvoicesSearchRepository } from '../../invoices-repositories/superadmin-billing-invoices-search.repository.ts';
import { SuperadminBillingInvoicesAuthorizationService } from '../../invoices-services/superadmin-billing-invoices-authorization.service.ts';
import { SuperadminBillingInvoicesCreditNoteIssueService } from '../../invoices-services/superadmin-billing-invoices-credit-note-issue.service.ts';
import { SuperadminBillingInvoicesInvoiceCreateService } from '../../invoices-services/superadmin-billing-invoices-invoice-create.service.ts';
import { SuperadminBillingInvoicesInvoiceDetailQueryService } from '../../invoices-services/superadmin-billing-invoices-invoice-detail-query.service.ts';
import { SuperadminBillingInvoicesInvoiceListQueryService } from '../../invoices-services/superadmin-billing-invoices-invoice-list-query.service.ts';
import { SuperadminBillingInvoicesInvoiceUpdateService } from '../../invoices-services/superadmin-billing-invoices-invoice-update.service.ts';
import { SuperadminBillingInvoicesOrchestratorService } from '../../invoices-services/superadmin-billing-invoices-orchestrator.service.ts';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateService } from '../../invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.ts';
import type { SuperadminBillingActorContext } from '../../invoices-types/superadmin-billing-invoices-types.ts';
import { seedBillingInvoicesRepository } from './billing-invoices.seed.ts';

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
