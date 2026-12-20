# AI Repair Scope & Boundary Contract: communication-complaints

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-communication/communication-complaints/**`
- Strictly prohibited from creating or modifying files outside this folder.
- Frontend `frontend/src/app/frontend_admin/admin_communication/communication_complaints/**` is READ-ONLY contract reference.
- Historical applied migrations (`1796500000004`, `1796600000003`) are registered in `core/database/master-runtime-migrations.registry.ts` and must NOT be rewritten (Rule 24).

## 2. Consumed Core Contracts (7 / 7 Budget)
Declared in `contracts/required-core-contracts.json`:
1. `JwtAuthGuard` (`admin-core/admin-guards/admin-jwt-auth.guard.ts`)
2. `RolesGuard` (`admin-core/admin-guards/admin-roles.guard.ts`)
3. `AdminTenantScope` (`admin-core/admin-decorators/admin-tenant-context.decorator.ts`)
4. `IdempotencyInterceptor` (`admin-core/admin-interceptors/admin-idempotency.interceptor.ts`)
5. `ApiSuccess` (`core/types/api-response.types.ts`)
6. `buildPaginationMeta` (`core/utils/pagination.utils.ts`)
7. `extractReturningRows` (`admin-core/admin-utils/normalize-pg-rows.ts`)

## 3. Host / Environment Follow-Ups (Outside Module Scope)
- `COMMUNICATION.COMPLAINT.{SUBMITTED,STATUS_UPDATED}` v1 are already registered at `src/core/event-registry.constants.ts:206-207`.
- Sync `admin-communication/admin-communication-dependencies.md` (domain root) event strings.
- `admin-core/admin-interceptors/admin-idempotency.interceptor.ts` is already durable PostgreSQL-backed via `public.idempotency_keys` (Rule 103).
- Wire global exception filter forwarding of `validationErrors` and `messageKey`, plus BullMQ/Redis outbox relay worker.
- Install CI security/lint scanners (`eslint`, SAST, SCA, `gitleaks`).
- Optional forward migration: make `IDX_adm_comp_gym_status` partial (`WHERE deleted_at IS NULL`) to match initial migration definition.

## 4. Verification Commands
- Strict TypeScript compile (`tsc --noEmit` / isolated `tsconfig.unit06.json`)
- Compiled unit test suite (`complaints-tests/unit/admin-communication-complaints.spec.ts`)
- Live PostgreSQL `BEGIN ... ROLLBACK` read/write verification against `public.admin_complaints`
- SQL schema parity audit: `npm run test:sql-parity`
