---
feature: "superadmin-billing-invoices"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "billing-invoices-backend-contract.md"
last_verified_date: "2026-12-10"
last_verified_commit: "WORKING_TREE"
documentation_status: "GENERATED_FROM_SOURCE_SCAN"
portability_score: "NOT_CERTIFIED (14-Gate matrix not executed)"
---

# Superadmin billing-invoices Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 7 HTTP routes under `/api/v1/superadmin/billing/invoices`: `POST /api/v1/superadmin/billing/invoices`, `PATCH /api/v1/superadmin/billing/invoices/:invoiceId`, `POST /api/v1/superadmin/billing/invoices/credit-notes`, `PUT /api/v1/superadmin/billing/invoices/failure-policy`, `GET /api/v1/superadmin/billing/invoices`, `GET /api/v1/superadmin/billing/invoices/failure-policy`, `GET /api/v1/superadmin/billing/invoices/:invoiceId`
- **In-Scope**: Business services `SuperadminBillingInvoicesAuthorizationService`, `SuperadminBillingInvoicesCreditNoteIssueService`, `SuperadminBillingInvoicesDraftCreateService`, `SuperadminBillingInvoicesInvoiceCreateService`, `SuperadminBillingInvoicesInvoiceDetailQueryService`, `SuperadminBillingInvoicesInvoiceListQueryService`, `SuperadminBillingInvoicesInvoiceUpdateService`, `SuperadminBillingInvoicesOrchestratorService`, `SuperadminBillingInvoicesPaymentFailurePolicyUpdateService` and repositories `SuperadminBillingInvoicesPromotionBasisRepository`, `SuperadminBillingInvoicesReadRepository`, `SuperadminBillingInvoicesSearchRepository`, `SuperadminBillingInvoicesWriteRepository`; owned tables `superadmin_billing_credit_notes`, `superadmin_billing_invoice_items`, `superadmin_billing_invoices`, `superadmin_billing_payment_receipts`.
- **In-Scope**: Permission codes `superadmin.billing.invoices.view`, `superadmin.billing.invoices.detail`, `superadmin.billing.invoices.create`, `superadmin.billing.invoices.update`, `superadmin.billing.invoices.credit_note.issue`, `superadmin.billing.invoices.failure_policy.update`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency and response envelope are host/superadmin-core concerns; sibling sub-modules `billing-outstanding-revenue-reports`, `billing-transactions-ledger` are never imported (events only, Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `billing-invoices.module.ts` | module | NestJS module wiring for billing-invoices: registers its controllers, services, repositories and mappers. |
| `contracts/core-contracts.stub.ts` | stub | Ambient host-contract stubs for offline compilation/tests of billing-invoices (Rule 0A.2 item 7). |
| `invoices-constants/superadmin-billing-invoices-constants.ts` | constants | Route prefix, permission codes, limits and event names for billing-invoices. |
| `invoices-constants/superadmin-billing-invoices-events.constants.ts` | constants | Route prefix, permission codes, limits and event names for billing-invoices. |
| `invoices-controllers/superadmin-billing-invoices-command.controller.ts` | controller | HTTP boundary of billing-invoices: serves POST /superadmin/billing/invoices, PATCH /superadmin/billing/invoices/:invoiceId, POST /superadmin/billing/invoices/credit-notes, PUT /superadmin/billing/invoices/failure-policy; verifies the actor via guards and delegates to SuperadminBillingInvoicesInvoiceCreateService, SuperadminBillingInvoicesInvoiceUpdateService, SuperadminBillingInvoicesCreditNoteIssueService, SuperadminBillingInvoicesPaymentFailurePolicyUpdateService (no business logic or SQL). |
| `invoices-controllers/superadmin-billing-invoices-query.controller.ts` | controller | HTTP boundary of billing-invoices: serves GET /superadmin/billing/invoices, GET /superadmin/billing/invoices/failure-policy, GET /superadmin/billing/invoices/:invoiceId; verifies the actor via guards and delegates to SuperadminBillingInvoicesInvoiceListQueryService, SuperadminBillingInvoicesInvoiceDetailQueryService, SuperadminBillingInvoicesPaymentFailurePolicyUpdateService (no business logic or SQL). |
| `invoices-domain/superadmin-billing-invoices-draft-persistence.domain.ts` | domain | Internal draft-only ports. These are not public API or authenticated host claims. |
| `invoices-domain/superadmin-billing-invoices-financial-evidence.domain.ts` | domain | Validate proposed immutable financial evidence, without verifying provider/legal authority. |
| `invoices-domain/superadmin-billing-invoices-financial-ledger-entry.domain.ts` | domain | Framework-free domain rules/models for billing-invoices (financial ledger entry). |
| `invoices-domain/superadmin-billing-invoices-invoice.domain.ts` | domain | Pure owner-local draft aggregate arithmetic; no payment or legal issuance. |
| `invoices-domain/superadmin-billing-invoices-read-model.domain.ts` | domain | Framework-free domain rules/models for billing-invoices (read model). |
| `invoices-dto/superadmin-billing-invoices-command-response.dto.ts` | dto | Request/response contract for billing-invoices (command response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `invoices-dto/superadmin-billing-invoices-credit-note-issue-request.dto.ts` | dto | Request/response contract for billing-invoices (credit note issue request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `invoices-dto/superadmin-billing-invoices-filter.dto.ts` | dto | Request/response contract for billing-invoices (filter); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `invoices-dto/superadmin-billing-invoices-invoice-create-request.dto.ts` | dto | Request/response contract for billing-invoices (invoice create request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `invoices-dto/superadmin-billing-invoices-invoice-detail-response.dto.ts` | dto | Request/response contract for billing-invoices (invoice detail response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `invoices-dto/superadmin-billing-invoices-invoice-list-response.dto.ts` | dto | Request/response contract for billing-invoices (invoice list response); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `invoices-dto/superadmin-billing-invoices-invoice-update-request.dto.ts` | dto | Request/response contract for billing-invoices (invoice update request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `invoices-dto/superadmin-billing-invoices-payment-failure-policy-update-request.dto.ts` | dto | Request/response contract for billing-invoices (payment failure policy update request); validated at the HTTP/service boundary and local to this sub-module (WET). |
| `invoices-exceptions/superadmin-billing-invoices-exceptions.ts` | exception | Typed exception classes and error codes for billing-invoices. |
| `invoices-mappers/superadmin-billing-invoices-financial-ledger-entry.mapper.ts` | mapper | Pure mapping for billing-invoices (financial ledger entry); no I/O, no framework state (Rule 89). |
| `invoices-mappers/superadmin-billing-invoices-invoice.mapper.ts` | mapper | Owner-local persistence/domain mapping; never expose ORM relation or payment data. |
| `invoices-mappers/superadmin-billing-invoices-rag.mapper.ts` | mapper | Pure mapping for billing-invoices (rag); no I/O, no framework state (Rule 89). |
| `invoices-mappers/superadmin-billing-invoices-response.mapper.ts` | mapper | Pure mapping for billing-invoices (response); no I/O, no framework state (Rule 89). |
| `invoices-migrations/1796476400002-SuperadminBillingInvoices-CreateDraftInvoices.ts` | migration | Additive transactional MASTER_DB migration; no production invocation. |
| `invoices-migrations/1796476800001-SuperadminBillingInvoices-CreateConditionalFinancialEvidence.ts` | migration | Conditional evidence schema; NOT registered in active migration stream until approved activation. |
| `invoices-migrations/1796479600009-SuperadminBillingInvoices-AddBillingCycleAndIndexes.ts` | migration | ADDITIVE / guarded reversible MASTER_DB migration adding billing_cycle and active query indexes to superadmin_billing_invoices. |
| `invoices-repositories/superadmin-billing-invoices-credit-note.entity.ts` | entity | Conditional immutable platform billing evidence; no payment/refund/issuance authority. |
| `invoices-repositories/superadmin-billing-invoices-invoice-line-item.entity.ts` | entity | Owner-local MASTER_DB draft invoice persistence; no issuance/payment authority. |
| `invoices-repositories/superadmin-billing-invoices-invoice.entity.ts` | entity | Owner-local MASTER_DB draft invoice persistence; no issuance/payment authority. |
| `invoices-repositories/superadmin-billing-invoices-payment-receipt.entity.ts` | entity | Conditional immutable platform billing evidence; no payment/refund/issuance authority. |
| `invoices-repositories/superadmin-billing-invoices-promotion-basis.repository.ts` | repository | Owner-local persisted draft evidence for advisory promotion quotes. No posting or eligibility grant. |
| `invoices-repositories/superadmin-billing-invoices-read.repository.ts` | repository | Owner-local draft read; no direct sibling repository imports or public API. |
| `invoices-repositories/superadmin-billing-invoices-search.repository.ts` | repository | Persistence layer for billing-invoices (search): parameterized data access on superadmin_billing_invoices_records, superadmin_billing_failure_policies; ORM rows never leave this layer (Rule 89). |
| `invoices-repositories/superadmin-billing-invoices-write.repository.ts` | repository | Persist validated draft header+lines inside host-owned idempotent transaction; no issuance. |
| `invoices-services/superadmin-billing-invoices-authorization.service.ts` | service | Application service for billing-invoices (authorization): orchestrates domain rules; owns no SQL (Rule 7). |
| `invoices-services/superadmin-billing-invoices-credit-note-issue.service.ts` | service | Application service for billing-invoices (credit note issue): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper, BillingInvoicesIdempotencyPort, BillingInvoicesAuditPort, BillingInvoicesOutboxPort; owns no SQL (Rule 7). |
| `invoices-services/superadmin-billing-invoices-draft-create.service.ts` | service | Internal draft command; authorization and idempotency precede owner-local persistence. |
| `invoices-services/superadmin-billing-invoices-invoice-create.service.ts` | service | Application service for billing-invoices (invoice create): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper, BillingInvoicesIdempotencyPort, BillingInvoicesAuditPort, BillingInvoicesOutboxPort; owns no SQL (Rule 7). |
| `invoices-services/superadmin-billing-invoices-invoice-detail-query.service.ts` | service | Application service for billing-invoices (invoice detail query): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper; owns no SQL (Rule 7). |
| `invoices-services/superadmin-billing-invoices-invoice-list-query.service.ts` | service | Application service for billing-invoices (invoice list query): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper, SuperadminBillingInvoicesRagMapper; owns no SQL (Rule 7). |
| `invoices-services/superadmin-billing-invoices-invoice-update.service.ts` | service | Application service for billing-invoices (invoice update): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, SuperadminBillingInvoicesResponseMapper, BillingInvoicesIdempotencyPort, BillingInvoicesAuditPort, BillingInvoicesOutboxPort; owns no SQL (Rule 7). |
| `invoices-services/superadmin-billing-invoices-orchestrator.service.ts` | service | Application service for billing-invoices (orchestrator): orchestrates SuperadminBillingInvoicesInvoiceListQueryService, SuperadminBillingInvoicesInvoiceDetailQueryService, SuperadminBillingInvoicesInvoiceCreateService, SuperadminBillingInvoicesInvoiceUpdateService, SuperadminBillingInvoicesCreditNoteIssueService, SuperadminBillingInvoicesPaymentFailurePolicyUpdateService; owns no SQL (Rule 7). |
| `invoices-services/superadmin-billing-invoices-payment-failure-policy-update.service.ts` | service | Application service for billing-invoices (payment failure policy update): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, BillingInvoicesAuditPort, BillingInvoicesOutboxPort; owns no SQL (Rule 7). |
| `invoices-types/superadmin-billing-invoices-types.ts` | types | Type definitions for billing-invoices. |

Structural placeholders (STRUCTURAL_SCAFFOLD_ONLY / STRUCTURAL_RESERVATION_ONLY, not executable): **1** files.

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminBillingInvoicesCommandController.create` | POST | `/api/v1/superadmin/billing/invoices` | POST billing-invoices (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminBillingInvoicesCommandController.update` | PATCH | `/api/v1/superadmin/billing/invoices/:invoiceId` | PATCH billing-invoices (:invoiceId) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminBillingInvoicesCommandController.issueCreditNote` | POST | `/api/v1/superadmin/billing/invoices/credit-notes` | POST billing-invoices (credit-notes) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminBillingInvoicesCommandController.updateFailurePolicy` | PUT | `/api/v1/superadmin/billing/invoices/failure-policy` | PUT billing-invoices (failure-policy) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminBillingInvoicesQueryController.list` | GET | `/api/v1/superadmin/billing/invoices` | GET billing-invoices (root) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminBillingInvoicesQueryController.getFailurePolicy` | GET | `/api/v1/superadmin/billing/invoices/failure-policy` | GET billing-invoices (failure-policy) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |
| `SuperadminBillingInvoicesQueryController.detail` | GET | `/api/v1/superadmin/billing/invoices/:invoiceId` | GET billing-invoices (:invoiceId) | SuperadminJwtAuthGuard, SuperadminRolesGuard | UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN |

## 4. Frozen API Contract
### Request Shapes
| Endpoint | Validated input (from DTO schemas imported by the handling service) | Idempotency |
|---|---|---|
| `POST /api/v1/superadmin/billing/invoices` | body: SuperadminBillingInvoicesCreateRequestSchema(invoiceId, tenant, legalName, billingAddress, cityStatePin, gst, subtotal, discount, taxType, method, status, billingCycle, email, phone, libraryId, gateway); SuperadminBillingInvoicesInvoiceCreateRequestDto(legalName, billingAddress, cityStatePin, gst, email, phone, libraryId, gateway); SuperadminBillingInvoicesCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `PATCH /api/v1/superadmin/billing/invoices/:invoiceId` | body: SuperadminBillingInvoicesUpdateRequestSchema(status, paidAmount, method, gateway, failureReason, webhookVerified, expectedRevision); SuperadminBillingInvoicesInvoiceUpdateRequestDto(status, paidAmount, method, gateway, failureReason, webhookVerified, expectedRevision); SuperadminBillingInvoicesCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `POST /api/v1/superadmin/billing/invoices/credit-notes` | body: SuperadminBillingInvoicesCreditNoteIssueSchema(invoiceId, creditAmount, reason); SuperadminBillingInvoicesCreditNoteIssueRequestDto(); SuperadminBillingInvoicesCommandResponseDto() | `Idempotency-Key`/`X-Idempotency-Key` header read |
| `PUT /api/v1/superadmin/billing/invoices/failure-policy` | body: SuperadminBillingInvoicesPaymentFailurePolicyUpdateSchema(maxRetries, retryIntervalHours, graceDaysBeforeSuspension, autoSuspendOnFinalFailure, notifyWhatsappOnFailure, notifyEmailOnFailure); SuperadminBillingInvoicesPaymentFailurePolicyUpdateRequestDto() | — |
| `GET /api/v1/superadmin/billing/invoices` | query: SuperadminBillingInvoicesFilterSchema(search, status, billingCycle, gateway, page, limit, format); SuperadminBillingInvoicesFilterDto(search, status, billingCycle, gateway, format) | — |
| `GET /api/v1/superadmin/billing/invoices/failure-policy` | path/none | — |
| `GET /api/v1/superadmin/billing/invoices/:invoiceId` | path/none | — |

### Response Shapes
| Response DTO | File | Fields |
|---|---|---|
| `SuperadminBillingInvoicesCommandResponseDto` | `superadmin-billing-invoices-command-response.dto.ts` | — |
| `SuperadminBillingInvoicesInvoiceDetailResponseDto` | `superadmin-billing-invoices-invoice-detail-response.dto.ts` | — |
| `SuperadminBillingInvoicesInvoiceListResponseDto` | `superadmin-billing-invoices-invoice-list-response.dto.ts` | — |

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Frontend feature documentation (`[role]_[submodule]_features.md`) is **OUTSIDE_SUPPLIED_SCOPE** for this backend folder, so field-by-field UI parity is NOT_VERIFIED here.
- Fields the backend currently returns (from response DTO/mapper source): `SuperadminBillingInvoicesCommandResponseDto` → — | `SuperadminBillingInvoicesInvoiceDetailResponseDto` → — | `SuperadminBillingInvoicesInvoiceListResponseDto` → —.
- Filter/search/pagination inputs accepted by query routes: `GET /api/v1/superadmin/billing/invoices` (accept @Query parameters validated in the service).

## 6. Query & Mutation Flow / Key Sequences
**POST /api/v1/superadmin/billing/invoices**
1. SuperadminBillingInvoicesCommandController.create runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBillingInvoicesInvoiceCreateService.execute().
3. SuperadminBillingInvoicesAuthorizationService checks the permission `superadmin.billing.invoices.create`.
4. SuperadminBillingInvoicesSearchRepository reads/writes `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies`.
5. SuperadminBillingInvoicesResponseMapper maps the result.
6. BillingInvoicesIdempotencyPort de-duplicates by Idempotency-Key.
7. BillingInvoicesAuditPort records an audit entry.
8. BillingInvoicesOutboxPort publishes `BILLING.INVOICE.CREATED`.

**PATCH /api/v1/superadmin/billing/invoices/:invoiceId**
1. SuperadminBillingInvoicesCommandController.update runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBillingInvoicesInvoiceUpdateService.execute().
3. SuperadminBillingInvoicesAuthorizationService checks the permission `superadmin.billing.invoices.update`.
4. SuperadminBillingInvoicesSearchRepository reads/writes `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies`.
5. SuperadminBillingInvoicesResponseMapper maps the result.
6. BillingInvoicesIdempotencyPort de-duplicates by Idempotency-Key.
7. BillingInvoicesAuditPort records an audit entry.
8. BillingInvoicesOutboxPort publishes `BILLING.INVOICE.UPDATED`.

**POST /api/v1/superadmin/billing/invoices/credit-notes**
1. SuperadminBillingInvoicesCommandController.issueCreditNote runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBillingInvoicesCreditNoteIssueService.execute().
3. SuperadminBillingInvoicesAuthorizationService checks the permission `superadmin.billing.invoices.credit_note.issue`.
4. SuperadminBillingInvoicesSearchRepository reads/writes `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies`.
5. SuperadminBillingInvoicesResponseMapper maps the result.
6. BillingInvoicesIdempotencyPort de-duplicates by Idempotency-Key.
7. BillingInvoicesAuditPort records an audit entry.
8. BillingInvoicesOutboxPort publishes `BILLING.CREDIT_NOTE.ISSUED`.

**PUT /api/v1/superadmin/billing/invoices/failure-policy**
1. SuperadminBillingInvoicesCommandController.updateFailurePolicy runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBillingInvoicesPaymentFailurePolicyUpdateService.execute().
3. SuperadminBillingInvoicesAuthorizationService checks the permission `superadmin.billing.invoices.view`, `superadmin.billing.invoices.failure_policy.update`.
4. SuperadminBillingInvoicesSearchRepository reads/writes `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies`.
5. BillingInvoicesAuditPort records an audit entry.
6. BillingInvoicesOutboxPort publishes `BILLING.FAILURE_POLICY.UPDATED`.

**GET /api/v1/superadmin/billing/invoices**
1. SuperadminBillingInvoicesQueryController.list runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBillingInvoicesInvoiceListQueryService.execute().
3. SuperadminBillingInvoicesAuthorizationService checks the permission `superadmin.billing.invoices.view`.
4. SuperadminBillingInvoicesSearchRepository reads/writes `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies`.
5. SuperadminBillingInvoicesResponseMapper maps the result.
6. SuperadminBillingInvoicesRagMapper maps the result.

**GET /api/v1/superadmin/billing/invoices/failure-policy**
1. SuperadminBillingInvoicesQueryController.getFailurePolicy runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBillingInvoicesPaymentFailurePolicyUpdateService.getPolicy().
3. SuperadminBillingInvoicesAuthorizationService checks the permission `superadmin.billing.invoices.view`, `superadmin.billing.invoices.failure_policy.update`.
4. SuperadminBillingInvoicesSearchRepository reads/writes `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies`.
5. BillingInvoicesAuditPort records an audit entry.
6. BillingInvoicesOutboxPort publishes `BILLING.FAILURE_POLICY.UPDATED`.

**GET /api/v1/superadmin/billing/invoices/:invoiceId**
1. SuperadminBillingInvoicesQueryController.detail runs guards (SuperadminJwtAuthGuard, SuperadminRolesGuard) and resolves the verified actor.
2. delegates to SuperadminBillingInvoicesInvoiceDetailQueryService.execute().
3. SuperadminBillingInvoicesAuthorizationService checks the permission `superadmin.billing.invoices.detail`.
4. SuperadminBillingInvoicesSearchRepository reads/writes `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies`.
5. SuperadminBillingInvoicesResponseMapper maps the result.

## 7. Permissions, RBAC & Tenant Isolation Rules
| Permission key | Code |
|---|---|
| `VIEW` | `superadmin.billing.invoices.view` |
| `DETAIL` | `superadmin.billing.invoices.detail` |
| `CREATE` | `superadmin.billing.invoices.create` |
| `UPDATE` | `superadmin.billing.invoices.update` |
| `CREDIT_NOTE_ISSUE` | `superadmin.billing.invoices.credit_note.issue` |
| `FAILURE_POLICY_UPDATE` | `superadmin.billing.invoices.failure_policy.update` |

- Controller guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`.
- Tenant scope: platform-scoped (superadmin) data; any `libraryId` input must be validated by the service/repository, never trusted from the client for authorization.

## 8. Data and State Architecture
- **DB Entities**: `SuperadminBillingInvoicesCreditNoteEntity` → `superadmin_billing_credit_notes`, `undefined` → `?`, `SuperadminBillingInvoicesInvoiceLineItemEntity` → `superadmin_billing_invoice_items`, `SuperadminBillingInvoicesInvoiceEntity` → `superadmin_billing_invoices`, `SuperadminBillingInvoicesPaymentReceiptEntity` → `superadmin_billing_payment_receipts`.
- **Tables referenced by repository SQL**: `superadmin_billing_invoices`, `superadmin_billing_invoice_items`, `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies`, `libraries`, `superadmin_saas_subscriptions`.
- **Migrations**: `1796476400002-SuperadminBillingInvoices-CreateDraftInvoices.ts`, `1796476800001-SuperadminBillingInvoices-CreateConditionalFinancialEvidence.ts`, `1796479600009-SuperadminBillingInvoices-AddBillingCycleAndIndexes.ts`.
- **Soft-Delete Policy**: 3/4 repositories reference `deleted_at` (Rule 29).

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | In-memory fallback Map |
|---|---|---|---|---|
| `SuperadminBillingInvoicesPromotionBasisRepository` | `superadmin_billing_invoices`, `superadmin_billing_invoice_items` | `invariant`, `invariant`, `invariant`, `invariant`, `invariant`, `invariant` | yes | no |
| `SuperadminBillingInvoicesReadRepository` | none | none | no | no |
| `SuperadminBillingInvoicesSearchRepository` | `superadmin_billing_invoices_records`, `superadmin_billing_failure_policies` | `seed`, `save`, `saveAsync`, `all`, `allAsync`, `findByIdOrNumber`, `findByIdOrNumberAsync`, `getFailurePolicy` (+5 more) | no | yes (test-only path; do not rely on it in production) |
| `SuperadminBillingInvoicesWriteRepository` | `libraries`, `superadmin_saas_subscriptions`, `superadmin_billing_invoices`, `superadmin_billing_invoice_items` | none | no | no |

## 10. Caching Strategy & Redis Key Registry
- No Redis/cache usage exists in this sub-module (verified by source scan), so there is no key registry or TTL to maintain; Rule 106 is NOT_APPLICABLE until caching is introduced.

## 11. Event Emitter & Consumer Registry
| Constant | Event name | Emitting service(s) |
|---|---|---|
| `INVOICE_CREATED` | `BILLING.INVOICE.CREATED` | `SuperadminBillingInvoicesInvoiceCreateService` |
| `INVOICE_UPDATED` | `BILLING.INVOICE.UPDATED` | `SuperadminBillingInvoicesInvoiceUpdateService` |
| `CREDIT_NOTE_ISSUED` | `BILLING.CREDIT_NOTE.ISSUED` | `SuperadminBillingInvoicesCreditNoteIssueService` |
| `PAYMENT_FAILURE_POLICY_UPDATED` | `BILLING.FAILURE_POLICY.UPDATED` | `SuperadminBillingInvoicesPaymentFailurePolicyUpdateService` |

- Consumed events: none declared in `contracts/required-core-contracts.json` or source (no @OnEvent/subscribe usage).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue, @Cron job or DLQ is defined in this sub-module (source scan); Rules 23/42/61 are NOT_APPLICABLE here.

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic locks: `SuperadminBillingInvoicesPromotionBasisRepository` use FOR UPDATE (Rule 41).
- Idempotency-handling services: `SuperadminBillingInvoicesCreditNoteIssueService`, `SuperadminBillingInvoicesDraftCreateService`, `SuperadminBillingInvoicesInvoiceCreateService`, `SuperadminBillingInvoicesInvoiceUpdateService`, `SuperadminBillingInvoicesOrchestratorService`.
- Mutating routes: `POST /api/v1/superadmin/billing/invoices [idem]`, `PATCH /api/v1/superadmin/billing/invoices/:invoiceId [idem]`, `POST /api/v1/superadmin/billing/invoices/credit-notes [idem]`, `PUT /api/v1/superadmin/billing/invoices/failure-policy [no idem header read]`.

## 14. Error & Exception Registry
| Exception | Error code |
|---|---|
| `SuperadminBillingInvoicesForbiddenException` | `BILLING.INVOICES.FORBIDDEN` |
| `SuperadminBillingInvoicesForbiddenException` | `BILLING.INVOICES.VALIDATION_FAILED` |
| `SuperadminBillingInvoicesForbiddenException` | `BILLING.INVOICES.CONFLICT` |
| NestJS HTTP exception | `BILLING.INVOICES.ACTOR_MISSING` |
| NestJS HTTP exception | `BILLING.INVOICES.CREDIT_EXCEEDS_INVOICE_AMOUNT` |
| NestJS HTTP exception | `BILLING.INVOICES.LIBRARY_ID_REQUIRED` |
| NestJS HTTP exception | `BILLING.INVOICES.ID_REQUIRED` |
| NestJS HTTP exception | `BILLING.INVOICES.PAYMENT_VERIFICATION_REQUIRED` |

## 15. Security, PII & Audit Logging Requirements
- Audit logging: mutating services depend on an audit port (`SuperadminBillingInvoicesCreditNoteIssueService`, `SuperadminBillingInvoicesInvoiceCreateService`, `SuperadminBillingInvoicesInvoiceUpdateService`, `SuperadminBillingInvoicesPaymentFailurePolicyUpdateService`).
- PII: never log request bodies containing phone/email/financial identifiers (Rule 35).

## 16. Approved External & Infrastructure Dependencies
- **External packages imported**: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `node:crypto`, `typeorm`, `zod`.
- **Core contracts imported**: `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator`, `@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard`, `@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard`, `@/core/database/database-policy`, `@/core/entities/base-master.entity`, `@/core/entities/immutable-base.entity`.
- **Declared host contracts**: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`.
- **Sibling Sub-Module Dependencies**: NONE (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec file starts with `// RESPONSIBILITY:` then `// FLOW:` (Rules 76/79); see Section 2 for the per-file responsibility text.
- Architecture exceptions: none recorded.

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: Request validation uses zod schemas inside services/DTO files instead of class-validator decorators; class-validator/class-transformer are not installed in `backend/package.json` (status OUTSIDE_SUPPLIED_SCOPE for the package registry, Rule 0G-A).
- **Known Contract Gaps** (from the checklist below):
  - Rule 0I — Source-file count within Gate 3 bounds (3..25 non-spec .ts): NON_COMPLIANT — 49 non-spec .ts files (target 5-20; >25 is a mega-module).
  - Rule 24 — No inline CREATE TABLE IF NOT EXISTS in repositories: NON_COMPLIANT — 1 repositories contain inline DDL.
  - Rule 103 — Idempotency-Key handled on mutating routes: PARTIALLY_COMPLIANT — Mutating routes without idempotency handling in controller block: PUT /api/v1/superadmin/billing/invoices/failure-policy (PUT replace may be naturally idempotent — owner decision).
  - Rule 80 — JSDoc on all service/repository methods: NON_COMPLIANT — 18/18 single-line-signature methods have no preceding JSDoc block (static scan).
  - Rule 62 — Explicit return types on service/repository methods: NON_COMPLIANT — 5/18 detected single-line signatures lack a return type.
  - Rule 11/101 — Real unit tests present (not only scaffolds): PARTIALLY_COMPLIANT — 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY.
  - Rule 3/98 — DTO validation library: PARTIALLY_COMPLIANT — DTO validation uses zod schemas (5 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE).

## 19. Rule Compliance Checklist (35+ Verification Items)
Evidence is a static source scan run on 2026-12-10; items that cannot be proven this way are NOT_VERIFIED, never COMPLIANT.

| Rule | Check | Status | Evidence |
|---|---|---|---|
| 0A.2 | Universal 4-tier hierarchy (backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/) | COMPLIANT | Directory location verified by path. |
| 0A.2 | Zero cross-submodule imports (siblings: billing-outstanding-revenue-reports, billing-transactions-ledger) | COMPLIANT | 0 sibling-path imports found by static scan. |
| 10 | Absolute imports only (no relative imports) | COMPLIANT | 0 relative imports in non-test source. |
| 84 | No barrel/index.ts files | COMPLIANT | 0 index.ts files. |
| 0I | Source-file count within Gate 3 bounds (3..25 non-spec .ts) | NON_COMPLIANT | 49 non-spec .ts files (target 5-20; >25 is a mega-module). |
| 7 | No SQL inside services | COMPLIANT | 0 services contain SQL keywords. |
| 89 | Services do not import ORM entities | COMPLIANT | 0 service files import *.entity. |
| 9 | No raw numeric HTTP status codes | COMPLIANT | 0 files use numeric status literals in @HttpCode/status(). |
| 13 | No process.env in feature code | COMPLIANT | 0 files. |
| 14 | No console.* logging | COMPLIANT | 0 files. |
| 18/69/70 | No require/any/@ts-ignore | COMPLIANT | 0 files with any, 0 with ts-ignore. |
| 24 | No inline CREATE TABLE IF NOT EXISTS in repositories | NON_COMPLIANT | 1 repositories contain inline DDL. |
| 29 | Soft-delete filter referenced in repositories | COMPLIANT | 3/4 repositories reference deleted_at (tables without that column are not distinguishable by this scan). |
| 41 | Pessimistic locking where concurrent mutation exists | COMPLIANT | FOR UPDATE present in SuperadminBillingInvoicesPromotionBasisRepository |
| 48 | Command and query endpoints in separate controllers | COMPLIANT | No controller mixes GET and mutation routes. |
| 83 | RBAC enforced at controller layer (guards + @Roles) | COMPLIANT | 2/2 controllers carry @UseGuards + @Roles. |
| 103 | Idempotency-Key handled on mutating routes | PARTIALLY_COMPLIANT | Mutating routes without idempotency handling in controller block: PUT /api/v1/superadmin/billing/invoices/failure-policy (PUT replace may be naturally idempotent — owner decision). |
| 117 | RAG projection for query routes | COMPLIANT | rag mapper present: true; GET routes with rag/format handling: 1/3. |
| 12/116 | Swagger @ApiTags + @ApiOperation on all routes | COMPLIANT | Checked via decorator presence per controller/route. |
| 76/79 | Every non-spec file starts with RESPONSIBILITY + FLOW | COMPLIANT | 0 files lack the two-line header. |
| 80 | JSDoc on all service/repository methods | NON_COMPLIANT | 18/18 single-line-signature methods have no preceding JSDoc block (static scan). |
| 62 | Explicit return types on service/repository methods | NON_COMPLIANT | 5/18 detected single-line signatures lack a return type. |
| 88 | Import order (7 groups, type-only last) | COMPLIANT | 0 files out of order. |
| 11/101 | Real unit tests present (not only scaffolds) | PARTIALLY_COMPLIANT | 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY. |
| 20/Gate 9 | Standard 8-state mock scenario catalog | COMPLIANT | Fixture files: `superadmin-billing-invoices-mock-scenarios.ts`. |
| 20/Gate 8 | Standalone harness present | COMPLIANT | Harness files: `billing-invoices.harness.ts`, `billing-invoices.seed.ts`. |
| 19 | Documentation trio present | COMPLIANT | billing-invoices-backend-feature.md, billing-invoices-backend-forbidden.md, billing-invoices-backend-contract.md in the sub-module root. |
| 0A.2/Gate 10 | contracts/ stub + manifest within budget (<=7) | COMPLIANT | 6 contracts declared. |
| 60/66 | Table names plural snake_case | COMPLIANT | Tables: `superadmin_billing_credit_notes`, `superadmin_billing_invoice_items`, `superadmin_billing_invoices`, `superadmin_billing_payment_receipts`. |
| 23 | Background work uses BullMQ | NOT_APPLICABLE | No queue/cron usage in this sub-module. |
| 0G | Tenant isolation negative tests | NOT_VERIFIED | Cross-tenant negative tests are not asserted by this documentation scan. |
| 82A | Frontend UI data contract parity | NOT_VERIFIED | Frontend [role]_[submodule]_features.md is outside the supplied scope. |
| 85/87 | Nesting <=2 and 20-line soft ceiling | NOT_VERIFIED | Not measured by this documentation scan. |
| 86 | Verb-contract method naming | NOT_VERIFIED | Service entry points are named `execute`; mapping to the verb table not verified. |
| 92 | Orderby/where allowlists | NOT_VERIFIED | Not measured by this documentation scan. |
| 3/98 | DTO validation library | PARTIALLY_COMPLIANT | DTO validation uses zod schemas (5 DTO files with z.object); class-validator is not in backend/package.json (Rule 0G-A registry: OUTSIDE_SUPPLIED_SCOPE). |

## 20. Standalone Run, Mock & Test Harness
### How to Run this Sub-Module Standalone
1. **Harness Location**: `billing-invoices.harness.ts`, `billing-invoices.seed.ts` in `invoices-tests/harness/`.
2. **Fixtures**: `superadmin-billing-invoices-mock-scenarios.ts` in `invoices-tests/fixtures/`.
3. **Execution Command**: `npm test -- src/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/` (runner availability is host-dependent; use Rule 113 DEFERRED_TO_HOST_RUNTIME if not runnable).
4. **Tests**: 3 real spec/test files, 8 STRUCTURAL_SCAFFOLD_ONLY placeholders.
5. **Standard 8-State Mock Scenario Catalog**: present (ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT).

## 21. Module Portability & Host Integration Guide
### 4-Step Host Monolith Integration
1. Copy `billing-invoices/` into `src/backend-superadmin/superadmin-modules/superadmin-billing/`.
2. Import `BillingInvoicesModule` in `superadmin-billing.module.ts` (already wired in this repository).
3. Run migrations: `1796476400002-SuperadminBillingInvoices-CreateDraftInvoices.ts`, `1796476800001-SuperadminBillingInvoices-CreateConditionalFinancialEvidence.ts`, `1796479600009-SuperadminBillingInvoices-AddBillingCycleAndIndexes.ts`.
4. Verify host ConfigService/TypeORM DataSource and the declared host contracts (`SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`).

## 22. Deliverables & Version History
### Sub-Module Self-Audit & ZIP Compliance Gate
| Gate item | Status |
|---|---|
| 1. Autonomous directory structure | COMPLIANT |
| 2. Zero cross-submodule imports | COMPLIANT |
| 3. Standalone test harness | COMPLIANT |
| 4. DTO & validation isolation (WET) | COMPLIANT |
| 5. Repository & query isolation | COMPLIANT |
| 6. Documentation trio present | COMPLIANT |
| 7. Frozen API contract / UI parity | NOT_VERIFIED |
| 8. Ambient stubs & manifest | COMPLIANT |
| 9. 8-state mock catalog | COMPLIANT |
| 10. AI portability (tsc standalone) | NOT_VERIFIED |

### Version Changelog
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Documentation regenerated from a static source scan; replaces earlier boilerplate. Not a release certification. |
