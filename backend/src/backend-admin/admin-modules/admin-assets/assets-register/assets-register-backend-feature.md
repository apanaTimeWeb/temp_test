---
feature: "admin-assets-register"
owner_role: "admin"
module_version: "1.3.0"
api_contract_source: "assets-register-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "AUDITED_AND_VERIFIED_MODULE_SCOPED"
portability_score: "MODULE_SCOPED_PASS (host/env follow-ups tracked in AI_REPAIR_SCOPE.md)"
---

# Admin assets-register Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope:** 7 HTTP routes under `/api/v1/admin/assets` owned by `AdminAssetsRegisterQueryController` and `AdminAssetsRegisterCommandController`; services `AdminAssetsRegisterService`, `AdminAssetsRegisterCommandService`; concern-split repositories (`read`, `write`, facade); owned table `public.admin_assets`.
- **Non-Scope / Delegated:** Auth (`JwtAuthGuard`), RBAC (`RolesGuard`), tenant extraction (`AdminTenantScope`), idempotency interceptor (`IdempotencyInterceptor`), global exception filter, BullMQ outbox relay, and event registry live in `admin-core/` or `src/core/`. No sibling modules imported.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `assets-register.module.ts` | module | NestJS module registration |
| `register-constants/admin-assets-register.constants.ts` | constants | Enums, regexes, Rule 50 events, messages, errors |
| `register-controllers/admin-assets-register-command.controller.ts` | controller | 4 mutation routes (`POST`, `PATCH`, `PATCH /amc`, `DELETE`) |
| `register-controllers/admin-assets-register-query.controller.ts` | controller | 3 query routes (`GET`, `GET /kpis`, `GET /:id`) |
| `register-domain/admin-assets-register.domain.ts` | domain | Pure domain types |
| `register-domain/admin-assets-register-validation.domain.ts` | domain | DTO flatten, calendar-date, BIGINT & date-order checks |
| `register-dto/admin-assets-register.dto.ts` | dto | `AdminAssetsRegisterCreateDto` |
| `register-dto/admin-assets-register-update.dto.ts` | dto | `AdminAssetsRegisterUpdateDto` |
| `register-dto/admin-assets-register-extra.dto.ts` | dto | `UpdateAmcDto`, `ListQueryDto`, `KpiQueryDto` |
| `register-exceptions/admin-assets-register.exceptions.ts` | exception | Typed HTTP exceptions with `errorCode`, `messageKey`, `validationErrors` |
| `register-mappers/admin-assets-register.mapper.ts` | mapper | Row->Domain, KPI mapper, `toDbAmcStatus`/`fromDbAmcStatus`, LIKE escaping |
| `register-mappers/admin-assets-register-rag.mapper.ts` | mapper | `?format=rag` projection with PII stripping |
| `register-repositories/admin-assets-register-asset.entity.ts` | entity | TypeORM entity for `public.admin_assets` |
| `register-repositories/admin-assets-register-read.repository.ts` | repository | Scoped reads, KPI CTE, `FOR UPDATE`, branch/code checks, tenant today |
| `register-repositories/admin-assets-register-write.repository.ts` | repository | Qualified `RETURNING` writes, `audit_logs`, `outbox_events` |
| `register-repositories/admin-assets-register.repository.ts` | repository | Thin injectable facade |
| `register-services/admin-assets-register-command.service.ts` | service | Transactional mutations + audit + outbox |
| `register-services/admin-assets-register.service.ts` | service | Read orchestration + command facade |
| `register-types/admin-assets-register.types.ts` | types | Internal SQL row, input, patch, audit, outbox types |
| `register-migrations/1796500000003-AdminAssetsRegister-CreateTable.ts` | migration | Registered initial migration (untouched, Rule 24) |
| `contracts/core-contracts.stub.ts` | contract | 7/7 host contract slots |

## 3. Controller & Endpoint Inventory
| Controller | Verb | Path | Guards | Roles | Idempotency |
|---|---|---|---|---|---|
| `CommandController.createAsset` | `POST` | `/api/v1/admin/assets` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required (`Idempotency-Key`) |
| `CommandController.updateAsset` | `PATCH` | `/api/v1/admin/assets/:id` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required (`Idempotency-Key`) |
| `CommandController.updateAmc` | `PATCH` | `/api/v1/admin/assets/:id/amc` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Required (`Idempotency-Key`) |
| `CommandController.deleteAsset` | `DELETE` | `/api/v1/admin/assets/:id` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | Naturally idempotent |
| `QueryController.listAssets` | `GET` | `/api/v1/admin/assets` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | N/A |
| `QueryController.getKpis` | `GET` | `/api/v1/admin/assets/kpis` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | N/A |
| `QueryController.getAssetById` | `GET` | `/api/v1/admin/assets/:id` | `JwtAuthGuard`, `RolesGuard` | `ADMIN`, `LIBRARY_OWNER` | N/A |

## 4. Frozen API Contract
See `assets-register-backend-contract.md` for full DTO field specs, status codes, KPI fields, and event payloads.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_admin/admin_assets/assets_register/` (`url_config.ts`, `api.ts`, `Schemas.ts`, `Types.ts`, `AdminAssetsRegisterKpis.tsx`, `AdminAssetsRegisterFormatters.ts`):
- Endpoints: 5/5 frontend routes match backend routes (`PATCH /:id` & `DELETE /:id` preserved as backend-owned capabilities).
- Asset fields: all 21 frontend fields (`branchName`, `purchaseCostMinor`, `currentBookValueMinor`, `amcStatus`, `warrantyExpiryDate`, etc.) returned.
- KPI parity: preserves all 10 legacy fields + adds `warrantyExpiringSoonCount` matching frontend 30-day rule (`AdminAssetsRegisterFormatters.isExpiringSoon`).

## 6. Query & Mutation Flow / Key Sequences
- Reads: Controller -> `AdminAssetsRegisterService` -> `AdminAssetsRegisterRepository` -> `read.repository.ts` -> PostgreSQL (`library_id` + optional `branch_id` + `deleted_at IS NULL`).
- Mutations: Controller (`JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` on `POST`/`PATCH`) -> `AdminAssetsRegisterService` -> `AdminAssetsRegisterCommandService` -> `ds.transaction` -> `FOR UPDATE OF a` (update/amc/delete) or `branchBelongsToLibrary` + `assetCodeExists` (create) -> `write.repository.ts` -> `audit_logs` + `outbox_events`.

## 7. Security, Multi-Tenancy & RBAC
- Authoritative `libraryId` and `actorId` come solely from verified JWT (`AdminTenantScope`). `x-library-id` is optional hint only.
- Missing/invalid `actorId` throws `401 Unauthorized`.
- All `RETURNING` subqueries qualify `public.admin_assets.branch_id` and `public.admin_assets.library_id` to prevent cross-tenant leaks.
- Branch-scoped tokens constrained by `resolveAuthorizedBranchId` / `tenantContext.branchId`.

## 8. Database Schema & Migrations (Live PG Parity)
- Owner table: `public.admin_assets` (`TENANT_DB`, migration `1796500000003-AdminAssetsRegister-CreateTable.ts`).
- Live PG drift noted: `amc_status` enum is `('ACTIVE','ACTIVE_AMC','UNDER_WARRANTY','EXPIRED','EXPIRED_NO_AMC','NONE')` — `'NOT_APPLICABLE'` mapped cleanly to/from `'NONE'` in `mapper.ts`. `UQ_adm_assets_gym_code` is non-partial unique `(library_id, asset_code)`. Historical applied migration left untouched per Rule 24.
- Shared tables written in-transaction: `public.audit_logs`, `public.outbox_events`. Read-only joins: `public.branches`, `public.libraries` (timezone).

## 9. Transactions, Locking & Idempotency
- Multi-step writes wrapped in `ds.transaction`.
- Updates/AMC/soft-delete lock rows via `SELECT ... FOR UPDATE OF a`.
- `POST` and both `PATCH` routes use `IdempotencyInterceptor` (durable PostgreSQL-backed via `public.idempotency_keys` with SHA-256 payload fingerprinting & `409` mismatch protection); `DELETE` is naturally idempotent.
- Live PG verified (`2026-12-20`, `library_os_master`): transactional `INSERT` -> `UPDATE` (`revision=1`, `UNDER_REPAIR`) -> `AMC UPDATE` (`revision=2`, `ACTIVE_AMC`) -> `SOFT DELETE` -> `audit_logs` -> `outbox_events` rolled back cleanly; existing `2` rows untouched.

## 10. Validation & Error Handling
- `class-validator` (`whitelist: true`, `forbidNonWhitelisted: true`) aligned to live PG column lengths (`assetCode <= 40`, `name/locationWithinBranch/vendorName/amcVendorName <= 120`).
- Real calendar-date check (`YYYY-MM-DD`, rejects `2026-02-31`), non-negative PG `BIGINT` bounds, `lastServiceDate <= nextScheduledServiceDate`, strict `@IsIn` query enums, empty-patch rejection.
- Maps `23505 -> 409`, `22P02/22001/22003/23503 -> 400`, unknown errors -> safe `500` without raw SQL/stack leakage.

## 11. Pagination, Search & RAG Projection
- Server-side filters, `ESCAPE '\\'` LIKE escaping across `name`, `asset_code`, `serial_number`, `vendor_name`, `b.name`.
- Deterministic `ORDER BY a.created_at DESC, a.id DESC`. Limit capped at `100`.
- `?format=rag` on all 3 GET routes; strips `email`, `phone`, `mobile`, `password`, `token`, `secret`, `otp`, `aadhaar`, `pan`, `vendorContact`, `amcVendorContact`, `serialNumber`.

## 12. Business Rules & Timezone Handling
- Tenant timezone resolved via `libraries.timezone` fallback `'Asia/Kolkata'` for `warrantyExpiringSoonCount` (30-day window) and default `purchaseDate`.
- Monetary fields stored as integer minor units (`bigint`), serialized as strings.

## 13. Events & Outbox Contracts
- `ASSETS.REGISTER.CREATED`, `ASSETS.REGISTER.UPDATED`, `ASSETS.REGISTER.AMC_UPDATED`, `ASSETS.REGISTER.DELETED` (schema v1, `status: 'PENDING'`, parameterized via `ADMIN_ASSETS_REGISTER_OUTBOX_SCHEMA_VERSION`).
- Registered at `src/core/event-registry.constants.ts:202-205`; host BullMQ/Redis relay worker pending (`REDIS_ENABLED=false`).

## 14. Caching, Jobs & Queues
- None owned locally in this module. BullMQ/Redis outbox relay is a host concern.

## 15. Localization (i18n EN / HI Roman Hinglish)
- `register-locales/en/` & `register-locales/hi/`: `7` error keys and `7` message keys with exact key parity; Roman Hinglish in `hi/` (zero Devanagari).

## 16. Core Contract Slots (7 / 7)
- Declared in `contracts/required-core-contracts.json` and `contracts/core-contracts.stub.ts`.

## 17. Rule 0I Decomposition Check
- 19 non-test, non-migration, non-stub `.ts` source files (within Rule 0I target `5-20`).
- Single entity lifecycle (`admin_assets`) mapped 1:1 to frontend route `/admin/admin_assets/assets_register`. No split required.

## 18. Rule 75 Line-Count Compliance
- Zero `ARCHITECTURE-EXCEPTION` comments. Every `.ts` file is within its Rule 75 ceiling.

## 19. Dependency & Isolation Audit
- Zero sibling imports, zero relative parent imports, zero DTO barrels, zero `forRoot`/`forRootAsync`.

## 20. Test Fixtures & Harness
- 8 canonical states in `register-tests/fixtures/admin-assets-register-8states.fixture.ts` and `admin-assets-register-mock-scenarios.ts`.
- Standalone harness + deterministic seed + compiled unit suite (`admin-assets-register.spec.ts`).

## 21. Verification Evidence Summary
- Verified via strict `tsc`, compiled unit suite, live PostgreSQL `BEGIN ... ROLLBACK`, static hygiene scan, and `npm run test:sql-parity`.

## 22. Open Risks / Host Follow-Ups
- See `AI_REPAIR_SCOPE.md` Section 3 (`admin_assets_amc_status_enum` `'NOT_APPLICABLE'`, partial unique index, global filter `validationErrors` forwarding, BullMQ relay, CI security scanners). `ASSETS.REGISTER.*` events are already registered at `src/core/event-registry.constants.ts:202-205`, and `IdempotencyInterceptor` is durable PG-backed via `public.idempotency_keys`.
- **1.3.0 Re-Open Fixes (2026-12-20):** Added `ParseUUIDPipe` on `PATCH :id`, `PATCH :id/amc`, `DELETE :id`, and `GET :id`; added `ADMIN_ASSETS_REGISTER_OUTBOX_SCHEMA_VERSION = 1 as const` and parameterized `outbox_events.schema_version` as `$6::int`.
