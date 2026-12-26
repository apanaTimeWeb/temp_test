# AI Repair Scope & Boundary Contract: communication-notification-center

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-communication/communication-notification-center/**`
- Strictly prohibited from creating or modifying files outside this folder.
- Frontend `frontend/src/app/frontend_admin/admin_communication/communication_notification_center/**` is READ-ONLY contract reference.
- Historical applied migration `1796500000006-AdminCommunicationNotificationCenter-CreateTable.ts` and `1796600000138-AdminCommunicationNotifications-CreateReadsTable.ts` are registered in `core/database/master-runtime-migrations.registry.ts` and must NOT be rewritten (Rule 24).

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
- Register missing Rule 50 event `COMMUNICATION.NOTIFICATION.UNREAD` (v1) in `src/core/event-registry.constants.ts` (`CREATED`, `READ`, `ALL_READ`, `DISMISSED` are already registered at lines 219–222).
- Sync `admin-communication/admin-communication-dependencies.md` (domain root) event strings.
- Host gap note (verified): `admin-core/admin-interceptors/admin-idempotency.interceptor.ts` is already durable PostgreSQL-backed via `public.idempotency_keys` (SHA-256 fingerprint, `409` mismatch protection). Live PG `library_os_master` has 3 indexes on `public.admin_notifications` (`PK_1fecd1cab747b7ab6e850091901`, `IDX_adm_notif_gym_read`, `idx_adm_notif_branch`) — zero duplicate index present.
- Wire global exception filter forwarding of `validationErrors` and `messageKey`, BullMQ outbox relay worker, and CI scanners (`eslint`, SAST, SCA, `gitleaks`).

## 4. Verification Commands
- Strict TypeScript compile (`tsc --noEmit` / isolated `tsconfig.unit08.json`)
- Compiled unit test suite (`notification-center-tests/unit/admin-communication-notification-center.spec.ts`)
- Live PostgreSQL `BEGIN ... ROLLBACK` read/write verification against `public.admin_notifications`
- SQL schema parity audit: `npm run test:sql-parity`
