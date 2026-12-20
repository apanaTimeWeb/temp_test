---
feature: "superadmin-navigation-shell"
owner_role: "superadmin"
module_version: "1.0.0"
api_contract_source: "navigation-shell-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "MODULE_SCOPED_VERIFIED"
---

# Superadmin navigation-shell Backend Feature Map

## 1. Scope and Non-Scope
- Owns 6 routes under `/api/v1/superadmin/navigation/shell` and 3 tables (`superadmin_navigation_shell_preferences`, `superadmin_navigation_shell_alerts`, `superadmin_navigation_shell_alert_reads`).
- Reads `public.users` and revokes current actor session in `public.user_sessions` (no sibling module imports).

## 2. Sub-Module Directory & Component Inventory
- `navigation-shell.module.ts`, `AI_REPAIR_SCOPE.md`, `contracts/`, `navigation-shell-{constants,controllers,domain,dto,exceptions,locales,mappers,migrations,repositories,services,tests,types}/`.

## 3. Controller & Endpoint Inventory
- Query: `GET context`, `GET alerts`. Command: `PATCH preferences`, `PATCH alerts/:id/read`, `POST alerts/read-all`, `POST sign-out`.

## 4. Frozen API Contract
- Documented in `navigation-shell-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Returns `actorId`, `name`, `email`, `role`, `status`, `density`, `unreadAlertsCount`, `alerts[]`, and pagination `meta`.

## 6. Query & Mutation Flow / Key Sequences
- HTTP -> Guards -> Interceptors -> Pipe -> Controller -> Service -> Repository (helpers/read/write) -> PostgreSQL.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)` + `SuperadminJwtAuthGuard` + `SuperadminRolesGuard`; scoped to `actor.actorId` / `actor.sessionId`.

## 8. Data and State Architecture
- Owned MASTER_DB tables created by `1796479600027-SuperadminNavigationShell-CreateTables.ts`.

## 9. Repository Layer & Query Methods
- `helpers.ts` (audit/outbox/error map), `read.repository.ts` (`getContext`, `listAlerts`), `repository.ts` (`updatePreferences`, `markAlertRead`, `markAllAlertsRead`, `signOut`).

## 10. Caching Strategy & Redis Key Registry
- No Redis cache keys written; calls optional `CoreAuthorizationContextService.invalidateSession(actorId, sessionId)` on sign-out.

## 11. Event Emitter & Consumer Registry
- Emits `NAVIGATION.SHELL.PREFERENCES_UPDATED`, `ALERT_READ`, `ALERTS_READ_ALL`, `SIGNED_OUT` via `public.outbox_events`. Pending registration in host `src/core/event-registry.constants.ts`.

## 12. Background Jobs & Distributed Queue Tasks
- None (`bullmq` not installed in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Class-level `SuperadminIdempotencyInterceptor` on command controller + DB `ON CONFLICT` idempotent alert reads and preferences upsert.

## 14. Error & Exception Registry
- `NAVIGATION.SHELL.*` errors mapped cleanly (`23505->409`, `22P02/23503/23514->400`, `404` on missing alert/actor, `503` on uninitialized DataSource).

## 15. Security, PII & Audit Logging Requirements
- `audit_logs.resource_id` cast `$5::text`; RAG markdown masks email (`***@domain`); IP validated with `node:net.isIP()`.

## 16. Approved External & Infrastructure Dependencies
- 6/7 core slots declared in `contracts/required-core-contracts.json`.

## 17. File Responsibility Map & Architecture Exceptions
- All files within Rule 75 size caps after splitting `superadmin-navigation-shell.repository.ts` (`413L`) into `helpers.ts`, `read.repository.ts`, and `repository.ts`.

## 18. ADR & Known Contract Gaps
- `NAVIGATION.SHELL.*` events pending host registry sync; `CoreApiExceptionFilter` host gap strips sub-codes; `SuperadminIdempotencyInterceptor` RAM fallback when actor missing from `public.users`.

## 19. Rule Compliance Checklist
- Tracked in `backend/BACKEND_RULE_CHECKLIST.md` (Unit 23).

## 20. Standalone Run, Mock & Test Harness
- 8-State Mock Catalog in `navigation-shell-tests/fixtures/superadmin-navigation-shell-mock-scenarios.ts`; unit test + live read-only PG test.

## 21. Module Portability & Host Integration Guide
- Registered via `NavigationShellModule` importing `SuperadminCoreModule`; zero `forRoot()`/`forRootAsync()`.

## 22. Deliverables & Version History
- 2026-12-20: Repository split, interceptors, RAG mappers, locales, manifest, docs trio, 8-state mock catalog, PG error mapping, and live read-only PG test completed.
