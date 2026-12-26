---
feature: "admin-shifts-gap"
owner_role: "admin"
domain: "admin-shifts"
module_version: "1.3.0"
api_contract_source: "shifts-gap-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_MODULE_SCOPE"
portability_score: "MODULE_SCOPED_VERIFIED (see host follow-ups)"
---

# Admin shifts-gap Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 1 HTTP route(s), 1 service file(s), 1 repository file(s), 0 entity file(s) under `admin-shifts/shifts-gap`.
- **Non-Scope / Delegated**: JWT verification (`JwtAuthGuard`), role gating (`RolesGuard`), feature entitlement gating (`CoreFeatureEntitlementGuard` via `@RequireFeature('admin:shifts-gap')`), durable idempotency interceptor (`AdminCoreIdempotencyInterceptor`), and response envelope are `admin-core` / host concerns. Sibling sub-modules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| File | Role |
|---|---|
| `gap-constants/admin-shifts-gap.constants.ts` | `constants` |
| `gap-controllers/admin-shifts-gap-query.controller.ts` | `controller` |
| `gap-domain/admin-shifts-gap.domain.ts` | `domain` |
| `gap-dto/admin-shifts-gap.dto.ts` | `dto` |
| `gap-exceptions/admin-shifts-gap.exceptions.ts` | `exceptions` |
| `gap-mappers/admin-shifts-gap-rag.mapper.ts` | `mapper` |
| `gap-mappers/admin-shifts-gap.mapper.ts` | `mapper` |
| `gap-repositories/admin-shifts-gap-read.repository.ts` | `repository` |
| `gap-services/admin-shifts-gap.service.ts` | `service` |
| `gap-types/admin-shifts-gap.types.ts` | `types` |
| `shifts-gap.module.ts` | `module` |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Handler | Guards / Roles |
|---|---|---|---|---|
| `admin-shifts-gap-query.controller` | GET | `/api/v1/admin/shifts/gap` | `getShiftGaps` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:shifts-gap')`, `ADMIN, LIBRARY_OWNER`) |

## 4. Frozen API Contract
- Full request/response contract maintained in `shifts-gap-backend-contract.md`.
- DTOs: `admin-shifts-gap.dto.ts`.
- Mappers: `admin-shifts-gap-rag.mapper.ts`, `admin-shifts-gap.mapper.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_admin/admin_shifts/shifts_gap` during module audit.

## 6. Query & Mutation Flow / Key Sequences
- **GET `/api/v1/admin/shifts/gap`**: Guards -> `admin-shifts-gap-query.controller.getShiftGaps` -> local service -> concern-split repository -> PostgreSQL -> mapper -> `ApiSuccess`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:shifts-gap')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant scope: verified `libraryId` (and `branchId` via `resolveAuthorizedBranchId`); client headers never override verified identity authority.

## 8. Data and State Architecture
- Owned entities: none (read/join view only).
- Migrations: none (historical applied migrations immutable per Rule 24).

## 9. Repository Layer & Query Methods
- Repositories (1): `admin-shifts-gap-read.repository.ts`.
- Concern-split under Rule 7 & Rule 75 (`<=200L` per repository file); parameterized SQL only.

## 10. Caching Strategy & Redis Key Registry
- No feature-local Redis cache keys defined inside `shifts-gap`; cache invalidation (where applicable) uses `CoreAuthorizationContextService`.

## 11. Event Emitter & Consumer Registry
- Emitted Rule 50 events (registered in `src/core/event-registry.constants.ts`): none.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- No feature-local BullMQ queue or `@Cron` job defined; async dispatch uses transactional `public.outbox_events` (host BullMQ relay worker pending installation in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Mutating routes use `IdempotencyInterceptor` (backed by durable `public.idempotency_keys`) and transactional `FOR UPDATE` row locking where state conflicts can race.

## 14. Error & Exception Registry
- Typed module exceptions emit `errorCode`, `messageKey`, and applicable `validationErrors`.
- EN/HI locales: `1` error catalog file (`hiDev=98`), `1` message catalog file (`hiDev=47`) with Devanagari Hindi text and full key parity.

## 15. Security, PII & Audit Logging Requirements
- PII fields stripped in `?format=rag` mappers (Rule 117) while preserving the `ApiSuccess` envelope.
- Mutations record `public.audit_logs` with verified JWT `actorId` (`401` if missing) inside the same database transaction.

## 16. Approved External & Infrastructure Dependencies
- Declared host contracts (`contracts/required-core-contracts.json`, budget `<=7`): 0/7 (none).
- Sibling sub-module dependencies: **NONE** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TypeScript file starts with `// RESPONSIBILITY:` and `// FLOW:` (Rules 76/79).
- Rule 75 file-size limits verified (`0` violations).

## 18. ADR & Preserved Module Notes
- **In-Scope**: Read-only endpoint `GET /api/v1/admin/shifts/gap` (matches `frontend/src/app/frontend_admin/admin_shifts/shifts_gap/config/admin_shifts_gap.url_config.ts` & `.api.ts` 1:1).
- **Read Tables**: `public.admin_shifts`, `public.branches`, `public.admin_seats` (`seat_cap` lateral join), `public.libraries` (`tenant_tz` CTE), `public.admin_members` (`m.status = 'ACTIVE'::public.admin_members_status_enum`). Zero write mutations or migrations owned here.
- **Files**: `gap-constants/`, `gap-controllers/`, `gap-domain/`, `gap-dto/`, `gap-exceptions/`, `gap-locales/{en,hi}/`, `gap-mappers/` (`mapper.ts` + `rag.mapper.ts`), `gap-repositories/`, `gap-services/`, `gap-types/`, `shifts-gap.module.ts`.
- Added explicit `::public.admin_members_status_enum` cast and `s.monthly_price_minor::text`.
- Added deterministic `, s.id ASC` tie-breaker.
- Replaced identity passthrough `AdminShiftsGapMapper` with typed `toDomain()` + `gap-types/admin-shifts-gap.types.ts`.
- Preserved response envelope on `?format=rag`, added `@IsIn(['json','rag'])`, `x-library-id` `required: false`, `@ApiResponse(HttpStatus.*)`, `messageKey`/`validationErrors`, PG error mapping (`22P02/22003/23503/23514 -> 400`), EN/HI Roman Hinglish locales (`3/1`), and updated unit tests.
- Error logger hardened to PII-free / stack-free `SHIFTS_GAP_DB_ERROR code=... name=...`; validation message cleaned (`Valid libraryId UUID is required`).

## 19. Rule Compliance Checklist Summary
- Strict TS (`NodeNext`): `TSC_ALL_EXIT=0`.
- Static hygiene (Rule 75, UTF-8 no-BOM, zero Devanagari, zero barrels, zero raw `InternalServerErrorException`, zero silent catches, zero sibling imports): verified.
- SQL parity: `npm run test:sql-parity` (`2/3 PASS` repo-wide; `0` hits in `shifts-gap`).
- Host CI scanners (`eslint`, SAST, SCA, `gitleaks`) and `bullmq` worker remain host/package follow-ups (Rule 113).

## 20. Standalone Run, Mock & Test Harness
- Unit specs: `admin-shifts-gap.spec.ts`.
- Fixtures (8-state catalog): `admin-shifts-gap-8states.fixture.ts`, `admin-shifts-gap-mock-scenarios.ts`.
- Harness: `admin-shifts-gap.harness.ts`, `shifts-gap.seed.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep `shifts-gap/` under `src/backend-admin/admin-modules/admin-shifts/`.
2. Wire inside `admin-shifts.module.ts` (already wired).
3. Apply registered migrations via `npm run db:migrate` (no destructive resets).
4. Verify declared host contracts (0/7) and `EVENT_REGISTRY` entries.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.3.0 | 2026-12-20 | Antigravity | Unit 30 audit: extracted `ADMIN_SHIFTS_GAP_DEFAULT_CURRENCY` constant for mapper fallback and verified live PG read-only queries (`BEGIN READ ONLY ... ROLLBACK`). |
| 1.2.0 | 2026-12-20 | Antigravity | Synced full YAML + 22-section feature map from verified live source & contract scan (Rule 08). |
