---
feature: "admin-settings-security"
owner_role: "admin"
module_version: "1.1.0"
api_contract_source: "settings-security-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "UPDATED_AFTER_AUDIT"
portability_score: "NOT_CERTIFIED (host/env follow-ups open)"
---

# Admin settings-security Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 10 HTTP routes under `/api/v1/admin/settings/security` covering security policy, fraud alerts, active sessions, failed logins, managed tenant users (lock/unlock), and security audit events.
- **In-Scope**: Owned tables `admin_security_policies` and `admin_security_fraud_alerts` (zero duplicate indexes in live PG).
- **Non-Scope / Delegated**: Auth guards (`JwtAuthGuard`, `RolesGuard`), idempotency interceptor, global exception filter, and BullMQ outbox relay worker belong to host/`admin-core`. Sibling submodules are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `security-constants/admin-settings-security-events.constants.ts` | constants | 4 Rule 50 domain events. |
| `security-constants/admin-settings-security.constants.ts` | constants | Rate tier, UUID/IP regex, message keys, error codes. |
| `security-controllers/admin-settings-security-command.controller.ts` | controller | 4 mutation endpoints (`PUT /policy`, `DELETE /sessions`, `DELETE /sessions/:id`, `PATCH /users/:id/status`). |
| `security-controllers/admin-settings-security-query.controller.ts` | controller | 6 query endpoints (`policy`, `fraud-alerts`, `sessions`, `failed-logins`, `users`, `events`). |
| `security-domain/admin-settings-security.domain.ts` | domain | Pure domain models (zero ORM imports). |
| `security-dto/admin-settings-security.dto.ts` | dto | `class-validator` DTOs incl. IP/CIDR allowlist & `format`. |
| `security-exceptions/admin-settings-security.exceptions.ts` | exception | Typed HTTP exceptions with `errorCode`, `messageKey`, `validationErrors`. |
| `security-locales/{en,hi}/*.json` | locales | EN/HI Roman Hinglish error (`6`) and message (`10`) catalogs. |
| `security-mappers/admin-settings-security.mapper.ts` | mapper | Policy, fraud alert, and managed user mappers. |
| `security-mappers/admin-settings-security-event.mapper.ts` | mapper | Session, failed login, event mappers + PG error-code extractor. |
| `security-mappers/admin-settings-security-rag.mapper.ts` | mapper | Envelope-preserving `?format=rag` projection stripping PII/`ipAllowlist`. |
| `security-repositories/admin-settings-security-read.repository.ts` | repository | Policy (`findPolicyForUpdate`), fraud alerts, audit events. |
| `security-repositories/admin-settings-security-session-read.repository.ts` | repository | Tenant-scoped sessions, failed logins, managed users. |
| `security-repositories/admin-settings-security-write.repository.ts` | repository | Policy upsert, user lock status (`$3::text`/`$4::text`), `audit_logs`, `outbox_events`. |
| `security-repositories/admin-settings-security-session-write.repository.ts` | repository | Single & bulk session revocation with targeted `invalidateSession`. |
| `security-services/admin-settings-security.service.ts` | service | Orchestrates actor check, validation, locks, TX, audit/outbox, PG error mapping. |
| `security-types/admin-settings-security.types.ts` | types | Actor, write inputs, audit/outbox, and DB row interfaces. |
| `settings-security.module.ts` | module | Autonomous NestJS module wiring. |

## 3. Controller & Endpoint Inventory
All 10 routes match `frontend/src/app/frontend_admin/admin_settings/settings_security/config/admin_settings_security.url_config.ts` and `.api.ts` (see contract doc).

## 4. Frozen API Contract
See [settings-security-backend-contract.md](./settings-security-backend-contract.md).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
All tabs (`active-sessions`, `login-security`, `device-sessions`, `failed-logins`, `blocked-users`, `events`, `audit-trail`) match FE API shapes.

## 6. Query & Mutation Flow / Key Sequences
Mutations require verified JWT actor (`401`) and run inside `ds.transaction` committing domain change + `public.audit_logs` + `public.outbox_events` atomically. Session revocation uses targeted `invalidateSession(userId, sessionId)` instead of global `invalidateAllSessions()`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- `fraud-alerts` branch join enforces `b.library_id = fa.library_id`.
- Sessions, failed logins, managed users, and lock updates enforce `role_user_assignments.library_id = $1::uuid`.

## 8. Data and State Architecture
- `public.admin_security_policies` (`UQ_adm_sec_pol_library_id` on `(library_id)`).
- `public.admin_security_fraud_alerts` (`severity` is `admin_security_fraud_alerts_severity_enum`, cast `::text` on read).

## 9. Repository Layer & Query Methods
Concern-split across 4 repositories (all `<= 200L`). Deterministic tie-breakers on every `ORDER BY`.

## 10. Caching Strategy & Redis Key Registry
No submodule-local Redis cache keys; uses `CoreAuthorizationContextService.invalidateSession` / `invalidateUser` (zero cross-tenant `invalidateAllSessions()` calls).

## 11. Event Emitter & Consumer Registry
Emits 4 Rule 50 events via `public.outbox_events`: `POLICY_UPDATED`, `SESSION_REVOKED`, `OTHER_SESSIONS_REVOKED`, `USER_STATUS_UPDATED` (verified registered in `src/core/event-registry.constants.ts:181-184`).
- **Unit 28 Fixes (v1.1.0)**: Added `ParseUUIDPipe` on `DELETE sessions/:sessionId` & `PATCH users/:userId/status`, extracted `ADMIN_SETTINGS_SECURITY_EVENT_SCHEMA_VERSION` constant and bound `$6::int` in `writeOutboxEvent`.

## 12. Background Jobs & Distributed Queue Tasks
None inside this submodule (outbox relay worker is host-owned).

## 13. Concurrency, Locks & Idempotency Rules
- `FOR UPDATE` on `admin_security_policies` inside `upsertPolicy`.
- `Idempotency-Key` header required on all 4 mutating routes.

## 14. Error & Exception Registry
Typed exceptions: `Validation (400)`, `Unauthorized (401)`, `NotFound (404)`, `Conflict (409)`, `DatabaseUnavailable (503)`, `TransactionFailed (500)`. PG codes mapped: `23505->409`, `22P02|22003|23503|23514->400`.

## 15. Security, PII & Audit Logging Requirements
- Self-lockout guard blocks admin locking their own account (`400`).
- RAG projection strips `email`, `userEmail`, `actorEmail`, `phone`, `mobile`, `account`, `ipAddress`, `ipAllowlist`, credentials/tokens.
- Transactional `public.audit_logs` records `actor_id`, `actor_role`, `library_id`, `request_id`, `old_value`, `new_value`.

## 16. Approved External & Infrastructure Dependencies
`CoreAuthorizationContextService` (`1/7` budget). Zero sibling imports.

## 17. File Responsibility Map & Architecture Exceptions
Every non-test, non-migration TS file starts with `// RESPONSIBILITY:` + `// FLOW:`. All files meet Rule 75 ceilings.

## 18. ADR & Known Contract Gaps
- Replaced global `invalidateAllSessions()` with targeted per-session `invalidateSession(userId, sessionId)`.
- Fixed `listSecurityEvents` SQL `account` filter to match `resolveEventCategory` (`TWO_FACTOR`, `POLICY`, `LOGOUT`, `REVOKE`).

## 19. Rule Compliance Checklist (Summary)
Updated 2026-12-20; see `backend/BACKEND_ADMIN_RULE_CHECKLIST.md` Unit 28 for full 34-row matrix and fresh command outputs.

## 20. Standalone Run, Mock & Test Harness
Harness & 8-state mock fixtures under `security-tests/{harness,fixtures}/`; unit tests in `security-tests/unit/admin-settings-security.spec.ts`.

## 21. Module Portability & Host Integration Guide
Keep folder at `src/backend-admin/admin-modules/admin-settings/settings-security/`, register `SettingsSecurityModule` in `admin-settings.module.ts`, applied migration `1796500000023` untouched (Rule 24).

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.1.0` | `2026-12-20` | Antigravity | Unit 28 audit fixes: `ParseUUIDPipe` on 2 `:id` routes, outbox schema-version constant (`$6::int`), verified event registry lines 181-184. |
| `1.0.1` | `2026-12-20` | AI Architect | Fixed PG `42P08` casts, `ON CONFLICT (library_id)` restore, mandatory `actorId`, `outbox_events`, targeted `invalidateSession`, `account` filter parity, Rule 75 splits, IP/CIDR validation, EN/HI locales, docs. |
| `1.0.0` | `2026-12-10` | AI Architect | Initial scan-generated docs. |
