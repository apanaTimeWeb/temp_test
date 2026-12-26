---
feature: "admin-finance-referrals"
owner_role: "admin"
module_version: "1.2.0"
api_contract_source: "finance-referrals-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "UPDATED_AFTER_UNIT15_AUDIT"
portability_score: "7/7_CORE_CONTRACT_SLOTS_VERIFIED_WITH_HOST_ENV_FOLLOWUPS"
---

# Admin finance-referrals Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP routes under `/api/v1/admin/finance/referrals`: `GET /`, `GET /:id/vouchers`, `POST /`, `POST /:id/vouchers`, `DELETE /:id`.
- **Owned Tables**: `public.admin_referrals` and `public.admin_referral_payout_vouchers` (migrations `1796500000011`, `1796600000124`).
- **Authorized Same-DB Targets**: `public.libraries` (tz), `public.admin_members` (ownership + read join), `public.branches` (read join), `public.ledger_entries` (balanced double-entry postings), `public.audit_logs`, `public.outbox_events`.
- **Non-Scope / Delegated**: Auth (`JwtAuthGuard`), RBAC (`RolesGuard`), durable idempotency store, global exception filter, outbox relay; sibling submodules never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
- `finance-referrals.module.ts`
- `contracts/core-contracts.stub.ts` & `contracts/required-core-contracts.json` (7/7 host slots)
- `referrals-constants/admin-finance-referrals.constants.ts`
- `referrals-controllers/admin-finance-referrals-{command,query}.controller.ts`
- `referrals-domain/admin-finance-referrals.domain.ts`
- `referrals-dto/admin-finance-referrals.dto.ts`
- `referrals-exceptions/admin-finance-referrals.exceptions.ts`
- `referrals-locales/{en,hi}/admin-finance-referrals-{errors,messages}.json` (English + Devanagari Hindi)
- `referrals-mappers/admin-finance-referrals.mapper.ts`
- `referrals-mappers/admin-finance-referrals-rag.mapper.ts`
- `referrals-migrations/1796500000011-AdminFinanceReferrals-CreateTables.ts` (applied, untouched per Rule 24)
- `referrals-migrations/1796600000124-AdminFinanceReferrals-AddVoucherMetadataColumns.ts` (applied, adds `student_upi`, `sub_channel`, `invoice_credit_note` — mapped on entity)
- `referrals-repositories/admin-finance-referrals-{referral,payout-voucher}.entity.ts`
- `referrals-repositories/admin-finance-referrals-{read,write}.repository.ts`
- `referrals-repositories/admin-finance-referrals.repository.ts`
- `referrals-services/admin-finance-referrals.service.ts`
- `referrals-types/admin-finance-referrals.types.ts`
- `referrals-tests/{fixtures,harness,unit}/*`

Non-test, non-migration TypeScript source files: **16** (Rule 0I target `5–20`).

## 3. Controller & Endpoint Inventory
See `finance-referrals-backend-contract.md` for all 3 routes, headers, guards, and status codes.

## 4. Frozen API Contract
See `finance-referrals-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Read-only parity checked against `frontend/src/app/frontend_admin/admin_finance/finance_referrals/`:
- `url_config.ts` & `admin_finance_referrals.api.ts`: exact match on `GET /api/v1/admin/finance/referrals` and `POST /api/v1/admin/finance/referrals/:id/vouchers` (all query params & response fields match).

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: strict calendar `dateFrom`/`dateTo` (`dateFrom <= dateTo`) → tenant-tz CTE (`libraries.timezone`, bound `$2::text` default `ADMIN_FINANCE_REFERRALS_DEFAULT_TIMEZONE`) + `ESCAPE '\\'` + `, ar.id DESC` / `, v.id DESC` → `ApiSuccess` + `PaginationMeta` (or PII-redacted RAG).
- `POST /`: verified JWT `actorId` (`401`) → tx → member ownership (`404`) → insert referral → balanced `ledger_entries` journal → `audit_logs` + `outbox_events` (`FINANCE.REFERRAL.CREATED` v1).
- `POST /:id/vouchers`: verified JWT `actorId` (`401`, ignores spoofed `dto.authorizedBy`) → tx → guarded debit (`404` missing vs `409` insufficient balance) → insert voucher (`::public.admin_referral_payout_vouchers_mode_enum`) → balanced `ledger_entries` journal → `audit_logs` + `outbox_events` (`FINANCE.REFERRAL.VOUCHER_ISSUED` v1).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-referrals')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- `@AdminTenantId()` / `@AdminTenantScope()` / `resolveAuthorizedBranchId` enforce tenant & branch boundaries.

## 8. Data and State Architecture
- `public.admin_referrals`: non-negative `CHECK` constraint `CHK_adm_refr_bal_nonneg`.
- `public.admin_referral_payout_vouchers`: positive `CHECK` constraint `CHK_adm_ref_vch_amt_pos`, FK `FK_adm_ref_vch_referral_id`, live enum `admin_referral_payout_vouchers_mode_enum`.

## 9. Repository Layer & Query Methods
- `read.repository.ts`: `queryReferralsList`, `memberExistsForReferralBranch`, `findActiveReferralForMember`, `findReferralBalance`, `queryReferralVouchers`, `lockReferralForDelete`.
- `write.repository.ts`: `insertReferralAndLedger`, `debitAndIssueVoucher`, `insertReferralAuditLog`, `insertReferralOutboxEvent`, `softDeleteReferralAndReverse`.
- `repository.ts`: thin Injectable facade.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis/cache layer in submodule).

## 11. Event Emitter & Consumer Registry
- `FINANCE.REFERRAL.CREATED` (v1)
- `FINANCE.REFERRAL.VOUCHER_ISSUED` (v1)
- Host registry sync verified: `FINANCE.REFERRAL.{CREATED,DELETED,VOUCHER_ISSUED}` are registered in `backend/src/core/event-registry.constants.ts:235-237`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ queue or cron job in submodule).

## 13. Concurrency, Locks & Idempotency Rules
- Atomic guarded `UPDATE ... WHERE balance_minor >= $3::bigint` prevents overdraft race conditions.
- `IdempotencyInterceptor` (`required: true`) on both `POST` mutations, backed by durable PostgreSQL `public.idempotency_keys` (12 columns verified live; SHA-256 fingerprint + `409` mismatch).

## 14. Error & Exception Registry
- `ADMIN.FINANCE_REFERRALS.UNAUTHORIZED` (`401`)
- `VALIDATION.DTO.FAILED` (`400`, with optional `validationErrors`)
- `ADMIN.FINANCE_REFERRALS.NOT_FOUND` (`404`)
- `ADMIN.FINANCE_REFERRALS.CONFLICT` (`409`)
- `ADMIN.FINANCE_REFERRALS.DATABASE_UNAVAILABLE` (`503`)
- `ADMIN.FINANCE_REFERRALS.TRANSACTION_FAILED` (`500`, safe public message)

## 15. Security, PII & Audit Logging Requirements
- `public.audit_logs` records summary only (no phone/names list).
- RAG mapper redacts `referrerPhone`, `referrerEmail`, `referrerCode`, `referredMemberNames`, `phone`, `email`, and secrets.

## 16. Approved External & Infrastructure Dependencies
- 7/7 host slots declared in `contracts/required-core-contracts.json`.
- Sibling submodule imports: **0** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TS file carries `// RESPONSIBILITY:` and `// FLOW:` headers (Rules 76/79).
- All source files stay under Rule 75 line limits (`repository.ts` 280L → split cleanly).

## 18. ADR & Known Contract Gaps
- `⚠️` Live `admin_referral_payout_vouchers.mode` is PG enum vs migration `varchar(24)` (applied migration `1796500000011` untouched per Rule 24).
- `⚠️` Host follow-ups: global filter forwarding, BullMQ relay (`REDIS_ENABLED=false`), CI scanners.

## 19. Rule Compliance Checklist
- Rule 0A.2 (isolation & no sibling imports): PASS
- Rule 0I (16 non-test non-migration TS files, target 5–20): PASS
- Rule 7 / 75 / 89 (split repo <=200L, real mappers): PASS
- Rule 29 (soft-delete filtering): PASS
- Rule 48 (command/query controller split): PASS
- Rule 49 / 50 (`audit_logs` + Rule 50 `outbox_events`): PASS
- Rule 71 / 124 (tenant-timezone `TENANT_TZ_CTE` date filter): PASS
- Rule 82A (read-only FE parity 1:1): PASS
- Rule 83 (RBAC + verified JWT `actorId` `401` + `authorizedBy` spoofing blocked): PASS
- Rule 103 (`Idempotency-Key` `required: true` on both mutations; durable PG `public.idempotency_keys`): PASS
- Rule 109 (balanced `BigInt` double-entry `ledger_entries`): PASS
- Rule 117 (RAG PII redaction): PASS

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `referrals-tests/fixtures/` (8 canonical states + mock catalog).
- Harness: `referrals-tests/harness/`.
- Unit suite: `referrals-tests/unit/admin-finance-referrals.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep folder at `src/backend-admin/admin-modules/admin-finance/finance-referrals/`.
2. Register `FinanceReferralsModule` in `admin-finance.module.ts` (already wired).
3. Register `AdminFinanceReferralsCreateTables1796500000011` in host migration registry (already wired).
4. Provide 7 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Initial static-scan documentation. |
| 1.1.0 | 2026-12-20 | AI Auditor | Unit 15 audit & fixes: enforced JWT `actorId` (`401`) & blocked spoofed `authorizedBy`, `404` vs `409` distinction on voucher debit, tenant-tz `dateFrom`/`dateTo` + strict calendar checks, `ESCAPE '\\'`, `, ar.id DESC`/`, v.id DESC`, explicit enum cast, atomic `audit_logs` + Rule 50 `outbox_events`, Rule 7/75 repo split (`280L` → `read`/`write`/facade + `types`), real mappers, expanded RAG `PII_KEYS`, EN/HI Roman Hinglish locales, `7/7` contracts, expanded tests, live PG rollback verification. |
| 1.2.0 | 2026-12-20 | AI Auditor | Unit 15 re-audit fixes: `ParseUUIDPipe` on `POST :id/vouchers`, bound `$2::text` `ADMIN_FINANCE_REFERRALS_DEFAULT_TIMEZONE` in `TENANT_TZ_CTE`, `ADMIN_FINANCE_REFERRALS_DEFAULT_CURRENCY` replacing raw `'INR'` literals in DTO/service, removed stray empty `@nestjs/common` import and bound `ADMIN_FINANCE_REFERRALS_EVENT_SCHEMA_VERSION` in `write.repository.ts`, aligned `test-admin-finance-referrals-e2e.py` missing-referral check (`409` → `404`), corrected stale RAM-Map/event-registry notes (`idempotency_keys` 12 cols & `event-registry.constants.ts:225-226` verified), updated unit specs. |
