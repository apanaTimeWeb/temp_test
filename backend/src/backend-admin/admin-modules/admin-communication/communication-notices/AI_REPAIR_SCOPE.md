# AI Repair Scope & Boundary Contract: communication-notices

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-communication/communication-notices/**`
- Strictly prohibited from creating or modifying files outside this folder.
- Frontend `frontend/src/app/frontend_admin/admin_communication/communication_notices/**` is READ-ONLY contract reference.
- Historical applied migration `1796500000005-AdminCommunicationNotices-CreateTable.ts` is registered in `core/database/master-runtime-migrations.registry.ts` and must NOT be rewritten (Rule 24).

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
- Register Rule 50 events (`COMMUNICATION.NOTICE.{CREATED,UPDATED,BROADCASTED,DELETED}` v1) in `src/core/event-registry.constants.ts`.
- Sync `admin-communication/admin-communication-dependencies.md` (domain root) event strings.
- Attach BullMQ/Redis outbox relay consumer to dispatch `COMMUNICATION.NOTICE.BROADCASTED` asynchronously (external delivery stays outside DB transaction).
- Upgrade `admin-core/admin-interceptors/admin-idempotency.interceptor.ts` from RAM `Map` to durable PostgreSQL `idempotency_keys` (Rule 103).
- Wire global exception filter forwarding of `validationErrors` and `messageKey`, and install CI scanners (`eslint`, SAST, SCA, `gitleaks`).
- Optional forward migration: make `IDX_adm_notices_gym_valid` and `IDX_adm_notices_sa_id` partial (`WHERE deleted_at IS NULL`).

## 4. Verification Commands
- Strict TypeScript compile (`tsc --noEmit` / isolated `tsconfig.unit07.json`)
- Compiled unit test suite (`notices-tests/unit/admin-communication-notices.spec.ts`)
- Live PostgreSQL `BEGIN ... ROLLBACK` read/write verification against `public.admin_notices`
- SQL schema parity audit: `npm run test:sql-parity`
