---
feature: "admin-finance-auto-suspend"
owner_role: "admin"
module_version: "1.2.0"
api_contract_source: "finance-auto-suspend-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "UPDATED_AFTER_UNIT13_AUDIT"
portability_score: "7/7_CORE_CONTRACT_SLOTS_VERIFIED_WITH_HOST_ENV_FOLLOWUPS"
---

# Admin finance-auto-suspend Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP routes under `/api/v1/admin/finance/auto-suspend`: `GET /rules`, `GET /members`, `PUT /rules`, `POST /execute/:branchId`, `PATCH /members/:memberId/restore`.
- **Owned Table**: `public.admin_auto_suspend_rules` (`AdminFinanceAutoSuspendRuleEntity`, migrations `1796500000009` + `1796600000125`).
- **Authorized Same-DB Read/Transition Targets**: `public.libraries` (tz), `public.branches` (ownership), `public.admin_members` (suspend/restore transitions, incl. `suspended_since`), `public.admin_seats` (release `OCCUPIED`/`EXPIRING` seats only), `public.admin_lockers` (release `OCCUPIED`/`EXPIRED` lockers when `release_seat_on_suspend=true`), `public.admin_membership_plans` / `public.admin_shifts` (read joins), `public.manager_payment_promises` (read exclusion for active promises), `public.manager_member_subscriptions` (suspend/restore status sync), `public.manager_seat_allocation_history` (mark `RELEASED` when seat released), `public.audit_logs`, `public.outbox_events`.
- **Non-Scope / Delegated**: Auth (`JwtAuthGuard`), RBAC (`RolesGuard`), durable idempotency store, global exception filter, outbox relay; sibling submodules never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
- `finance-auto-suspend.module.ts`
- `contracts/core-contracts.stub.ts` & `contracts/required-core-contracts.json` (7/7 host slots)
- `auto-suspend-constants/admin-finance-auto-suspend.constants.ts`
- `auto-suspend-controllers/admin-finance-auto-suspend-{command,query}.controller.ts`
- `auto-suspend-domain/admin-finance-auto-suspend.domain.ts`
- `auto-suspend-dto/admin-finance-auto-suspend.dto.ts`
- `auto-suspend-exceptions/admin-finance-auto-suspend.exceptions.ts`
- `auto-suspend-locales/{en,hi}/admin-finance-auto-suspend-{errors,messages}.json` (English + Devanagari Hindi)
- `auto-suspend-mappers/admin-finance-auto-suspend.mapper.ts`
- `auto-suspend-mappers/admin-finance-auto-suspend-rag.mapper.ts`
- `auto-suspend-migrations/1796500000009-AdminFinanceAutoSuspend-CreateTable.ts` (applied, untouched per Rule 24)
- `auto-suspend-migrations/1796600000125-AdminFinanceAutoSuspend-AddSuspendedSinceAndWarningFlag.ts` (applied, adds `admin_members.suspended_since` & `admin_auto_suspend_rules.send_whatsapp_warning`)
- `auto-suspend-repositories/admin-finance-auto-suspend-rule.entity.ts`
- `auto-suspend-repositories/admin-finance-auto-suspend-{read,write}.repository.ts`
- `auto-suspend-repositories/admin-finance-auto-suspend.repository.ts`
- `auto-suspend-services/admin-finance-auto-suspend.service.ts`
- `auto-suspend-types/admin-finance-auto-suspend.types.ts`
- `auto-suspend-tests/{fixtures,harness,unit}/*`

Non-test, non-migration TypeScript source files: **15** (Rule 0I target `5–20`).

## 3. Controller & Endpoint Inventory
See `finance-auto-suspend-backend-contract.md` for all 5 routes, headers, guards, and status codes.

## 4. Frozen API Contract
See `finance-auto-suspend-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Read-only parity checked against `frontend/src/app/frontend_admin/admin_finance/finance_auto_suspend/`:
- `url_config.ts` & `api.ts`: exact match on all 4 frontend API paths (`RULES` GET/PUT, `EXECUTE`, `MEMBERS`, `MEMBER_BY_ID` restore).
- `admin_finance_auto_suspend.schemas.ts`: all rule and suspended member fields match 1:1 (including `sendWhatsappWarning` & `suspendedSince`).

## 6. Query & Mutation Flow / Key Sequences
- `PUT /rules`: verified JWT `actorId` (`401`) → tx → branch check (`404`) → upsert rule → `audit_logs` + `outbox_events` (`FINANCE.AUTO_SUSPEND.RULE_UPDATED` v1).
- `POST /execute/:branchId`: verified JWT `actorId` (`401`) → tx → branch check (`404`) → tenant-tz candidates (`ORDER BY m.id ASC FOR UPDATE OF m`) → suspend `ACTIVE` members → release only `OCCUPIED`/`EXPIRING` seats → `audit_logs` + `outbox_events` (`FINANCE.AUTO_SUSPEND.EXECUTED` v1).
- `PATCH /members/:memberId/restore`: verified JWT `actorId` (`401`) → tx → `findMemberForRestore` (`FOR UPDATE`, `404` missing, **`409` if status ≠ `SUSPENDED`**) → restore to `ACTIVE` → `audit_logs` + `outbox_events` (`FINANCE.AUTO_SUSPEND.MEMBER_RESTORED` v1).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-auto-suspend')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- `@AdminTenantId()` / `@AdminTenantScope()` / `resolveAuthorizedBranchId` enforce tenant & branch boundaries on every route.

## 8. Data and State Architecture
- Owned table: `public.admin_auto_suspend_rules` (`send_whatsapp_warning` mapped on entity). Applied migrations `1796500000009` and `1796600000125` untouched per Rule 24.
- Live duplicate unique index drift (`⚠️`): `"UQ_adm_auto_susp_gym_branch"` (non-partial) + `uq_adm_auto_susp_gym_branch` (partial).

## 9. Repository Layer & Query Methods
- `read.repository.ts`: `branchExistsForLibrary`, `queryAutoSuspendRulesList`, `findExistingRuleByBranch`, `findMemberForRestoreLock`, `querySuspendedMembersList`.
- `write.repository.ts`: `upsertAutoSuspendRuleRow`, `executeAutoSuspendUpdates`, `restoreSuspendedMemberRow`, `insertAutoSuspendAuditLog`, `insertAutoSuspendOutboxEvent`.
- `repository.ts`: thin Injectable facade (`findRuleByBranch` delegates to `findExistingRuleByBranch`; zero raw SQL in service).

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis/cache layer in submodule).

## 11. Event Emitter & Consumer Registry
- `FINANCE.AUTO_SUSPEND.RULE_UPDATED` (v1)
- `FINANCE.AUTO_SUSPEND.EXECUTED` (v1)
- `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED` (v1)
- Verified registered in `src/core/event-registry.constants.ts:230-232`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (manual HTTP execution; scheduled BullMQ worker is host-level follow-up).

## 13. Concurrency, Locks & Idempotency Rules
- Deadlock-safe `ORDER BY m.id ASC FOR UPDATE OF m` on bulk execute.
- `FOR UPDATE` on member restore with guarded `WHERE status::text = 'SUSPENDED'`.
- `IdempotencyInterceptor` (`required: true`) on all 3 mutation routes is durable PostgreSQL-backed (`public.idempotency_keys`, SHA-256 fingerprint, `409` mismatch protection). `CommandController.{executeRun,restoreMember}` enforce `ParseUUIDPipe`.
- All SQL timezone (`'Asia/Kolkata'`) and currency (`'INR'`) fallbacks are bound parameters (`$5/$6::text`). Stray empty import removed from `write.repository.ts`.

## 14. Error & Exception Registry
- `ADMIN.FINANCE_AUTO_SUSPEND.UNAUTHORIZED` (`401`)
- `VALIDATION.DTO.FAILED` (`400`, with optional `validationErrors`)
- `ADMIN.FINANCE_AUTO_SUSPEND.NOT_FOUND` (`404`)
- `ADMIN.FINANCE_AUTO_SUSPEND.CONFLICT` (`409`)
- `ADMIN.FINANCE_AUTO_SUSPEND.DATABASE_UNAVAILABLE` (`503`)
- `ADMIN.FINANCE_AUTO_SUSPEND.TRANSACTION_FAILED` (`500`, safe public message)

## 15. Security, PII & Audit Logging Requirements
- `public.audit_logs` records explicit `id`, `occurred_at`, `library_id`, `actor_id`, `actor_role`, `operation`, `request_id`, `old_value`, `new_value`.
- RAG mapper redacts `phone`, `memberCode`, `email`, and secrets on both `GET /rules` and `GET /members`.

## 16. Approved External & Infrastructure Dependencies
- 7/7 host slots declared in `contracts/required-core-contracts.json`.
- Sibling submodule imports: **0** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TS file carries `// RESPONSIBILITY:` and `// FLOW:` headers (Rules 76/79).
- All source files stay under Rule 75 line ceilings (`repository.ts` 283L → split cleanly).

## 18. ADR & Known Contract Gaps
- `⚠️` Duplicate live unique indexes on `admin_auto_suspend_rules` (migration `1796500000009` preserved per Rule 24).
- `⚠️` Host follow-ups: global filter forwarding `validationErrors`/`messageKey`, scheduled BullMQ relay worker (`bullmq` not installed in `backend/package.json`), live server/browser runtime checks.

## 19. Rule Compliance Checklist
- Rule 0A.2 (isolation & no sibling imports): PASS
- Rule 0I (15 non-test non-migration TS files, target 5–20): PASS
- Rule 7 / 75 / 89 (split repo <=200L, real mappers): PASS
- Rule 29 (soft-delete filtering): PASS
- Rule 41 (`ORDER BY m.id ASC FOR UPDATE OF m` & restore lock): PASS
- Rule 48 (command/query controller split): PASS
- Rule 49 / 50 (`audit_logs` + Rule 50 `outbox_events`): PASS
- Rule 71 / 124 (tenant-timezone `bounds.today`): PASS
- Rule 82A (read-only FE parity verified): PASS (`sendWhatsappWarning` + `suspendedSince` live & mapped)
- Rule 83 (RBAC + verified JWT `actorId` `401` + `BLOCKED -> 409`): PASS
- Rule 103 (`Idempotency-Key` `required: true` on all 3 mutations): PASS (`⚠️` host store)
- Rule 117 (RAG PII redaction on both GET routes): PASS

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `auto-suspend-tests/fixtures/` (8 canonical states + mock catalog).
- Harness: `auto-suspend-tests/harness/`.
- Unit suite: `auto-suspend-tests/unit/admin-finance-auto-suspend.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep folder at `src/backend-admin/admin-modules/admin-finance/finance-auto-suspend/`.
2. Register `FinanceAutoSuspendModule` in `admin-finance.module.ts` (already wired).
3. Register `AdminFinanceAutoSuspendCreateTable1796500000009` in host migration registry (already wired).
4. Provide 7 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Initial static-scan documentation. |
| 1.1.0 | 2026-12-20 | AI Auditor | Unit 13 audit & fixes: fixed critical `restoreMember` guard (`BLOCKED`/`EXPIRED -> 409`), seat release guard (`OCCUPIED`/`EXPIRING` only), verified JWT `actorId` (`401`), tenant-tz `bounds.today`, explicit PG enum casts, `ORDER BY m.id ASC FOR UPDATE OF m`, atomic `audit_logs` + Rule 50 `outbox_events`, Rule 7/75 repo split (`283L` → `read`/`write`/facade + `types`), real mappers, RAG on both GET routes w/ PII redaction, EN/HI Roman Hinglish locales, `7/7` contracts, expanded tests, live PG rollback verification. |
