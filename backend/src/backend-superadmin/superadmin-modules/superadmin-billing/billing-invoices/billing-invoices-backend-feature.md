---
feature: "superadmin_billing-invoices"
owner_role: "superadmin"
module_version: "0.0.0"
api_contract_source: "billing-invoices-backend-contract.md"
last_verified_date: "2026-12-05"
last_verified_commit: "0c7138814e9d301381774c693a5d186553a947c2"
documentation_status: "STRUCTURAL_DRAFT"
portability_score: "NOT_VERIFIED"
---

# billing-invoices backend feature map

PARTIALLY_COMPLIANT — draft entity, mapper, service and repository source implemented; seven mock tests passed; no release certification.

## 1. Scope and Non-Scope
Frontend route: `app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api.ts

Relevant client functions: fetchSuperadminBillingInvoices, createSuperadminBillingInvoice, updateSuperadminBillingInvoice.

Existing invoice API owner; transactions and outstanding reports derive from the same invoice data.

## 2. Sub-Module Directory & Component Inventory
- `AI_REPAIR_SCOPE.md`
- `billing-invoices-backend-contract.md`
- `billing-invoices-backend-feature.md`
- `billing-invoices-backend-forbidden.md`
- `billing-invoices.module.ts`
- `contracts/core-contracts.stub.ts`
- `invoices-constants/superadmin-billing-invoices-constants.ts`
- `invoices-constants/superadmin-billing-invoices-events.constants.ts`
- `invoices-controllers/superadmin-billing-invoices-command.controller.ts`
- `invoices-controllers/superadmin-billing-invoices-query.controller.ts`
- `invoices-domain/superadmin-billing-invoices-financial-ledger-entry.domain.ts`
- `invoices-domain/superadmin-billing-invoices-invoice.domain.ts`
- `invoices-domain/superadmin-billing-invoices-read-model.domain.ts`
- `invoices-dto/superadmin-billing-invoices-command-response.dto.ts`
- `invoices-dto/superadmin-billing-invoices-credit-note-issue-request.dto.ts`
- `invoices-dto/superadmin-billing-invoices-filter.dto.ts`
- `invoices-dto/superadmin-billing-invoices-invoice-create-request.dto.ts`
- `invoices-dto/superadmin-billing-invoices-invoice-detail-response.dto.ts`
- `invoices-dto/superadmin-billing-invoices-invoice-list-response.dto.ts`
- `invoices-dto/superadmin-billing-invoices-invoice-update-request.dto.ts`
- `invoices-dto/superadmin-billing-invoices-payment-failure-policy-update-request.dto.ts`
- `invoices-exceptions/superadmin-billing-invoices-exceptions.ts`
- `invoices-locales/en/superadmin-billing-invoices-errors.json`
- `invoices-locales/en/superadmin-billing-invoices-messages.json`
- `invoices-locales/hi/superadmin-billing-invoices-errors.json`
- `invoices-locales/hi/superadmin-billing-invoices-messages.json`
- `invoices-mappers/superadmin-billing-invoices-financial-ledger-entry.mapper.ts`
- `invoices-mappers/superadmin-billing-invoices-invoice.mapper.ts`
- `invoices-mappers/superadmin-billing-invoices-rag.mapper.ts`
- `invoices-mappers/superadmin-billing-invoices-response.mapper.ts`
- `invoices-migrations/.gitkeep`
- `invoices-repositories/superadmin-billing-invoices-financial-ledger-entry.entity.ts`
- `invoices-repositories/superadmin-billing-invoices-invoice.entity.ts`
- `invoices-repositories/superadmin-billing-invoices-read.repository.ts`
- `invoices-repositories/superadmin-billing-invoices-search.repository.ts`
- `invoices-repositories/superadmin-billing-invoices-write.repository.ts`
- `invoices-services/superadmin-billing-invoices-authorization.service.ts`
- `invoices-services/superadmin-billing-invoices-credit-note-issue.service.ts`
- `invoices-services/superadmin-billing-invoices-invoice-create.service.ts`
- `invoices-services/superadmin-billing-invoices-invoice-detail-query.service.ts`
- `invoices-services/superadmin-billing-invoices-invoice-list-query.service.ts`
- `invoices-services/superadmin-billing-invoices-invoice-update.service.ts`
- `invoices-services/superadmin-billing-invoices-orchestrator.service.ts`
- `invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.ts`
- `invoices-tests/fixtures/mock-scenarios.ts`
- `invoices-tests/harness/billing-invoices.harness.ts`
- `invoices-tests/harness/billing-invoices.seed.ts`
- `invoices-tests/integration/superadmin-billing-invoices-authorization.integration.spec.ts`
- `invoices-tests/integration/superadmin-billing-invoices-frontend-contract.integration.spec.ts`
- `invoices-tests/integration/superadmin-billing-invoices-idempotency.integration.spec.ts`
- `invoices-tests/integration/superadmin-billing-invoices-scope-isolation.integration.spec.ts`
- `invoices-tests/unit/superadmin-billing-invoices-authorization.service.spec.ts`
- `invoices-tests/unit/superadmin-billing-invoices-command-workflows.spec.ts`
- `invoices-tests/unit/superadmin-billing-invoices-query-workflows.spec.ts`
- `invoices-tests/unit/superadmin-billing-invoices-response.mapper.spec.ts`
- `invoices-types/superadmin-billing-invoices-types.ts`
- `required-core-contracts.json`
- `superadmin-billing-invoices-collection.json`
- `superadmin-billing-invoices-dependencies.md`

## 3. Controller & Endpoint Inventory
Frontend route: `app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api.ts

Relevant client functions: fetchSuperadminBillingInvoices, createSuperadminBillingInvoice, updateSuperadminBillingInvoice.

Existing invoice API owner; transactions and outstanding reports derive from the same invoice data.
No server endpoint registered.

## 4. Frozen API Contract
Rule 67: NOT_VERIFIED; frontend functions are evidence, not a frozen server contract.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
NOT_VERIFIED; implementation evidence required.

## 6. Query & Mutation Flow / Key Sequences
NOT_VERIFIED; implementation evidence required.

## 7. Permissions, RBAC & Tenant Isolation Rules
NOT_VERIFIED; implementation evidence required.

## 8. Data and State Architecture
Rule 39A/39B: no authoritative table ownership or DDL approved.

## 9. Repository Layer & Query Methods
NOT_VERIFIED; implementation evidence required.

## 10. Caching Strategy & Redis Key Registry
NOT_VERIFIED; implementation evidence required.

## 11. Event Emitter & Consumer Registry
NOT_VERIFIED; implementation evidence required.

## 12. Background Jobs & Distributed Queue Tasks
NOT_VERIFIED; implementation evidence required.

## 13. Concurrency, Locks & Idempotency Rules
NOT_VERIFIED; implementation evidence required.

## 14. Error & Exception Registry
NOT_VERIFIED; implementation evidence required.

## 15. Security, PII & Audit Logging Requirements
NOT_VERIFIED; implementation evidence required.

## 16. Approved External & Infrastructure Dependencies
NOT_VERIFIED; implementation evidence required.

## 17. File Responsibility Map & Architecture Exceptions
NOT_VERIFIED; implementation evidence required.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
Existing invoice API owner; transactions and outstanding reports derive from the same invoice data.
Domain approval and host contracts remain pending.

## 19. Rule Compliance Checklist (35+ Verification Items)
PARTIALLY_COMPLIANT for path structure only; implementation and release gates NOT_VERIFIED.

## 20. Standalone Run, Mock & Test Harness
Harness must use pg-mem, Testcontainers PostgreSQL or a mocked DataSource. Eight canonical scenarios: ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT. Harness and tests NOT_RUN.

## 21. Module Portability & Host Integration Guide
No independent bootstrap or sibling imports. Host integration and compilation NOT_VERIFIED.

## 22. Deliverables & Version History
### Sub-module self-audit & ZIP compliance gate
- [ ] All ten required self-audit gates verified (not executed).
- [ ] 14/14 release verification (not executed).

### Version changelog
| Version | Date | Change |
|---|---|---|
| 0.0.0 | 2026-12-05 | Structural reconciliation; no release or implementation claim. |

## Phase 6 continuation — internal draft persistence and archive reconciliation
- Actual owner-local read/write repositories, draft create service and typed authorization/transaction ports; no public API or NestJS registration. Shared platform idempotency adapter uses existing MASTER_DB idempotency_keys, INSERT ON CONFLICT, SELECT FOR UPDATE and one transaction with draft header/line writes; unchanged key/fingerprint replays id/revision, changed payload conflicts, rollback removes reservation. No new table/migration. Canonical lowercase library UUID; explicit library and subscription predicates, exact currency policy via host port; no direct sibling mutation/import. Host must supply verified signed-principal authorization and supported ISO currencies; do not use request headers, fake adapters, or client-submitted payment/issued state.
- Original library-frotnend.zip re-opened: billing adapter lines 13,17–34,108–134 declares GET/POST/PUT and writes invoiceNumber/paymentStatus/issuedAt, no explicit libraryId; URL config lines 20–25 gives /api/v1/superadmin/billing/invoices and /:id. Current repository adapter disabled. Original client tax fallback lines 58–60 is not authoritative. Record SOURCE_CONFLICT / CONTRACT_CONFLICT, not CONTRACT_MISSING for known client declarations. Original member-invoice/receipt aliases need distinction from SaaS platform invoices. Do not re-enable frontend.
- Rule 39A (lines 2358–2363), Rule 39B (2365–2368), Rule 119 (4183–4190) and Accounting ownership (2252): ledger_accounts/journals/entries deferred because R3 proposes a master core ledger without gym_id while the normative ledger_entries example is TENANT_DB. No superadmin Accounting domain in original ZIP. Proposed distinct platform SaaS accounting vs tenant accounting owner and chart recorded in backend/database-architecture/entity-phase1/phase6/draft-persistence-verification.json; no unapproved owner or posting schema. Provider/credit-note/issuance authority remains blocked.
- Local verification: 8 exact Git blob hashes matched; 6 TS files transpiled with syntax diagnostics only, 7/7 mock port tests passed on Node 22.16.0. No full semantic typecheck, TypeORM, Jest, live PostgreSQL or NestJS runtime. Build then run npm run test:phase6-draft-persistence and npm run test:core-idempotency-transaction. New test:phase6-draft-postgres uses LIBRARY_INVOICE_DRAFT_TEST_DB and explicit empty disposable DB/TLS opt-in. Test source written not run.
