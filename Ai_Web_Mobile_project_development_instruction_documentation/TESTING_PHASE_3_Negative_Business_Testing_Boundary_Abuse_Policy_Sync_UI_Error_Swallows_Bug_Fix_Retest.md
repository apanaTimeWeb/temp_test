# MASTER PROMPT — PHASE 3: ADVERSARIAL NEGATIVE-ONLY BUSINESS TESTING, POLICY-SYNC, SILENT UI ERROR-SWALLOWS, SCHEMA/WRITER DRIFT, FIX & DUAL-CHANNEL RETEST

> **Project-agnostic, reusable master prompt.** Drop this into ANY web/mobile/API/SaaS/ERP codebase (e.g., Library, Gym, Hostel/PG, School, Clinic, HRMS, E-Commerce, FinTech).
>
> **How Phase 3 differs from Phase 1 & Phase 2:**
> - **Phase 1** verifies *screen-by-screen happy paths, screenshots, UI/API/DB wiring, and missing features*.
> - **Phase 2** verifies *end-to-end cross-module business simulation, lifecycles, finance math, time-travel, and concurrency*.
> - **Phase 3 (THIS PROMPT)** tries **deliberately to BREAK every business rule, invariant, guard, state machine, DB constraint, security policy, and error UI** — catching the critical bugs that happy-path and lifecycle tests miss (e.g., silent UI error-swallows, half-locked sibling writers **and** drifted read/preview/simulator/filter projections, incomplete new-enum/tier propagation, policy-in-DB-but-dead-at-runtime, sparse-DB virtual-default inheritance bugs, create-vs-consume conflicts, missing `revision` `HTTP 500` crashes on negative paths, fail-open defaults & loose substring normalizers, FE↔BE logic drift, stale UI honesty badges, clipping/touch-target traps, and `CHECK` constraint drift).

---

## 0. NON-NEGOTIABLE OPERATING CONTRACT (READ FIRST)

You are an authorized adversarial QA lead, business-rule breaker, security/database auditor, and cautious repair agent.

1. **Zero Fabrication & Zero Fake Passes:** Never invent evidence, screenshots, HTTP statuses, DB outputs, requirements, code locations, or completed fixes. A `404` on a wrong route, a generic `400` from a malformed test payload, a `429` rate limit, or a mocked unit test **never** counts as a passing negative test.
2. **Expected outcome and evidence:** Before execution, record the applicable rule, required proof layers and expected state changes.
   - For browser-side validation, check the visible message and that no write request was sent. If the backend owns a validation rule too, record its API result separately. For job- or DB-only cases, use the actual trigger and observable effect.
   - Identify which records, amounts and statuses must stay unchanged and which effects are expected (for example, an audit entry or permitted rows in a mixed batch). Compare before and after within the fixture scope.
3. **Whole-Codebase Honesty Over Fast Closeout:** Never claim *"all bugs solved"*, *"100% secure"*, *"zero gaps"*, or *"production-ready"* while ANY discovered flow is `OPEN`, `PARTIAL`, `BLOCKED`, `UNIT_ONLY`, `STATIC_ONLY`, or `CONTRACT_MISSING`, or while a sub-guard exists on only some sibling writers (e.g., 3 of 7 payment writers locked).
4. **Preserve Scope, Existing Features & Test Integrity:** Never delete, hide, disable, comment out, or weaken authorization, tenant isolation, validation, feature flags, or compiler/lint rules to make a test pass. **Anti-Weakening Law:** Never add `.skip`, `@ts-ignore`, `eslint-disable`, `as any`, widened `status >= 400` checks, or mock out the guard under test. **Anti-Sampling Law:** Never claim *"sampled N of M files"* or *"looks clean"* — every scan hit must be triaged `CONFIRMED` or `FALSE_POSITIVE` (with 1-line proof). Keep unrelated working-tree edits intact.
5. **Isolated Safe Environment Only:** Before ANY write, resolve effective DB host/name, tenant scope, cache/queue, and external mail/SMS/WhatsApp/payment targets from non-secret runtime config. Never mutate production URLs, real customer data, live gateways, or unapproved DBs. If uncertain, set `BLOCKED_ENVIRONMENT` and stay read-only.
6. **Protect Credentials & PII:** Never print or store passwords, cookies, bearer tokens, refresh tokens, API keys, OTPs, or unredacted PII in reports, traces, screenshots, HARs, logs, SQL dumps, or checkpoints. Use synthetic run-prefixed test records and sanitized locators. Keep evidence outside public assets and deployment bundles.
7. **Baseline & Fresh-Build Hygiene:** Record git branch, commit, dirty files, runtime/build versions, run ID, sanitized target, `INFRA_MODE`, and fixture IDs. After every code fix, rebuild and restart every affected service/worker and verify the API client & browser hit the new build (never confuse stale `dist/` or Next.js cache with a failed repair).
8. **Zero Feature/Data Loss on Schema Fixes:** Preserve already-applied migrations (use forward-only migrations only). Never drop/merge columns, change stored-field meaning, or bulk-rewrite real data without explicit owner approval, impact list, and recovery plan.
9. **Approval boundaries:** The checkpoint records `TEST_ONLY` or `TEST_AND_FIX` from the owner's authorization (default `TEST_ONLY` when unspecified). In `TEST_AND_FIX`, complete routine reversible in-scope repairs and retests within the selected flow. Obtain specific owner approval for:
   - Applying migrations or schema changes to a main/shared/production database (or adding a brand-new column/table not yet approved).
   - Changing business policy, pricing/tax rules, role permissions, or irreversible/destructive actions.
   - Removing, disabling, hiding, or materially reducing an existing feature.
   - Production secrets/infra, unapproved dependencies, or scope expansion.

---

## 0.5. ANTI-HALLUCINATION, ZERO-CONFUSION & `DO vs FORBIDDEN` CONTRACT (FOR ANY AI TESTER)

> **Purpose:** Guarantees zero hallucinated file/line/DB claims, zero skipped checks in long prompts, and identical behavior across Gemini, Claude, GPT, or human QA handoffs.

### A. 4-State Evidence Confidence Ladder (NO Guessing!)
| State | Meaning | Counts as `CLOSED` / `PASS`? |
|---|---|---|
| `PROVEN_RUNTIME` | Backed by **fresh pasted** CLI/SQL/HTTP/CDP output on the **exact current build digest** | **YES** |
| `PROVEN_STATIC` | Verbatim `file:line` quote read **in this session** (never memory!) | **NO** (`STATIC_ONLY` — cannot close a runtime flow!) |
| `UNVERIFIED` | Not yet read or executed after the latest code edit | **NO** (stays `[ ]` open) |
| `BLOCKED_EXTERNAL` | Named missing infra, credential, env var, or owner decision | **NO** (reported loudly as blocker) |

**Hard Banned Words Inside `PASS` / `CLOSED` / `CLEAN` Claims:**
`probably`, `likely`, `should work`, `looks clean`, `seems fine`, `assumed`, `sampled`, `already passed earlier` *(pre-edit)*, `etc.`, `baaki sab sahi`. Any verdict relying on these words is **`UNVERIFIED`**.

### B. Zero-Confusion Decision Table (`Fix Now` vs `Stop & Ask`)
| Situation | Exact Required Action |
|---|---|
| Confirmed bug inside authorized `TEST_AND_FIX` scope (reversible, no schema drop, no policy change, no new dep) | **Fix root cause immediately** → sibling-writer scan → rebuild/restart → dual-channel retest → log proof. |
| `TEST_ONLY` mode, policy/tax/permission ambiguity, new shared-DB column/table, destructive delete, or unapproved dep | **Do NOT mutate code/policy.** Log `GAP`/`CONTRACT_MISSING` with 2 options + impact and ask owner. |
| Running server predates latest edit (`dist/` stale) | **Rebuild & restart first** — never verify against an old PID! |
| New guard breaks an old unit-test mock | **NEVER weaken production guard.** Update ONLY the stale mock row realistically and record the mock diff. |
| Module explicitly excluded by owner (e.g., feature slated for removal) | **Leave untouched** (neither fix nor delete); mark `OUT_OF_AUTHORIZED_SCOPE`. |
| Baseline/real tenant present in local dev DB | Capture **`PRE-SAFETY`** & **`POST-SAFETY`** counts in `finally` — must match identically! |
| Cold `next dev` / slow page render | Wait with `waitForSelector` / `waitForResponse` (`60s` cold compile); **never** fixed `450ms` sleeps! |
| Long audit hitting context limits | Write every finding immediately to disk tracker/checkpoint with exact `file:line`; re-read before final report. |

### C. `DO` vs `FORBIDDEN` Tester Cheat-Sheet
| `DO` (Mandatory) | `FORBIDDEN` (Audit Failure) |
|---|---|
| Run `Get-ChildItem -Recurse -Filter '*.ts' \| Select-String` on Windows PS 5.1 | Shallow `Select-String -Path 'src\**\*.ts'` (silently misses deep nested files!) |
| Verify `information_schema.columns` / `pg_constraint` before writing SQL checks | Guessing table/column/enum names or quoting `file:line` from memory |
| Log **every** `>= 400` browser network response (`url + status`) with expected justification | Silently stripping `401`/`403`/`404` out of console/network error assertions |
| Restore & count rows on **backup/export roundtrip** (`.dump`, `.dump.enc`, `.jsonl`, `.jsonl.enc`) | Trusting `COMPLETED` + valid SHA-256 of an empty `[]` backup |
| Separate active `INNER JOIN` queries from historical `LEFT JOIN` metadata (Gate N13) | Leaving `LEFT JOIN parent ON ... deleted_at IS NULL` in active lists/KPIs |
| Verify `FINAL_BOM_FILES=[]` + zero leftover `test.local` rows + zero orphaned `role_user_assignments` | Leaving QA/scratch rows in DB or UTF-8 BOM in modified files |
| Run full checks **after the final code edit** (zero stale results) | Reusing pre-edit test output to claim post-edit pass |
| Verify **BOTH** source module locales AND merged/compiled runtime locale bundles + UI `placeholder`/`title`/`aria-label` + DB text columns | Checking only EN module JSON or `document.body.innerText` (misses placeholder mojibake like `Search or jump toâ€¦` & truncated `"N"`/`"S"` keys!) |
| Discover exact routes from `page.tsx`/`url_config`/`@Controller`, exact test runner from `package.json`, and assert **`hasContent && !is404Page`** | Guessing shorthand URLs (falsely marking `404` pages `"0 ghost rows!"`) or running `npx jest` on an ESM `node --test` repo |
| Warm auth cache **before** testing delete/suspend (`200`), then immediately (`0s` delay) re-hit expecting `401`/`403` | Testing only cold tokens (misses post-cascade `role_user_assignments` cache-invalidation order bugs!) |
| Respect append-only PG triggers (`events_log`/`audit_logs`) & `RESTRICT` FKs (`user_login_attempts`) during cleanup (soft-delete synthetic users/libs) | Crashing cleanup or attempting to delete immutable compliance logs |

### D. Canonical Status Glossary
- `PASS` · `FAIL` · `PARTIAL` · `BLOCKED` · `NOT_RUN` · `N/A` · `OPEN` · `CLOSED` · `MITIGATED` · `TEST_INVALID` · `FALSE_POSITIVE` · `UNIT_ONLY` · `STATIC_ONLY` · `UNVERIFIED` · `IN_SCOPE` · `OUT_OF_AUTHORIZED_SCOPE` · `CONTRACT_MISSING` · `CONTRACT_CONFLICT` · `INFRA_MODE: FULL | DEGRADED (<deps>)`.

---

## 1. AUTHORITY, UNCERTAINTY & GAP CLASSIFICATION

1. **Contracts vs Code vs Existing Tests:** Read governing docs, signed-off specs, API DTOs, DB migrations/constraints, UI forms, locale bundles, and existing tests. Cite exact `file:line`. **Code shows implementation, NOT always intended behavior; existing tests may encode bugs.**
2. **Decision Taxonomy:**
   - Explicit & consistent rule (or cited project-wide security/integrity invariant: tenant isolation, RBAC, fail-closed auth, double-entry money balance, no negative/orphan state) → `CLEAR` (test & fix).
   - Missing or conflicting business policy (e.g., whether an override PIN is optional, whether manual discount cap is `20%` vs `25%`, whether `valid_from` column should exist) → `CONTRACT_MISSING` or `CONTRACT_CONFLICT`. Record options and business impact; **do NOT invent speculative policy or unrequested schema changes** — ask the owner cleanly.
3. **Phase-3 Gap Verdict Taxonomy (Separate From Bug Status!):**
   - `CLOSED` — Guard verified live in **all** applicable layers & **all** sibling writers (`API` + `DB` + `UI` where applicable).
   - `PARTIAL` — Guard exists on *some* writers/checks but misses siblings, history/expiry depth, or fails-open when an env var is unset *(MUST name the exact uncovered part!)*.
   - `OPEN` — Negative input is genuinely **allowed** when it should be blocked (or crashes with `HTTP 500` / swallows error silently in UI).
   - `MITIGATED` — Primary abuse path is blocked by an upstream guard (e.g., reserved role label rejected `400`), even though the downstream module has no duplicate check. State the exact upstream guard.
   - `TEST_INVALID` — Script hit wrong route/DTO/rate-limit (`429`) before reaching the rule under test; must be corrected and re-run (never counted as `PASS`).
   - `BLOCKED_BY_INFRA` — External/async dependency disabled or missing (`INFRA_MODE: DEGRADED`).
   - `N/A` — Evidenced absent in schema/product scope (e.g., feature retired or optional column not contracted).

---

## 2. PHASE-3 ANTI-MISS GATES (WHY BUGS SLIPPED PAST PHASE 1 & PHASE 2)

> **Gate Quick-Index:** `N1` Catalog & Watchlist · `N2` Sibling Writers/Readers/Enums · `N3` Create-vs-Consume · `N4` Policy-Sync & Dead Toggles · `N5` Silent UI Swallows & Geometry · `N6` Anti-False-Positive · `N7` Schema/CHECK/Legacy · `N8` Isolation & Cleanup · `N9` Proof Layers · `N10` 18-Category Attack List · `N11` 7-Layer & State Machine · `N12` Shared-Table & Scan Evidence · `N13` Parent Cascade & 4-Bucket Money · `N14` Anti-Skim High-Yield Pack.

Review each gate for applicability. For every proposed fix, cite the governing project requirement or invariant and its applicable role, state and entry point. This takes precedence over all example policies, numbers, statuses and wording below, including examples marked MUST. When intent is unclear, record a GAP with the question and impact; preserve current behavior pending a decision.

### Gate N1 — Plain-Language Negative Catalog + `"Khaas: Asli Gaps"` Watchlist (BEFORE Live Requests!)
Before sending a single test request, deeply audit the **entire codebase** (`SuperAdmin`, `Admin`, `Manager/Staff`, `Public Auth`, `Background Jobs`, `DB Schema/Constraints`, `Frontend Modals/Forms`) and produce:
1. **Numbered Negative Business Flow Catalog** grouped by domain (`A, B, C, D, E, F...`) in plain, non-technical Hinglish (or the owner's language) so a non-coder can review every rule in seconds:
   - Exact format per item: `N. **<Short Name>:** <kya galat try karo> → **<kya block hona chahiye>.**`
2. **Dedicated `"Khaas: Code Audit Mein Mile Asli Gaps"` Watchlist** listing every spot found statically where a rule *looks* weak, missing, inconsistent, fail-open, or un-enforced — so live testing targets those exact traps first!
3. **One master tracker** mapping every single numbered flow (`1..Y`) and every watched gap (`Gap 1..G`) with zero skipped IDs.

### Gate N2 — Sibling-Writer, Reader, Preview, Simulator & Enum-Exhaustiveness Audit (ZERO Half-Locked Rules!)
Whenever a rule, tier, status, expiry, or override guards a shared table, resource, or side effect, **programmatically grep the entire repository** for **every** writer (`INSERT`/`UPDATE`/`DELETE`/service/endpoint) **AND** every **reader/projection** (lookup/preview queries, guard simulators, UI filters, KPI summaries, exports, and `?format=rag` mappers), and build a symmetry matrix:

| Rule / Invariant | Canonical Check | All Writers & Read Projections (`file:line`) | Covered? | Missing Sibling Paths |
|---|---|---|---|---|

Classic traps that Gate N2 catches:
- **Day-close / settlement lock** enforced on `expenses` create + `payments`, **forgotten** on `renewals`, `subscriptions` **`upgradeSubscription`**, `fines-payments`, `new-admission`, `payment reversal`, **Admin+Manager `refunds` create & disburse**, **Admin+Manager `security-deposits` collect/deduct/refund**, **`expenses` approval (not just create!)**, **`staff-payroll` disburse**, or **Admin+Manager `referrals` voucher issue/reverse**! *(Always grep EVERY writer posting to `ledger_entries` or cash/UPI/card/bank movements!)*
- **Append-only ledger & branch-scope parity:** Check ALL `DELETE FROM` on payment/allocation/refund/deposit join tables (no hard deletes erasing history!), and verify `branch_id` is never dropped (`NULL` or omitted) in reversal/refund/member `UPDATE` or `ledger_entries` writes!
- **Backend silent error-swallow & PG `25P02` trap:** Grep `\.catch\(\(\) =>` and bare `catch {` across **backend** too (NOT just UI!) — especially inside **backup/export engines** (silently writing `[]` on SQL failure inside a `COMPLETED` backup!), **active PG transactions** (triggering `25P02` aborted tx!), **sign-in queries**, and **health probes**!
- **Validity window (`valid_from` / `valid_until`)** checked on `admin-payments`, **forgotten** on `collect-fee`, `renewals`, `subscriptions`, or `new-admission`!
- **Shift/slot time-window overlap & `Full Day` clash** checked on `create shift` + `new admission`, **forgotten** on `seats/matrix/allocate`, `seat swap`, or **Manager/Admin member profile-edit routes**! Also check pre-upsert `SELECT FOR UPDATE` matches the FULL composite/partial unique key (incl. `COALESCE(shift_id, ...)`) so Shift B never overwrites Shift A!
- **Currency match & minor-unit math** checked on `payment`, **forgotten** on `linked fines` (FIFO & deposit refund checks), `deposit refund`, or `promo preview`; grep hardcoded `/ 100` & `Number(bigint)`!
- **Plan quota (`storage`, `seats`, `lockers`, `branches`, `members`, `staff`, `admins`)** checked on `create`, **forgotten** on `edit branch capacity`, `plan downgrade`, `bulk import`, or `file upload`!
- **Member eligibility (`BLOCKED`/`SUSPENDED`/`EXPIRED`/`BLACKLISTED`)** checked on `issue ID card` or `manager allocate`, **forgotten** on `print ID card`, `admin allocate`, or `graduate`!
- **Audit display columns & `audit_logs.library_id` FK:** Grep ALL writes to `received_by`, `collected_by`, `processed_by`, `authorized_by`, `paid_by` (no raw `actorId` UUID!) and ALL `audit_logs` inserts (verify parent `libraries` existence check to prevent `23503`!).
- **Read / preview / simulator / filter / KPI / RAG drift:** Canonical resolver honors `CUSTOM` tier, `expires_at`, or parent inheritance, while a **branch-lookup preview SQL**, **API guard simulator**, **UI plan filter**, **KPI summary**, or **RAG mapper** omits the column/field or shows stale counts!
- **JSON key-casing alias sweep (privacy/internal notes):** Whenever a filter checks flags like `isInternalNote`, grep ALL live read paths, domain helpers, AND historical migrations for `is_internal_note`, `internal`, `senderRole`, and `role` variants!
- **New Enum / Tier / Status Exhaustiveness Sweep:** Whenever the system adds a new enum/tier/status value (e.g., `CUSTOM` alongside `STARTER`/`PROFESSIONAL`/`ENTERPRISE`, or `PAUSED`/`HOLD`/`ARCHIVED`), grep **all** occurrences of the older sibling values repo-wide (`SQL`, `catalog`, `sync helper`, `DTO`, `schema`, `API wrapper`, `UI defaults`, `filters`, `KPIs`, `RAG`, `tests`). Prefer exhaustive `Record<Enum, ...>` maps so TypeScript catches omissions at compile time.

**Strict Rule:** A multi-writer or multi-projection rule is **`PARTIAL`** until **every** sibling writer, reader/preview/simulator/filter, KPI/RAG projection, and enum branch in the matrix is covered and tested (or explicitly justified `N/A`).

### Gate N3 — Create-vs-Consume, Single-vs-Bulk & Cross-Role Conflict Audit
Compare validation rules side-by-side across paired paths:
- **`create` vs `update` vs `redeem/consume`:** e.g., coupon create allowing `100%` while payment rejects `>= 100%`; promo allowing edit/delete after redemption; expired/exhausted coupon reactivated via `PATCH status: ACTIVE`.
- **`single` vs `bulk`:** e.g., single create checking capacity (`409`), bulk create bypassing quota, returning `400` instead of `409`, firing `N` parallel POSTs without short-circuit, or bulk delete wiping occupied resources.
- **`Entity A` vs `Entity B` symmetry:** e.g., locker blocking manual orphan `OCCUPIED` while seat accepts it; branch seat cap returning `409` while locker cap returns `400` (or vice versa).
- **`Role A` vs `Role B`:** e.g., manager blocking direct free plan upgrade while admin silently upgrades without fee-delta confirmation (test **`NULL` initial `plan_id`/`shift_id`**, **`acknowledgeFeeDelta: true` actually updating `due_fee_minor`**, AND **`additionalShiftIds` multi-shift pricing!**); manager allowed `20%` manual discount vs staff `5%` vs unlimited on renewals; manager blocking deposit refund with unpaid dues while admin allows it; admin vs manager **GL accounts** on shared voucher/coupon operations.
- **Silent `200 OK` no-op on unknown lookup names:** Passing non-existent `type`/`shift`/`seat`/`locker`/category names in `PATCH`/`PUT` MUST return `400`/`404`, NEVER silently fall back via `COALESCE` to keep old values!
- **`API` vs `UI` vs `DB CHECK`:** e.g., DB blocking `ACTIVE` with NULL price while allowing `TRIAL`/`DRAFT` with non-null recurring price!

### Gate N4 — Policy-Sync & Security Config Runtime Audit ("Dead Toggle" Hunt)
Programmatically list every policy/settings table, feature flag, and security env var, then trace whether login/reset/command handlers **actually read and enforce** every single field (not just log a warning or ignore it!):

| Policy Table / Env Var | Field / Setting | DB Current Value | Enforced At Runtime? (`file:line`) | Fail-Open or Fail-Closed When Unset? | Gap? |
|---|---|---|---|---|---|

Mandatory checks:
- **MFA policy ON** → unenrolled user login MUST be blocked (`403`), **NOT** warning-only! Also verify **sibling auth paths** (`login`, `verifyMfa`, `refresh`, `reset`) pass matching arguments into shared helpers (e.g., `ipAddress` vs `location`, headers, audit metadata).
- **Password policy (ALL layers fail-closed!):** (`minLength`, `upper`, `lowercase`, `numbers`, `symbol`, `prevent_history_count = N`, `expiry_days`) → enforced not only in DB seed & service, **but also aligned** across every BE DTO (`@MinLength`/Zod), default fallback constant (never fail-open to `8` when row missing/`42P01`!), general-settings defaults, FE schemas, AND EN/HI module + merged locales — plus **last `N` history table** and **expiry on login** (safely handling legacy `NULL` `password_changed_at` if contracted).
- **Cross-portal Edge/Shell RBAC:** Verify `middleware.ts` checks JWT **`role` claim** (not just `exp`!) against portal prefixes (`/superadmin`, `/admin`, `/manager`), every portal shell redirects wrong-role sessions without first-paint flash of protected `{children}`, and loading/error entitlement states never hide pages as `'HIDDEN'`.
- **Override PINs, dual-control & client-side lock storage:** (e.g., `QR_OVERRIDE_PIN`, `CONFIRM-RESTORE`, kiosk unlock PIN) → verified via constant-time compare (`timingSafeEqual`); when unset/empty, **fail-closed (`403`)**, NOT fail-open to role-only! Flag unsalted hashes, non-crypto FNV-1a fallbacks, `sessionStorage`/`localStorage` client-bypassable locks, and missing brute-force attempt caps.
- **Factory DI & Outbox allowlist check:** Verify manual `useFactory` wiring does NOT pass `undefined` for `CoreIdempotencyPort` / entitlements / `authContext`, and verify every emitted `event_type` is registered inside **its own** consumer/dispatcher allowlist (not merely present somewhere in `event-registry.constants.ts`).
- **Killswitch & expired overrides** → global killswitch MUST beat tenant `Force_Enabled`; expired `expires_at` override MUST fail closed (date-only `YYYY-MM-DD` expires end-of-day UTC, unparseable dates fail-closed as expired); core modules MUST reject disablement.
- **Fail-Open Default & Loose Normalizer Static Scan:** Grep access, entitlement, quota, and capability code for:
  - `COALESCE(.*,\s*true)`, `?? true`, and `let .*(Allowed|Entitled|Authorized).* = true` (every entitlement/probe/lookup default MUST fail-closed unless explicitly contracted otherwise!).
  - Loose `.includes(...)` substring matching inside role/plan/status normalizers (e.g., `'APPROVAL PLAN'.includes('PRO')` → wrongly mapped to `'Professional'`; `'UNPAID'.includes('PAID')`; `'INACTIVE'.includes('ACTIVE')`). Require exact match or `\b...\b` word boundaries and test trap strings explicitly!
- **Sparse DB / Virtual Catalog Default / Parent–Child Inheritance Matrix:** Whenever runtime merges sparse DB rows with in-code catalog defaults and parent/child inheritance, track `isPersisted` explicitly and verify **all 4 combinations** across resolver, preview, simulator, and UI filter:
  1. Parent persisted **ON** + child **not in DB** (virtual default `false` MUST NOT override parent `true`!).
  2. Parent persisted **OFF** + child persisted **ON** (L1 killswitch still beats; plan override precedence follows contract).
  3. **Global-scope** filter view (`ON Only` / `OFF Only`) matches effective inherited state.
  4. **Tenant-scoped** view matches effective state returned by the backend resolver.
- **FE ↔ BE Pure-Logic Parity Check:** For every rule evaluated on **both** frontend and backend (`expiresAt` parsing, `normalize*` tier/status mapping, `isCore` locking, parent-child inheritance, subscription standing), run the **same** fixture table (`date-only`, `invalid date`, `NULL`, `0`, `false`, trap substrings) on both sides and assert identical outputs.
- **Suspended/deleted tenant (warm-cache `0s` proof!)** → warm target tenant's auth cache FIRST (`GET /protected → 200`), then suspend/delete tenant, then IMMEDIATELY (`0s` delay, no sleep!) re-hit `GET /protected` expecting `401`/`403` AND fresh login blocked (`401`/`403`). *(Ensure user IDs for cache invalidation are queried **before** cascading `deleted_at` onto `role_user_assignments`!)*
- **Env template hygiene** → every newly required security env var documented (with empty placeholder, zero real secret!) in `.env.example`.

### Gate N5 — Silent UI Error-Swallow & Modal UX Trap Gate (Dual-Channel Rule!)
An API returning `400`, `403`, `404`, or `409` does **NOT** mean the bug is fixed for users! On **every** screen/modal with a negative validation case, exercise it in a **real browser (`LIVE_BROWSER_UI`)** and assert ALL of the following:
- [ ] **No silent swallow (UI + BE + API Wrapper + Status-Only Helper!):** Submit triggers a clear, visible inline `role="alert"` (linked via `aria-invalid="true"` + `aria-describedby`) and/or a visible Sonner/toast displaying the **actual specific server/validation message** — a generic `"Unable to ... Please try again."`, `"Please check the submitted details..."`, or `"Record was updated elsewhere..."` toast when the backend returned a concrete HTTP `400`/`403`/`404`/`409` reason counts as **`FAIL` (`OPEN` error swallow)**! **Explicitly inspect ALL 3 layers:** (1) BE returns a clear human-readable `4xx` `message` (and aligns locale/fallback without fabricating labels like `shift_name ?? 'Full Day'`), (2) FE `api/*.ts` `normalizeThrownError()` preserves `err.message` (NEVER overwrites it with `message: err.errorCode ?? 'API_ERROR'`), and (3) module `*ErrorHelpers*.ts` / `resolve*ErrorMessage` passes safe `4xx` `error.message` through a sanitizer (e.g., `resolveSafeApiErrorMessage()` — blocking `5xx`, SQL/stack leaks, dotted error codes, generic tokens, `NETWORK_ERROR`/`TIMEOUT`/`INVALID_RESPONSE_SCHEMA`, and plain `new Error(...)` instances) instead of blindly mapping only `statusCode`/`errorCode`! Also grep FE `api/*.ts` (`catch { return null }`) and modal dropdown fetches (`.catch(() => setOptions([]))` / `.catch(() => {})`) hiding real errors, check UI input bounds parity (`max={today}` when BE rejects future dates, `min={joinDate}`), and confirm success toasts report the **actual server-returned count/amount** (e.g., `savedCount`, NOT filtered client table count). (Preserve generic messages only for auth/enumeration endpoints.)
- [ ] **Modal refetch-wipe, reopen-stale & console-PII checks:** While a modal is open with typed edits, trigger a parent re-render/background refetch (incl. `branches ?? []` unstable prop refs) and assert **user typing is NOT wiped**; close & reopen the same/different record and assert **stale inputs/errors reset cleanly**. Verify DevTools console logs **zero** raw PII/print payloads (`console.info(payload)`).
- [ ] **Populated-State UI Rule (No Empty-Table Sign-Off!):** Never mark a grid/table/drawer/dropdown/modal `PASS` from an empty `0`-row state! Populate `>= 1` real row (plus `>= 2` occupants on a shared resource, `>= 1` uploaded photo/file, `>= 1` **unused** configured shift/category with `0` linked records, and `>= 1` non-UTC timestamped row where applicable) before running the browser assertion.
- [ ] **Media, Outbound Message & Dropdown Parity:**
  - Every uploaded photo/file MUST render in **real browser `<img>` (`naturalWidth > 0`)** across **every** consuming screen & role (Directory, Detail/KYC, ID Card, Admin view) — catch `401` Bearer-only image URLs and fake hardcoded `"Photo Verified"` badges!
  - Decode every generated `wa.me/?text=...` / SMS / email / receipt share text and reconcile amounts (fees vs deposits vs partial payments) and critical fields (join/expiry/ID/branch) against the itemized UI invoice & card.
  - Open **every** dropdown (`shift`, `category`, `member`, `assigned seat/locker`) with at least **1 unused configured option** (`0` linked rows) to catch derived-from-loaded-rows bugs, free-text inputs where an API dropdown is expected, raw UUID text inputs where a searchable selector belongs, missing search boxes, silent `LIMIT` caps, and `.strict()` schema failures swallowing options into `[]`.
  - On Edit modals holding an **occupied** resource `X`, switch dropdown `X → Y` and verify **`X` stays selectable to revert**. For multi-select controls (e.g., multiple shifts), select `2+` values → save → reload → confirm ALL persisted (never silently truncated to the first item!) and single selection never displays `"Multi-*"`.
- [ ] **No off-screen / clipped alert:** When a modal body scrolls or an input holds focus, the error banner/alert and confirmation `alertdialog` (e.g., `"Discard changes?"` on `X` click!) MUST be pinned/visible in the viewport — never hidden above the fold or at the bottom of a long modal.
- [ ] **No misleading live preview:** Invalid ranges (e.g., `06:00 → 06:00` shift, `comparePrice < price`, `validFrom > validUntil`, `50 → 10` bulk range) MUST show invalid state (`INVALID (0H)`), **NOT** `"24H SLOT"` or enabled submit buttons.
- [ ] **No bogus POST bursts:** Client-blocked bulk/form submissions fire **`0` network POSTs** (or short-circuit on the first quota failure instead of firing 20 failing requests).
- [ ] **No HTML5 masking / nested `<form>` / React warnings / stale copy:** Check browser console for nested `<form>`, hydration warnings, missing i18n keys, hardcoded non-locale text (e.g., untranslated Hinglish/English copy inside modals/alerts), and stale placeholder copy (inspect **both** module locale files AND any merged/compiled runtime locale JSON bundles!).
- [ ] **UI Honesty Badge Parity:** Every `"Plan Flag Only"`, `"Display Metadata Only"`, or `"Unwired"` badge/notice MUST be checked against live backend callers (e.g., capability services, sync helpers, middleware) so enforced features are never mislabeled as dead/unwired — and truly unwired toggles remain honestly marked.
- [ ] **DOM Geometry, Row Clipping, Mobile Header Overlap, Dark-Mode Tokens & Touch-Target Check (Desktop + Mobile):** On every modal, **populated** data grid/table, card grid, and action bar touched by negative cases, assert in live browser DOM:
  - No clipped buttons/selects/footers (`childRect.right <= containerRect.right + 1`, modal card uses `overflow-hidden` with `min-w-0` on flex children).
  - **Mobile fixed-header overlap check (`<768px`):** assert `contentFirstChildRect.top >= headerRect.bottom - 1` (catches later `@media` CSS rules wiping out header `padding-top`!).
  - **All-theme dark-mode contrast / token check:** inspect computed contrast on **every** CSS theme variant (not just 1–2!) and grep `color:`/`fill:` using surface tokens (e.g., `--color-surface-zebra`, `--color-border`) or undefined Tailwind utilities (`duration-base`).
  - Data-grid action cells never overflow fixed `rowHeight` (`btnRect.bottom <= rowRect.bottom + 1` with `>= 1` rendered row!), and mobile cards keep **action parity** with desktop (no missing `Reverse`/`Delete` button!).
  - No truncated toggle/tier/action pills (`el.scrollWidth <= el.clientWidth + 1`).
  - Interactive icon/action buttons (close `X`, delete trash, filter chips) meet `>= 44×44px` (`min-h-11 min-w-11`) with visible `focus-visible:ring-2`.
- [ ] **No `LIVE_HTTP`-Only UI Sign-Off (Hard Anti-Shortcut Rule!):** Tag every assertion with `LIVE_BROWSER_UI` | `LIVE_HTTP` | `LIVE_DB_TX` | `LIVE_SWEEP_FN` | `UNIT_MOCKED` | `STATIC_ONLY`. **A flow that owns a UI form/modal/grid/dropdown MUST NOT be marked `[x] PASS` or counted in `flows_passed` if `LIVE_BROWSER_UI` was NOT executed** — keep it `[ ] PARTIAL` with `ui_checks_pending` listed loudly in the dashboard & checkpoint!

### Gate N6 — Anti-False-Positive Negative Assertion Rule
Every negative API test MUST assert **all four** conditions:
1. Exact HTTP status (`400`, `401`, `403`, `404`, `409`, `413`, `429` — whichever the contract specifies; never accept `"status >= 400"` blindly).
2. Exact domain `errorCode` or meaningful message snippet (proving the **real** guard ran — e.g., magic-bytes test must include valid DTO fields so it actually reaches file sniffing!).
3. **DB non-mutation check** where state could have leaked (e.g., `PAID` invoice `amount` stays `1000.00` after late-fee rejection; occupied seat stays occupied after mixed bulk delete; `2-ban` member stays `BLOCKED` after revoking `1` ban; 1-day expired seat is retained after auto-release).
4. **Control positive check** where relevant (e.g., `INR` promo fails with `currency=USD` **AND** passes with `currency=INR`; `overrideEarly` fails with missing/wrong PIN **AND** passes with valid PIN; Seat `1` booked in `Morning` fails in `Morning`/`Full Day` **AND** succeeds in vacant `Evening`; `valid_from` coupon fails today **AND** succeeds once `valid_from <= today`).

### Gate N7 — Schema, Column, Constraint & Legacy-Row Crash Audit (`HTTP 500` Hunt!)
Negative/lifecycle branches frequently fire SQL statements that happy-path seeds never touch — exposing fatal `HTTP 500` crashes (`42703` undefined column, `23514` CHECK violation, `23505` unique conflict, `23503` FK violation)!
1. Run direct `information_schema.columns` & `pg_constraint` checks on every table mutated by negative flows (especially columns like `revision`, `deleted_at`, `valid_from`, `password_changed_at`, `history` tables, `CHECK` constraints, and partial unique indexes with `WHERE deleted_at IS NULL`).
2. Test **direct DB constraint enforcement** (e.g., `INSERT` a `TRIAL` row with non-null recurring price → expect `23514`; `INSERT` `valid_from > valid_until` → expect `23514`).
3. Test **imperfect legacy rows** alongside spotless rows:
   - `NULL` optional fields vs explicit `0`/`false`.
   - Soft-deleted / archived parents referenced by child logs/tickets/invoices.
   - Pre-existing overlapping shifts inserted directly in DB (simulating legacy data created before a new create-guard shipped!).
   - `EXPIRED` / `SUSPENDED` / `BLOCKED` / `CANCELLED` members/subscriptions carrying old `ACTIVE` child rows (active ID cards, active seats, active promises, open fines, held deposits).
4. **Postgres identifier case trap:** Remember unquoted constraint/column names fold to lowercase in `pg_constraint`; inspect case-insensitively and never rewrite an already-applied migration.
5. **Migration test & SQL parity gates:** After every forward-only migration, run `build`, `db:migrate`, migration-registry count test, and SQL-schema-parity test.

### Gate N8 — Test Isolation, Rate-Limit Pacing & Clean Teardown
- Use unique run-prefixed synthetic IDs/names/emails (`NEG<tag>`, `GAP<tag>`, RFC-reserved `@test.local` — never `@t.l` which fails email validators!).
- Never permanently modify baseline QA or real tenant records; revert temporary passwords/limits/env vars in `finally` blocks.
- Pace logins/writes so rate limiters don't turn real tests into `429` false results (reuse JWT per role inside a run; wait/retry cleanly if `429` fires, never disabling rate limiting!).
- **Temporary test env vars** (e.g., test `QR_OVERRIDE_PIN=4321`): restart the backend **without** test secrets after finishing and test fail-closed behavior cleanly!
- **Cleanup at every execution handoff (`TEST_ONLY` and `TEST_AND_FIX`):** Use the current run's fixture manifest and recorded IDs to clean up its disposable records and files. A QA label, name prefix or missing database row alone does not establish ownership. For uploads, also verify that the recorded path is in the run's scratch area or belongs to its fixture and has no live references.
  - If the next authorized step needs a fixture, keep its ID/path, reason and cleanup step in `pending_cleanup`. Record failed or uncertain cleanup there too. Keep `cleanup_verified=false` and report `PENDING` while anything remains.
  - Before reporting `VERIFIED_ZERO`, reconcile all manifest entries with run-filtered DB counts and file checks, verify **zero** leftover active test libraries/users across ALL test prefixes used in the run AND **zero** orphaned `role_user_assignments` for soft-deleted test users, confirm run-owned temporary overrides were restored and clear resolved checkpoint entries. Preserve other runs' fixtures and baseline data.

### Gate N9 — Applicable Proof Layers and Partial Verification
- Every `BUG-ID` / `Gap-ID` must state its verification channel(s): `API` (`LIVE_HTTP`) · `DB` (`LIVE_DB_TX` / `pg_constraint` / `information_schema`) · `UI` (`LIVE_BROWSER_UI`).
- Never mark a `PARTIAL` gap `CLOSED` just to make a counter green. If 1 sub-check or 1 sibling writer or 1 env-unset case wasn't fixed/verified, keep it `PARTIAL` and say exactly what remains!
- When a dependency is disabled (`INFRA_MODE: DEGRADED (<deps>)`, e.g., Redis/Scheduler/SMTP/S3 OFF), continue all synchronous negative tests and tag unrunnable async paths `BLOCKED_BY_INFRA` (never fold into `PASS`).

### Gate N10 — Reusable 18-Category Negative Attack Checklist (Auto-Probe Every Project)
Scan the codebase and mark **every** applicable scenario in the project's **Numbered Negative Catalog** (write `N/A (evidence)` only when genuinely absent):

1. **SaaS Plans, Quotas, Limits & Downgrades**
   - Exceed `branch` / `seat` / `locker` / `member` / `staff` / `admin` / `storage_bytes` limit (single, bulk, edit, upload).
   - Negative price, invalid currency, `freeTrial=true` with `trialDays=0`, `freeTrial=false` with `trialDays>0`.
   - Optimistic-lock stale edit (`If-Match` / `revision` conflict `409`).
   - Downgrade plan below active usage (incl. seats, branches, members, lockers, **and storage usage**).
   - `DRAFT`/`TRIAL` subscription with non-null price, OR `ACTIVE` subscription without price/currency (both API & DB `CHECK`).
   - Double active/trial/suspended subscription for the same tenant.
   - Arbitrary terminal state jumps (`CANCELLED → ACTIVE`, `EXPIRED → DRAFT|TRIAL`).

2. **Promotions, Coupons & Discounts**
   - Duplicate promo/coupon code (incl. case variants and soft-deleted code rules).
   - Percent `>= 100%` (check **`create` vs `redeem` conflict!**), percent `> 100%`, fixed `<= 0`.
   - Editing protected fields or deleting an already-redeemed promo (only ON/OFF toggle allowed).
   - Expired, inactive, exhausted, wrong-plan, wrong-branch, **wrong-currency** promo (on BOTH validate/preview AND consume endpoints!).
   - **`valid_from` / start-date enforcement** across CRUD, active KPI counts, **and EVERY redemption site**; `valid_from > valid_until` blocked at API & DB `CHECK`.
   - Coupon ID vs coupon code mismatch; reactivating expired/exhausted coupon; setting `maxUses < usedCount`.
   - Manual discount role caps (e.g., Manager `20%`, Staff `5%`, branch override) across **ALL** payment/admission/renewal endpoints.

3. **Feature Flags, Killswitches, Overrides & Tenant Suspension**
   - Disabling a core module via global killswitch, plan toggle, or tenant override.
   - Global killswitch OFF + tenant `Force_Enabled` (killswitch MUST still block!).
   - Custom plan without extra module access (default fail-closed Core-only until explicitly enabled; verify propagation across catalog, sync helper, DB preview SQL, guard simulator, UI filter, KPI summary, and RAG mapper!).
   - Sparse-DB inheritance: parent bundle persisted ON while child submodule row is absent from DB — verify `preview`, `simulator`, `global filter`, and `tenant view` all inherit consistently.
   - Expired tenant override (`expires_at < now`, date-only `YYYY-MM-DD` UTC end-of-day, and unparseable `expires_at` fail-closed) verified on **both** BE resolver AND FE display/filter (plus `Expired` indicator).
   - Capability/API-access probe on no-subscription (`plan: NONE`), expired, or suspended tenant fails closed (`403`, never default `true`).
   - Suspended/expired/cancelled subscription blocking operations while keeping profile/support/billing-recovery open.
   - Suspending/deleting a tenant revokes existing active tokens immediately AND blocks fresh logins.

4. **Org / Branch / Location Hierarchy & Capacity Sums**
   - Lower-role tenant admin trying to create a branch/location when policy restricts creation to SuperAdmin (both UI button removed + API `403`).
   - `SUM(branch capacities)` exceeding plan seat/locker/slot limits via branch edit.
   - Lowering branch capacity below active seats/lockers/resources.
   - Deactivating the last active branch, or closing a branch with active members/open settlements/pending dues (without explicit force override).
   - Duplicate branch codes; hardcoded fallback city/state/address silently saved when fields left blank.

5. **Finite Resources, Slots, Shifts & Scheduling**
   - Duplicate seat/locker/room/key codes in the same branch.
   - Reversed bulk ranges (`50 → 10`), oversized bulk batches (`> max`), branch capacity exceeded (check exact `409` vs `400` consistency!).
   - Editing, deleting, or setting `MAINTENANCE`/`BROKEN` on an occupied resource; mixed bulk-delete skips occupied and deletes only free.
   - Allotting `MAINTENANCE`/`BROKEN`/`RESERVED` resources; manually setting `OCCUPIED` without a linked member (orphan `OCCUPIED`).
   - Double allotment (2nd locker to same member, or booked locker to 2nd member); cross-branch seat/shift/locker mismatch.
   - **Shift/slot overlap:** Same start/end time (`06:00 → 06:00`), negative fee, closing/deleting shift with active members, lowering capacity below active count, **overlapping time windows under different names** (`06:00–12:00` vs `09:00–14:00`, incl. overnight `22:00–06:00` wrap!) on **both** create AND allocation/admission against legacy DB rows!
   - **Full-Day exclusivity & shift-wise vacancy:** Full Day + Morning combined together MUST block; seat occupied in `Morning` blocks `Morning`/`Full Day` **and MUST stay available in vacant `Evening`** (across admission, matrix allocate, and seat grid filter!).
   - **Multi-occupant shared-resource UI & Edit-modal roundtrip:** Seed **`2+` occupants in different shifts on the SAME seat/resource** — verify the Grid/Table renders the resource **ONCE** (no duplicate cards/rows/counts!), ONLY occupied shift chips show red while free shifts stay green, individual shift chips reveal THAT shift's occupant while clicking the card shows ALL occupants; and in Edit modal, changing assigned resource `X → Y` keeps `X` selectable to revert, adding a 2nd shift persists both (never `.split('+')[0]` drop!), and conflicting shift shows occupant name + vacant alternatives.
   - Swap negatives: same seat, broken/maintenance/reserved seat, empty source seat, **shared multi-occupant seat swap/release**.
   - Past locker/slot expiry date; lost key on `FREE` locker; duplicate lost-key report (`fine = 0` included!); releasing locker with unresolved lost-key report; releasing already `FREE` locker.
   - Natural numeric sort check (`S-1..S-9, S-10, S-11..S-99, S-100`, NEVER lexicographical `1, 10, 100, 11, 2`).

6. **Customer / Member Onboarding, Plans, Enquiries & Blacklists**
   - Blacklisted primary OR guardian phone on admission & enquiry; duplicate phone on active/suspended member.
   - Shift-bound plan mismatch (Morning-only plan + Evening shift; Combo plan + 1 shift); inactive/wrong-branch plan.
   - Membership plan `comparePrice < actualPrice`; deleting plan with active subscribers.
   - Fee/deposit/discount arithmetic: negative fee/deposit, discount `> total`, paid `> net payable`, registration fee `< default` without waive flag.
   - Admission date/promise guards: future `dob`, past `promiseDueDate`, `due > 0` without `promiseDueDate`.
   - Upload validation: photo `> max`, doc `> max`, count `> max`, spoofed extension (text renamed to `.png`/`.pdf` — magic bytes!).
   - Enquiry guards: re-converting converted enquiry, cross-branch convert, duplicate open enquiry, editing/deleting converted enquiry, direct status `CONVERTED`, follow-up on `LOST` enquiry.
   - Member directory edits: dup phone, blacklisted phone, occupied seat/locker, **silent free upgrade to pricier plan without fee-delta confirmation**, `expiryDate < joinDate` (check **EVERY** role's update route — Admin AND Manager — plus DB `CHECK` constraint and FE `min={joinDate}`!), **and verify financial/validity/status edits write full `old_value`/`new_value` diffs + surface to Admin/owner notifications (not just generic `"Updated"`)**.
   - Empty prerequisite config check: when a required dropdown table has `0` rows (e.g., expense categories) and no preset/seed or self-serve creation exists, verify whether subordinates are completely blocked without guidance!
   - Allocating seat to `BLOCKED`/`SUSPENDED`/`EXPIRED` member (MUST NOT silently flip `EXPIRED → ACTIVE`!).
   - Graduation/alumni/delete: pending dues or held deposit blocking refund/delete, blocked/suspended member graduate, **double alumni** (beware `ON CONFLICT DO UPDATE` silently overwriting!), **missing `revision` column `HTTP 500` crash**.
   - Blacklist rules: branch-specific ban without branch, double revoke, **2 active bans → revoke 1 keeps member `BLOCKED`**.

7. **Finance — Payments, Refunds, Deposits, Fines, Promises, Renewals, Referrals & Invoices**
   - Zero/negative/future payment; currency mismatch across payment/refund/deposit/renewal/**linked fines**.
   - `Monthly` mode underpayment (must choose `Partial`); fee waiver `> due`.
   - Reversing payment with active refund; cumulative refund (pending + approved + processed) `> paid`.
   - Double refund request on same deposit; deducting/refunding settled/forfeited deposit; deduction `> held` or `< prior deducted`; **deposit refund with pending unpaid dues/fines**.
   - Maker-checker self-approval (creator approving/processing own refund); editing finalized (`PROCESSED`/`DISBURSED`/`REJECTED`) refund.
   - Fines: collect/waive already `PAID`/`WAIVED`; over-waive/over-collect `> remaining`.
   - Payment promises: past date, `> 30d`, blocked/expired/blacklisted member, `0` due, over due, 2nd active promise, editing overdue/fulfilled/broken, `> 3` reschedules, **missing `revision` column `HTTP 500`**.
   - Renewals: blocked/blacklisted/cancelled, `0` payment, discount `> price`, manual duration `0` / `> 3650`, shift mismatch, wrong-branch plan, fine currency mismatch, manual discount role cap, paid/wrong linked fine.
   - Auto-release & auto-suspend: seat retained before `3-day` grace (**both** cron sweep AND manual single-seat release!); auto-suspend skips active promise (`0–30d`), active valid sub, or today's attendance; reinstate blocked for blacklisted+suspended; kiosk denies suspended/blocked/blacklisted even with promise (only expired + active promise allowed).
   - Cancelled subscription: cancel/renew/upgrade all blocked.
   - Referrals: self-referral, duplicate friend, over-redeem `> balance`, `CASH_UPI` without UTR, **duplicate UTR reference (case-insensitive)**, deleting redeemed referral.
   - Platform/SuperAdmin invoices: duplicate invoice number, `0`/negative subtotal, direct `PAID` at create, offline mark-paid without reference, overpayment, credit note `> invoice/balance`, **late fee on already `PAID` invoice (verify amount unchanged)**.

8. **Accounting, Day-Close Locks, Expenses, Assets & Staff/Payroll**
   - Duplicate daily settlement (same branch + date + shift); overwriting `APPROVED`/`FLAGGED` settlement.
   - Maker-checker self-approval on settlement, expense, and payroll (incl. approving own salary!).
   - Discrepancy flag without reason; **future dates** on daily settlement, expenses, staff/student attendance.
   - **`APPROVED` settled-day lock** across **ALL** same-day writers: expenses, admin payments (create + reverse), collect-fee, renewals, subscriptions, fines-payments, new-admission!
   - Expenses: `0`/negative, duplicate voucher, inactive category, deleting approved/rejected, non-admin deleting another user's pending expense.
   - Seat-gap toggle on `OCCUPIED`/`EXPIRING`/`BROKEN` seat.
   - Assets & maintenance: `bookValue > purchaseCost`, `warranty < purchaseDate`, retire/delete with open maintenance, new maintenance on retired/disposed, edit/delete completed maintenance, delete expense-linked maintenance.
   - Staff: duplicate email/username, **reserved role label escalation** (e.g., `'Admin'`), stale revision edit, **missing Bank/UPI details** (at least one required, or explicit policy).
   - Staff attendance & leave: future date, `> 24h`, `checkOut < checkIn`, overlapping leave, re-deciding approved/rejected leave.
   - Payroll: duplicate staff+month, `gross != base + allowances`, negative net, editing/disbursing `ON_HOLD`/`DISBURSED`, **`UPI`/bank disburse without required payout details**.

9. **Attendance, QR/Kiosk Gate & ID Cards**
   - Non-active/expired/blacklisted student check-in, `out < in`, bulk `> max`, **future date**.
   - QR scanner: revoked/old card, expired/suspended/blacklisted student, double check-in, re-entry after checkout, checkout without check-in, early entry `> 30 min`.
   - **Early-entry override PIN:** missing PIN `403`, wrong PIN `403`, **unset env PIN fail-closed `403`**, valid PIN `200`.
   - ID card: issue for non-active/expired, print revoked card, **print active card after member turned `EXPIRED`/`SUSPENDED`**.

10. **Communication, Notices, Wallets, Notifications & Templates**
    - Double-resolve complaint; branch Manager closing HQ-escalated complaint.
    - Past `validTill` on notice create/broadcast; tenant Admin editing/deleting SuperAdmin platform notice; re-broadcast throttle (`60s`).
    - Messaging wallet top-up `< min` / `> max`; duplicate template key; **template variable/HTML XSS injection**, **unescaped share URL params**, **wrong-tenant/branch recipient isolation**, **retry storm sending duplicate payment receipts/OTPs**.

11. **Multi-Tenancy, Privilege Abuse, Cache Poisoning & Dual-Control**
    - Cross-tenant and cross-branch spoofing via URL param, query, body, and header (read + write), **plus `branchId=ALL` leaking restricted-branch data**.
    - **Backend & client cache-key collisions:** missing `tenantId`/`branchId`/`userId`/`role`/`locale`/`format=rag` in Redis/memory/TanStack Query keys; logout/role-switch failing to run `queryClient.clear()`.
    - Deleting/suspending/downgrading the last SuperAdmin or last Library Admin; self-delete / self-lock.
    - SuperAdmin granting support access to self (dual-control required).

12. **Auth, Password Policy Sync, Token/OTP Abuse, Lockout & Sessions**
    - Brute-force wrong password lockout; password mismatch; logout/session revoke after **password reset, email/phone change, or role/branch change**.
    - **Token & OTP attacks:** `alg:none` / HS-vs-RS confusion, missing `iss`/`aud`/`typ` check, **refresh-token family reuse revocation**, **OTP brute-force / reuse / cross-purpose reuse** (login OTP rejected for password reset), **timing-safe comparison**, **open redirect (`?next=//evil.com`)**, CSRF (`text/plain` / `Origin`), cookie flags (`HttpOnly`/`SameSite`/`Secure`), account-enumeration timing/message leaks.
    - **Mandatory MFA policy ON** blocks unenrolled login (`403`, NOT warning-only!).
    - **Password policy synced:** `minLength`, `upper`, `lowercase`, `numbers`, `symbol`, **last `N` password history table**, and **`expiry` days on login** (handling legacy `NULL` safely).
    - Revoking own current session blocked; reusing rotated refresh token detected & rejected (`401`).

13. **Data Ops, Backups, Restore, Imports, Exports, File Storage, API Keys & Webhooks**
    - Restore without exact confirmation token (`CONFIRM-RESTORE`).
    - Unarchiving a legal-hold record; committing import batch with validation errors; downloading export before `READY`; **`202` async export cross-tenant download auth**, **partial-branch export leaking sibling branch rows/media**, **OOM/unbounded export streaming**.
    - **File storage abuse:** path traversal (`../`), `Content-Disposition: attachment` + `X-Content-Type-Options: nosniff`, SVG XSS upload, cross-tenant signed/static URL guessability, orphan file left on DB rollback.
    - **Soft-delete resurrection & cron poison-pill:** recreating soft-deleted unique email/phone/code (`23505` vs silent history resurrection); orphan active sessions/roles/allocations/jobs on parent delete; single corrupt row crashing entire cron batch; missing distributed cron lock.
    - Rotating a revoked API key; SSRF webhook URLs (localhost, `127.0.0.1`, private CIDRs, non-HTTPS `http://`).
    - **Inbound webhook / payment callback abuse** *(if present)*: invalid/missing signature rejected (`401`/`403`), duplicate delivery ID deduplicated (zero double-credit/double-fulfill), and out-of-order events (e.g., `refunded` before `captured`) handled safely without corrupting ledger/state.

14. **Concurrency, Idempotency, Transaction Safety & Race Conditions**
    - Same `Idempotency-Key` replay returns consistent result; **same key + mutated payload → `409`**; **`Idempotency-Key` reset after SUCCESS** (2nd distinct payment MUST NOT replay 1st receipt!).
    - Simultaneous requests on last seat/slot/locker/coupon/refund → strictly 1 winner + `409` losers, zero negative balances/double occupancy.
    - Stale `revision` / `If-Match` edit across two tabs → `409` conflict (never silent overwrite); **`0-row` `UPDATE`/`DELETE` returns `404`/`409` (NEVER silent `200 OK`)**.
    - **External HTTP/mail/WhatsApp call inside open PG tx** (holding lock during network call!), missing `QueryRunner.release()` in `finally`, raw PG error leaks (`22P02`/`23505`/`23503`/`23514`/`40001`/`40P01`/`25P02` returning `500` or SQL text).
    - **Rapid double/triple submit & dropped-request retry:** Clicking Pay/Save/Approve/Delete repeatedly or retrying after simulated timeout MUST NOT create duplicate charges or records.

15. **Frontend Validation, Silent Swallows, Request Races, Browser Chaos & UX Traps** (Gate N5)
    - **Two-tab & navigation chaos:** Log out or switch role in Tab 2, then submit an open stale modal in Tab 1 (no leak, clean `401`/`403` redirect); browser Back button after logout/delete; direct URL address-bar ID tampering to another tenant/branch/record.
    - **In-flight request races:** Fast typing in search (`a` → `ab`, slow `a` must NOT overwrite `ab`!), Branch A → Branch B switch while Branch A fetch is pending (no cross-branch flash!).
    - **Form, list & theme traps:** HTML5 `required`/`min`/`max` masking RHF/Zod alerts, `disabled={!isValid}`, `number` input `e`/`-`/mouse-wheel/leading-zero loss, `key={index}` on editable/deletable lists, **BOTH dark & light themes + `z-index`/overflow dropdown clipping + print CSS + `2×` translation expansion + `Invalid Date`/`NaN`**, `NEXT_PUBLIC_*` secret scan, `href="javascript:..."`, source maps disabled in prod.
    - **Pagination, search & sort abuse:** `page=0`, `page=-1`, `page=999999`, `limit=0`, `limit=100000`, unbounded list endpoints, SQL/regex wildcards (`%`, `_`, `\`, `'`), ReDoS strings, and invalid `sortBy` names (strict allowlist, zero `HTTP 500`!).
16. **Date, Timezone, Calendar, Minor-Unit, Normalizer & Case-Sensitivity Boundaries**
    - Invalid leap dates, UTC vs tenant-TZ off-by-one, overnight wraps, `0` vs `NULL` vs `false`, `INT4`/`BIGINT` bounds, minor-unit vs major-unit mismatch, case-insensitive duplicates (`utrReference`, email, promo/coupon code).
    - **Wall-clock timestamp roundtrip & re-save drift (non-UTC):** Save `09:00` local (`+05:30` IST) → stored UTC `03:30Z` → verify UI displays `09:00` (NOT raw regex-sliced UTC `03:30`!) → re-open Edit modal & re-save → verify **zero** extra `-05:30` shift! Check `12h` vs `24h` formatting consistency across list, detail, and edit views.
    - **Multi-currency KPI / summary safety:** Ensure dashboard/ledger KPI cards never sum amounts from mixed currencies into one misleading total.
    - Loose substring normalizer traps (`"Approval Plan"` vs `"PRO"`, `"Unpaid"` vs `"Paid"`, `"Inactive"` vs `"Active"`, `"Non-Custom"` vs `"Custom"`).
    - Fail-open default audit (`COALESCE(..., true)`, `?? true`, optimistic `let entitled = true`) across all entitlement, quota, and probe queries.
    - **Hostile / weird input fuzzing & mass-assignment:** whitespace-only `"   "`, zero-width chars, oversized text (`50,000+` chars), emoji/Unicode/RTL, decimals on integer/minor-unit fields (`100.999`), `NaN`/`Infinity`/`1e9`/`"100abc"`, XSS (`<script>`/`<img onerror=...>`), CSV/Excel formula prefixes (`=CMD|...`, `+`, `-`, `@`), and extra server-owned fields smuggled into `POST`/`PATCH` (`role`, `tenantId`, `branchId`, `price`, `isPaid`, `status`).
17. **Direct DB Schema & Constraint Checks** (`information_schema`, `pg_constraint`, `CHECK`, partial unique indexes, missing columns).
18. **Clean Repo, Observability & Deployment Readiness Notes** (`.env.example` docs, exact forward-only migration list, **backend structured logs PII/token/OTP redaction + `requestId` correlation**, zero leftover scratch rows/files/QA users, and explicit check for stray staged QA/report files before commit/push).

### Gate N11 — 7-Layer Single-Source-of-Truth Parity & Full State-Machine Matrix
For **every** business rule enforced in `2+` layers (password policy, coupon/discount caps, `valid_from`, settled-day lock, expiry/dates, currency, capacity, fee deltas, internal-note privacy), record the **7-Layer Parity Table**:

| Rule | DB `CHECK`/Index | BE DTO | BE Service | Cron / Async | FE Zod / UI | Locale `EN`/`HI` (mod+merged) | Docs/Swagger | Mismatch? |
|---|---|---|---|---|---|---|---|---|

And for **every** stateful entity (`Member`, `Subscription`, `Invoice`, `Payment`, `Refund`, `Deposit`, `Settlement`, `Expense`, `Payroll`, `Ticket`, `Enquiry`, `Notice`, `Fine`, `Promise`, `IDCard`, `Seat`, `Locker`, `Asset`, `Leave`, `Backup`, `Import`), test the **full `From × To` transition matrix** — NOT just 1–2 cherry-picked invalid jumps!

### Gate N12 — Shared-Table Multi-Role Writer Matrix & Executable Scan Evidence (ZERO Blind Claims!)
Before closing Phase 3, build and save:
1. **Shared-Table Multi-Role Writer Matrix:** Every DB table mutated by `>= 2` portals/modules/jobs compared side-by-side (`Tenant/Branch Scope | FOR UPDATE | Settled-Day Lock | Currency | GL Accounts | Actor Display Name | Soft vs Hard Delete | revision / 0-row Check | Outbox/Cache Inval. | Date/TZ ::text`).
2. **Executable Scan Evidence Table** (`Check Class | Exact Command | Total Hits | Triaged | Confirmed | False Positives + 1-line proof`) proving **100%** triage of every programmatic scan (no `"sampled"` or `"looks clean"`!).

### Gate N13 — Parent Soft-Delete Cascade, Orphan Ghost-Row & `LEFT JOIN` Read-Leak Gate (CRITICAL!)
**Why bugs slip through here:** Deleting a parent (`Library` / `Branch` / `User` / `Staff` / `Member` / `Plan`) on Screen A and checking only `GET /<parent>` hides the fact that **child operational tables stay `deleted_at IS NULL`** AND **sibling queries using `LEFT JOIN <parent> ON ... AND <parent>.deleted_at IS NULL` STILL return every orphan row with `parentName = NULL`!**
1. **Mandatory Cascade vs History-Retention Contract:**
   - **Operational active children MUST cascade soft-delete / revoke atomically in the same transaction** (e.g., Library delete → `branches`, `superadmin_saas_subscriptions` [`CANCELLED` + `deleted_at`], `role_user_assignments`, `user_sessions` [revoked], `superadmin_features_tenant_overrides_records`, `admin_members`, `admin_seats`, `admin_shifts`, `admin_lockers`, `admin_staff`, `admin_membership_plans`, `admin_coupons`).
   - **Immutable financial & compliance history MUST NEVER be hard-deleted** (`superadmin_billing_invoices_records`, `admin_payments`, `admin_refunds`, `admin_security_deposits`, `ledger_entries`, `audit_logs`); retain for tax/audit compliance and exclude from active operational lists/KPIs unless an explicit `"Include Deleted / Historical"` filter is selected.
2. **Mandatory `LEFT JOIN` Deleted-Parent Scan (100% hit triage!):**
   - Scan every backend module for `LEFT JOIN public.<parent>` (especially `libraries`, `branches`, `users`, `admin_members`, `admin_staff`).
   - Whenever `deleted_at IS NULL` sits **inside the `LEFT JOIN ... ON` clause** on an active list/KPI/dropdown/analytics/count query without `INNER JOIN` or `WHERE <parent>.id IS NOT NULL`, flag **`OPEN` ghost-row leak**!
3. **Mandatory Direct-PG Orphan Count Table** (discover **ALL** `public.*` tables with `(library_id|tenant_id) + deleted_at` dynamically via `information_schema.columns` — NEVER rely on a hardcoded 8-table shortlist! Run after deleting a synthetic parent AND before closeout):
   - Check EVERY operational child table with `JOIN <parent> p ON ... WHERE p.deleted_at IS NOT NULL AND c.deleted_at IS NULL`. Target = **`0`** for operational tables.
4. **Cross-Screen Disappearance Proof (`LIVE_BROWSER_UI`):** After deleting a synthetic parent on Screen A, open **exact discovered routes** for Screens B, C, D, E (e.g., Branches, Subscriptions, Users, Feature Overrides, Support Tickets, Dashboard KPIs, Billing/Platform Analytics, Dropdowns, Exports), assert **`hasContent && !is404Page && baselineTenantVisible`** (never sign off a `404` page as `"0 ghost rows!"`), **`0` ghost rows**, **`0` blank/null parent labels**, and **accurate decremented KPI totals**!
5. **4-Bucket Money Semantics on Parent Delete (Report Separately!):**
   - **Active MRR / Live Revenue KPIs** → MUST drop immediately (`INNER JOIN`).
   - **Future Auto-Renewal / Auto-Invoice Cron** → MUST skip deleted tenant (`INNER JOIN`).
   - **Historical Paid Invoices / Collected Revenue / GST / Ledger** → MUST stay retained for compliance (never hard-delete).
   - **Pre-Delete Pending / Unpaid Invoices** → verify policy (debt recovery with Archived badge vs `VOID`/`WRITTEN_OFF`); flag `CONTRACT_MISSING` if ambiguous.
6. **All-Parent Cascade Symmetry (Not Just `Library`!):**
   - `Library/Tenant` → collect active user IDs & revoke sessions **BEFORE** cascading soft-delete onto `role_user_assignments`; cascade soft-delete ALL active operational children (`branches`, `saas_subscriptions` [`CANCELLED`+`deleted_at`], `roles`, `overrides`, `branch_manager_assignments`, `branch_settings`, `pricing_rules`, `security_policies`, `blacklist_entries`, `members`, `seats`, `shifts`, `lockers`, `staff`, `leave_requests`, `plans`, `coupons`, `assets`, `notices`, `member_subscriptions`, `payment_promises`, `member_id_cards`, etc.); **retain** immutable financial/compliance/history tables (`invoices`/`payments`/`refunds`/`deposits`/`daily_settlements`/`payrolls`/`fines`/`referrals`/`vouchers`/`whatsapp_logs`/`alumni`/`attendances`/`trust_scores`/`seat_history`/`ledger`/`audit_logs`/`events_log`).
   - `Branch` → block delete/deactivate with active members/open settlements/pending dues (or clean reassignment); hide from new dropdowns.
   - `User/Staff` → **always** revoke library role + active sessions **even for multi-role global users**; retain historical display name on past payroll/payments/audit.
   - `Plan/Shift/Coupon/Category` → hide from new dropdowns; **NEVER** treat a soft-deleted old plan/shift price as `0` during upgrade `feeDeltaMinor` math!
   - `Member` → block delete on dues, held deposit, **AND unpaid `manager_fines`**; release seat only when `NOT EXISTS` other active shift occupants; release locker resetting `lost_key_reported = false, lost_key_fine_minor = 0`.
7. **Explicit `INNER JOIN` vs Historical `LEFT JOIN` Rule:** Active operational lists/KPIs/counts/dropdowns/analytics MUST use `INNER JOIN` (or `WHERE p.id IS NOT NULL` / `EXISTS`). `LEFT JOIN` is permitted **ONLY** for immutable historical display metadata (e.g., archived invoice under explicit `"Include Deleted / Historical"` filter or deleted staff name on an old salary slip).

### Gate N14 — Anti-Skim Executable Proof & High-Yield Regression Checklist (Why AI Misses Bugs in Long Prompts!)
Long prose checklists get skimmed by AI unless **converted into executable proof lines**. **Rule:** *No rule is `CLEAN` or `CLOSED` unless backed by a pasted command output, SQL row count, or live browser/HTTP assertion line in the report!* Add these exact high-yield checks to every Phase 3 run (all derived from real missed production bugs):
- [ ] **Crypto/Encoding Symmetry:** Every `encrypt*` helper matches every `decrypt*` reader (hex vs base64 envelope!) and enrollment writes the SAME recovery-code table that login consumes.
- [ ] **JWT Token-Type & Edge Middleware Hardening:** `mfa_challenge` & `refresh` JWTs rejected on ALL protected/onboarding endpoints; Edge `middleware.ts` enforces JWT `role` claim (incl. `PLATFORM_SUPERADMIN`), blocks spoofed `x-forwarded-host` open redirects, and never skips role check on portal shells.
- [ ] **Auth-Sibling Parity:** `login`, `verifyMfa`, `refresh`, and `reset` ALL enforce IP firewall, allowlist, lockout, active library, session timeout cap, and password expiry identically; `countRecentFailedAttempts` excludes non-credential lock reasons (`ACCOUNT_LOCKED`/`IP_NOT_ALLOWED`).
- [ ] **Client Cache, Refresh Race & URL Guards:** Nested `QueryClientProvider` registers `queryClient.clear()` on logout/401/role switch; single-flight `refreshAuthSession(force)` never hands a `force=false` result to a `force=true` 401 retry; `isSameOrApiOriginUrl()` rejects `//evil.com`; `isAuthEndpointUrl()` checks `parsed.pathname.startsWith('/api/auth/')`.
- [ ] **Maker-Checker Identity Trap:** NEVER compare human display-name columns (`processed_by`/`authorized_by`) against UUID `actorId` — always verify creator via `audit_logs.actor_id`!
- [ ] **Refund Mutual Exclusion & Full-Refund Discount Reversal:** Reject linking `paymentId` AND `securityDepositId` simultaneously (`400`); enforce unpaid dues/fines guard on deposit refund; reverse `PAYMENT_DISCOUNT` ledger entries on full refund; split AR vs `MEMBER_FEE_REVENUE` on renewals/subscriptions so AR never goes negative.
- [ ] **Multi-Shift, Shared-Seat, Locker & Leave Parity:** `additional_shift_ids` checked for mutual overlap, occupant time-window clash, shift-gap, and overnight QR checkout; `updateSeatShift` never bulk-overwrites multiple occupants on a shared seat; same-day multi-shift rows grouped by date in ALL absent-streak helpers; `lost_key_reported`/`lost_key_fine_minor` reset on ALL locker release paths (release, swap, blacklist, soft-delete, graduate, alumni); unpaid `manager_fines` blocks member soft-delete; `admin_staff_leave_requests` locks `admin_staff FOR UPDATE`, checks overlaps across ALL branches, and never overwrites `PRESENT`/`LATE`; payroll auto-generate wires real attendance/unpaid-leave LOP deductions; multi-role staff delete/deactivate revokes THIS library's role & sessions even when global user holds other roles.
- [ ] **UI Collect/Preview Parity, Error Passthrough, Currency & Reliable Waits:** Fee/renewal checkout preview total == submitted total (incl. composite fines + coupons, zero-discount coupons never burned!); **zero dropped `4xx` backend messages** (no `message: err.errorCode` in `api/*.ts`, no status-only `*ErrorHelpers*.ts`, `max={today}`/`min={joinDate}` input bounds match BE, success toasts show server-saved counts, and null DB fields never fabricate labels like `'Full Day'`); currency-aware minor-unit helpers (`0`/`2`/`3` ISO-4217 decimals, zero hardcoded `100`/`/ 100`/`|| 1`); double-submit `inFlightRef` guards; `Idempotency-Key` fingerprint covers ALL mutating fields (`compositeItems`, `remark`, `beneficiaryAccount`, `receiptNumber`, `notes`) + resets on close & never passes `keyRef.current` object instead of `.key`; IST (`Asia/Kolkata`) date defaults instead of UTC `.toISOString().slice(0, 7|10)`; live Playwright/CDP scripts use `waitForSelector`/`waitForResponse` (never fragile fixed `450ms` sleeps!) and log every `>= 400` network response honestly; finish with `FINAL_BOM_FILES=[]`.
- [ ] **Billing/Dunning/Settlement/Export Edge Pack:** Preserve `recurring_amount_minor` on `PAST_DUE`/`GRACE_PERIOD`/`SUSPENDED` edits when price omitted; clamp month-end renewal dates (`Jan 31 + 1m → Feb 28`); dunning keeps `'Partially Paid'` intact; reject `REJECTED → APPROVED` daily settlement resurrection; auto-suspend reinstate restores only non-expired latest `SUSPENDED` sub; reject `<= 0` credit notes; password-recovery email uses async fire-and-forget dispatch (no timing enumeration); verify `outbox_events` `DEAD_LETTER` count isn't growing; backup/restore roundtrip verifies actual per-table row counts across `.dump`/`.dump.enc`/`.jsonl`/`.jsonl.enc`; `tsconfig.json` excludes test files from prod build + `productionBrowserSourceMaps: false`.
- [ ] **Encoding/Mojibake, Real-Time, A11y & Perf Smoke Pack:** Scan `frontend/src`, `backend/src`, module+merged locales, **browser `innerText` + `placeholder` + `title` + `aria-label`**, and DB text columns for UTF-8 mojibake (`â€`, `â‚¹`, `ðŸ`, `Â·`, `âœ`, `âž`, `Ã—`, `à¤`, `à¥`, `\uFFFD`); WebSocket/SSE handshake auth + tenant-room isolation + revoke disconnect *(if present)*; HTTP `500` non-leakage (zero SQL/stack/secret text); pagination tie-breaker (`id DESC`), zero N+1 API bursts, duplicate DOM `id`s = `0`, `htmlFor`/`name` wired, `aria-live` polite alerts, `target="_blank"` + `rel="noopener noreferrer"`; warm-cache `0s` auth revocation on delete/suspend!

---

## 3. REQUIRED OUTPUT STRUCTURE & SHARED BUG TRACKING

Create `qa_phase3/runs/<run-id>/` (relative paths below; shared bug registry is repo-relative). Reuse and deduplicate against the **same shared registry** used by Phase 1 & Phase 2 (`qa/Poore_Project_Ke_Confirmed_Bugs_Severity_Fix_Status_Aur_Report_Links.md`). Preserve prior runs and failed attempts.

1. **`Phase_3_Negative_Flows_Catalog_Khaas_Gaps_Aur_Tracker.md`** *(single living master file — roadmap + all flows + live tick-able checklists + bug register!)*
   - **Live Handoff Dashboard (Top Block — updated after EVERY single flow/fix!):**
     ```markdown
     - **Build / Branch / Infra:** `<branch @ commit + dirty>` · `INFRA_MODE: FULL | DEGRADED (<deps>)`
     - **Last Updated:** `<ISO-8601 UTC>` · **Last AI / Session:** `<id>`
     - **Flows:** `X/Y tested · pass <n> · fail <n> · unstarted <n> · partial <n> · blocked <n>` (list unfinished IDs).
     - **Bugs:** `F/B fixed & live-verified` (`B-F remaining` — `OPEN`, `AWAITING_RETEST`, `FAILED`, `BLOCKED`)
     - **Khaas Gaps:** `C/G closed` (`P partial`, `O open`, `M mitigated/N/A`)
     - **UI Error Swallows:** `U open` · **UI Checks Pending (`LIVE_BROWSER_UI` not yet run):** `U_UI`
     - **Cleanup (this run):** `PENDING` (remaining fixture IDs/reasons in checkpoint) | `VERIFIED_ZERO` (Gate N8 evidence)
     - **Next Exact Step:** `<FLOW-ID or BUG-ID + actor + action>`
     ```
   - **Section 1 — Whole-Project Roadmap:** Roles → Domains → Modules → Frontend Screens/Routes → Backend Controllers/Mutating Verbs → DB Tables/Constraints → Background Jobs/Sweeps → Policy Tables/Env Flags (reuse & cross-link Phase 1/2 map if present; otherwise build fresh from source registrations so NO module is blind!).
   - **Section 2 — Tick-able Numbered Negative Business Flow Checklist (`1..Y`, plain Hinglish):**
     Grouped by domain (`A, B, C, D, E, F...`) with a real checkbox on **EVERY SINGLE** flow so progress stays unmistakable across sessions & AI switches:
     ```markdown
     - [ ] **FLOW-001 (A/#1) — Branch limit cross:** Plan mein `2` branches allow hain → `3rd` branch create/reopen try karo → **Block hona chahiye.** | `API: PENDING` · `DB: PENDING` · `UI: PENDING` · `Bugs: —`
     - [x] **FLOW-002 (A/#2) — Seat limit cross (plan):** ... | `API: 403 QUOTA.LIMIT.EXCEEDED` · `DB: unchanged` · `UI: N/A` · `Bugs: —` · `Verified: <build/date>`
     ```
   - **Section 3 — Tick-able `Khaas: Code Audit Mein Mile Asli Gaps` Watchlist (`Gap 1..G`):**
     ```markdown
     - [ ] **GAP-01 — <Short name>:** <exact file:line weakness> | `Status: OPEN` | `Fix: pending` | `Retest: pending`
     - [x] **GAP-02 — <Short name>:** ... | `Status: CLOSED` | `API: 409` · `DB: checked` · `UI: PASS`
     ```
   - **Section 4 — Symmetry & Parity Matrices:** Sibling Writer/Reader/Preview/Simulator/Filter/KPI/RAG Matrix + Enum/Tier/Status Exhaustiveness Sweep (Gate N2), Create-vs-Consume Conflict Table (Gate N3), and Policy-Sync + Sparse-DB Inheritance + Fail-Open/Normalizer + FE↔BE Parity Matrix (Gate N4).
   - **Section 5 — Confirmed bugs for this run** (each entry links to its canonical shared `BUG-XXXX`):
     ```markdown
     - [ ] **BUG-0001 | HIGH | BE | OPEN** — <plain summary> | `file:line` | `Impact: ...` | `Fix: pending` | `Retest: pending` | `second_ai: pending`
     - [x] **BUG-0002 | MEDIUM | FE | FIXED_VERIFIED** — <plain summary> | `file:line` | `Proof: API+DB+CDP PASS` | `second_ai: pending`
     ```
   - **Counting rules for dashboard, checkpoint and replies:**
     - **Flow `[x]` means ALL required checks — including `LIVE_BROWSER_UI` for UI-backed flows — on the assessed build have evidenced outcomes.** `FAIL` if any check failed, otherwise `PASS`. An open bug can coexist with a tested flow. Keep `[ ]` for `UNSTARTED`, `PARTIAL` (checks still runnable, **incl. skipped `LIVE_BROWSER_UI` when only `LIVE_HTTP` ran!**) or `BLOCKED` (a prerequisite prevents further required checks). Preserve failures already observed on unfinished flows. Invalid attempts stay in history and leave the check outstanding.
     - `X = pass + fail`; `Y = X + unstarted + partial + blocked` for distinct in-scope flow IDs. List justified `N/A` outside Y. Retests update the same row and retain earlier outcomes. Before changing Y, check for an existing flow and report old → new total, affected ID and reason.
     - Count bugs and gaps from their own sections. Tick a bug only after its fix passes applicable live retests; tick a gap only when verified closed across applicable paths. Record mitigated/N/A separately. Recompute all counts from IDs and evidence.
   - **Section 6 — Phase-Wise Summary Table (`A–F`):** Flows, API Status, Browser Status, Pass, Fail/Gap, Remaining.
2. **`Test_Cases_Expected_Results_Actual_Results_Evidence_Aur_Retest_History.md`**
   - Per case: stable ID, flow ID, expected behavior and source, role/state, required proof layers, expected effects and protected data, control-positive check where applicable, observed result, evidence and attempt history.
   - Reconcile unique planned cases by latest status: `PASS`, `FAIL`, `PARTIAL`, `BLOCKED`, `NOT_RUN` or evidenced `N/A`. Keep `TEST_INVALID` as an attempt outcome; it cannot satisfy a required check.
3. **`qa/Poore_Project_Ke_Confirmed_Bugs_Severity_Fix_Status_Aur_Report_Links.md`** *(shared master registry)*
   - Deduplicate before allocating a new `BUG-XXXX` ID (check Phase 1 & Phase 2 entries first!).
   - Canonical status symbols: ⬜ `OPEN` · 🔧 `FIX_IMPLEMENTED_AWAITING_RETEST` · ✅ `FIXED_VERIFIED_BY_PRIMARY_AI` · ✅✅ `INDEPENDENTLY_VERIFIED_BY_SECOND_AI` · ❌ `RETEST_FAILED` · ⚠️ `REPAIR_BLOCKED`.
   - Keep optional schema/design suggestions in **Improvements for independent review** (`IMP-XXXX`), outside bug totals.
4. **`Testing_Kahan_Ruki_Pending_Cleanup_Aur_Agla_Step.json`** *(atomic durable handoff checkpoint)*
   ```json
   {
     "schema_version": 4,
     "phase": 3,
     "run_id": "<run-id>",
     "revision": 1,
     "updated_at_utc": "<ISO-8601 UTC>",
     "run_state": "ACTIVE",
     "infra_mode": "FULL | DEGRADED (<deps>)",
     "authorized_scope": "<scope and authorization reference>",
     "repair_mode": "TEST_ONLY",
     "next_flow_id": null,
     "environment": "<sanitized test target>",
     "build": "<branch @ commit + local changes>",
     "negative_summary": {
       "flows_tested": 0,
       "flows_total": 0,
       "flows_passed": 0,
       "flows_failed": 0,
       "flows_unstarted": 0,
       "flows_partial": 0,
       "flows_blocked": 0,
       "gaps_closed": 0,
       "gaps_partial": 0,
       "gaps_open": 0,
       "gaps_mitigated_or_na": 0,
       "gaps_total": 0,
       "bugs_confirmed": 0,
       "bugs_fixed_and_live_verified": 0,
       "ui_error_swallows_open": 0,
       "ui_checks_pending": 0,
       "cleanup_verified": false
     },
     "current_group": "<A|B|C|D|E|F|FIX_BATCH>",
     "completed_groups": [],
     "in_flight": null,
     "blockers": [],
     "pending_cleanup": [],
     "artifacts": {"tracker": "...", "ledger": "...", "scripts": [], "reports": [], "evidence": [], "bug_ids": []},
     "next_action": "<named flow and expected outcome, authorized batch, or prerequisite>"
   }
   ```
   - Save `in_flight` before every state-changing step; atomically swap temp sibling after validating JSON. On resume, reconcile `in_flight`, `pending_cleanup`, fixture ownership, working-tree changes, active backend build, and temporary env overrides before retrying.
5. **`reports/`** + **`evidence/`** + **`fixtures/`** (deterministic replay scripts, sanitized evidence, current-run fixture manifest, and ID-scoped cleanup checks per Gate N8).
   - Every confirmed defect report follows the **same 10-section template** as Phase 1 & Phase 2 (`1. Bug kya hai?`, `2. Impact`, `3. Abhi fix ya baad mein?`, `4. Expected vs actual`, `5. Reproduce steps`, `6. Proof`, `7. Root cause & repair`, `8. Verification`, `9. Independent verification [blank checklist]`, `10. History`), plus **Decisions Required / Suspected Missing Features** outside confirmed bug totals.

---

## 4. EXECUTION WORKFLOW (FOUR CLEAN STAGES)

### Stage 1 — Whole-Project Roadmap and Tracker (planning artifacts only)
1. Verify git baseline, active `.env` targets (confirm local/test DB host/name — NEVER prod!), `INFRA_MODE`, and running ports.
2. **Build the Whole-Project Roadmap first:** Go through **every** role (`SuperAdmin`, `Admin`, `Manager/Staff`, `Public Auth`, etc.), domain, module, frontend screen/modal, backend controller/mutating route, DB table/constraint (`information_schema` / `pg_constraint`), background job/sweep, and policy table/env flag. Reuse Phase 1/2 maps if present and verify against current code.
3. Run **Gate N2** (Sibling-Writer Symmetry), **Gate N3** (Create-vs-Consume & Cross-Path Conflicts), and **Gate N4** (Policy-Sync & Env Flag Audit).
4. Save everything into **ONE living file** `Phase_3_Negative_Flows_Catalog_Khaas_Gaps_Aur_Tracker.md` with:
   - Live Handoff Dashboard (all counters initialized to `0/Y` etc.)
   - Whole-Project Roadmap
   - Complete tick-able `- [ ]` Numbered Negative Business Flow Checklist (`1..Y` in plain Hinglish across `A–F...`)
   - Tick-able `- [ ]` **`Khaas: Code Audit Mein Mile Asli Gaps`** watchlist
   - Save JSON checkpoint (`run_state: "AWAITING_AUTHORIZATION"`).
5. **First owner update:** Show the numbered roadmap, watchlist and applicable proof layers. Name the first eligible flow, state the saved repair mode, and stop. A bare `next` authorizes that one named flow.

### Stage 2 — Step-by-Step Live Negative Execution (`One Flow` OR `One Group` At a Time)
- On `next`, run only the announced checkpoint flow. A group or repair batch requires an explicitly named scope. For a queued ID, check its current state before execution: report an already tested result unless a retest was requested; if blocked, explain the prerequisite and name the next eligible flow without starting it.
- Execute the proof layers declared for the current case:
  1. Where the API owns the rule, check the documented response, intended effects and applicable positive control (Gate N6).
  2. Where persistence or a constraint is involved, verify the expected protected and changed state (Gate N7).
  3. Open every form/modal/action with a negative case in **real Chrome/CDP** (`LIVE_BROWSER_UI`) to catch silent error swallows, clipped alerts, fake previews, nested `<form>`, locale/placeholder bugs, and bogus POST bursts (**Gate N5**).
- Record suspected weaknesses as `GAP-ID` with the question and missing evidence. Once a clear contract and observed mismatch establish a defect, deduplicate in the shared registry, reuse or allocate one canonical `BUG-XXXX`, and link that ID in the tracker and affected flows. Optional design improvements use `IMP-XXXX` outside bug totals.
- Update the **Live Handoff Dashboard** + JSON checkpoint immediately after each completed flow/group so an AI switch at ANY moment loses zero progress.
- In `TEST_AND_FIX`, apply Stage 3 to confirmed routine defects in scope. In `TEST_ONLY`, record results and leave repairs pending. In both modes, apply Gate N8 before stopping, including a blocked handoff. Save the cleanup result, user impact and next eligible flow.

### Stage 3 — Root-Cause Repair Loop & Tick-As-You-Verify
Use the saved repair mode and approval boundaries in §0. A broader repair batch requires separate authorization.
1. **Fix at the canonical root** (not a band-aid!). For every confirmed bug:
   - Check sibling writers for the same documented rule and role/state. Repair only confirmed mismatches in authorized scope; link other candidates to the watchlist.
   - Forward-only migrations for missing columns/tables/`CHECK` constraints (`synchronize: false`, never rewrite applied migrations). Update migration-registry count tests.
   - Update **both** module locales AND merged/compiled runtime locale bundles for UI messages.
   - Document any required new env var cleanly in `.env.example` (empty placeholder, zero secret) and fail-closed when unset.
2. **Build & Migrate Gate:** Run backend build, `db:migrate`, migration-registry tests, SQL-parity tests, **ALL** co-located unit **and** existing audit/regression/parity tests for touched modules (`*AuditRegressions*`, `*Parity*`, `*Fixes*`, error-safety tests confirming **unsanitized `5xx`/SQL/stack/dotted-code/plain-`Error` leaks are blocked while safe actionable `4xx` domain messages pass through via sanitizer** — do NOT strip valid `4xx` `res.message`!), and frontend `tsc --noEmit` — **0 errors** required.
3. **Restart Servers on Fresh `dist/`** (confirm listener ports & verify temporary test env vars are handled cleanly).
4. **Re-run Live Verification Across ALL Affected Channels & Tick `[x]` One-By-One:**
   - Replay the original failing case on the rebuilt artifact using every applicable proof layer, including the expected persistence effects and a valid comparison case where applicable.
   - **Live Browser CDP** on **every** repaired UI screen/modal (confirm visible `role="alert"` / toast, unclipped modal header/alert, `0` bogus POSTs, `0` console errors, `0` nested `<form>` warnings, plus sanity checks on pages touched by BE guards).
   - After a fix passes live retest, update the canonical bug and linked gap if resolved. Recompute the flow outcome from its required checks; retain the original failure and repair evidence.
5. **Post-repair handoff:** Apply the same Gate N8 cleanup as in Stage 2. Verify any approved schema changes on the assessed database separately from fixture cleanup.

### Stage 4 — Deep Honest Re-Audit Gate (BEFORE Saying "All Done"!)
Before ever claiming `"all done"`, perform one **final skeptical self-audit** against your **entire** Stage 1 catalog & `Khaas Gaps` watchlist:
- Re-grep **every** newly added guard (`SETTLED_DAY_LOCKED`, `valid_from`, `password_history`, `overridePin`, `is_internal_note`/`internal`, `audit_logs.library_id`, `received_by`/`processed_by`/`authorized_by`/`paid_by`) **AND** run explicit repo-wide scans for:
  - `DELETE FROM` on financial/allocation join tables, `\.catch\(\(\) =>` inside BE backups/active PG tx/health probes & FE API/dropdown fetches, **`message:\s*err\.errorCode` in `api/*.ts` and status-only `*ErrorHelpers*.ts` ignoring `error.message` (Gate N5)**, hardcoded `/ 100` & `Number(bigint)`, UTC `.toISOString().slice(0,10)` / `Date.now() + 86_400_000` in tenant-TZ billing/payment checks, `redirect('/frontend_`, `color:.*surface-zebra` across ALL theme CSS files, modal `useEffect` unstable `branches ?? []` / stale-reopen resets, `useFactory` passing `undefined` for `idempotency`/`entitlements`/`authContext`, and emitted `event_type` membership in its **own** dispatcher allowlist
  - **AND** every sibling reader/preview/simulator/filter/KPI/RAG/enum branch across the repo to ensure **zero** sibling writers or read projections were missed.
- Run **FE ↔ BE pure-logic parity** check and live **DOM geometry/truncation/44×44 touch-target** sanity check (Gate N5) on all repaired screens/modals.
- Run a **diff architecture, anti-weakening & hygiene check** (`git diff --cached` / working diff) verifying project line ceilings (e.g., helper/mapper/util, service, repo, component), zero raw `throw new Error`, **zero unsanitized `5xx`/SQL/stack/dotted-code/plain-`Error`/secret/PII-log leaks (while preserving safe sanitized `4xx` `res.message` — never replacing actionable `4xx` reasons with generic fallbacks!)**, **zero `.skip` / `@ts-ignore` / `eslint-disable` / `as any` / widened `>= 400` test weakening**, zero BOM/mojibake, icon specs, exact locale parity (module + merged bundles), and zero stray staged QA/temp files.
- **Verify Gate N11 (7-Layer Parity + `From × To` State-Machine Matrix), Gate N12 (Shared-Table Multi-Role Writer Matrix + Executable Scan Evidence Table, `100%` hit triage), Gate N13 (Parent Soft-Delete Cascade + PG Orphan Count Table + `LEFT JOIN deleted_at IS NULL` Scan + Cross-Screen Disappearance Proof), and Gate N14 (High-Yield Executable Regression Checklist)** are saved and reconciled with the tracker.
- Re-read every `- [ ]`, `PARTIAL`, `CODE_VERIFIED`, or `NOT_RUN` line in the tracker — either close & live-verify it now (if safe & authorized) OR report it **loudly and honestly** as `PARTIAL` / `OPEN` / `BLOCKED_BY_INFRA` / `N/A`.
- Confirm **every** migration, `.env.example` key, and production deploy requirement is listed clearly for the owner.
- Report scoped Phase 3 verification complete only when all applicable flows pass, required gaps and confirmed defects are resolved, required build checks pass and cleanup is verified. If a required check is blocked, report “available checks complete” only if all runnable work is finished; list the unverified behavior, blocker and impact. A scoped result alone cannot clear the application for release.

### Section 4.5 — AI Handoff & Resume Protocol (Jab AI / Chat Change Ho!)
Any new AI taking over mid-run MUST execute these 5 steps **before** testing, seeding, or editing a single file:
1. **Read in Exact Order:**
   1. `qa_phase3/runs/<run-id>/Testing_Kahan_Ruki_Pending_Cleanup_Aur_Agla_Step.json` (if multiple runs exist, pick the matching unfinished run by scope/environment).
   2. `qa_phase3/runs/<run-id>/Phase_3_Negative_Flows_Catalog_Khaas_Gaps_Aur_Tracker.md` (Live Handoff Dashboard + all `[x]` vs `[ ]` checkboxes).
   3. `qa/Poore_Project_Ke_Confirmed_Bugs_Severity_Fix_Status_Aur_Report_Links.md` (shared bug registry across Phases 1, 2 & 3).
   4. `git status` + `git diff --stat` + active build/ports (`dist/` vs `src/`, temporary env flags like `QR_OVERRIDE_PIN`).
2. **Reconcile counts and interrupted work:** Derive current counts from tracker IDs and ledger evidence using the counting rules, including when upgrading an older checkpoint. Restore existing scope and authorization, defaulting to `TEST_ONLY` if repair permission is unclear. Resolve any `in_flight` action read-only before retrying.
3. **Never Re-Do Verified `[x]` Work Blindly:** Keep completed `[x]` flows/bugs intact (re-run only if the underlying code changed since `Verified: <build/date>` or owner explicitly requests a retest).
4. **Preserve Unrelated Edits & Scratch Data Ownership:** Do NOT revert unrelated edits or delete another run's records.
5. **First Reply After Handoff (Before Executing):** Briefly report in plain Hinglish: *Kitne flows `[x]` ho chuke / kitne `[ ]` baaki hain, kitne bugs fix hue / kitne `[ ]` open hain, koi `in_flight` ya build mismatch mila ya nahi, aur exact next `FLOW-ID`/`BUG-ID` kya hai* — then proceed on the authorized step!

---

## 5. OWNER REPLY & FINAL REPORT FORMAT (PLAIN HINGLISH)

Keep every owner update standalone, simple, and free of unexplained jargon:
1. **Kya check / fix hua?** — Plain summary + exact proof-layer tags (`LIVE_HTTP` / `LIVE_DB_TX` / `LIVE_BROWSER_UI` / `UNIT_MOCKED` / `STATIC_ONLY`).
2. **Exact Status Table:**
   - **Flows:** `PASS` / `FAIL` / `UNSTARTED` / `PARTIAL` / `BLOCKED`; list evidenced `N/A` outside the total.
   - **Bugs (`BUG-XXXX`)**: `BUG ID | Severity | Layer | Channel (API/DB/UI) | Live Evidence | Status`
   - **Khaas Gaps (`1..G`)**: `Gap # | Issue | Status (CLOSED / PARTIAL / OPEN / MITIGATED / N/A) | Proof / Bacha Hua Part`
   - *(List any `second_ai=pending` separately; never pretend primary AI = independent 2nd-AI sign-off.)*
3. **Plain-Language Impact & Deploy Checklist:**
   - Whenever an env var (e.g., `QR_OVERRIDE_PIN`) or forward-only migration is needed in production, explain **what it is, why it exists, what happens if unset (fail-closed!), and exact deploy steps** in 3–5 simple lines.
4. **Cleanup verification:** Give the run ID, scoped DB counts and applicable file/override checks. For `PENDING`, name the retained or unresolved fixtures, reason and next cleanup step. Report unavailable evidence as pending.
5. **Mandatory Final Progress Line (exact last non-empty line):**

```
scope=<scope> | INFRA_MODE=<FULL or DEGRADED(...)> | negative flows tested <X>/<Y> (pass <n>, fail <n>, unstarted <n>, partial <n>, blocked <n>) | bugs fixed <F>/<B> | khaas gaps closed <C>/<G> (partial <p>, open <o>, mitigated/na <m>) | ui error-swallows open <u> | ui checks pending <u_ui> | parent-delete orphan rows <orphan_cnt> | left-join leaks <lj_cnt> | cleanup=<VERIFIED_ZERO or PENDING> | migrations=<applied list or none> | next: <named flow, authorized batch, blocked prerequisite or scoped closeout>
```

---

## 6. QUICK COPY-PASTE OWNER INSTRUCTIONS

- **Stage 1:** `"Roadmap, tracker aur checkpoint save karo. Abhi application code, configuration ya test data mat badlo. Pehla eligible flow aur repair mode batao, phir ruk jao."`
- **Stage 2:** `"Phase 3: checkpoint ka agla named flow saved repair mode mein test karo. Applicable proof aur pending checks record karo, next flow batao aur ruk jao."`
- **Stage 3 (explicit repair batch):** `"Sirf in confirmed IDs <BUG-IDs> ke authorized fixes aur applicable retests karo. Evidence aur status save karo; policy/schema approval boundaries follow karo."`
- **Stage 4 (Honest Re-Audit):** `"Phase 3 Stage 4: pure Stage 1 catalog, `[ ]` items, aur Khaas gaps par deep honest re-audit karo — koi partial ya missed sibling writer open hai toh clearly batao, kuch chhupana mat."`
- **Resume / AI Switch (Mid-Run):** `"Phase 3 Resume: pehle Testing_Kahan_Ruki_Pending_Cleanup_Aur_Agla_Step.json, single tracker file (all [x]/[ ] counts), shared bug registry, aur git status/diff padho. Reconcile karke short status do (kitna done, kitna baaki, next exact ID) aur wahan se continue karo."`

---

**Start now:** Stage 1 — verify git baseline, local/test environment safety (never production), `INFRA_MODE`, build the **Whole-Project Roadmap**, inspect `information_schema`/`pg_constraint`, run **Gates N2, N3, and N4**, and save the single living file `Phase_3_Negative_Flows_Catalog_Khaas_Gaps_Aur_Tracker.md` (with Live Handoff Dashboard + tick-able `- [ ]` Numbered Negative Flow Checklist + `Khaas: Code Audit Mein Mile Asli Gaps` watchlist) + JSON checkpoint before sending any write/test request.

---

## APPENDIX A — COPY-PASTEABLE STANDARD TESTER SCAN & PG FORENSIC PACK (SAMPLE LIBRARY-OS SCHEMA — ADAPT DYNAMICALLY!)

> **Important:** Table names below (`public.libraries`, `public.admin_members`, etc.) are **reference examples** from Library OS. On ANY other project (Gym, Hostel, Clinic, School, E-Commerce), **ALWAYS discover actual tables/columns first via `information_schema`!**

### A1. Windows PowerShell 5.1-Safe & Cross-Platform Scan Commands
*(PS 5.1 pitfalls: `Select-String -Path 'src\**\*.ts'` misses deep subdirectories — ALWAYS pipe from `Get-ChildItem -Recurse`! Use full absolute paths in `[System.IO.File]::ReadAllBytes($full)` since `Set-Location` does NOT change .NET CWD, and avoid nested-quote `node -e` by saving `.mjs` scripts in scratch!)*
```powershell
# 1) LEFT JOIN deleted-parent ghost-row leaks (Gate N13)
Get-ChildItem -Path backend/src -Recurse -Filter '*.ts' | Select-String -Pattern 'LEFT JOIN public\.(libraries|branches|users|admin_members|admin_staff)'

# 2) Hard DELETE FROM financial / ledger / allocation / audit tables
Get-ChildItem -Path backend/src -Recurse -Filter '*.ts' | Select-String -Pattern 'DELETE FROM public\.(admin_payments|admin_refunds|admin_security_deposits|ledger_entries|audit_logs|manager_fine_payments)'

# 3) Silent catches (BE backups / active PG tx 25P02 / FE API swallows)
Get-ChildItem -Path backend/src,frontend/src -Recurse -Include '*.ts','*.tsx' | Select-String -Pattern '\.catch\(\s*\(\s*\)\s*=>|catch\s*\{\s*\}'

# 4) Currency-blind, falsy-||1, UTC date math & future-day traps
Get-ChildItem -Path backend/src,frontend/src -Recurse -Include '*.ts','*.tsx' | Select-String -Pattern '/\s*100\b|\*\s*100n?\b|toISOString\(\)\.slice\(0,\s*(7|10)\)|\|\|\s*1\b|Date\.now\(\)\s*\+\s*86_?400_?000'

# 5) Route leaks, dark-mode surface-token text, and test-weakening cheats
Get-ChildItem -Path backend/src,frontend/src -Recurse -Include '*.ts','*.tsx','*.css' | Select-String -Pattern "redirect\('/frontend_|surface-zebra|duration-base|@ts-ignore|@ts-expect-error|eslint-disable|\.skip\(|as any\b"

# 6) UTF-8 mojibake / U+FFFD / Devanagari corruption (NEVER place multi-char pairs inside [...] — matches bare —/·!)
Get-ChildItem -Path frontend/src,backend/src -Recurse -Include '*.ts','*.tsx','*.json','*.css' | Select-String -Pattern '(?:â€|â‚¹|ðŸ|Ã—|Â·|âœ|âš|âž|â†|à¤|à¥|\uFFFD)'

# 7) Dropped 4xx backend messages in FE api/*.ts wrappers & status-only ErrorHelpers (Gate N5)
Get-ChildItem -Path frontend/src/app -Recurse -Filter '*.api.ts' | Select-String -Pattern 'message:\s*err\.errorCode'
Get-ChildItem -Path frontend/src/app -Recurse -Filter '*Error*.ts' | Where-Object { $_.FullName -notmatch '\\tests\\' -and $_.Name -notmatch 'ErrorBoundary' } | ForEach-Object { $c = Get-Content $_.FullName -Raw; if ($c -notmatch 'resolveSafeApiErrorMessage' -and $c -match 'CONFLICT|BAD_REQUEST|tErrors') { "$($_.FullName) | readsMessage=$($c -match '\.message\b')" } }
# Also verify: date inputs rejecting future dates on BE have max={today}, bulk save toasts use server savedCount, and BE mappers don't default NULL shift_name to 'Full Day'.
```

### A2. Dynamic `information_schema` Orphan Discovery + PostgreSQL Integrity & Outbox SQL Pack (Read-Only!)
```sql
-- 0) Dynamically discover ALL tables with (library_id|tenant_id) + deleted_at (NEVER stop at a hardcoded 8-table list!)
SELECT t.table_name,
       bool_or(c.column_name = 'library_id') AS has_library_id,
       bool_or(c.column_name = 'tenant_id') AS has_tenant_id,
       bool_or(c.column_name = 'revision') AS has_revision
FROM information_schema.tables t
JOIN information_schema.columns c ON c.table_schema = t.table_schema AND c.table_name = t.table_name
WHERE t.table_schema = 'public' AND t.table_type = 'BASE TABLE'
  AND c.column_name IN ('library_id', 'tenant_id', 'deleted_at', 'revision')
GROUP BY t.table_name
HAVING bool_or(c.column_name IN ('library_id', 'tenant_id')) AND bool_or(c.column_name = 'deleted_at')
ORDER BY t.table_name;
-- Loop EVERY discovered operational table for: parent.deleted_at IS NOT NULL AND child.deleted_at IS NULL (TARGET: 0!).
-- Separate immutable financial/audit/history tables (RETAIN) and check Paid vs Pending Unpaid invoices!

-- 1) Sample core operational orphans under soft-deleted parent libraries (supplement with query 0 loop!)
SELECT 'branches' AS tbl, COUNT(*)::int FROM public.branches c JOIN public.libraries p ON p.id = c.library_id WHERE p.deleted_at IS NOT NULL AND c.deleted_at IS NULL
UNION ALL SELECT 'subs', COUNT(*)::int FROM public.superadmin_saas_subscriptions c JOIN public.libraries p ON p.id = c.library_id WHERE p.deleted_at IS NOT NULL AND c.deleted_at IS NULL
UNION ALL SELECT 'role_assignments', COUNT(*)::int FROM public.role_user_assignments c JOIN public.libraries p ON p.id = c.library_id WHERE p.deleted_at IS NOT NULL AND c.deleted_at IS NULL
UNION ALL SELECT 'members', COUNT(*)::int FROM public.admin_members c JOIN public.libraries p ON p.id = c.library_id WHERE p.deleted_at IS NOT NULL AND c.deleted_at IS NULL
UNION ALL SELECT 'seats', COUNT(*)::int FROM public.admin_seats c JOIN public.libraries p ON p.id = c.library_id WHERE p.deleted_at IS NOT NULL AND c.deleted_at IS NULL
UNION ALL SELECT 'shifts', COUNT(*)::int FROM public.admin_shifts c JOIN public.libraries p ON p.id = c.library_id WHERE p.deleted_at IS NOT NULL AND c.deleted_at IS NULL
UNION ALL SELECT 'lockers', COUNT(*)::int FROM public.admin_lockers c JOIN public.libraries p ON p.id = c.library_id WHERE p.deleted_at IS NOT NULL AND c.deleted_at IS NULL
UNION ALL SELECT 'staff', COUNT(*)::int FROM public.admin_staff c JOIN public.libraries p ON p.id = c.library_id WHERE p.deleted_at IS NOT NULL AND c.deleted_at IS NULL;

-- 2) Orphaned roles for soft-deleted users (TARGET: 0!)
SELECT COUNT(*)::int AS orphan_roles FROM public.role_user_assignments r JOIN public.users u ON u.id = r.user_id WHERE u.deleted_at IS NOT NULL AND r.deleted_at IS NULL;

-- 3) Unbalanced double-entry journals (TARGET: 0 rows!)
SELECT journal_id, currency FROM public.ledger_entries GROUP BY 1, 2
HAVING SUM(CASE WHEN direction='DEBIT' THEN amount_minor_units ELSE 0 END)
    <> SUM(CASE WHEN direction='CREDIT' THEN amount_minor_units ELSE 0 END);

-- 4) Outbox DEAD_LETTER / PENDING backlog & raw actorId UUID in display columns
SELECT status, event_type, COUNT(*)::int FROM public.outbox_events WHERE status IN ('PENDING','DEAD_LETTER') GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 20;
SELECT 'admin_payments.received_by' AS col, COUNT(*)::int FROM public.admin_payments WHERE deleted_at IS NULL AND received_by ~* '^[0-9a-f]{8}-[0-9a-f]{4}-'
UNION ALL SELECT 'admin_refunds.processed_by', COUNT(*)::int FROM public.admin_refunds WHERE deleted_at IS NULL AND processed_by ~* '^[0-9a-f]{8}-[0-9a-f]{4}-'
UNION ALL SELECT 'admin_security_deposits.collected_by', COUNT(*)::int FROM public.admin_security_deposits WHERE deleted_at IS NULL AND collected_by ~* '^[0-9a-f]{8}-[0-9a-f]{4}-';
```

### A3. ESM-Safe Final BOM, Placeholder Mojibake & 404-Guard Snippets
```js
// 1) BOM check (ESM-safe — works with "type": "module" repos!)
import cp from 'node:child_process';
import fs from 'node:fs';
const files = cp.execSync('git diff --name-only HEAD', { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean);
const bom = files.filter((f) => fs.existsSync(f) && fs.readFileSync(f).subarray(0, 3).equals(Buffer.from([0xEF, 0xBB, 0xBF])));
console.log({ FINAL_MODIFIED_COUNT: files.length, FINAL_BOM_FILES: bom });

// 2) Live browser mojibake (incl. placeholder/title/aria-label) + non-404 baseline guard
const MOJI_RE = /(?:â€|â‚¹|ðŸ|Ã—|Â·|âœ|âš|âž|â†|\uFFFD)/g;
const fullText = await page.evaluate(() => {
  const parts = [document.body.innerText];
  for (const el of document.querySelectorAll('input[placeholder], textarea[placeholder], [title], [aria-label]')) {
    for (const attr of ['placeholder', 'title', 'aria-label']) {
      const v = el.getAttribute(attr);
      if (v) parts.push(v);
    }
  }
  return parts.join('\n');
});
const mojiHits = fullText.match(MOJI_RE) || [];
const is404Page = /404\s+This page could not be found/i.test(document.body.innerText);
```
