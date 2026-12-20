---
feature: "admin-settings-profile"
owner_role: "admin"
module_version: "1.1.0"
api_contract_source: "settings-profile-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "UPDATED_AFTER_AUDIT"
portability_score: "NOT_CERTIFIED (host/env follow-ups open)"
---

# Admin settings-profile Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 7 HTTP routes under `/api/v1/admin/settings/profile`: `GET /`, `PATCH /`, `PATCH /password`, `GET /sessions`, `DELETE /sessions/:sessionId`, `GET /history`, `GET /subscription`.
- **In-Scope**: Services/repositories: `AdminSettingsProfileService`, `AdminSettingsProfileReadRepository`, `AdminSettingsProfileWriteRepository`, `AdminSettingsProfileSubscriptionRepository`; owned table `admin_profile_settings`.
- **Non-Scope / Delegated**: Auth guards (`JwtAuthGuard`, `RolesGuard`), idempotency interceptor, global exception filter, and BullMQ outbox relay worker belong to host/`admin-core`. Sibling submodules (`settings-branches`, `settings-security`, `settings-support`) are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `profile-constants/admin-settings-profile-events.constants.ts` | constants | `UPDATED`, `PASSWORD_CHANGED`, `SESSION_REVOKED` (Rule 50). |
| `profile-constants/admin-settings-profile.constants.ts` | constants | Rate tier, regex, caps, message keys, structured error codes. |
| `profile-controllers/admin-settings-profile-command.controller.ts` | controller | `PATCH /`, `PATCH /password`, `DELETE /sessions/:sessionId` (Rule 48). |
| `profile-controllers/admin-settings-profile-query.controller.ts` | controller | `GET /`, `GET /sessions`, `GET /history`, `GET /subscription` (Rule 48). |
| `profile-domain/admin-settings-profile.domain.ts` | domain | Pure domain interfaces (zero ORM imports, Rule 89). |
| `profile-domain/admin-settings-profile-password.helper.ts` | domain | Pure scrypt, initials, and PG error-code helpers. |
| `profile-dto/admin-settings-profile-update-request.dto.ts` | dto | Request DTOs with `class-validator` rules (`logoUrl`, `format`). |
| `profile-dto/admin-settings-profile-response.dto.ts` | dto | Response DTO (Rule 116). |
| `profile-exceptions/admin-settings-profile.exceptions.ts` | exception | Typed HTTP exceptions with `errorCode`, `messageKey`, `validationErrors`. |
| `profile-locales/{en,hi}/*.json` | locales | Roman Hinglish EN/HI error (`6`) and message (`7`) catalogs. |
| `profile-mappers/admin-settings-profile.mapper.ts` | mapper | Row-to-domain and DTO transforms. |
| `profile-mappers/admin-settings-profile-rag.mapper.ts` | mapper | Envelope-preserving `?format=rag` projection with PII stripping. |
| `profile-repositories/admin-settings-profile-setting.entity.ts` | entity | TypeORM entity for `admin_profile_settings`. |
| `profile-repositories/admin-settings-profile-read.repository.ts` | repository | Profile, fallback `libraries`, user credentials, sessions, history reads. |
| `profile-repositories/admin-settings-profile-subscription.repository.ts` | repository | Subscription summary & sequential real tenant quota counts. |
| `profile-repositories/admin-settings-profile-write.repository.ts` | repository | Atomic upsert, password update, session revoke, `audit_logs`, `outbox_events`. |
| `profile-services/admin-settings-profile.service.ts` | service | Orchestrates validation, actor checks, locks, TX, audit/outbox, PG error mapping. |
| `profile-types/admin-settings-profile.types.ts` | types | Isolated repo/actor/audit/outbox interfaces. |
| `settings-profile.module.ts` | module | Autonomous NestJS module wiring. |

## 3. Controller & Endpoint Inventory
| Method | Path | Controller Handler | Guards / Roles | Idempotency |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/settings/profile` | `getProfile` | `JwtAuthGuard`, `RolesGuard` (`ADMIN`, `LIBRARY_OWNER`) | N/A |
| `PATCH` | `/api/v1/admin/settings/profile` | `updateProfile` | `JwtAuthGuard`, `RolesGuard` (`ADMIN`, `LIBRARY_OWNER`) | `Idempotency-Key` required |
| `PATCH` | `/api/v1/admin/settings/profile/password` | `changePassword` | `JwtAuthGuard`, `RolesGuard` (`ADMIN`, `LIBRARY_OWNER`) | `Idempotency-Key` required |
| `GET` | `/api/v1/admin/settings/profile/sessions` | `listSessions` | `JwtAuthGuard`, `RolesGuard` (`ADMIN`, `LIBRARY_OWNER`) | N/A |
| `DELETE` | `/api/v1/admin/settings/profile/sessions/:sessionId` | `revokeSession` | `JwtAuthGuard`, `RolesGuard` (`ADMIN`, `LIBRARY_OWNER`) | `Idempotency-Key` required |
| `GET` | `/api/v1/admin/settings/profile/history` | `listLoginHistory` | `JwtAuthGuard`, `RolesGuard` (`ADMIN`, `LIBRARY_OWNER`) | N/A |
| `GET` | `/api/v1/admin/settings/profile/subscription` | `getSubscription` | `JwtAuthGuard`, `RolesGuard` (`ADMIN`, `LIBRARY_OWNER`) | N/A |

## 4. Frozen API Contract
See [settings-profile-backend-contract.md](./settings-profile-backend-contract.md). All 7 endpoints match `frontend/src/app/frontend_admin/admin_settings/settings_profile/config/admin_settings_profile.url_config.ts` and `admin_settings_profile.api.ts`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Profile overview, subscription summary/quotas, edit profile, change password, active sessions, and login history payloads preserved 1:1 with frontend API callers.

## 6. Query & Mutation Flow / Key Sequences
- Mutations (`updateProfile`, `changePassword`, `revokeSession`): verified actor (`401`) → DTO validation (`400`) → DB transaction → row lock (`FOR UPDATE` on profile/user) → repo mutation → `public.audit_logs` + `public.outbox_events` → canonical envelope (`200`).
- Queries (`getProfile`, `listSessions`, `listLoginHistory`, `getSubscription`): verified `libraryId`/`actorId` → read repo / subscription repo (zero silent DB catches) → canonical envelope (or envelope-preserving `?format=rag` on `GET /`).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- `libraryId` / `actorId` UUID validated strictly; session queries/revocations scoped by `user_id`.

## 8. Data and State Architecture
- Owned table: `public.admin_profile_settings` (`UQ_adm_prof_set_library_id` on `(library_id)` — zero duplicate indexes in live PG).
- Read/referenced tables: `libraries`, `users`, `user_sessions`, `user_login_attempts`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `branches`, `admin_seats`, `admin_staff`, `admin_whatsapp_logs`.
- Rule 0A.2 decoupled (2026-12-20): removed direct cross-table write to `public.superadmin_users_directory_records`; `changePassword` emits `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED` (`mustChangePassword: false`) in `public.outbox_events`.

## 9. Repository Layer & Query Methods
Concern-split across `read.repository.ts`, `subscription.repository.ts`, and `write.repository.ts` (all `<= 200L`). Zero silent `.catch(() => [])` / `catch { return 0; }` swallows. Deterministic `, id DESC` / `, sub.id DESC` tie-breakers. Sequential quota counts avoid overlapping queries on a single `pg.Client`.

## 10. Caching Strategy & Redis Key Registry
No submodule-local Redis cache keys. Optional `CoreAuthorizationContextService.invalidateSession(userId, sessionId)` called after session revocation.

## 11. Event Emitter & Consumer Registry
- Emitted via `public.outbox_events`: `ADMIN.SETTINGS_PROFILE.UPDATED`, `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED`, `ADMIN.SETTINGS_PROFILE.SESSION_REVOKED`.
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
None declared inside this submodule (outbox relay worker is a host responsibility).

## 13. Concurrency, Locks & Idempotency Rules
- `FOR UPDATE` on `admin_profile_settings` (`findForUpdate`) and `users` (`findUserForPasswordChange`).
- `Idempotency-Key` header required on `PATCH /`, `PATCH /password`, and `DELETE /sessions/:sessionId` (host `admin-idempotency.interceptor.ts` durability follow-up noted).

## 14. Error & Exception Registry
Typed exceptions in `profile-exceptions/admin-settings-profile.exceptions.ts`: `Validation` (`400`), `Unauthorized` (`401`), `NotFound` (`404`), `Conflict` (`409`), `DatabaseUnavailable` (`503`), `TransactionFailed` (`500`). PG codes mapped: `23505 -> 409`, `22P02|22003|23503|23514 -> 400`.

## 15. Security, PII & Audit Logging Requirements
- `scrypt` + `timingSafeEqual` password verification.
- RAG mapper strips `email`, `contactEmail`, `phone`, `contactPhone`, `mobile`, `ipAddress`, `licenseKey`, `address`, `dob`, `documents`, `password`, `passwordHash`, `token`, `secret`, `otp`, `aadhaar`, `pan`.
- `public.audit_logs` written transactionally without plaintext passwords.

## 16. Approved External & Infrastructure Dependencies
- Declared in `contracts/required-core-contracts.json`: `CoreAuthorizationContextService` (`1/7` budget).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
Every non-test, non-migration TS file starts with `// RESPONSIBILITY:` and `// FLOW:`. All files satisfy Rule 75 ceilings (`rule75=[]`).

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001 (Resolved 2026-12-20)**: Removed legacy direct write to `public.superadmin_users_directory_records.is_temporary_password` from `updateUserPassword`; decoupled via `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED` outbox event.
- **ADR-002**: Preserved `getProfile` fallback shape (`'—'`, `'ACTIVE'`) when `admin_profile_settings` row is not yet created to avoid frontend regressions.

## 19. Rule Compliance Checklist (Summary)
Latest fresh verification (2026-12-20): `TSC_EXIT=0`, `UNIT_EXIT=0` (`7/7`), `PG_EXIT=0` (`RESIDUAL_CHECK match:true`), `SQL_PARITY_EXIT=0` (`3/3`), `SCAN_EXIT=0` (`nonTestNonMigTsCount=18`, `rule75=[]`, `silentCatches=[]`, `siblingImports=[]`, `errParity=true`, `msgParity=true`).

## 20. Standalone Run, Mock & Test Harness
- Harness: `profile-tests/harness/admin-settings-profile.harness.ts` and `settings-profile.seed.ts`.
- Fixtures: `profile-tests/fixtures/admin-settings-profile-8states.fixture.ts` and `admin-settings-profile-mock-scenarios.ts`.
- Unit tests: `profile-tests/unit/admin-settings-profile.spec.ts` (`7/7 PASS`).

## 21. Module Portability & Host Integration Guide
1. Keep folder at `src/backend-admin/admin-modules/admin-settings/settings-profile/`.
2. Register `SettingsProfileModule` in `admin-settings.module.ts`.
3. Applied migration: `profile-migrations/1796500000022-AdminSettingsProfile-CreateTable.ts` (untouched per Rule 24).
4. Host follow-ups: upgrade `admin-idempotency.interceptor.ts` to durable PG `idempotency_keys`, wire exception filter `validationErrors`/`messageKey`, BullMQ relay worker, and CI scanners. (All 3 `ADMIN.SETTINGS_PROFILE.*` events verified registered in `src/core/event-registry.constants.ts:178-180`.)
- **Unit 27 Fixes (v1.1.0)**: Added `ParseUUIDPipe` on `DELETE sessions/:sessionId`, extracted `ADMIN_SETTINGS_PROFILE_DEFAULT_TIMEZONE`, `ADMIN_SETTINGS_PROFILE_DEFAULT_CURRENCY`, and `ADMIN_SETTINGS_PROFILE_EVENT_SCHEMA_VERSION` (`$6::int` in `writeOutboxEvent`).

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.1.0` | `2026-12-20` | Antigravity | Unit 27 audit fixes: `ParseUUIDPipe` on `DELETE sessions/:sessionId`, timezone/currency/outbox schema-version constants (`$6::int`), verified event registry lines 178-180. |
| `1.0.1` | `2026-12-20` | AI Architect | Audit fixes: removed silent DB catches, added `FOR UPDATE`, `audit_logs`, `outbox_events`, Rule 75 split (`service<=300L`, `subscription.repository`), sequential quota counts, `assertActor`, `mapPgError`, `licenseKey` RAG strip, EN/HI locales, live PG verified rollback. |
| `1.0.0` | `2026-12-10` | AI Architect | Initial scan-generated documentation. |
