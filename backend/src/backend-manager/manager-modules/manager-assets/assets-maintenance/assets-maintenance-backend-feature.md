---
feature: "manager-assets-maintenance"
owner_role: "manager"
module_version: "1.2.0"
api_contract_source: "assets-maintenance-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "9/10 (host-core follow-ups noted)"
---

# Manager assets-maintenance Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 6 HTTP routes under `/api/v1/manager/assets/maintenance`: `GET /`, `GET /asset-options`, `GET /export-csv`, `POST /`, `PATCH /:id/status`, `DELETE /:id`.
- **In-Scope**: Owns `public.manager_asset_maintenance_logs` entity & migration (`1796600000001`). Orchestrates ticket creation (`admin_assets -> UNDER_REPAIR`), status completion (`admin_assets -> OPERATIONAL` + optional auto-expense in `admin_expenses`), formula-safe bounded CSV export, `PaginationMeta`, redacted `audit_logs`, and registered `outbox_events`.
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), idempotency (`IdempotencyInterceptor`), global exception filtering (`CoreApiExceptionFilter`), and `admin_assets`/`admin_expenses` DDL ownership (`backend-admin`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `assets-maintenance.module.ts` | module | Autonomous NestJS sub-module registration |
| `maintenance-constants/manager-assets-maintenance.constants.ts` | constants | Enums, status alias map, PG enum status labels, Rule 50 events, Rule 64 errors |
| `maintenance-controllers/manager-assets-maintenance-command.controller.ts` | controller | `POST /`, `PATCH /:id/status`, `DELETE /:id` with verified JWT actor/branch |
| `maintenance-controllers/manager-assets-maintenance-query.controller.ts` | controller | `GET /`, `GET /asset-options`, `GET /export-csv` + `?format=rag` |
| `maintenance-domain/manager-assets-maintenance.domain.ts` | domain | Pure domain interface |
| `maintenance-dto/manager-assets-maintenance.dto.ts` | dto | `class-validator` + `class-transformer` sanitized DTOs matching PG widths |
| `maintenance-exceptions/manager-assets-maintenance.exceptions.ts` | exception | Structured HTTP exceptions (`400/403/404/409/500/503`) |
| `maintenance-mappers/manager-assets-maintenance.mapper.ts` | mapper | Safe `BigInt` minor-unit row mapper + CSV injection sanitizer |
| `maintenance-mappers/manager-assets-maintenance-rag.mapper.ts` | mapper | PII-stripped RAG projection mapper |
| `maintenance-migrations/1796600000001-ManagerAssetsMaintenance-CreateTable.ts` | migration | Initial DDL for `manager_asset_maintenance_logs` (applied; untouched) |
| `maintenance-repositories/manager-assets-maintenance-log.entity.ts` | entity | Owning TypeORM entity for `manager_asset_maintenance_logs` |
| `maintenance-repositories/manager-assets-maintenance-read.repository.ts` | repository | Concern-split read queries (`manager_asset_maintenance_logs`, `admin_assets`, `libraries`) |
| `maintenance-repositories/manager-assets-maintenance-audit.helper.ts` | helper | Transactional `audit_logs` + `outbox_events` persistence |
| `maintenance-repositories/manager-assets-maintenance.repository.ts` | repository | Transactional write (`createLog`, `updateStatus`, `softDeleteLog`) |
| `maintenance-services/manager-assets-maintenance.service.ts` | service | Tenant/branch guards, calendar date checks, bounded CSV export, TX orchestration |
| `maintenance-types/manager-assets-maintenance.types.ts` | types | Isolated row/option/filter/actor/outcome interfaces |
| `maintenance-locales/{en,hi}/*.json` | locales | Roman Hinglish + English error & message bundles |
| `contracts/core-contracts.stub.ts` & `required-core-contracts.json` | contracts | Ambient host stubs & 7-slot manifest |
| `maintenance-tests/unit/*.spec.ts` & `*-live-readonly.integration.test.mjs` | tests | Behavioral unit tests & live read-only PG verification |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `QueryController.listLogs` | GET | `/api/v1/manager/assets/maintenance` | Paginated maintenance tickets | `200, 400, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `QueryController.listAssetOptions` | GET | `/api/v1/manager/assets/maintenance/asset-options` | Branch asset dropdown options | `200, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `QueryController.exportCsv` | GET | `/api/v1/manager/assets/maintenance/export-csv` | Bounded formula-safe CSV export | `200, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `CommandController.createLog` | POST | `/api/v1/manager/assets/maintenance` | Create ticket + set asset `UNDER_REPAIR` | `201, 400, 401, 403, 404, 409, 503` | `JwtAuthGuard, RolesGuard, IdempotencyInterceptor` |
| `CommandController.updateStatus` | PATCH | `/api/v1/manager/assets/maintenance/:id/status` | Update status, auto-expense, restore asset `OPERATIONAL` | `200, 400, 401, 403, 404, 409, 503` | `JwtAuthGuard, RolesGuard, IdempotencyInterceptor` |
| `CommandController.deleteLog` | DELETE | `/api/v1/manager/assets/maintenance/:id` | Branch-scoped soft-delete | `200, 400, 401, 403, 404, 503` | `JwtAuthGuard, RolesGuard` |

## 4. Frozen API Contract
See `assets-maintenance-backend-contract.md`. Exact 1:1 parity with `frontend/src/app/frontend_manager/manager_accounts_assets/assets_maintenance/config/manager_assets_maintenance.url_config.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `ManagerAssetsMaintenanceApiSchema.ts`: `id`, `branchId`, `assetId`, `assetCode`, `assetName`, `locationWithinBranch`, `expenseId`, `issue`, `reportedDate`, `scheduledDate`, `completedDate`, `vendorName`, `costMinor`, `currency`, `status`.

## 6. Query & Mutation Flow / Key Sequences
1. `createLog`: locks asset `FOR UPDATE` (tenant + JWT branch scoped), blocks `RETIRED`/`DISPOSED` (`409`), inserts `PENDING` ticket with explicit PG enum cast, transitions asset to `UNDER_REPAIR` (`revision + 1`), emits `audit_logs` + `ASSETS.REGISTER.UPDATED`.
2. `updateStatus`: locks ticket `FOR UPDATE` (branch scoped), blocks `COMPLETED` edit (`409`), on `COMPLETED` inserts `admin_expenses` (`PENDING_APPROVAL`, collision-resistant voucher, `description <= 255`, verified `actorId`) if `costMinor > 0` + restores asset to `OPERATIONAL` (`revision + 1`), emits `audit_logs` + `outbox_events`.
3. `deleteLog`: branch-scoped soft-delete + `audit_logs` + `outbox_events`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Roles: `ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`.
- Branch-scoped JWT cannot read/list/create/update/delete across another `branchId` (`403` on query mismatch, `WHERE branch_id = $3::uuid` on all mutations).

## 8. Data and State Architecture
- **Owned Table**: `public.manager_asset_maintenance_logs` (entity + migration `1796600000001`).
- **Live PG Schema Drift Noted**: Live table uses enum `manager_asset_maintenance_logs_status_enum` (`PENDING`, `IN_PROGRESS`, `COMPLETED`) and omits `revision`, whereas initial migration `1796600000001` declared `varchar(32)` + `revision`. Applied migration left untouched (Rule 24); runtime SQL matches live PG strictly.
- **Cross-Role Same-DB Tables**: `public.admin_assets` (`admin_assets_status_enum`: `ACTIVE`, `OPERATIONAL`, `UNDER_REPAIR`, `MAINTENANCE_REQUIRED`, `RETIRED`, `DISPOSED`), `public.admin_expenses`.

## 9. Repository Layer & Query Methods
- Concern-split: `ManagerAssetsMaintenanceReadRepository` (4 reads) + `ManagerAssetsMaintenanceRepository` (3 writes).
- Deterministic ordering: `ORDER BY l.reported_date DESC, l.created_at DESC, l.id DESC` and `ORDER BY name ASC, id ASC`.

## 10. Caching Strategy & Redis Key Registry
- No Redis cache inside this sub-module (`NOT_APPLICABLE`).

## 11. Event Emitter & Consumer Registry
- **Emitted (via transactional `public.outbox_events`)**:
  - `ASSETS.REGISTER.UPDATED` (v1) — registered in `src/core/event-registry.constants.ts`
  - `ACCOUNTING.EXPENSE.CREATED` (v1) — registered in `src/core/event-registry.constants.ts`
- **Consumed**: None.

## 12. Background Jobs & Distributed Queue Tasks
- None inside this sub-module (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- `FOR UPDATE` on `admin_assets` (`createLog`) and `manager_asset_maintenance_logs` (`updateStatus`); `IdempotencyInterceptor` on `POST /` and `PATCH :id/status`.

## 14. Error & Exception Registry
| Exception | ErrorCode | HTTP Status | Message Key |
|---|---|---|---|
| `ValidationException` | `ASSETS.MAINTENANCE.VALIDATION_FAILED` | `HttpStatus.BAD_REQUEST` | `errors.manager_assets_maintenance.validationFailed` |
| `ForbiddenException` | `ASSETS.MAINTENANCE.FORBIDDEN` | `HttpStatus.FORBIDDEN` | `errors.manager_assets_maintenance.forbidden` |
| `NotFoundException` | `ASSETS.MAINTENANCE.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.manager_assets_maintenance.notFound` |
| `ConflictException` | `ASSETS.MAINTENANCE.ALREADY_COMPLETED` / `ASSET_TERMINAL` / `CONFLICT` | `HttpStatus.CONFLICT` | `errors.manager_assets_maintenance.*` |
| `DatabaseUnavailableException` | `ASSETS.MAINTENANCE.DB_UNAVAILABLE` | `HttpStatus.SERVICE_UNAVAILABLE` | `errors.manager_assets_maintenance.databaseUnavailable` |
| `TransactionFailedException` | `ASSETS.MAINTENANCE.TX_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.manager_assets_maintenance.transactionFailed` |

## 15. Security, PII & Audit Logging Requirements
- HTML/control-char stripping on `issue`/`vendorName`; CSV formula neutralization; RAG `libraryId`/PII stripping; redacted `audit_logs` on create/update/delete + auto-expense.

## 16. Approved External & Infrastructure Dependencies
- Core contracts (7/7 budget): `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger`.
- Sibling imports: **NONE**.

## 17. File Responsibility Map & Architecture Exceptions
- Every executable file starts with `// RESPONSIBILITY:` + `// FLOW:` headers and stays within Rule 75 ceilings.
- **Role-level coupling note (`P0-OWN`)**: Updates `admin_assets.status` & inserts `admin_expenses` on `COMPLETED` (owners: `backend-admin`). No competing entity/DDL created.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Migration vs Live PG Drift)**: Applied migration `1796600000001` declares `varchar(32)` + `revision`; live PG has `manager_asset_maintenance_logs_status_enum` and no `revision`. Runtime SQL strictly matches live PG without rewriting historical migration.
- **Frontend Width Gap (closed in FE v2.1)**: FE `MANAGER_MAINTENANCE_LIMITS.ISSUE_MAX` aligned from `500` to `255` matching BE DTO & live PG `varchar(255)`.
- **Host/Core Follow-Ups**: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## 19. Rule Compliance Checklist
- Rules `0A.2`, `0G`, `0H`, `0I`, `3`, `6`, `7`, `8A.1`, `9`, `10`, `11`, `12`, `18`, `19`, `24`, `29`, `30`, `36`, `37`, `41`, `46`, `48`, `50`, `64`, `70`, `71`, `73`, `75`, `76`, `79`, `80`, `82A`, `83`, `84`, `88`, `89`, `94`, `95`, `101`, `107`, `109`, `116`, `117`, `124` audited and repaired inside Unit 04 scope.

## 20. Standalone Run, Mock & Test Harness
- Harness: `maintenance-tests/harness/manager-assets-maintenance.harness.ts` & `assets-maintenance.seed.ts`.
- Fixtures: 8 canonical scenarios in `maintenance-tests/fixtures/manager-assets-maintenance-mock-scenarios.ts`.
- Unit test: `npx tsx --test src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-tests/unit/manager-assets-maintenance.spec.ts`.
- Live read-only PG test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-tests/unit/manager-assets-maintenance-live-readonly.integration.test.mjs`.

## 21. Module Portability & Host Integration Guide
1. Place folder under `src/backend-manager/manager-modules/manager-assets/`.
2. Import `AssetsMaintenanceModule` in `manager-assets.module.ts`.
3. Ensure migration `1796600000001` and `admin_assets`, `admin_expenses`, `audit_logs`, `outbox_events` exist.
4. Confirm `ASSETS.REGISTER.UPDATED` and `ACCOUNTING.EXPENSE.CREATED` exist in `src/core/event-registry.constants.ts`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.2.0` | `2026-12-21` | AI Architect | Unit 04 re-audit & polish: labeled `exportCsv` minor-unit header `Cost (Paise)` and used `resolveTenantBusinessDate` for CSV filename, aligned `CSV_FORMULA_PREFIX_RE` with FE leading-whitespace neutralization, added regression assertions, closed FE `ISSUE_MAX=255` gap, and ran live PG TX rollback verification. |
| `1.1.0` | `2026-12-21` | AI Architect | Full Unit 04 audit & repair: fixed 3 guaranteed PG enum 500 crashes (`UNDER_MAINTENANCE -> UNDER_REPAIR`, `WORKING -> OPERATIONAL`, `OPEN -> PENDING`), matched `issue <= 255` live width, removed `::double precision` cast (`BigInt`), added branch-scoped `FOR UPDATE` + `RETIRED`/`DISPOSED` & `COMPLETED` `409` guards, safe auto-expense insert w/ voucher & enum casts, `PaginationMeta`, bounded formula-safe CSV export, atomic `audit_logs` + registered `outbox_events`, EN/HI Roman Hinglish locales, behavioral + live read-only PG tests. |
