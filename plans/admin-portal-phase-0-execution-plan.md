# Admin Portal — Phase 0 Execution Plan (Emergency Security, Auth & Tenant Takeover Lockdown)

> **Source of truth:** `reports/ADMIN_PHASE_WISE_FIX_ROADMAP.md` (Phase 0, lines 56–80) + `reports/ADMIN_DEEP_BUG_AUDIT_REPORT.md`.
> **Scope:** exactly **11 bugs** (`8` P0, `3` P1) — no other bug IDs are in scope.
> **Mode:** Planning only. Zero source files modified.
> **Golden rules applied:** forward-only migrations (never edit an applied one, e.g. `1796600000040`), small PR-sized sub-batches, shared `TENANT_DB`/`MASTER_DB` impact check, per-batch verification gate.

---

## 0. Pre-flight (must be confirmed before any code lands)

| # | Prerequisite | Why it blocks Phase 0 |
|---|---|---|
| 1 | **Decision #4** — disposable local PostgreSQL + Redis available for fresh `MASTER_DB` + `TENANT_DB` migration runs | Both new migrations in this plan and every runtime assertion (`42xx`, guard behaviour, append-only trigger) need a real PG. Production DB never touched. |
| 2 | **Decision #5** — cadence (one sub-batch at a time with its own gate) | Recommended: `0A` → gate → `0B` → gate → `0C` → gate. |
| 3 | Pre-flight SQL on the target env: `SELECT count(*) FROM public.admin_security_policies WHERE mfa_required = true;` | If `> 0`, enabling MFA denial (AD-U05-B01) can lock out live users. Product confirmation required before flipping enforcement on. |
| 4 | Confirm current branch/HEAD baseline | The working tree has already moved past the audit snapshot in at least one place (see AD-U01-B02 below). Every anchor in this plan was re-verified against the current tree. |

### Verified anchor drift already detected

- **AD-U01-B02** — `admin-dashboard-overview.controller.ts:36-37` **already contains** `@UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)` + `@RequireFeature('admin:dashboard-overview')`, and its `x-library-id` docs (lines 47, 81) already use the corrected wording. This bug looks **partially or fully remediated** in the current tree. Treat as *verify + lock-in with tests*, **not** a fresh implementation.
- **AD-U07-B11** — `admin-navigation-shell.controller.ts:26, 41, 56, 71, 88` still carry the wrong `'Optional tenant library UUID header override'` text. The dashboard controller's wording is the pattern to copy.

### Migration timestamp rule

`master-runtime-migrations.registry.ts` is an explicitly ordered array whose last entry is `CoreAuthorizationSupportAccessGrantsEnableTicketRecordLeases1796600000107` (import line 222, array line 443). Any Phase 0 migration **must** use a timestamp `> 1796600000107` and be appended at the end of that array. If a migration is core-only, also append it to `MASTER_CORE_MIGRATIONS` in `master-schema.registry.ts:54-71`.

Reserved timestamps in this plan:

| Timestamp | Migration | Sub-batch |
|---|---|---|
| `1796600000108` | `CoreIdempotency-RedactSensitivePayloads` | 0A |
| `1796600000109` | `CoreIdentity-AddLoginAttemptScope` | 0B |

### Workflow

```mermaid
flowchart LR
  A["0A Staff reset and masterUserId takeover"] --> G1["Gate: tsc plus focused unit tests"]
  G1 --> B["0B Security policy enforcement and blast radius"]
  B --> G2["Gate: policy read paths plus PG runtime tests"]
  G2 --> C["0C Billing recovery lock and branch sign-out"]
  C --> G3["Gate: Phase 0 exit checklist"]
```

---

## Sub-batch 0A — Staff password reset & `masterUserId` takeover

**Bugs:** `AD-U28-B01` (P0), `AD-U28-B02` (P0), `AD-U28-B03` (P0), `AD-U28-B05` (P0)

### AD-U28-B01 — Global cross-tenant account takeover via email fallback & unverified `master_user_id`

- **Severity:** P0
- **Anchor:** `backend/src/backend-admin/admin-modules/admin-staff/staff-directory/directory-repositories/admin-staff-directory-identity.repository.ts:77-118`
- **Root cause (three stacked defects):**
  1. The staff row is correctly locked down to the tenant (`SELECT ... FROM public.admin_staff WHERE library_id = $1::uuid AND id = $2::uuid ... FOR UPDATE`, line 82), but the follow-up `UPDATE public.users` is **not** tenant-scoped: `WHERE id = $1::uuid AND deleted_at IS NULL` (line 95).
  2. When that update matches 0 rows, or `master_user_id` is null, execution falls into an **email fallback** (lines 98–101): `WHERE lower(email) = lower($1) AND deleted_at IS NULL` — a global match against `MASTER_DB.users`. Any library admin can reset the password of a user in another tenant (or a privileged platform account) that shares an email string.
  3. Side effects compound the takeover: forced unlock (`locked_at = NULL`, `lock_reason = NULL`, `status = CASE WHEN UPPER(status) = 'LOCKED' THEN 'ACTIVE'`), **global** session revocation `UPDATE public.user_sessions ... WHERE user_id = $1` (lines 112–116), and silent re-linking of `admin_staff.master_user_id` (lines 109–111). Cache invalidation `authContext.invalidateUser` (line 117) also runs inside the open transaction.

- **Fix steps (ordered):**
  1. **Delete the email fallback branch entirely** (lines 98–101). A reset path must never resolve a user by email.
  2. Replace the `public.users` predicate (line 95) with a tenant-verified match:
     ```sql
     WHERE id = $1::uuid AND deleted_at IS NULL
       AND EXISTS (
         SELECT 1 FROM public.role_user_assignments rua
          WHERE rua.user_id = public.users.id
            AND rua.library_id = $4::uuid
            AND rua.deleted_at IS NULL
            AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())
       )
     ```
     (mirrors the authoritative pattern already used in `core-authorization-context-query.helper.ts` lines 82 / 102 / 136).
  3. On 0 rows updated → throw `AdminStaffDirectoryNotFoundException` (**404**), never auto-provision. `provisionMasterUser` must remain reachable only from the genuine staff-create path, not from reset-password.
  4. If `staff.master_user_id` is non-null but no longer matches the tenant-verified user → throw `AdminStaffDirectoryConflictException` (**409**) instead of silently re-binding `admin_staff.master_user_id` (lines 109–111 become a 409 guard, not an `UPDATE`).
  5. Scope the session revocation (lines 112–116) to the tenant: keep the `user_id = $1::uuid` filter **and** add the same `EXISTS (... rua.library_id = $4::uuid ...)` predicate so sessions belonging to the same user in *other* tenants survive.
  6. Keep the unlock semantics but only behind the verified predicate; the role-hierarchy refusal is added by the shared helper introduced in AD-U05-B03.
  7. Move `authContext?.invalidateUser(masterUserId)` so it runs **after** the transaction commits (call site: `admin-staff-directory.service.ts` reset flow). The full cache-invalidation-after-commit sweep is Phase 1 (`AD-U05-B06`); this is the minimal stop-gap for the takeover path.

- **Tests to add:**
  - Cross-tenant: staff row in library A whose `master_user_id` points at a user only assigned to library B → `404`, and library B's `users.password_hash` is unchanged.
  - Email collision: two libraries share an email; reset in A must not touch B's row.
  - Expired assignment (`rua.expires_at < now()`) target → `404`.
  - `master_user_id` mismatch → `409`, no re-link written.
  - Library B session for the same `user_id` remains `ACTIVE` after a legitimate A reset.

- **Risk / rollback:** Behaviour change — reset for a genuinely unlinked staff member now returns `404` instead of self-healing. If that proves operationally painful, the correct remedy is a **create** flow (provision a new user), not a re-opened email fallback.

---

### AD-U28-B02 — Arbitrary `masterUserId` binding on staff create

- **Severity:** P0
- **Anchors:** `admin-staff-directory.dto.ts:34-35` (`@IsUUID() masterUserId?: string`), `admin-staff-directory.service.ts:163-165`
  ```ts
  const masterUserId = rawPassword
    ? await this.identityRepository.provisionMasterUser(manager, { ... })
    : (dto.masterUserId?.toLowerCase() ?? null);
  ```
- **Root cause:** a caller-supplied UUID is written straight into `admin_staff.master_user_id` (via `createStaff`, `admin-staff-directory-write.repository.ts:50-51`). Chained with AD-U28-B01 this is a direct cross-tenant hijack primitive; it also enables delete-DoS and session snooping on an arbitrary account.

- **Fix steps:**
  1. Remove `masterUserId` from `AdminStaffDirectoryCreateDto` (and from every other staff DTO that accepts it). Repo-wide grep found this single DTO accept.
  2. In the service (lines 163–165), delete the `dto.masterUserId` branch: when no raw password is supplied, set `masterUserId = null` — a staff record with no linked login.
  3. If a server-side bind is ever needed, it must resolve the user through the tenant-verified `EXISTS` lookup helper created in B01 — never from request input.
  4. Confirm the global `ValidationPipe` rejects unknown properties so a replayed `masterUserId` yields `400`; if not, the DTO change alone makes it silently ignored (acceptable, but document it).

- **Tests to add:**
  - `POST` staff create with `masterUserId` of a user assigned to another library → rejected/ignored and `admin_staff.master_user_id` stays `null`.
  - Create without `password` → `masterUserId === null`, no `users` row provisioned.

---

### AD-U28-B03 — Hardcoded predictable default manager password generated client-side

- **Severity:** P0
- **Anchors:**
  - `frontend/src/app/frontend_admin/admin_staff/staff_directory/hooks/useAdminStaffDirectory.ts:131-132` → `` `Mgr@${values.username.trim().slice(0, 4).toUpperCase()}2026` ``
  - `frontend/.../components/AdminStaffDirectoryCreateManagerForm.tsx:88-89` → same formula (duplicated)
  - `frontend/.../components/AdminStaffDirectoryCreateManagerForm.tsx:270-271` → the temp password is embedded in a `wa.me` URL query string
- **Root cause:** the "auto" password setup mode is deterministic, derived from the (non-secret) username with a fixed `@`+year suffix, and computed in the browser. Anyone who knows the username can derive the initial credential. The password is additionally pushed into a WhatsApp deep-link URL, which lands in browser history, referrer headers and third-party logs.

- **Fix steps:**
  1. **Backend owns credential generation.** In `admin-staff-directory.service.ts` create path, when `dto.password` is absent, generate a cryptographically random temporary password server-side (`node:crypto` `randomBytes`, ≥16 chars, mixed classes — **never** derived from username/email/name), hash with the existing `hashStaffPassword`, set `is_temporary_password = true`, return it once in the create response alongside `mustChangePassword: true`.
  2. **Delete both client-side generators** (form line 88-89 and hook line 131). Default `passwordSetup` becomes `'auto'` → omit `password` from the payload entirely instead of inventing one.
  3. Remove the `${...}` template feed into `setCreatedManagerCreds`; the credentials now come only from the server response.
  4. Stop putting the password into the `wa.me` URL (form lines 270–271). Replace with copy-to-clipboard (the reset dialog at `AdminStaffDirectoryResetPasswordDialog.tsx:124-132` already does this) and, if a share flow is kept, share a link/branding message **without** the credential.
  5. Note: the `window.open(..., 'noopener,noreferrer')` popup-null defect is the `AD-U08-B06` family (Phase 1/2) — out of scope here; the only in-scope change is removing the secret from the URL.

- **Tests to add:**
  - FE unit test: no payload builder or component emits a string matching `/Mgr@.*2026/`.
  - BE unit test: generated temporary password is not a function of `username`/`email`/`name`; two creates with identical input produce different values; `mustChangePassword` is `true`.
  - FE test: `wa.me` message body contains no `Temp Password` segment.

---

### AD-U28-B05 — Plaintext `temporaryPassword` persisted in `public.idempotency_keys.response_payload` for 24h

- **Severity:** P0
- **Anchors:**
  - `backend/src/backend-admin/admin-core/admin-interceptors/admin-idempotency.interceptor.ts:98-101` → `SET status = 'COMPLETED', response_status = $5, response_payload = $6::jsonb ...` writes the body **verbatim**; `:136-153` replays it (`X-Cache: IDEMPOTENCY_HIT`).
  - `admin-staff-directory-command.controller.ts:131-139` → reset-password response returns `temporaryPassword`.
  - Confirmed: **no** redaction hook and **no** purge job exists today.
- **Root cause:** the interceptor is generic and stores whatever the handler returned. Any endpoint returning a secret (staff create/reset, profile password change, future OTP/2FA flows) persists that secret in a durable table for 24 hours, readable by replay.

- **Fix steps:**
  1. Create `backend/src/backend-admin/admin-core/admin-interceptors/admin-idempotency-response-redaction.helper.ts` exporting `redactIdempotencyResponsePayload(body: unknown): unknown`, which deep-walks objects/arrays and replaces values for the key deny-list `temporaryPassword, tempPassword, password, passwordHash, token, accessToken, refreshToken, secret, otp, mfaSecret` with `'[REDACTED]'`.
  2. Apply it **unconditionally** in the completion `UPDATE` (lines 98–101) as defence in depth — no future endpoint can leak through this path.
  3. Create `@SkipIdempotencyPayloadStorage()` (`backend/src/backend-admin/admin-core/admin-decorators/admin-skip-idempotency-payload-storage.decorator.ts`), read it via `Reflector` inside `AdminCoreIdempotencyInterceptor`, and annotate the `resetPassword` and `createStaff` handlers in `admin-staff-directory-command.controller.ts`. When the marker is present: still reserve + complete the row (key semantics preserved), but persist only non-sensitive metadata and, on replay, return **409** instead of the stored body, so a one-time secret is never re-served.
  4. **Forward-only data scrub** — `backend/src/core/idempotency/migrations/master/1796600000108-CoreIdempotency-RedactSensitivePayloads.ts`:
     - `UPDATE public.idempotency_keys SET response_payload = NULL WHERE response_payload::text ~* '(temporaryPassword|tempPassword|passwordHash|"password"|"token"|accessToken|refreshToken|"secret"|"otp")'` guarded by a `to_regclass('public.idempotency_keys') IS NOT NULL` check and executed inside a transaction.
     - Register it at the end of `MASTER_RUNTIME_MIGRATIONS` (and `MASTER_CORE_MIGRATIONS`).
     - Do **not** add a DELETE/reaper job in Phase 0; the retention/purge work belongs with the Phase 1 interceptor hardening (`AD-U04-B12`, `AD-U20-B17`, `AD-U24-B11`).
  5. Confirm the plaintext secret is still returned to the caller **once** in the live HTTP response (that is intended); only persistence/replay is redacted.

- **Tests to add:**
  - Interceptor unit test: response containing `temporaryPassword` is persisted as `[REDACTED]`; replay of a `@SkipIdempotencyPayloadStorage()` route returns 409 with no secret.
  - Migration test (read-only PG): rows containing `temporaryPassword` are nulled; rows with unrelated payloads are untouched.
  - Regression: `GET`-style/non-mutating requests still bypass the interceptor entirely (line 62 method whitelist).

---

## Sub-batch 0B — Security policy enforcement & blast radius

**Bugs:** `AD-U05-B01` (P0), `AD-U05-B03` (P0), `AD-U05-B04` (P0)

### AD-U05-B01 — `admin_security_policies` never read or enforced in login / refresh / JWT guard

- **Severity:** P0
- **Anchors:**
  - `backend/src/backend-public-auth/.../sign-in-services/public-auth-sign-in.service.ts:158-159` — uses the module constants `PUBLIC_AUTH_SIGN_IN_LOCKOUT_MAX_ATTEMPTS` / `..._WINDOW_MINUTES`.
  - `.../sign-in-constants/public-auth-sign-in.constants.ts:23-38` — `LOCKOUT_MAX_ATTEMPTS = 5`, `LOCKOUT_WINDOW_MINUTES = 15`, `SESSION_TTL_HOURS = 8`, `REFRESH_TOKEN_TTL_DAYS = 7`.
  - `.../sign-in-domain/public-auth-sign-in-runtime.helper.ts:24-35` — TTLs come from env (`JWT_ACCESS_TTL_MINUTES`, `JWT_REFRESH_TTL_DAYS`).
  - `backend/src/core/authorization/services/core-authorization-context-query.helper.ts:17-56` — `queryActiveSessionExpiryMs` checks only `u.status`, `s.status`, `revoked_at`, `expires_at`; no `last_seen_at` idle check, no policy TTL.
  - Read side of the policy table: `admin-settings-security-read.repository.ts` / `admin-settings-security-write.repository.ts:38-62`. Table created by `1796500000023-AdminSettingsSecurity-CreateTables.ts` (`mfa_required`, `session_timeout_minutes`, `max_failed_attempts`, `ip_allowlist`).
- **Root cause:** the security policy is **write-only**. It is persisted by the admin UI and never consulted by the authentication and session surfaces, so all four policy knobs are decorative.

- **Fix steps (ordered):**
  1. **Shared reader.** Add `backend/src/core/security/core-security-policy.reader.ts` exposing `getEffectiveSecurityPolicy(dataSource, libraryId): Promise<{ maxFailedAttempts, sessionTimeoutMinutes, mfaRequired, ipAllowlist }>` with typed defaults identical to today's constants (5 / 480min / false / []). Register/export it so both `backend-public-auth` and `core/authorization` can consume it without importing admin modules.
  2. **Login lockout.** In `public-auth-sign-in.service.ts:158-159`, replace the constant with the policy value (fallback constant when no row exists). Keep the 15-minute window constant — the policy table has no window column; document that explicitly rather than inventing one.
  3. **Session TTL.** When issuing the session (`issueSessionTokenPair` / `createSession` inside the same transaction, service lines ~180-219), clamp `expires_at` to `created_at + session_timeout_minutes` (fallback: current env TTL) instead of relying solely on `JWT_REFRESH_TTL_DAYS`.
  4. **Refresh enforcement.** In `public-auth-sign-in-session-refresh.service.ts` `refresh()` (line 91 onward, session-expiry check at 135-136), re-read the policy: reject rotation when the current session exceeds the effective timeout, and re-evaluate account lock — refresh must not outlive a lock.
  5. **Active-session guard.** Extend `queryActiveSessionExpiryMs` to return a deny when `clock_timestamp() - s.last_seen_at > session_timeout_minutes` (using the policy value), in addition to the existing `expires_at` check. Preserve the existing return contract so `CoreAuthorizationContextService` needs no signature change.
  6. **MFA.** When `mfa_required = true` and the user has no `ACTIVE` row in `public.user_mfa_enrollments`, deny with a distinct code (e.g. `AUTH.MFA.REQUIRED`, 403) on login completion. **Gate on pre-flight check #3** — if any live policy row has `mfa_required = true`, get product sign-off before enabling denial.
  7. **IP allowlist.** When `ip_allowlist` is non-empty, compare the request IP against the list (support CIDR; empty array = allow all) and deny with `AUTH.IP.NOT_ALLOWED`. Place the check in the login controller/service entry, before password verification, so brute force cannot probe credentials.
  8. **Cache coherence.** When `upsertPolicy` writes a new policy, invalidate the policy cache key; if `session_timeout_minutes` shrank, revoke now-expired sessions for that tenant (reuse the tenant-scoped revoke from AD-U05-B03).

- **Tests to add:**
  - No policy row → defaults apply (5 attempts, env TTL) — existing behaviour preserved.
  - Policy with `max_failed_attempts = 3` → lockout after 3 failures.
  - Policy with `session_timeout_minutes = 30` → session `expires_at` clamped; refresh rejected after 30 idle minutes.
  - `mfa_required = true` + no enrollment → 403 `AUTH.MFA.REQUIRED`.
  - Non-empty `ip_allowlist` → allow listed CIDR, deny outside.
  - Guard: `queryActiveSessionExpiryMs` denies on idle timeout even when `expires_at` is in the future.

- **Risk / rollback:** enforcement can lock live users out. Mitigation: ship the reader + login lockout + TTL first (low risk), then MFA/IP in a second commit behind the pre-flight sign-off. Rollback is a config revert (`admin_security_policies` row update), not a code revert.

---

### AD-U05-B03 — Cross-tenant / cross-role blast radius on user lock & session revoke

- **Severity:** P0
- **Anchors:**
  - `admin-settings-security-write.repository.ts:65-109`; the tenant guard is only `EXISTS (SELECT 1 FROM public.role_user_assignments rua WHERE rua.user_id = u.id AND rua.library_id = $1::uuid AND rua.deleted_at IS NULL)` (lines 80–81).
  - `admin-settings-security-session-write.repository.ts:30-31, 62-67` — same reduced predicate for session revocation.
  - `admin-settings-security.service.ts:269-271` — the caller of `updateUserLockStatus`.
- **Root cause:** the `EXISTS` clause omits `rua.expires_at`, omits `rua.branch_ref_id` and omits any role-hierarchy comparison. Consequences:
  1. an expired (already-revoked-in-effect) assignment still authorizes a lock;
  2. a branch-scoped actor can lock a user outside their branch;
  3. an `ADMIN` can lock a `LIBRARY_OWNER` or a more privileged platform account;
  4. the follow-on session revoke (`WHERE user_id = $1`, no tenant predicate) revokes that user's sessions in **every** tenant.

- **Fix steps (ordered):**
  1. Introduce one shared predicate helper (e.g. `backend/src/core/security/core-tenant-user-scope.helper.ts`) that produces the canonical tenant-scoped user condition and is used by **both** the security write repo and the session write repo:
     - `AND rua.deleted_at IS NULL`
     - `AND (rua.expires_at IS NULL OR rua.expires_at > clock_timestamp())`
     - `AND ($branchId::uuid IS NULL OR rua.branch_ref_id IS NULL OR rua.branch_ref_id = $branchId::uuid)` — a branch-scoped actor may only affect users reachable inside that branch scope.
  2. **Role hierarchy.** Resolve the target's highest role rank by joining `role_user_assignments → roles.name` for the tenant; refuse with **403** (`SECURITY.USER_LOCK.FORBIDDEN`) when the target's rank is equal to or higher than the actor's, except when the actor is `LIBRARY_OWNER`. Also block self-lock (`actorId === targetUserId` → 403).
  3. **Scope the session revoke.** Apply the same predicate in `admin-settings-security-session-write.repository.ts` (lines 30–31 and 62–67) so only sessions of users proven to belong to the caller's tenant are revoked. `public.user_sessions` has no `library_id` column (see `1796474027892` DDL line 10) — the `EXISTS` predicate is the only available scoping mechanism; adding `user_sessions.library_id` forward-only is a **Phase 1+** schema follow-up, not Phase 0.
  4. Keep the audit/outbox writers (`writeAuditLog` 112–124, `writeOutboxEvent` 127–135) intact; add the refused-attempt case to the audit trail so cross-tenant probes are observable.
  5. Service layer (`admin-settings-security.service.ts:269-271`) must pass the actor id, actor role and resolved `branchId` into the repository call so the hierarchy/scope checks are possible.

- **Tests to add:**
  - Target user assigned only to tenant B, actor in tenant A → 404 / no mutation of `public.users`.
  - Target has expired assignment in tenant A → 404.
  - Actor `ADMIN` → target `LIBRARY_OWNER` → 403 `SECURITY.USER_LOCK.FORBIDDEN`.
  - Actor self-lock → 403.
  - Branch-scoped actor + out-of-scope target → 403.
  - Tenant B session for the same `user_id` remains `ACTIVE` after a legitimate tenant A revoke.

---

### AD-U05-B04 — `listFailedLogins` `INNER JOIN public.users` drops every unknown-email brute-force attempt

- **Severity:** P0
- **Anchors:**
  - `admin-settings-security-session-read.repository.ts:92-106` — `INNER JOIN public.users u ON u.id = la.user_id AND u.deleted_at IS NULL` appears in **both** the COUNT (line 93) and the SELECT (line 104); account column is `COALESCE(NULLIF(u.email, ''), u.display_name)` (line 101).
  - `backend/src/backend-public-auth/.../sign-in-repositories/public-auth-sign-in-write.repository.ts:48-72` — `INSERT INTO public.user_login_attempts (id, user_id, occurred_at, device, browser, status, failure_reason)` — **no `ip_address`**, no tenant column.
  - `backend/src/core/identity/migrations/master/1796474027892-...:15, 21` — `user_login_attempts` has nullable `user_id` and an `ip_address inet` column that is never populated; `TRG_user_login_attempts_append_only` (`BEFORE UPDATE OR DELETE OR TRUNCATE ... FOR EACH STATEMENT`) forbids any mutation of existing rows.
  - `backend/src/core/identity/repositories/core-user-login-attempts.entity.ts:15` — `user_id` is nullable.
- **Root cause:** attempts against unknown emails are stored with `user_id = NULL`; the reader's `INNER JOIN` discards exactly those rows, so the security console shows a clean bill of health during an enumeration/credential-stuffing attack. The `ip_address` column exists but is never written, so even recorded attempts have no origin.

- **Fix steps (ordered):**
  1. **Forward-only migration** `backend/src/core/identity/migrations/master/1796600000109-CoreIdentity-AddLoginAttemptScope.ts` (MASTER_DB, timestamp `> 1796600000107`):
     ```sql
     ALTER TABLE public.user_login_attempts ADD COLUMN IF NOT EXISTS library_id uuid;
     ALTER TABLE public.user_login_attempts ADD COLUMN IF NOT EXISTS attempted_email_hash text;
     CREATE INDEX IF NOT EXISTS "IDX_user_login_attempts_library_occurred"
       ON public.user_login_attempts (library_id, occurred_at DESC);
     ```
     Additive only, no backfill — the append-only `BEFORE UPDATE/DELETE/TRUNCATE` statement trigger does not fire for `ALTER TABLE ... ADD COLUMN`, and existing rows must stay immutable. Register at the end of `MASTER_RUNTIME_MIGRATIONS` (and `MASTER_CORE_MIGRATIONS`).
  2. **Writer.** Extend the INSERT (`public-auth-sign-in-write.repository.ts:48-72`) to write `ip_address`, `library_id` (nullable, resolved from the login request when known) and `attempted_email_hash` (the service already computes `emailSha256` — see `recordFailedAttemptDurably(userId, failureReason, emailSha256, requestId)` at `public-auth-sign-in.service.ts:96-108`). Store the **hash**, never the raw email.
  3. **Reader.** Convert both `INNER JOIN public.users` to `LEFT JOIN public.users`; change the account projection (line 101) to `COALESCE(NULLIF(u.email, ''), u.display_name, la.attempted_email_hash, 'unknown') AS account`; and add the tenant predicate to `scopeWhere` for the failed-logins scope: `AND la.library_id = $1::uuid` (legacy rows with `library_id IS NULL` are intentionally excluded from a tenant's console; document this and route them to the platform threat feed rather than silently mixing tenants).
  4. Confirm the COUNT and SELECT share the identical `scopeWhere` so pagination totals match the row set.
  5. Add the origin IP through the sign-in controller → service → repository chain (the request object is already available at the controller boundary).

- **Tests to add:**
  - Unknown-email attempt → row appears in `failed-logins` with `account` = hash / `'unknown'`, correct `ip_address`, correct `library_id`.
  - Known-email failure still joins and displays the email.
  - Tenant A cannot see tenant B's attempts; `meta.total` equals the SELECT row count.
  - Migration test: `ALTER TABLE` succeeds on a table carrying the append-only trigger.

---

## Sub-batch 0C — `SUSPENDED`/`EXPIRED` billing recovery vs API lock & branch sign-out

**Bugs:** `AD-U01-B02` (P0), `AD-U07-B10` (P1), `AD-U07-B11` (P1), `AD-U07-B12` (P1)

### AD-U01-B02 — `SUSPENDED`/`EXPIRED` subscription: FE locks the dashboard but the BE API still served live data

- **Severity:** P0
- **Verified current state:** `admin-dashboard-overview.controller.ts:36-37` now reads
  ```ts
  @UseGuards(JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard)
  @RequireFeature('admin:dashboard-overview')
  ```
  and both routes (lines 43, 77) document 400/401/403/503. The sibling `admin-dashboard-reports.controller.ts:32-34` has the same shape. The enforcement chain is sound: `core-feature-entitlement.guard.ts:66` only whitelists `isBillingRecoveryModuleId(...)`; `core-feature-entitlement-resolver.ts:179-192` returns `LOCKED` / `SUBSCRIPTION_SUSPENDED` for every other module when standing is `SUSPENDED`/`EXPIRED`; `admin:dashboard-overview` is `isCore = true` and **not** in `BILLING_RECOVERY_MODULE_IDS` (`core-feature-entitlement.catalog.ts:112-156`), so it is locked.

- **Remaining work (verify + lock-in, do not re-implement):**
  1. Add an integration assertion: library with `status = 'SUSPENDED'` (and a second with an expired subscription) → `GET /api/v1/admin/dashboard/overview` and `GET .../branch-summary` return **403** with `errorCode: FEATURE.MODULE.LOCKED`, `messageKey: feature.subscription.suspended`, `details.reason: SUBSCRIPTION_SUSPENDED`.
  2. Add `admin:dashboard-overview` to the suspended-blocking list in `core-feature-entitlement-matrix.test.ts` (currently asserted for `admin:members-directory` and `manager:accounting-expenses`).
  3. **Do not** pull in the wider unguarded-controller sweep — `AD-U04-B01`, `AD-U08-B02`, `AD-U10-B01`, `AD-U14-B04`, `AD-U17-B05`, `AD-U19-B03` are explicit **Phase 1** scope.
  4. Known dependency to record: the FE half still fails open (`useAdminFeatureEntitlements` uses `?? 'VISIBLE'`) — that is `AD-U07-B04`, **Phase 1**. Phase 0's B02 gate is backend-only. Do not silently fold B04 into this batch.

---

### AD-U07-B10 — `AdminBranchProvider`: `queryClient.clear()` blast radius, missing `refreshBranches()`, swallowed errors, mount double-fetch

- **Severity:** P1
- **Anchors:**
  - `frontend/src/app/frontend_admin/admin_navigation/navigation_shell/components/AdminBranchProvider.tsx`
    - `STORAGE_KEY = 'admin_selected_branch'` (line 13); `resolveInitialBranch()` (15–39) reads `?branch=` → localStorage → `document.cookie`.
    - mount effect (54–89) with `.catch(() => undefined)` and deps `[defaultBranchId, initialBranches]`.
    - `setSelectedBranchId` (100–125): cookie write line 110, `history.replaceState` 111–117, and **`queryClient?.clear()`** at 122–124.
    - `contextValue` (132–141) exposes only `{ branches, selectedBranchId, selectedBranch, setSelectedBranchId, isAllBranches }`.
  - `frontend/src/lib/adminBranchContext.ts:14-20` — `AdminBranchContextValue` interface (the single source of truth).
  - ~30 duplicated declarations under `frontend/src/app/frontend_admin/**/contracts/host-stubs.d.ts` re-declare the same interface.
  - `frontend/src/app/frontend_admin/lib/api.ts:49-62` — `resolveRequestBranchScope()` reads the same three sources for `X-Branch-Id`.
- **Root cause:** (a) a branch switch nukes the **entire** TanStack cache, discarding unrelated in-flight data and mutation state; (b) there is no way for a sibling (branch CRUD, settings) to refresh the branch list, which is the upstream cause of `AD-U04-B08`; (c) fetch errors are swallowed so the switcher silently renders empty; (d) the effect's dependency on `initialBranches` plus pre-load `resolveInitialBranch()` can produce a second fetch and a visible flash.

- **Fix steps (ordered):**
  1. Extend `AdminBranchContextValue` in `frontend/src/lib/adminBranchContext.ts` with `refreshBranches: () => Promise<void>` and an error surface (e.g. `branchesError: string | null`, `branchesStatus: 'loading' | 'ready' | 'error'`). Update every duplicated declaration under `**/contracts/host-stubs.d.ts` (or, preferred, replace those duplicates with a re-export from `@/lib/adminBranchContext` to eliminate the fan-out permanently — larger diff, flag as optional in this batch).
  2. Implement `refreshBranches()` in the provider and expose it via `contextValue`.
  3. **Replace `queryClient?.clear()`** with a scope-aware invalidation helper (new `frontend/src/app/frontend_admin/lib/invalidateAdminBranchScopedQueries.ts`). It must: cancel in-flight branch-scoped queries, then remove/invalidate only keys that carry the previous branch scope for the known key factories — `adminDashboardOverviewQueryKeys.summary(scope, …)` and `.leaderboard(scope, …)` (`useAdminDashboardOverviewData.ts:63`, `useAdminDashboardBranchLeaderboard.ts:63`) and `ADMIN_DASHBOARD_REPORTS_ANALYTICS_QUERY_KEYS.list(scope, { range })` (`useAdminDashboardReportsAnalyticsViewState.ts:80`) — while leaving the branch list query, mutation caches and non-admin-portal caches untouched.
  4. Capture the fetch error into `branchesError` inside the mount effect instead of `.catch(() => undefined)`; render an error affordance rather than an empty switcher.
  5. Remove the double fetch: guard the effect with a `hasFetchedRef` (or drop `initialBranches` from the deps) so the list is fetched once on mount and only re-fetched via `refreshBranches()`.
  6. Leave cookie hardening (`Secure` flag missing on line 110) as a hygiene note — not required for this bug.
  7. Verify the host-stub fan-out compiles with `tsc` — this is the main mechanical risk of the change.

- **Tests to add:**
  - Vitest: switching branch does not call `queryClient.clear()`; it invalidates branch-scoped keys and preserves the branches query + unrelated keys.
  - Vitest: fetch rejection sets `branchesError`; `refreshBranches()` re-issues the request on demand.
  - Vitest: mounting does not issue two branch-list requests.
  - `tsc --noEmit` in `frontend/` proves all host-stub declarations were updated.

---

### AD-U07-B11 — Misleading `x-library-id` Swagger documentation claims a tenant override the guard rejects

- **Severity:** P1
- **Anchors:**
  - `backend/src/backend-admin/admin-core/admin-controllers/admin-navigation-shell.controller.ts:26, 41, 56, 71, 88` — five occurrences of
    `@ApiHeader({ name: 'x-library-id', required: false, description: 'Optional tenant library UUID header override' })`.
  - `backend/src/backend-admin/admin-core/admin-guards/admin-jwt-auth.guard.ts:100-176` — the header is validated, never trusted: invalid UUID → **400** `AUTH.INVALID_LIBRARY_ID`; mismatch with the JWT `libraryId` → **403** `AUTH.TENANT_CONTEXT.MISMATCH`.
  - Correct wording already exists in `admin-dashboard-overview.controller.ts:47, 81`.
- **Root cause:** documentation was written for an aspirational header-override feature that the guard explicitly refuses. Clients following the Swagger contract will send a cross-tenant header and get 400/403.

- **Fix steps:**
  1. Replace all five descriptions with `'Optional tenant hint; verified JWT libraryId is authoritative'`.
  2. Add the missing `@ApiResponse` entries to each of the five routes: `400` (invalid `x-library-id` / query params), `401` (authentication required), `403` (role or `AUTH.TENANT_CONTEXT.MISMATCH`), `503` where the handler can raise DB-unavailable. (Only `200`, `503` and one `404` are documented today.)
  3. Mirror the correction in the `admin-navigation-shell` backend contract docs if they repeat the "override" claim.
  4. Out of scope but recorded: the same wrong wording persists in other controllers (`AD-U04-B17`, `AD-U06-B16`, `AD-U10-B25`, `AD-U12-B19`, `AD-U11-B19` — Phase 1/2). Add a grep-based guard test here that fails on any new `'header override'` string inside `backend-admin`.

- **Tests to add:** a doc/contract test asserting no `@ApiHeader` description in `admin-navigation-shell.controller.ts` contains `override`; a guard test asserting header≠JWT → 403 `AUTH.TENANT_CONTEXT.MISMATCH` and malformed header → 400 `AUTH.INVALID_LIBRARY_ID`.

---

### AD-U07-B12 — Sign-out does not clear `admin_selected_branch`; JWT guard blocks billing-recovery endpoints when the library is `SUSPENDED`

- **Severity:** P1 — **two independent defects**, both in this one bug ID.

#### Part A (frontend) — stale branch survives sign-out

- **Anchors:** `frontend/src/lib/auth.ts` — `clearAuthState(role?)` at lines 308–360 removes only `ROLE_STORAGE_KEYS[role]` (`authToken`, `refreshToken`, `user`, `mustChangePassword`, defined ~lines 31–61) plus legacy keys (`auth_token`, `user`, `token`, `admin_user`); it **never** touches `admin_selected_branch`, which is written by `AdminBranchProvider.tsx:110` to **both** localStorage and a one-year cookie (`max-age=31536000; SameSite=Lax`) and re-read by `frontend/src/app/frontend_admin/lib/api.ts:49-62`. `AdminShellHeader.tsx:136-138` calls `clearAuthState('admin')` on sign-out.
- **Root cause:** the branch key is not part of the auth-state key inventory, so a shared-device sign-out leaves the previous user's branch scope (and cookie) behind; the next user's first requests are branch-scoped to a branch that may belong to another tenant.
- **Fix steps:**
  1. Add `admin_selected_branch` to the role-scoped key list for `admin` (and treat it as an admin-only key).
  2. In `clearAuthState`, remove the localStorage entry via `safeRemoveStorage` and expire the cookie: `document.cookie = 'admin_selected_branch=; path=/; max-age=0; SameSite=Lax'`, guarded by `typeof document !== 'undefined'` (the file already guards browser APIs for SSR).
  3. Verify every forced-logout path (401, refresh failure, inactivity) routes through `clearAuthState` — grep confirms `clearAuthState` is the single chokepoint; if any path calls `queryClient.clear()` directly, align it.
  4. Keep `queryClient?.clear()` at `AdminShellHeader.tsx:137` (that is a deliberate full reset on sign-out, distinct from the branch-switch case in AD-U07-B10).

#### Part B (backend) — `SUSPENDED` library is vetoed before billing-recovery routing

- **Anchors:** `admin-jwt-auth.guard.ts:158-160`
  ```ts
  const libs = await this.dataSource.query(
    "SELECT id FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL AND status <> 'SUSPENDED' LIMIT 1",
    [libraryIdRaw]);
  ```
  plus the design intent in `core-feature-entitlement.guard.ts:66` (`if (isBillingRecoveryModuleId(entry.moduleId)) return true;`) and `core-feature-entitlement-resolver.ts:179-192` (billing-recovery modules stay `VISIBLE` / `BILLING_RECOVERY_ONLY` when suspended).
- **Root cause:** the JWT guard applies a blanket `status <> 'SUSPENDED'` veto before any route-level metadata is consulted, so even the 5 whitelisted billing-recovery modules (`admin:settings-profile`, `admin:settings-support`, `admin:settings-security`, `manager:settings-help-support`, `manager:settings-security` — `core-feature-entitlement.catalog.ts:112-156`) return 403. A suspended tenant therefore cannot reach the screens it needs to pay and reactivate — the recovery path is broken.
- **Fix steps (recommended option b — minimal blast radius, fail-closed default preserved):**
  1. Inject `Reflector` into `AdminCoreJwtAuthGuard` (it currently does not resolve route metadata).
  2. When the library lookup returns 0 rows, resolve the required module id from metadata: `reflector.getAllAndOverride<string>(REQUIRE_FEATURE_METADATA_KEY, [handler, class])` (same resolution as `core-feature-entitlement.guard.ts:38-42`).
  3. If a module id is present and `isBillingRecoveryModuleId(moduleId)` → **skip the SUSPENDED veto**; otherwise keep throwing **403**.
  4. Preserve fail-closed behaviour for routes with **no** `@RequireFeature` metadata: they keep the veto. This is exactly why option (b) is preferred over simply deleting the clause, which would expose every unguarded controller to a suspended tenant.
  5. Ensure `tenantContext` is still hydrated before the veto branch, so the downstream `CoreFeatureEntitlementGuard` has `request.tenantContext.libraryId` (`core-feature-entitlement.guard.ts:68-76`) and produces the canonical `FEATURE.MODULE.LOCKED` / `SUBSCRIPTION_SUSPENDED` payload for non-billing routes.
  6. Keep the error code stable for clients: the guarding layer that fires should return 403 with a distinguishable `errorCode` (align the JWT-guard veto with `FEATURE.MODULE.LOCKED` + `details.reason: SUBSCRIPTION_SUSPENDED` where possible so the FE can render one reactivation flow).
  7. Note: `AD-U01-B02`'s exit gate wording ("`403`/`402`") is satisfied by 403 here — no 402 payment-required contract exists in the codebase; do not invent one in Phase 0.

- **Tests to add:**
  - FE: `clearAuthState('admin')` removes `admin_selected_branch` from localStorage and expires the cookie; a subsequent mount resolves to `'all'`.
  - BE: `SUSPENDED` library + `GET /api/v1/admin/settings/profile` (billing recovery) → **200**; + `GET /api/v1/admin/dashboard/overview` → **403** `SUBSCRIPTION_SUSPENDED`; + a route with **no** `@RequireFeature` → **403** from the JWT guard.
  - BE: `EXPIRED` subscription behaves identically.
  - BE: `x-library-id` mismatch still 403 `AUTH.TENANT_CONTEXT.MISMATCH` (must not be weakened by the new branch).

---

## Cross-cutting constraints the implementer must not violate

1. **Forward-only migrations only.** Never edit `1796600000040`, `1796500000023`, `1796474027892`, or any other applied migration. All new DDL lives in new files with timestamps `> 1796600000107`.
2. **`user_login_attempts` is append-only** (`TRG_user_login_attempts_append_only`, DDL line 21). Only `ALTER TABLE ... ADD COLUMN` / index creation is permitted; never backfill or rewrite rows.
3. **`public.user_sessions` has no `library_id` column** — tenant scoping must go through `role_user_assignments`. Adding that column is a Phase 1+ follow-up.
4. **`admin_security_policies` `ON CONFLICT (library_id)` vs the partial unique index (`42P10`)** is `AD-U05-B02` — **Phase 1**. Do not fix it here even though Phase 0 reads the same table.
5. **`DELETE`-method idempotency gaps** (`AD-U05-B05`, `AD-U08-B07`, `AD-U10-B02`, `AD-U14-B07`, `AD-U28-B06`, `AD-U15-B02`, `AD-U17-B06`, `AD-U13-B18`, `AD-U34-B04`) are all **Phase 1**. Phase 0 only adds a payload-redaction hook to the existing interceptor.
6. **Role/permission naming** is matched case-sensitively against `roles.name`; do not introduce a lowercase/UPPER variant.
7. **Rule 75 file ceilings** apply to any file touched; the two new interceptor helper files are new and small, and the provider diff must stay within the existing file rather than ballooning it past the ceiling — if it would, split the invalidation helper into its own module (already specified).
8. **No feature eviction**: enforcement must degrade to the current defaults (5 attempts, env TTL, allow-all IP) whenever no policy row exists, so a fresh tenant behaves exactly as before.

---

## Phase 0 Exit / Done Gate (verbatim from the roadmap)

> Cross-tenant reset/bind returns `403`/`404`; `idempotency_keys` stores redacted payload only; login/refresh enforces `admin_security_policies`; `SUSPENDED` tenant gets `403`/`402` on live data endpoints while billing-recovery routes stay reachable; sign-out wipes `admin_selected_branch`; `tsc` + focused unit tests pass.

### Traceability matrix — which bug satisfies which gate clause

| Gate clause | Verified by | Bug IDs |
|---|---|---|
| Cross-tenant reset/bind returns `403`/`404` | reset 404 on unverified target; create rejects caller `masterUserId`; lock 403/404 | `AD-U28-B01`, `AD-U28-B02`, `AD-U05-B03` |
| `idempotency_keys` stores redacted payload only | redaction helper + decorator + scrub migration | `AD-U28-B05` |
| login/refresh enforces `admin_security_policies` | policy reader wired into login, refresh, session guard | `AD-U05-B01` |
| `SUSPENDED` tenant gets `403`/`402` on live data endpoints while billing-recovery routes stay reachable | dashboard overview 403; profile/support/security 200 | `AD-U01-B02`, `AD-U07-B12` |
| sign-out wipes `admin_selected_branch` | `clearAuthState` removes storage + cookie | `AD-U07-B12` |
| `tsc` + focused unit tests pass | per sub-batch gate + `frontend` host-stub compile | all |
| (supporting) failed-login visibility for unknown emails | LEFT JOIN + new columns + IP capture | `AD-U05-B04` |
| (supporting) branch switch no longer nukes the whole cache; docs stop claiming a header override | provider + Swagger fixes | `AD-U07-B10`, `AD-U07-B11` |
| (supporting) no predictable `Mgr@…2026` credential | server-side generation + client generators deleted | `AD-U28-B03` |

---

## Per-sub-batch gate commands

Run from the repo root after each sub-batch (adapt to the project's existing scripts):

1. `cd backend && npx tsc --noEmit -p tsconfig.json`
2. `cd backend && node --test <the focused spec files added/edited in that sub-batch>`
3. `cd frontend && npx tsc --noEmit` (mandatory in 0A and 0C because of the context-interface fan-out)
4. `cd frontend && npx vitest run <focused specs>`
5. Migration check (0A/0B): run the master migration CLI against the **disposable** local PostgreSQL, confirm `--list` count increased by the exact number of new migrations and that a fresh DB migrates clean from zero.

---

## Explicitly out of scope for Phase 0

`AD-U05-B02` (42P10 upsert), `AD-U05-B05` (DELETE idempotency), `AD-U07-B01`–`B09`, `AD-U07-B13`, `AD-U07-B14`, `AD-U07-B04` (FE entitlement fail-open), `AD-U04-B01`, `AD-U04-B08` (branch CRUD wiring — only the provider capability is exported here), `AD-U28-B04`, `AD-U28-B06`, `AD-U28-B07`, and every other ID in Phases 1–9. Touching any of these in a Phase 0 PR would break the roadmap's phase isolation and its verification gate.
