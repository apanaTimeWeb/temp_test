---
feature: "admin-staff-payroll"
owner_role: "admin"
domain: "admin-staff"
module_version: "1.3.0"
api_contract_source: "staff-payroll-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin staff-payroll Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP route(s), 2 service/helper file(s), 2 repository file(s), 1 entity file(s) under `admin-staff/staff-payroll`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), feature entitlement (`CoreFeatureEntitlementGuard`, `@RequireFeature('admin:staff-payroll')`), durable idempotency interceptor (`IdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `payroll-constants/admin-staff-payroll.constants.ts` | `constants` |
| `payroll-controllers/admin-staff-payroll-command.controller.ts` | `controller` |
| `payroll-controllers/admin-staff-payroll-query.controller.ts` | `controller` |
| `payroll-domain/admin-staff-payroll.domain.ts` | `domain` |
| `payroll-dto/admin-staff-payroll.dto.ts` | `dto` |
| `payroll-exceptions/admin-staff-payroll.exceptions.ts` | `exceptions` |
| `payroll-mappers/admin-staff-payroll-rag.mapper.ts` | `mapper` |
| `payroll-mappers/admin-staff-payroll.mapper.ts` | `mapper` |
| `payroll-repositories/admin-staff-payroll-read.repository.ts` | `repository` |
| `payroll-repositories/admin-staff-payroll-salary.entity.ts` | `entity` |
| `payroll-repositories/admin-staff-payroll-write.repository.ts` | `repository` |
| `payroll-services/admin-staff-payroll.service.ts` | `service` |
| `payroll-types/admin-staff-payroll.types.ts` | `types` |
| `staff-payroll.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-staff-payroll-command.controller` | POST | `/api/v1/admin/staff_payroll` | `createPayroll` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-payroll-command.controller` | POST | `/api/v1/admin/staff_payroll/disburse` | `disbursePayroll` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-payroll-command.controller` | PATCH | `/api/v1/admin/staff_payroll/:id/status` | `updateStatus` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-payroll-query.controller` | GET | `/api/v1/admin/staff_payroll` | `listPayrolls` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |
| `admin-staff-payroll-query.controller` | GET | `/api/v1/admin/staff_payroll/:id/slip` | `getSlip` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `staff-payroll-backend-contract.md`.
- DTOs: `admin-staff-payroll.dto.ts`.
- Mappers: `admin-staff-payroll-rag.mapper.ts`, `admin-staff-payroll.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_staff/staff_payroll` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **POST `/api/v1/admin/staff_payroll`**: Guards -> `admin-staff-payroll-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **POST `/api/v1/admin/staff_payroll/disburse`**: Guards -> `admin-staff-payroll-command.controller.HttpCode` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **PATCH `/api/v1/admin/staff_payroll/:id/status`**: Guards -> `admin-staff-payroll-command.controller.updateStatus` -> local service -> `executePayrollStatusToggle` -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_payroll`**: Guards -> `admin-staff-payroll-query.controller.listPayrolls` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.
- **GET `/api/v1/admin/staff_payroll/:id/slip`**: Guards -> `admin-staff-payroll-query.controller.getSlip` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:staff-payroll')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: `admin-staff-payroll-salary.entity.ts` -> `public.admin_staff_payrolls`.
- Migrations (3): `1796500000028-AdminStaffPayroll-CreateTable.ts`, `1796600000120-AdminStaffPayroll-AddMakerCheckerAndChecks.ts`, `1796600000145-AdminStaffPayroll-PartialUniqueActiveMonth.ts`.
- Live PG `admin_staff_payrolls`: 21 cols, 18 constraints (16 valid; `CHK_adm_stf_pay_amt_nonneg` and `FK_adm_payroll_staff_id` remain `NOT VALID` from applied migration `120`, untouched per Rule 24), partial unique index `UQ_adm_stf_pay_staff_mo_active` (`WHERE deleted_at IS NULL`).

## 9. Repository Layer & Query Methods
- Repositories (2): `admin-staff-payroll-read.repository.ts`, `admin-staff-payroll-write.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `staff-payroll`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts:212-214`): `ADMIN.STAFF_PAYROLL.CREATED`, `ADMIN.STAFF_PAYROLL.DISBURSED`, `ADMIN.STAFF_PAYROLL.UPDATED` (all v1).
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales: `7` error keys (incl. `FORBIDDEN`), `5` message keys (incl. `STATUS_UPDATED`); HI locales use Devanagari script (parity verified by unit spec).
- Service logs DB errors strictly via PII-free NestJS `Logger` format: `STAFF_PAYROLL_DB_ERROR code=<pgCode|none> name=<ErrorName>`.

## 15. Security, PII & Audit Logging Requirements
- PII and individual compensation minor-unit fields stripped recursively in `?format=rag` mappers (Rule 117) while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 0/7 (none).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **In-Scope**: 5 HTTP routes under `/api/v1/admin/staff_payroll` (alias `/api/v1/admin/staff/payroll`) matching frontend `admin_staff_payroll.url_config.ts` and `.api.ts` 1:1.
- **In-Scope**: `AdminStaffPayrollService`, concern-split `AdminStaffPayrollReadRepository` & `AdminStaffPayrollWriteRepository`, owned table `admin_staff_payrolls` (with read-only joins on `branches`/`admin_staff` and immutable double-entry journal writes to `public.ledger_entries`).
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), durable idempotency store, global exception filter forwarding, and BullMQ outbox relay worker are host/`admin-core` concerns; sibling sub-modules `staff-attendance` and `staff-directory` are never imported (Rule 0A.2).
- Strict layer separation & Rule 75 compliance: split `repository.ts` (`232L > 200L`) into `read.repository.ts` & `write.repository.ts`, extracted `payroll-types/`.
- Exact BigInt minor-unit arithmetic (`net = gross + allowances - deductions - advance >= 0n`, zero floats), ISO-4217 currency, mandatory verified JWT actor (`401`), `FOR UPDATE` locking on disbursal, balanced immutable `public.ledger_entries` (`DEBIT STAFF_PAYROLL_EXPENSE` / `CREDIT CASH_RECEIPTS`).
- Live PG parity: explicit `::public.admin_staff_payrolls_status_enum` casts; partial `UQ_adm_stf_pay_staff_mo_active` (`WHERE deleted_at IS NULL`) checked via `hasDuplicatePayroll` + `driverError?.code` `23505->409`. Zero duplicate indexes on `admin_staff_payrolls` & `ledger_entries`.
- Applied migrations `1796500000028`, `1796600000120`, and `1796600000145` untouched (Rule 24); `CHK_adm_stf_pay_amt_nonneg` and `FK_adm_payroll_staff_id` remain `NOT VALID` on live PG.
- Host follow-ups: `ADMIN.STAFF_PAYROLL.*` registered in `src/core/event-registry.constants.ts:212-214`; pending items remain durable PG `idempotency_keys`, global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`3/3 PASS`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-staff-payroll.spec.ts`.
- Fixtures (8-state catalog): `admin-staff-payroll-8states.fixture.ts`, `admin-staff-payroll-mock-scenarios.ts`.
- Harness: `admin-staff-payroll.harness.ts`, `staff-payroll.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `staff-payroll/` under `src/backend-admin/admin-modules/admin-staff/`.
2. Wire inside `admin-staff.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (0/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 34 audit: added `ParseUUIDPipe` on `GET :id/slip`, parameterized outbox `schema_version` (`$6::int` via `ADMIN_STAFF_PAYROLL_OUTBOX_SCHEMA_VERSION`), extracted `ADMIN_STAFF_PAYROLL_DEFAULT_CURRENCY`, confirmed `EVENT_REGISTRY` registration (`200-201`), and verified live PG TX rollback check incl. balanced `ledger_entries`. |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
