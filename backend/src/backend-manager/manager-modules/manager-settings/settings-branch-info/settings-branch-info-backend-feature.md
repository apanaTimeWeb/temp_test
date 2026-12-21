# Manager settings-branch-info Backend Feature Specification (22 Sections)

## 1. Module Identity & Ownership
- Role: `manager` • Domain: `manager-settings` • Submodule: `settings-branch-info`
- Path: `backend/src/backend-manager/manager-modules/manager-settings/settings-branch-info/`
- NestJS Module: `SettingsBranchInfoModule` (`settings-branch-info.module.ts`)

## 2. Business Purpose
Reads and updates branch operational timings, support contact information, and branch Wi-Fi settings backed by `public.admin_branch_settings`, joined with `public.branches` and `public.libraries`.

## 3. Actors & Authorization
- Guards: `JwtAuthGuard`, `RolesGuard` (`ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`).
- Actor fields (`actorId`, `actorBranchId`, `actorRole`, `requestId`) are extracted from verified JWT/tenant context (`req.tenantContext` / `req.user`).

## 4. Multi-Tenant & Branch Isolation
- Every query filters `bs.library_id = $1::uuid AND bs.deleted_at IS NULL` and joins `public.branches` on `b.library_id = bs.library_id`.
- `resolveScopedBranchInfoId` rejects any `query.branchId`/`dto.branchId` differing from `actorBranchId` with `403 FORBIDDEN`.
- `assertBranchInfoBelongsToLibrary` validates explicit `branchId` against `public.branches` (`404` if missing).

## 5. Complete Route Map (2/2)
- `GET /api/v1/manager/settings/branch-info`
- `PATCH /api/v1/manager/settings/branch-info`

## 6. DTO Validation & Sanitization
- Non-v4 `@IsUUID()` for `branchId`.
- Aligned with live PG widths: `timingLabel <= 120`, `supportPhone <= 32`, `supportEmail <= 254`, `wifiSsid <= 120`, `wifiPassword <= 120` (fixed from `128`), `wifiSecurity <= 32`, `wifiFrequency <= 80`, `wifiInstructions <= 500`.
- HTML/control-char sanitizer strips tags and control chars; `wifiPassword` strips ASCII control chars while preserving legitimate punctuation.

## 7. Persistence & Live PostgreSQL Parity
- Tables: `public.admin_branch_settings`, `public.branches`, `public.libraries`, `public.audit_logs`, `public.outbox_events`.
- Constraints respected: `UQ_adm_br_set_gym_branch UNIQUE (library_id, branch_id)`, `CHK_adm_br_set_cap (total_capacity >= 0)`, `admin_branch_settings_status_enum (ACTIVE, INACTIVE)`.
- `revision = revision + 1` incremented on every `UPDATE`.

## 8. Concurrency & Locking
- `updateBranchInfo` runs inside `ds.transaction((em) => ...)` with `SELECT ... FOR UPDATE`.

## 9. Tenant Timezone & Date Formatting
- `profileCreatedDate` and `lastUpdatedDate` use `(timestamp AT TIME ZONE COALESCE(NULLIF(BTRIM(l.timezone), ''), 'Asia/Kolkata'))::date::text`.
- Returns `timezone` matching frontend `ManagerSettingsBranchInfoApiSchema`.

## 10. Deterministic Ordering & Queries
- Single-row lookup uses `ORDER BY bs.created_at ASC, bs.id ASC LIMIT 1`.

## 11. Audit Logging & Registered Outbox Events
- Every `PATCH` atomically writes a redacted `public.audit_logs` row (`$1..$9` + `NOW()`, `'SUCCESS'`, `'admin_branch_settings'`) and emits registered `ADMIN.SETTINGS_BRANCHES.UPDATED` into `public.outbox_events`.
- Raw `wifiPassword` is NEVER persisted in `audit_logs` or `outbox_events`; only `wifiPasswordChanged: boolean` is stored.

## 12. Idempotency
- `PATCH /` applies `IdempotencyInterceptor` and declares `Idempotency-Key` Swagger header.

## 13. Error Handling & Localization
- Dotted `errorCode` (`MANAGER.BRANCH_INFO.*`): `400`, `403`, `404`, `409`, `503`, `500`.
- `runBranchInfoOp` maps PG `23505 -> 409`, `22P02/22001/23503 -> 400`.
- EN/HI Roman Hinglish locale JSONs maintain 1:1 parity (`6` error + `2` message keys, `0` Devanagari).

## 14. AI / RAG Projection
- `?format=rag` preserves envelope (`format: 'rag'`) and strips `email`, `supportEmail`, `phone`, `supportPhone`, `wifiPassword`, `wifiSsid`, `wifiInstructions`, `address`, `managerName`, `libraryId`, and secrets.

## 15. Authenticated Credential Read Scope
- `wifiPassword` remains returned on the authenticated manager JSON endpoint solely to support the existing frontend Wi-Fi QR card contract (`ManagerSettingsBranchInfoApiSchema.ts`).

## 16. File Decomposition & Hygiene
- All non-test TypeScript files are `<= 200` lines with `RESPONSIBILITY` + `FLOW` headers, zero `any`, zero `@ts-ignore`, zero `console.*`, zero `process.env`, zero barrels, zero sibling imports.

## 17. External Host Contracts (Budget = 7/7)
- Declared in `contracts/required-core-contracts.json` with `offlineTestable: true`.

## 18. Security & Serialization
- Parameterized SQL only; no raw SQL errors, stack traces, or Wi-Fi credentials leaked in audit/outbox/RAG.

## 19. Observability & Correlation
- Propagates `requestId` from verified request context (or generated UUID) across responses, `audit_logs`, and `outbox_events`.

## 20. 8-State Mock Catalog & Harness
- `branch-info-tests/fixtures/manager-settings-branch-info-8states.fixture.ts`
- `branch-info-tests/fixtures/manager-settings-branch-info-mock-scenarios.ts`
- `branch-info-tests/harness/manager-settings-branch-info.harness.ts` & `settings-branch-info.seed.ts`

## 21. Verification & Test Evidence
- Behavioral unit tests: `branch-info-tests/unit/manager-settings-branch-info.spec.ts`.
- Live read-only PG parity check: `branch-info-tests/unit/manager-settings-branch-info-live-readonly.integration.test.mjs`.
- Compile check via scratch `tsconfig.unit34.json` and repo-level `npm run test:sql-parity`.

## 22. Open Risks & Shared Follow-Ups
- `ADR-001` / `02`: `admin_branch_settings` absent from read-only `data-architecture-registry.json`.
- **ADR-003 (Unit 35 Live `library_os_test` Drift & Hardening — 2026-12-21)**: All 5 referenced tables (`admin_branch_settings`, `branches`, `libraries`, `audit_logs`, `outbox_events`) exist on both `library_os_master` and `library_os_test`. `library_os_test` has `text` drift on `admin_branch_settings.status` (enum on `master`) and lacks `branches.logo_url` (present on `master.branches`); TX tests align both strictly inside rolled-back `BEGIN ... ROLLBACK` transactions (`status_type=text temp_logo_left=0` post-rollback). Hardened `updatedRaw` tuple unwrap guard in `updateBranchInfo()`; confirmed `wifiPassword` plaintext is never written to `audit_logs` or `outbox_events`.
- Shared `manager-core`: `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, host `outbox_events` relay worker, global exception filter / HTTP write E2E, CI scanners, and smoke/load checks remain outside unit writable scope.
