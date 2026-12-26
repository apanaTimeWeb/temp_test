---
feature: "admin-finance-refunds"
owner_role: "admin"
domain: "admin-finance"
module_version: "1.3.0"
api_contract_source: "finance-refunds-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin finance-refunds Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP route(s), 1 service file(s), 3 repository file(s), 1 entity file(s) under `admin-finance/finance-refunds`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `finance-refunds.module.ts` | `module` |
| `refunds-constants/admin-finance-refunds.constants.ts` | `constants` |
| `refunds-controllers/admin-finance-refunds-command.controller.ts` | `controller` |
| `refunds-controllers/admin-finance-refunds-query.controller.ts` | `controller` |
| `refunds-domain/admin-finance-refunds.domain.ts` | `domain` |
| `refunds-dto/admin-finance-refunds.dto.ts` | `dto` |
| `refunds-exceptions/admin-finance-refunds.exceptions.ts` | `exceptions` |
| `refunds-mappers/admin-finance-refunds-rag.mapper.ts` | `mapper` |
| `refunds-mappers/admin-finance-refunds.mapper.ts` | `mapper` |
| `refunds-repositories/admin-finance-refunds-read.repository.ts` | `repository` |
| `refunds-repositories/admin-finance-refunds-refund.entity.ts` | `entity` |
| `refunds-repositories/admin-finance-refunds-write.repository.ts` | `repository` |
| `refunds-repositories/admin-finance-refunds.repository.ts` | `repository` |
| `refunds-services/admin-finance-refunds.service.ts` | `service` |
| `refunds-types/admin-finance-refunds.types.ts` | `types` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-finance-refunds-command.controller` | POST | `/api/v1/admin/finance/refunds` | `createRefund` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-refunds')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-finance-refunds-command.controller` | PATCH | `/api/v1/admin/finance/refunds/:id/status` | `updateStatus` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-refunds')`, `ADMIN, LIBRARY_OWNER`) |
| `admin-finance-refunds-query.controller` | GET | `/api/v1/admin/finance/refunds` | `listRefunds` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-refunds')`, `ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `finance-refunds-backend-contract.md`.
- DTOs: `admin-finance-refunds.dto.ts`.
- Mappers: `admin-finance-refunds-rag.mapper.ts`, `admin-finance-refunds.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_finance/finance_refunds` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/finance/refunds`**: Guards -> `admin-finance-refunds-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/finance/refunds/:id/status`**: Guards -> `admin-finance-refunds-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/finance/refunds`**: Guards -> `admin-finance-refunds-query.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-refunds')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-finance-refunds-refund.entity.ts` -> `public.admin_refunds` (incl. `transaction_utr`, `beneficiary_account`, `receipt_number`, `notes`).
- Migrations: `1796500000012-AdminFinanceRefunds-CreateTable.ts`, `1796600000122-AdminFinanceRefunds-AddDisbursementColumns.ts`.

## 9. Repository Layer & Query Methods
- Repositories (3): `admin-finance-refunds-read.repository.ts`, `admin-finance-refunds-write.repository.ts`, `admin-finance-refunds.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `finance-refunds`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts:238-239`): `FINANCE.REFUND.CREATED`, `FINANCE.REFUND.STATUS_UPDATED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales (HI in Devanagari): `6` error keys, `3` message keys.
- Unexpected DB/ORM errors emit PII-free NestJS `Logger` line `REFUNDS_DB_ERROR name=<errName> pgCode=<code|none>`.

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) including `beneficiaryAccount`/`beneficiary_account`, `transactionUtr`/`transaction_utr`, `receiptNumber`/`receipt_number` while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 7/7 (`JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows`).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **Routes**: `POST /api/v1/admin/finance/refunds`, `PATCH /api/v1/admin/finance/refunds/:id/status`, `GET /api/v1/admin/finance/refunds`
- **Guards**: `JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-refunds')`, `AdminRole.ADMIN`, `AdminRole.LIBRARY_OWNER`)
- **Owned Table**: `public.admin_refunds` (`admin_refunds_status_enum`: `PENDING`, `REQUESTED`, `APPROVED`, `PROCESSED`, `DISBURSED`, `REJECTED`)
- **Related Tables (authorized write/join)**: `public.ledger_entries` (balanced double-entry on `PROCESSED|DISBURSED`), `public.audit_logs`, `public.outbox_events` (`FINANCE.REFUND.CREATED`, `FINANCE.REFUND.STATUS_UPDATED`), `public.admin_members`/`public.branches`/`public.libraries` (read joins/tz), `public.admin_payments`/`public.admin_security_deposits` (optional link ownership checks).
- `⚠️` Live PG schema drift (`1796500000012` untouched per Rule 24): live `public.admin_refunds.status` is PG enum `admin_refunds_status_enum` (default `'REQUESTED'`).
- **Applied Migrations (untouched, Rule 24)**: `refunds-migrations/1796500000012-AdminFinanceRefunds-CreateTable.ts`, `refunds-migrations/1796600000122-AdminFinanceRefunds-AddDisbursementColumns.ts`
- `finance-refunds.module.ts`
- `refunds-constants/admin-finance-refunds.constants.ts`
- `refunds-types/admin-finance-refunds.types.ts`

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-finance-refunds.spec.ts`.
- Fixtures (8-state catalog): `admin-finance-refunds-8states.fixture.ts`, `admin-finance-refunds-mock-scenarios.ts`.
- Harness: `admin-finance-refunds.harness.ts`, `finance-refunds.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `finance-refunds/` under `src/backend-admin/admin-modules/admin-finance/`.
2. Wire inside `admin-finance.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (7/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
| 1.3.0 | 2026-12-20 | AI Auditor | Unit 16 re-audit fixes: `ParseUUIDPipe` on `PATCH :id/status`, `ADMIN_FINANCE_REFUNDS_DEFAULT_CURRENCY` constant replacing raw `'INR'` literals in DTO/service, removed stray empty `@nestjs/common` import and bound `ADMIN_FINANCE_REFUNDS_EVENT_SCHEMA_VERSION` in `write.repository.ts`, added `studentName` to RAG `PII_KEYS` (and removed from `title` fallback), updated unit spec, logged live PG enum drift (`⚠️`). |
| 1.4.0 | 2026-12-26 | Antigravity | Unit 16 deep audit fixes: redacted `beneficiaryAccount`/`beneficiary_account`, `transactionUtr`/`transaction_utr`, `receiptNumber`/`receipt_number` in RAG mapper; mapped 4 live disbursement columns from `1796600000122` on `AdminFinanceRefundsRefundEntity`; added PII-free NestJS `Logger` (`REFUNDS_DB_ERROR`) in service; synced contract/feature docs (`CoreFeatureEntitlementGuard`, `1796600000122`, `event-registry:238-239`, Devanagari HI `6/3`). |
