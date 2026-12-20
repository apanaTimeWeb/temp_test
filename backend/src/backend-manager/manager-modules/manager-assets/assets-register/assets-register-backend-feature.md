---
module: assets-register
role: manager
domain: manager-assets
route_base: /api/v1/manager/assets/register
database_scope: TENANT_DB
primary_table: public.admin_assets
table_owner: backend-admin/admin-modules/admin-assets
core_contract_slots: 7
non_test_ts_files: 14
status: verified-module-scoped
---

# Manager assets-register Backend Feature Specification

## 1. Module Purpose & Scope
Manages branch physical asset listing, registration, updates, soft-deletion, and bounded formula-safe CSV exports for managers, branch managers, and library admins over `public.admin_assets`.

## 2. Ownership & 1:1 Boundary Trace
Single entity/migration owner of `public.admin_assets` resides in `backend-admin`. This submodule creates zero duplicate entities/migrations and zero sibling imports (`assets-maintenance`).

## 3. Rule 0I Decomposition Audit
- Route/Tab: Manager Accounts & Assets -> Assets Register
- Entity lifecycle: 1 table (`public.admin_assets`)
- Non-test TS files: 14 (target 5–20)
- Standalone tests: behavioral unit suite + live read-only PG integration test
- DI/sibling isolation: 0 sibling imports; clean split (`read.repository.ts`, `repository.ts`, `audit.helper.ts`)

## 4. Folder & File Structure
Prescribed folders (`contracts/`, `register-constants/`, `register-controllers/`, `register-domain/`, `register-dto/`, `register-exceptions/`, `register-locales/{en,hi}/`, `register-mappers/`, `register-repositories/`, `register-services/`, `register-tests/{fixtures,harness,unit}/`, `register-types/`) with `.gitkeep` preserved.

## 5. HTTP Endpoints Inventory
- `GET /api/v1/manager/assets/register` (`listAssets`, `?format=rag`)
- `GET /api/v1/manager/assets/register/export-csv` (`exportCsv`, `?format=rag`)
- `POST /api/v1/manager/assets/register` (`createAsset`, `Idempotency-Key`, `201`)
- `PATCH /api/v1/manager/assets/register/:id` (`updateAsset`, `Idempotency-Key`, `200`)
- `DELETE /api/v1/manager/assets/register/:id` (`deleteAsset`, `200`)

## 6. Authentication & RBAC
`JwtAuthGuard`, `RolesGuard`, `@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)`. Verified JWT `libraryId`, `actorId`, and `branchId` extracted strictly from `req.tenantContext` / `req.user`.

## 7. Multi-Tenancy & Branch Isolation
Every query, `COUNT`, `INSERT`, `FOR UPDATE`, `UPDATE`, and soft-delete enforces `library_id = $1::uuid` and `branch_id` scope. Conflicting client `branchId` throws `403 FORBIDDEN`. `createAsset` verifies `branchBelongsToLibrary` (`404`).

## 8. Input Validation & Sanitization
`ManagerAssetsRegisterQueryDto`, `CreateManagerAssetDto`, `UpdateManagerAssetDto` enforce UUID validation, live PG widths (`name <= 120`, `category <= 64`, `locationWithinBranch <= 120`, `vendorName <= 120`, `serialNumber <= 100`, `notes <= 500`), integer bounds (`0..1_000_000_000`), HTML/control-char stripping, status alias normalization, and real calendar-date checks (`assertValidDate`).

## 9. Output Envelope & Error Mapping
Canonical `ApiSuccess<T>` with `requestId`, `statusCode`, `message`, `data`, and `meta: PaginationMeta` (`total=0 -> totalPages=0`). Typed Rule 64 exceptions (`ASSETS.REGISTER.*`) map PG `23505 -> 409`, `22P02/22001/23503 -> 400`, and unexpected failures to safe `500`.

## 10. Database Tables & Column Parity
Reads/writes `public.admin_assets` (`id`, `library_id`, `branch_id`, `asset_code`, `name varchar(120)`, `category varchar(64)`, `location_within_branch varchar(120)`, `purchase_date date`, `purchase_cost_minor bigint`, `current_book_value_minor bigint`, `currency varchar(3)`, `vendor_name varchar(120)`, `warranty_expiry_date date`, `amc_status admin_assets_amc_status_enum`, `status admin_assets_status_enum`, `serial_number varchar(120)`, `notes text`, `revision int4`, `created_at`, `updated_at`, `deleted_at`). Reads `public.branches`, `public.admin_branch_settings`, `public.libraries.timezone`.

## 11. Enum & Status Alias Mapping
Maps FE legacy statuses (`ACTIVE`, `WORKING`, `OPERATIONAL`, `MAINTENANCE`, `UNDER_MAINTENANCE`, `NEEDS_REPAIR`, `UNDER_REPAIR`, `MAINTENANCE_REQUIRED`, `RETIRED`, `DISPOSED`) to live PG `admin_assets_status_enum`. Default on create: `'OPERATIONAL'::public.admin_assets_status_enum`, `'NONE'::public.admin_assets_amc_status_enum`.

## 12. Transactions, Locking & Concurrency
All writes execute inside `ds.transaction(async (em) => ...)`. `updateAsset` locks row with `FOR UPDATE` inside tenant/branch scope. Both `updateAsset` and `softDeleteAsset` bump `revision = revision + 1`. `asset_code` uses `AST-${randomBytes(4).toString('hex').toUpperCase()}`.

## 13. Financial Precision & Minor Units
`purchase_cost_minor` and `current_book_value_minor` selected as `::text` and parsed via `parseSafeMinorInt()` (`BigInt` overflow guard). Zero float casts. Currency defaults to ISO-4217 `INR`.

## 14. Timezone & Date Boundaries
Default `purchaseDate` on create uses `resolveTenantBusinessDate()` (`libraries.timezone` fallback `Asia/Kolkata`). Date-only values formatted `YYYY-MM-DD`.

## 15. Audit Logs & Transactional Outbox Events
Atomic `public.audit_logs` (`resource_type='admin_assets'`, `resource_id` cast `::text`) + `public.outbox_events` (`ASSETS.REGISTER.CREATED`, `ASSETS.REGISTER.UPDATED`, `ASSETS.REGISTER.DELETED`, all registered in `src/core/event-registry.constants.ts`).

## 16. Idempotency & Retry Safety
`POST` and `PATCH` attach `IdempotencyInterceptor` + Swagger `Idempotency-Key` header. `GET` routes require no key. Shared `manager-idempotency.interceptor.ts` hardening tracked as host follow-up.

## 17. CSV Export & Formula Neutralization
Bounded multi-page export (`100`/page, max `1000` rows) using `escapeCsvCell` (RFC 4180 + leading `=+-@\t\r` quote neutralization).

## 18. AI / RAG Projection
`?format=rag` supported on both `GET /` and `GET /export-csv`, preserving envelope with `format: "rag"` and stripping PII keys including `libraryId` / `library_id`.

## 19. Localization (EN / HI Roman Hinglish)
`register-locales/en/` and `register-locales/hi/` maintain 1:1 key parity (`6` error keys, `5` message keys). Zero Devanagari characters.

## 20. Test Strategy & Verification Harness
- 8-state fixture catalog + standalone pagination harness
- Behavioral unit tests (`register-tests/unit/manager-assets-register.spec.ts`)
- Live read-only PG integration test (`BEGIN READ ONLY` + `ROLLBACK`)
- SQL parity audit (`npm run test:sql-parity`)

## 21. Core Contracts & Dependency Budget
7/7 slots declared in `contracts/required-core-contracts.json` (`TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger`).

## 22. ADR & Known Follow-Ups
- **ADR-001 (FE Width Drift):** Read-only FE `MANAGER_ASSETS_REGISTER_LIMITS` declares `NAME_MAX: 150`, `CATEGORY_MAX: 100`, `LOCATION_MAX: 150` whereas live PG `admin_assets` columns are `varchar(120)`, `varchar(64)`, `varchar(120)`. Backend DTOs cap at live PG limits to avoid `22001` crashes; FE alignment deferred to frontend owner.
- **Host Follow-Ups:** `data-architecture-registry.json` check for `admin_assets`, `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), `manager-idempotency.interceptor.ts` (inline DDL, RAM `Map`, UUIDv4, `X-Cache`, `DELETE`), host outbox relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
