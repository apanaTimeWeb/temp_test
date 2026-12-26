---
feature: "admin-finance-security-deposits"
owner_role: "admin"
domain: "admin-finance"
module_version: "1.3.0"
api_contract_source: "finance-security-deposits-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin finance-security-deposits Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP route(s), 1 service file(s), 3 repository file(s), 1 entity file(s) under `admin-finance/finance-security-deposits`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `finance-security-deposits.module.ts` | `module` |
| `security-deposits-constants/admin-finance-security-deposits.constants.ts` | `constants` |
| `security-deposits-controllers/admin-finance-security-deposits-command.controller.ts` | `controller` |
| `security-deposits-controllers/admin-finance-security-deposits-query.controller.ts` | `controller` |
| `security-deposits-domain/admin-finance-security-deposits.domain.ts` | `domain` |
| `security-deposits-dto/admin-finance-security-deposits.dto.ts` | `dto` |
| `security-deposits-exceptions/admin-finance-security-deposits.exceptions.ts` | `exceptions` |
| `security-deposits-mappers/admin-finance-security-deposits-rag.mapper.ts` | `mapper` |
| `security-deposits-mappers/admin-finance-security-deposits.mapper.ts` | `mapper` |
| `security-deposits-repositories/admin-finance-security-deposits-deposit.entity.ts` | `entity` |
| `security-deposits-repositories/admin-finance-security-deposits-read.repository.ts` | `repository` |
| `security-deposits-repositories/admin-finance-security-deposits-write.repository.ts` | `repository` |
| `security-deposits-repositories/admin-finance-security-deposits.repository.ts` | `repository` |
| `security-deposits-services/admin-finance-security-deposits.service.ts` | `service` |
| `security-deposits-types/admin-finance-security-deposits.types.ts` | `types` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-finance-security-deposits-command.controller` | POST | `/api/v1/admin/finance/security-deposits` | `createDeposit` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-security-deposits')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-finance-security-deposits-command.controller` | PATCH | `/api/v1/admin/finance/security-deposits/:id/settle` | `settleDeposit` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-security-deposits')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-finance-security-deposits-query.controller` | GET | `/api/v1/admin/finance/security-deposits` | `listDeposits` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-security-deposits')`, `ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `finance-security-deposits-backend-contract.md`.
- DTOs: `admin-finance-security-deposits.dto.ts`.
- Mappers: `admin-finance-security-deposits-rag.mapper.ts`, `admin-finance-security-deposits.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_finance/finance_security_deposits` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/finance/security-deposits`**: Guards -> `admin-finance-security-deposits-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/finance/security-deposits/:id/settle`**: Guards -> `admin-finance-security-deposits-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/finance/security-deposits`**: Guards -> `admin-finance-security-deposits-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-security-deposits')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-finance-security-deposits-deposit.entity.ts` -> `public.admin_security_deposits`.
- Migrations: `1796500000013-AdminFinanceSecurityDeposits-CreateTable.ts`, `1796600000121-AdminFinanceSecurityDeposits-AddCheckConstraints.ts`.

## 9. Repository Layer & Query Methods
- Repositories (3): `admin-finance-security-deposits-read.repository.ts`, `admin-finance-security-deposits-write.repository.ts`, `admin-finance-security-deposits.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `finance-security-deposits`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts:240-241`): `FINANCE.SECURITY_DEPOSIT.CREATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales (HI in Devanagari): `6` error keys, `3` message keys.
- Unexpected DB/ORM errors emit PII-free NestJS `Logger` line `SECURITY_DEPOSITS_DB_ERROR name=<errName> pgCode=<code|none>`.

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 7/7 (`JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows`).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **Routes**: `POST /api/v1/admin/finance/security-deposits`, `PATCH /api/v1/admin/finance/security-deposits/:id/settle`, `GET /api/v1/admin/finance/security-deposits`
- **Guards**: `JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-security-deposits')`, `AdminRole.ADMIN`, `AdminRole.LIBRARY_OWNER`)
- **Owned Table**: `public.admin_security_deposits` (`admin_security_deposits_status_enum`: `HELD`, `REFUNDED`, `FORFEITED`)
- **Related Tables**: `public.ledger_entries` (balanced double-entry on collection and final settlement), `public.audit_logs`, `public.outbox_events` (`FINANCE.SECURITY_DEPOSIT.CREATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`), `public.admin_members`/`public.branches`/`public.libraries` (read joins/tz).
- `⚠️` Live PG schema drift (`1796500000013` untouched per Rule 24): live `admin_security_deposits.status` is PG enum `admin_security_deposits_status_enum`.
- **Applied Migrations (untouched, Rule 24)**: `security-deposits-migrations/1796500000013-AdminFinanceSecurityDeposits-CreateTable.ts`, `security-deposits-migrations/1796600000121-AdminFinanceSecurityDeposits-AddCheckConstraints.ts`
- `finance-security-deposits.module.ts`
- `security-deposits-constants/admin-finance-security-deposits.constants.ts`
- `security-deposits-types/admin-finance-security-deposits.types.ts`

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-finance-security-deposits.spec.ts`.
- Fixtures (8-state catalog): `admin-finance-security-deposits-8states.fixture.ts`, `admin-finance-security-deposits-mock-scenarios.ts`.
- Harness: `admin-finance-security-deposits.harness.ts`, `finance-security-deposits.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `finance-security-deposits/` under `src/backend-admin/admin-modules/admin-finance/`.
2. Wire inside `admin-finance.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
| 1.3.0 | 2026-12-20 | AI Auditor | Unit 17 re-audit fixes: `ParseUUIDPipe` on `PATCH :id/settle`, `ADMIN_FINANCE_SECURITY_DEPOSITS_DEFAULT_CURRENCY` replacing raw `'INR'` literals in DTO/service, removed stray empty `@nestjs/common` import and bound `ADMIN_FINANCE_SECURITY_DEPOSITS_EVENT_SCHEMA_VERSION` in `write.repository.ts`, added `studentName` to RAG `PII_KEYS` (dropped from `title` fallback), expanded unit spec, logged live PG enum drift (`⚠️`). |
| 1.4.0 | 2026-12-26 | Antigravity | Unit 17 deep audit fixes: moved raw `public.users` actor lookup SQL from service to `read.repository.ts` (`findActorDisplayNameById`) / `repository.ts` (`findActorDisplayName`); added PII-free NestJS `Logger` (`SECURITY_DEPOSITS_DB_ERROR`); replaced UTC `.toISOString().slice(0,10)` fallback in `write.repository.ts` with local `YYYY-MM-DD`; cast `collected_date::text` & `refunded_date::text` in `read/write.repository.ts` (fixed live PG IST `-1 day` date shift bug caught in TX test!); added `transaction_ref`/`beneficiaryAccount`/`beneficiary_account` to RAG `PII_KEYS`; synced contract/feature docs (`CoreFeatureEntitlementGuard`, `1796600000121`, `event-registry:240-241`, Devanagari HI `6/3`). |
