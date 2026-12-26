# AI Repair Scope & Boundary Contract: communication-whatsapp-logs

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/**`
- Strictly prohibited from creating or modifying files outside this folder.
- Frontend `frontend/src/app/frontend_admin/admin_communication/communication_whatsapp_logs/**` is READ-ONLY contract reference.
- Historical applied migrations `1796500000007-AdminCommunicationWhatsappLogs-CreateTable.ts` and `1796600000142-AdminCommunicationWhatsappLogs-AddReadStatus.ts` are registered in `core/database/master-runtime-migrations.registry.ts` and must NOT be rewritten (Rule 24).

## 2. Consumed Core Contracts (7 / 7 Budget)
Declared in `contracts/required-core-contracts.json`:
1. `JwtAuthGuard` (`admin-core/admin-guards/admin-jwt-auth.guard.ts`)
2. `RolesGuard` (`admin-core/admin-guards/admin-roles.guard.ts`)
3. `AdminTenantScope` (`admin-core/admin-decorators/admin-tenant-context.decorator.ts`)
4. `IdempotencyInterceptor` (`admin-core/admin-interceptors/admin-idempotency.interceptor.ts`)
5. `ApiSuccess` (`core/types/api-response.types.js`)
6. `buildPaginationMeta` (`core/utils/pagination.utils.ts`)
7. `extractReturningRows` (`admin-core/admin-utils/normalize-pg-rows.ts`)

## 3. Host / Environment Follow-Ups (Outside Module Scope)
- Verified: Rule 50 events (`COMMUNICATION.WHATSAPP_LOG.{DISPATCHED,STATUS_UPDATED}` v1) are already registered in `src/core/event-registry.constants.ts` (lines 223–224).
- Sync `admin-communication/admin-communication-dependencies.md` (domain root) event strings.
- Host gap note (verified): `admin-core/admin-interceptors/admin-idempotency.interceptor.ts` is already durable PostgreSQL-backed via `public.idempotency_keys` (SHA-256 fingerprint, `409` mismatch protection). Live PG `library_os_master` has 2 indexes on `public.admin_whatsapp_logs` (`PK_d04f8f9f1c030d80b5ed9838e56`, `IDX_adm_wa_log_gym_status`) — zero duplicate index present.
- Wire global exception filter forwarding of `validationErrors` and `messageKey`, BullMQ/Redis outbox relay worker, and CI scanners (`eslint`, SAST, SCA, `gitleaks`).

## 4. Verification Commands
- Strict TypeScript compile (`tsc --noEmit` / isolated `tsconfig.unit09.json`)
- Compiled unit test suite (`whatsapp-logs-tests/unit/admin-communication-whatsapp-logs.spec.ts`)
- Live PostgreSQL `BEGIN ... ROLLBACK` read/write verification against `public.admin_whatsapp_logs`
- SQL schema parity audit: `npm run test:sql-parity`
