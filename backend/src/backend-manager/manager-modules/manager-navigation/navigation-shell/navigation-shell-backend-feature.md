---
feature: "manager-navigation-shell"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "navigation-shell-backend-contract.md"
last_verified_date: "2026-12-27"
last_verified_commit: "HEAD"
documentation_status: "COMPLETE"
portability_score: "10/10"
---

# Manager navigation-shell Backend Feature Specification (22 Sections)

## 1. Scope and Non-Scope
- **In-Scope**: Header notifications (list, mark single read, mark all read), authenticated manager header profile metadata, and branch-scoped MANAGER portal feature/submodule entitlements snapshot.
- **Non-Scope / Delegated**: Authentication token verification (`JwtAuthGuard`), role enforcement (`RolesGuard`), notification authoring (`communication-notification-center`), and entitlement catalog administration (`superadmin-features`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `navigation-shell-controllers/manager-navigation-shell-query.controller.ts` | Query Controller | Handles `GET` routes with `?format=rag` support |
| `navigation-shell-controllers/manager-navigation-shell-command.controller.ts` | Command Controller | Handles `PATCH`/`POST` mutations with `IdempotencyInterceptor` |
| `navigation-shell-services/manager-navigation-shell.service.ts` | Domain Service | Validates UUID scope and orchestrates read/write repos + entitlements |
| `navigation-shell-repositories/manager-navigation-shell-read.repository.ts` | Read Repository | Parameterized SQL reads with tenant, branch, and `ACTIVE` user guards |
| `navigation-shell-repositories/manager-navigation-shell-write.repository.ts` | Write Repository | Atomic `admin_notification_reads` upserts with tuple unwrap |
| `navigation-shell-dto/manager-navigation-shell.dto.ts` | DTOs | Validated query DTO + response DTO interfaces |
| `navigation-shell-domain/manager-navigation-shell.domain.ts` | Domain Models | Framework-free notification/profile/request models |
| `navigation-shell-constants/manager-navigation-shell.constants.ts` | Constants | Limits, active user status, error/message codes |
| `navigation-shell-exceptions/manager-navigation-shell.exceptions.ts` | Exceptions | Typed `HttpException` subclasses with structured `errorCode` |
| `navigation-shell-mappers/manager-navigation-shell.mapper.ts` | Mapper | Pure SQL→Domain→DTO mapping |
| `navigation-shell-mappers/manager-navigation-shell-rag.mapper.ts` | RAG Mapper | PII-redacted markdown projections (`?format=rag`) |
| `navigation-shell-tests/fixtures/manager-navigation-shell-mock-scenarios.ts` | Mock Catalog | 8 canonical offline mock scenarios |
| `navigation-shell-tests/unit/manager-navigation-shell.spec.ts` | Unit Tests | Service, SQL predicate, RAG PII scrubbing, and catalog specs |

## 3. Controller & Endpoint Inventory (5/5)
| Controller | Method | Path | Purpose | Status Codes | Guards |
|---|---|---|---|---|---|
| `ManagerNavigationShellQueryController` | GET | `/api/v1/manager/navigation/notifications` | List up to 20 scoped header notifications | `200`, `401` | `JwtAuthGuard`, `RolesGuard` |
| `ManagerNavigationShellCommandController` | PATCH | `/api/v1/manager/navigation/notifications/:id/read` | Mark single notification read for actor | `200`, `401`, `404` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` |
| `ManagerNavigationShellCommandController` | POST | `/api/v1/manager/navigation/notifications/clear-all` | Mark all unread scoped notifications read | `200`, `401` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` |
| `ManagerNavigationShellQueryController` | GET | `/api/v1/manager/navigation/profile` | Fetch active manager workspace profile | `200`, `401`, `404` | `JwtAuthGuard`, `RolesGuard` |
| `ManagerNavigationShellQueryController` | GET | `/api/v1/manager/navigation/entitlements` | Fetch branch-scoped MANAGER entitlements | `200`, `401`, `503` | `JwtAuthGuard`, `RolesGuard` |

## 4. Frozen API Contract
See `navigation-shell-backend-contract.md` for full JSON envelopes.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Notifications: `id`, `title`, `message`, `description`, `createdAt`, `category`, `priority`, `isRead`, `read`, `branchName`, `branch`.
- Profile: `userName`, `userEmail`, `libraryName`, `branchLabel`, `tenantId`, `branchId`, `userId`.
- Entitlements: `portal`, `planTier`, `subscriptionStatus`, `subscriptionExpired`, `isBillingRecoveryOnly`, `isGracePeriod`, `enabledKeys`, `lockedKeys`, `hiddenKeys`, `decisions`, `resolvedAt` (`libraryId`/`branchId` omitted).

## 6. Query & Mutation Flow / Key Sequences
1. `JwtAuthGuard` + `RolesGuard` verify JWT and role; `resolveVerifiedBranchId` validates optional branch query against JWT branch claim.
2. Query controller delegates to service → read repository → mapper → `ApiSuccess` (or local RAG markdown when `?format=rag`).
3. Command controller runs through `IdempotencyInterceptor` → service → write repository upsert into `public.admin_notification_reads` using `UQ_adm_notif_reads_notif_user`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Roles: `ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`.
- `CoreFeatureEntitlementGuard` intentionally omitted on shell bootstrap routes so suspended/expired tenants can render fallback UI.
- `findHeaderProfile` enforces BOTH `UPPER(u.status) = 'ACTIVE'` and `($3::uuid IS NULL OR rua.branch_ref_id IS NULL OR rua.branch_ref_id = $3::uuid)` inside `role_user_assignments`.

## 8. Data and State Architecture
- Owned DDL tables: none (read-only over `public.admin_notifications`, `public.branches`, `public.libraries`, `public.users`, `public.role_user_assignments`; per-user upsert on `public.admin_notification_reads` with unique index `UQ_adm_notif_reads_notif_user`).
- Soft-delete filters (`deleted_at IS NULL`) and `nr.dismissed_at IS NULL` applied consistently.

## 9. Repository Layer & Query Methods
- Read/Write split (`ManagerNavigationShellReadRepository`, `ManagerNavigationShellWriteRepository`), 100% parameterized SQL, zero ORM entity leakage.

## 10. Caching Strategy & Redis Key Registry
- No local business cache; `GET /entitlements` emits `Cache-Control: no-store`. Entitlement snapshots use `CoreFeatureEntitlementService` cache.

## 11. Event Emitter & Consumer Registry
- Emitted events: none. Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- None.

## 13. Concurrency, Locks & Idempotency Rules
- Both mutating endpoints apply `IdempotencyInterceptor` (`Idempotency-Key: UUIDv4`).
- `admin_notification_reads` upserts use `ON CONFLICT (notification_id, user_id) DO UPDATE ... WHERE dismissed_at IS NULL`.

## 14. Error & Exception Registry
| Exception | Error Code | HTTP Status |
|---|---|---|
| `ManagerNavigationShellDatabaseUnavailableException` | `MANAGER.NAVIGATION.DATABASE_UNAVAILABLE` | `HttpStatus.SERVICE_UNAVAILABLE` |
| `ManagerNavigationShellTenantContextException` | `AUTH.TENANT_CONTEXT.MISSING` | `HttpStatus.UNAUTHORIZED` |
| `ManagerNavigationShellActorContextException` | `AUTH.ACTOR_CONTEXT.MISSING` | `HttpStatus.UNAUTHORIZED` |
| `ManagerNavigationShellNotificationNotFoundException` | `MANAGER.NAVIGATION.NOTIFICATION_NOT_FOUND` | `HttpStatus.NOT_FOUND` |
| `ManagerNavigationShellProfileNotFoundException` | `MANAGER.NAVIGATION.PROFILE_NOT_FOUND` | `HttpStatus.NOT_FOUND` |
| `ManagerNavigationShellEntitlementUnavailableException` | `FEATURE.ENTITLEMENT.UNAVAILABLE` | `HttpStatus.SERVICE_UNAVAILABLE` |

## 15. Security, PII & Audit Logging Requirements
- Zero fake fallback identities; `?format=rag` strips `userEmail`, `userId`, `tenantId`, `branchId`, and notification UUIDs.
- Branch-pinned assignment check + `ACTIVE` user status check verified on live PostgreSQL 18.

## 16. Approved External & Infrastructure Dependencies
- 6/7 slots in `contracts/required-core-contracts.json`. Zero sibling sub-module imports.

## 17. File Responsibility Map & Architecture Exceptions
- Every `.ts` file declares `// RESPONSIBILITY:` + `// FLOW:`. All files strictly within Rule 75 ceilings.

## 18. ADR & Known Contract Gaps
- ADR-001: Keep alias keys (`description`/`message`, `read`/`isRead`, `branch`/`branchName`) for backwards compatibility with existing frontend Zod schemas.
- Gap: Backend messages return dotted keys (`MANAGER.NAVIGATION.*`); backend i18n JSON bundles deferred until host `nestjs-i18n` registry is active.

## 19. Rule Compliance Checklist
- [x] Rule 0A.2 / 0H / 0I: Autonomous sub-module, `{submodule}-{artifact}/` folders, depth = 1
- [x] Rule 0G: Dual-layer tenant + branch + ACTIVE user scoping verified
- [x] Rule 6 / 7 / 9 / 48 / 62 / 64 / 75 / 83 / 89 / 103 / 117: Cleanly implemented and unit tested

## 20. Standalone Run, Mock & Test Harness
- 8-state mock catalog: `navigation-shell-tests/fixtures/manager-navigation-shell-mock-scenarios.ts`
- Unit command: `npx --yes tsx --test src/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-tests/unit/manager-navigation-shell.spec.ts`

## 21. Module Portability & Host Integration Guide
- Register `ManagerNavigationShellModule` inside `ManagerNavigationModule`; host satisfies 6 declared core contracts.

## 22. Deliverables & Version History
- `v1.1.0` (`2026-12-27`): Split query/command controllers (Rule 48), extracted read/write repositories, mappers, constants, domain, DTOs, custom exceptions, RAG mapper (Rule 117), 8-state mock catalog, fixed `UPPER(u.status) = 'ACTIVE'` and `rua.branch_ref_id` live-DB security gaps in `findHeaderProfile`.
