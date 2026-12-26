---
feature: "admin-finance-payments"
owner_role: "admin"
module_version: "1.2.0"
api_contract_source: "finance-payments-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "UPDATED_AFTER_UNIT14_AUDIT"
portability_score: "7/7_CORE_CONTRACT_SLOTS_VERIFIED_WITH_HOST_ENV_FOLLOWUPS"
---

# Admin finance-payments Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/admin/finance/payments`: `GET /`, `GET /fines-waivers`, `POST /`, `PATCH /:id/reverse`.
- **Owned Tables**: `public.admin_payments` (`AdminFinancePaymentsPaymentEntity`, migrations `1796500000010`, `1796600000135`) and immutable double-entry `public.ledger_entries` (migrations `1796600000004`, `1796600000123`, `1796600000137`).
- **Authorized Same-DB Targets**: `public.admin_members` (balance/`fee_status` sync + read join), `public.admin_coupons` (atomic redemption & reversal), `public.manager_member_subscriptions` (paid/discount/due sync without nonexistent `revision` col), `public.manager_fines` (read audit + unlink on reversal), `public.admin_refunds` (active-refund reversal guard incl. `REQUESTED`), `public.admin_staff` / `public.users` (actor display name lookup), `public.branches` (read join), `public.audit_logs`, `public.outbox_events`.
- **Non-Scope / Delegated**: Auth (`JwtAuthGuard`), RBAC (`RolesGuard`), durable idempotency store, global exception filter, outbox relay; sibling submodules never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
- `finance-payments.module.ts`
- `contracts/core-contracts.stub.ts` & `contracts/required-core-contracts.json` (7/7 host slots)
- `payments-constants/admin-finance-payments.constants.ts`
- `payments-controllers/admin-finance-payments-{command,query}.controller.ts`
- `payments-domain/admin-finance-payments.domain.ts`
- `payments-dto/admin-finance-payments.dto.ts`
- `payments-exceptions/admin-finance-payments.exceptions.ts`
- `payments-locales/{en,hi}/admin-finance-payments-{errors,messages}.json` (English + Devanagari Hindi, incl. `ADMIN.FINANCE_FINES_WAIVERS_LISTED`)
- `payments-mappers/admin-finance-payments.mapper.ts`
- `payments-mappers/admin-finance-payments-rag.mapper.ts`
- `payments-migrations/1796500000010-AdminFinancePayments-CreateTable.ts` (applied, untouched per Rule 24)
- `payments-migrations/1796600000004-AdminFinancePayments-CreateLedgerEntriesTable.ts` (applied, untouched per Rule 24)
- `payments-repositories/admin-finance-payments-payment.entity.ts`
- `payments-repositories/admin-finance-payments-{read,write}.repository.ts`
- `payments-repositories/admin-finance-payments.repository.ts`
- `payments-services/admin-finance-payments.service.ts`
- `payments-types/admin-finance-payments.types.ts`
- `payments-tests/{fixtures,harness,unit}/*`

Non-test, non-migration, non-contract TypeScript source files: **17** (Rule 0I target `5–20`; includes `payments-repositories/admin-finance-payments-{coupon,journal}.helper.ts`).

## 3. Controller & Endpoint Inventory
See `finance-payments-backend-contract.md` for all 3 routes, headers, guards, and status codes.

## 4. Frozen API Contract
See `finance-payments-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Read-only parity checked against `frontend/src/app/frontend_admin/admin_finance/finance_payments/`:
- `url_config.ts` & `admin_finance_payments_api.ts`: exact match on `GET /api/v1/admin/finance/payments` (`branchId`, `status`, `mode`, `search`, `limit`) and all response fields (`paymentDate`, `studentName`, `smartId`, `branchName`, `studentPhone`, `studentEmail`, `amountMinor`, `lateFeeMinor`, `currency`, `mode`, `txnId`, `receivedBy`, `status`, `remark`).

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: validates UUIDs/enums → `queryPaymentsByLibraryId` (`ESCAPE '\\'`, explicit enum casts, `, p.id DESC`) → `ApiSuccess` + `PaginationMeta` (or PII-redacted RAG).
- `POST /`: verified JWT `actorId` (`401`, ignores spoofed `dto.receivedBy`), strict calendar `paymentDate` (`2026-02-31 -> 400`) → tx → member ownership (`404`) → insert payment (`REC-YYYY-HEX8`) → update member balance + `fee_status` → optional coupon redeem (`409`) → balanced `ledger_entries` journal → `audit_logs` + `outbox_events` (`FINANCE.PAYMENT.CREATED` v1).
- `PATCH /:id/reverse`: verified JWT `actorId` (`401`) → tx → guarded `UPDATE` (`404` missing, `409` non-reversible) → compensate member balance + `fee_status` → balanced reversal `ledger_entries` journal → `audit_logs` + `outbox_events` (`FINANCE.PAYMENT.REVERSED` v1).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-payments')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- `@AdminTenantId()` / `@AdminTenantScope()` / `resolveAuthorizedBranchId` enforce tenant & branch isolation.

## 8. Data and State Architecture
- `public.admin_payments`: soft-delete enabled, enum columns `mode`/`status`.
- `public.ledger_entries`: immutable append-only double-entry journal (NO `deleted_at` per Rule 29/109).
- Live PG check: `unbalancedJournals: []` (all existing journals balanced).

## 9. Repository Layer & Query Methods
- `read.repository.ts`: `queryPaymentsByLibraryId`, `memberExistsForBranch`, `findActorDisplayNameById`, `findPaymentStatus`, `queryManagerFinesAndWaivers`.
- `write.repository.ts`: `insertPaymentAndSyncLedger`, `reversePaymentAndPostJournal`, `insertPaymentAuditLog`, `insertPaymentOutboxEvent` (zero `revision` update on `manager_member_subscriptions`).
- `coupon.helper.ts` & `journal.helper.ts`: atomic coupon redemption/reversal + balanced `PAYMENT`/`PAYMENT_REVERSAL`/`PAYMENT_DISCOUNT`/`PAYMENT_DISCOUNT_REVERSAL` journals.
- `repository.ts`: thin Injectable facade.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis/cache layer in submodule).

## 11. Event Emitter & Consumer Registry
- `FINANCE.PAYMENT.CREATED` (v1)
- `FINANCE.PAYMENT.REVERSED` (v1)
- Host registry sync verified: `FINANCE.PAYMENT.CREATED` and `FINANCE.PAYMENT.REVERSED` are registered in `backend/src/core/event-registry.constants.ts` (lines 233–234).

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ queue or cron job in submodule).

## 13. Concurrency, Locks & Idempotency Rules
- Guarded conditional `UPDATE` on reversal prevents double-reversal races (`409`).
- `IdempotencyInterceptor` (`required: true`) on both `POST /` and `PATCH /:id/reverse`, backed by durable PostgreSQL `public.idempotency_keys` (12 columns verified live; SHA-256 request fingerprint + `409` mismatch).

## 14. Error & Exception Registry
- `ADMIN.FINANCE_PAYMENTS.UNAUTHORIZED` (`401`)
- `VALIDATION.DTO.FAILED` (`400`, `fieldErrors` + `validationErrors`)
- `ADMIN.FINANCE_PAYMENTS.NOT_FOUND` (`404`)
- `ADMIN.FINANCE_PAYMENTS.CONFLICT` (`409`)
- `ADMIN.FINANCE_PAYMENTS.DATABASE_UNAVAILABLE` (`503`)
- `ADMIN.FINANCE_PAYMENTS.TRANSACTION_FAILED` (`500`, safe public message)

## 15. Security, PII & Audit Logging Requirements
- `public.audit_logs` records summary only (no `studentPhone`/`studentEmail`).
- RAG mapper redacts `studentName`, `studentPhone`, `studentEmail`, `smartId`, `phone`, `email`, `receivedBy`, and secrets.

## 16. Approved External & Infrastructure Dependencies
- 7/7 host slots declared in `contracts/required-core-contracts.json`.
- Sibling submodule imports: **0** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TS file carries `// RESPONSIBILITY:` and `// FLOW:` headers (Rules 76/79).
- All source files stay under Rule 75 line limits (`repository.ts` 256L → split cleanly).

## 18. ADR & Known Contract Gaps
- `⚠️` Coupon redemption reversal (`admin_coupons.used_count`) on `reversePayment` awaits owner policy decision.
- `⚠️` Schema drift (live PG vs applied migration `1796500000010`, untouched per Rule 24): live `public.admin_payments.mode`/`status` are PostgreSQL enums (`admin_payments_mode_enum`, `admin_payments_status_enum`), whereas migration `1796500000010` declares `varchar(16)`/`varchar(24)` with `CHECK` constraints.
- `⚠️` Host follow-ups: global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker (`REDIS_ENABLED=false`), CI scanners.

## 19. Rule Compliance Checklist
- Rule 0A.2 (isolation & no sibling imports): PASS
- Rule 0I (15 non-test non-migration TS files, target 5–20): PASS
- Rule 7 / 75 / 89 (split repo <=200L, local-safe `formatPaymentDateOnly`): PASS
- Rule 29 (soft-delete on `admin_payments`; immutable `ledger_entries`): PASS
- Rule 48 (command/query controller split): PASS
- Rule 49 / 50 (`audit_logs` + Rule 50 `outbox_events`): PASS
- Rule 82A (read-only FE parity 1:1): PASS
- Rule 83 (RBAC + verified JWT `actorId` `401` + `receivedBy` spoofing blocked): PASS
- Rule 103 (`Idempotency-Key` `required: true` on both mutations; durable PG `public.idempotency_keys`): PASS
- Rule 109 (balanced `BigInt` double-entry `ledger_entries`): PASS
- Rule 117 (RAG PII redaction): PASS

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `payments-tests/fixtures/` (8 canonical states + mock catalog).
- Harness: `payments-tests/harness/`.
- Unit suite: `payments-tests/unit/admin-finance-payments.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep folder at `src/backend-admin/admin-modules/admin-finance/finance-payments/`.
2. Register `FinancePaymentsModule` in `admin-finance.module.ts` (already wired).
3. Register both migrations in host migration registry (already wired).
4. Provide 7 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Initial static-scan documentation. |
| 1.1.0 | 2026-12-20 | AI Auditor | Unit 14 audit & fixes: enforced JWT `actorId` (`401`) & blocked spoofed `receivedBy`, strict `YYYY-MM-DD` calendar date, `REC-YYYY-HEX8`, explicit PG enum casts, `ESCAPE '\\'`, `, p.id DESC`, atomic `audit_logs` + Rule 50 `outbox_events`, `Idempotency-Key` `required: true` on reverse, Rule 7/75 repo split (`256L` → `read`/`write`/facade + `types`), local-safe `Date` formatter, expanded RAG `PII_KEYS`, EN/HI Roman Hinglish locales, `7/7` contracts, expanded tests, live PG rollback verification confirming balanced ledger journals. |
| 1.2.0 | 2026-12-20 | AI Auditor | Unit 14 re-audit fixes: `ParseUUIDPipe` on `PATCH :id/reverse`, `ADMIN_FINANCE_PAYMENTS_DEFAULT_CURRENCY` constant replacing raw `'INR'` literals in DTO/service, typed `AdminFinancePaymentsConflictException` on coupon redemption failure, `ADMIN_FINANCE_PAYMENTS_EVENT_SCHEMA_VERSION` bound in outbox SQL, `studentName` added to RAG `PII_KEYS`, stale RAM-Map/event-registry notes corrected (live `public.idempotency_keys` 12 cols & `event-registry.constants.ts` lines 223–224 verified), live PG enum-vs-migration-varchar drift logged (`⚠️`), expanded BE unit tests. |
