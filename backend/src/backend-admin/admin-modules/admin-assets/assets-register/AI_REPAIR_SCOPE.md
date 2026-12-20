# AI Repair Scope & Boundary Contract: assets-register

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-assets/assets-register/**`
- Strictly prohibited from creating or modifying files outside this folder.
- Frontend `frontend/src/app/frontend_admin/admin_assets/assets_register/**` is READ-ONLY contract reference.
- Historical applied migration `1796500000003-AdminAssetsRegister-CreateTable.ts` is registered in `core/database/master-runtime-migrations.registry.ts` and must NOT be rewritten (Rule 24).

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
- `ASSETS.REGISTER.{CREATED,UPDATED,AMC_UPDATED,DELETED}` v1 are already registered at `src/core/event-registry.constants.ts:202-205`.
- Forward migration to add `'NOT_APPLICABLE'` to PostgreSQL enum `admin_assets_amc_status_enum` and make `UQ_adm_assets_gym_code` partial (`WHERE deleted_at IS NULL`). Currently `mapper.ts` maps `'NOT_APPLICABLE' <-> 'NONE'` safely.
- `admin-core/admin-interceptors/admin-idempotency.interceptor.ts` is already durable PostgreSQL-backed via `public.idempotency_keys` (Rule 103).
- Wire global exception filter to forward `validationErrors` and `messageKey`, plus BullMQ/Redis outbox relay worker.
- Install CI security/lint scanners (`eslint`, SAST, SCA, `gitleaks`).

## 4. Verification Commands
- Strict TypeScript compile (`tsc --noEmit` / isolated `tsconfig.unit05.json`)
- Compiled unit test suite (`register-tests/unit/admin-assets-register.spec.ts`)
- Live PostgreSQL `BEGIN ... ROLLBACK` read/write verification against `public.admin_assets`
- SQL schema parity audit: `npm run test:sql-parity`
