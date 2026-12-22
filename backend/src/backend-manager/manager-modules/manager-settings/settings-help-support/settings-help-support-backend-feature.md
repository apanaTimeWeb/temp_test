# Manager settings-help-support Backend Feature Specification (22 Sections)

## 1. Module Identity & Ownership
- Role: `manager` • Domain: `manager-settings` • Submodule: `settings-help-support`
- Path: `backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/`
- NestJS Module: `SettingsHelpSupportModule` (`settings-help-support.module.ts`)

## 2. Business Purpose
Handles branch manager support ticket listing, detail retrieval, ticket creation, active announcement listing, and live database-pinged portal system status.

## 3. Actors & Authorization
- Guards: `JwtAuthGuard`, `RolesGuard` (`ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`).
- Actor fields (`actorId`, `actorBranchId`, `actorRole`, `requestId`) are extracted from verified JWT/tenant context (`req.tenantContext` / `req.user`).

## 4. Multi-Tenant & Branch Isolation
- Every query filters `library_id = $1::uuid AND deleted_at IS NULL`.
- `resolveScopedSupportBranch` rejects cross-branch requests with `403 FORBIDDEN`.
- `getTicketById` checks `ticket.branchId !== scopedBranchId` and throws `403 FORBIDDEN`.
- `assertSupportBranchBelongsToLibrary` verifies explicit `branchId` against `public.branches` (`404` if missing).

## 5. Complete Route Map (5/5)
- `GET /api/v1/manager/settings/help-support/tickets`
- `GET /api/v1/manager/settings/help-support/tickets/:id`
- `POST /api/v1/manager/settings/help-support/tickets`
- `GET /api/v1/manager/settings/help-support/announcements`
- `GET /api/v1/manager/settings/help-support/system-status`

## 6. DTO Validation & Sanitization
- Non-v4 `@IsUUID()` and `new ParseUUIDPipe()`.
- `subject <= 180` (aligned with live PG `varchar(180)`, fixed from `200`).
- `category <= 64`, `description <= 2000`, `status` validated against `OPEN|IN_PROGRESS|RESOLVED|CLOSED|ALL`, `priority` against `LOW|MEDIUM|HIGH|URGENT`.
- HTML tags and ASCII control chars stripped via `cleanSupportInput` / `sanitizeSupportText`.

## 7. Persistence & Live PostgreSQL Parity
- Tables: `public.admin_support_tickets`, `public.admin_notices`, `public.admin_branch_settings`, `public.branches`, `public.libraries`, `public.audit_logs`, `public.outbox_events`.
- Explicit PG enum casts: `::public.admin_support_tickets_status_enum`, `::public.admin_support_tickets_priority_enum`.
- Live PG enums verified: `admin_support_tickets_status_enum (OPEN, IN_PROGRESS, RESOLVED, CLOSED)`, `admin_support_tickets_priority_enum (LOW, MEDIUM, HIGH, URGENT)`, `admin_notices_priority_enum (STANDARD, URGENT, EMERGENCY)`.

## 8. Concurrency & Atomicity
- `createTicket` runs ticket insert + `audit_logs` + `outbox_events` atomically inside `ds.transaction((em) => ...)`.

## 9. Tenant Timezone & Date Filtering
- `listAnnouncements` resolves tenant `businessDate` via `public.libraries.timezone` (fallback `Asia/Kolkata`) instead of PG server UTC `CURRENT_DATE`.

## 10. Pagination & Deterministic Ordering
- Uses `buildPaginationMeta(total, page, limit)` (`totalPages = 0` when empty).
- Stable tie-breakers: `ORDER BY created_at DESC, id DESC` and `ORDER BY created_at ASC, id ASC`.

## 11. Audit Logging & Registered Outbox Events
- `POST /tickets` writes atomic redacted `public.audit_logs` (`$1..$8` + `NOW()`, `'SUCCESS'`, `'admin_support_tickets'`) and emits registered `ADMIN.SETTINGS_SUPPORT.TICKET_CREATED` into `public.outbox_events`.

## 12. Idempotency
- `POST /tickets` applies `IdempotencyInterceptor` and declares `Idempotency-Key` Swagger header.

## 13. Error Handling & Localization
- Dotted `errorCode` (`MANAGER.SUPPORT.*`): `400`, `403`, `404`, `409`, `503`, `500`.
- `runSupportOp` maps PG `23505 -> 409`, `22P02/22001/23503 -> 400`.
- EN/HI Roman Hinglish locale JSONs maintain 1:1 parity (`6` error + `5` message keys, `0` Devanagari).

## 14. AI / RAG Projection
- `?format=rag` on `GET /tickets` and `GET /announcements` preserves envelope (`format: 'rag'`) and strips `email`, `phone`, `mobile`, `libraryId`, and secrets.

## 15. System Status Honest Check
- `GET /system-status` runs a live `SELECT 1 AS ok` query against the DataSource instead of checking `isInitialized` alone; catches failure cleanly without leaking internal errors. Dependent portal services (`Attendance & QR Engine`, `Fee & Settlement Ledger`) mirror DB connectivity status as a contract-compatible coarse indicator (dedicated subsystem health probes remain host-level follow-ups).

## 16. File Decomposition & Hygiene
- All non-test TypeScript files are `<= 200` lines with `RESPONSIBILITY` + `FLOW` headers, zero `any`, zero `@ts-ignore`, zero `console.*`, zero `process.env`, zero barrels, zero sibling imports.

## 17. External Host Contracts (Budget = 7/7)
- Declared in `contracts/required-core-contracts.json` with `offlineTestable: true`.

## 18. Security & Serialization
- Parameterized SQL only; HTML/control chars stripped; no raw SQL errors or secrets leaked.

## 19. Observability & Correlation
- Propagates `requestId` from verified request context (or generated UUID) across responses, `audit_logs`, and `outbox_events`.

## 20. 8-State Mock Catalog & Harness
- `help-support-tests/fixtures/manager-settings-help-support-8states.fixture.ts`
- `help-support-tests/fixtures/manager-settings-help-support-mock-scenarios.ts`
- `help-support-tests/harness/manager-settings-help-support.harness.ts` & `settings-help-support.seed.ts`

## 21. Verification & Test Evidence
- Behavioral unit tests: `help-support-tests/unit/manager-settings-help-support.spec.ts`.
- Live read-only PG parity check: `help-support-tests/unit/manager-settings-help-support-live-readonly.integration.test.mjs`.
- Compile check via scratch `tsconfig.unit35.json` and repo-level `npm run test:sql-parity`.

## 22. Open Risks & Shared Follow-Ups
- `ADR-001` / `02`: `admin_support_tickets` and `admin_notices` absent from read-only `data-architecture-registry.json`.
- **ADR-003 (Unit 36 Live `library_os_test` Drift — 2026-12-21)**: All 7 referenced tables (`admin_support_tickets`, `admin_notices`, `admin_branch_settings`, `branches`, `libraries`, `audit_logs`, `outbox_events`) exist on both `library_os_master` and `library_os_test`. `library_os_test` has `text` drift on `admin_branch_settings.status`, `admin_notices.priority`, and `admin_support_tickets.{priority,status}` (all real PG enums on `master`). Runtime SQL preserves `master` enum casts; TX tests align those 4 columns strictly inside rolled-back `BEGIN ... ROLLBACK` transactions (`non_text=0` post-rollback).
- Shared `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host `outbox_events` relay worker, dedicated subsystem health probes, global exception filter / HTTP write E2E, CI scanners, and smoke/load checks remain outside unit writable scope.
