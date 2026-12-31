# Phase 4 — Application-Wide Feature Overlap, Business Differences and Merge Recommendation Review

## 1. Assignment, Read-Only Boundaries & Authorized Verification Toolkit

Review the supplied application and answer three owner questions in plain **Roman Hinglish** (no Devanagari script): **Kya do jagah se wahi kaam hota hai? Dono jagah hone ka koi business reason hai? Agar combine karein, toh kis user ka kya badlega?** This is a standalone product review. Begin with the current repository, the requested scope, and any requirements the owner supplies.

The unit of review is a **business capability**: a user, service or scheduled process achieves an observable outcome under stated conditions. This includes read-only and aggregate outcomes such as a balance report across many records. A capability may span several screens, entry points or services. Include background and integration capabilities where they deliver or change that outcome.

### Strictly Read-Only Application Rule
Keep the application, its data and external systems strictly read-only. Write only the two review files under `qa_phase4/runs/<run-id>/` specified in §5.
- **Forbidden (never do these):** implement a recommendation, edit app/config/schema code, change a route, consolidate a table, edit permissions, seed/reset records, submit a form, call mutating endpoints (`POST`/`PUT`/`PATCH`/`DELETE`), run migrations, trigger jobs/backups/restores/impersonations/exports, or send external messages (WhatsApp/email/SMS/webhooks).
- A request to continue the review (`next`) authorizes **one** named comparison (or one interrupted discovery step) only. Future implementation requires a separate owner decision and scope. Preserve unrelated work.

### Authorized Live Read-Only Verification Toolkit (Probe-First Rule)
Do **not** skip straight to code-only guessing when live tools exist. Before falling back to static code reading, you are **explicitly authorized and expected** to perform safe, side-effect-free runtime checks:
1. **Effective target safety check first ("local FE URL alone proves nothing"):** Resolve the effective frontend origin, proxied backend URL (`BACKEND_URL` / `NEXT_PUBLIC_API_URL`), DB host/name, cache/queue, and env mode from **non-secret** runtime config metadata before opening authenticated views or running any query. If the target resolves to production, an unapproved remote host, live delivery credentials, or conflicting env signals, set `BLOCKED_ENVIRONMENT` and stay `STATIC_ONLY` — never print or copy secrets.
2. **Runtime & infra discovery:** Check whether local frontend, backend, PostgreSQL, Redis or worker processes/ports are already running (non-secret status and health checks only). Detect disabled/missing optional dependencies (e.g., Redis, scheduler, SMTP, SMS, WhatsApp, S3) and record `INFRA_MODE: FULL | DEGRADED (<deps>)`. **Never kill, restart or reconfigure existing user processes.** If local FE/BE are **NOT running** on a verified local/dev/test target (`target_safety_verified: true`), do not auto-start silently unless the owner explicitly authorized starting local dev servers in the current request — otherwise record `NOT_RUNNING` and ask the owner once: *"Kya main read-only verification ke liye local FE/BE start karoon?"* Never run auto-migrations or seeds when starting servers for Phase 4.
3. **Browser & DevTools (read-only):** Open the running app in the browser, navigate menus/tabs/filters/modals **without submitting**, and inspect rendered headings, exact visible labels (cross-check **both** module locale files and merged/compiled runtime locale bundles), empty/error states, DOM structure, console errors/warnings, host shifts (e.g., `127.0.0.1` vs `localhost`), and DevTools **Network** XHR/fetch requests and responses. Check for active **mocks, MSW, service workers, demo flags or stale cached bundles** before trusting displayed values as live backend proof. If login or MFA is required and no authorized test account is provided, pause and ask the owner once rather than guessing credentials or bypassing auth.
4. **API verification (side-effect-free `GET` only):** Inspect the handler code **plus any middleware/interceptors** first to confirm zero writes (watch out for hidden writes on `GET`: lazy-creating default rows, `last_seen_at` updates, audit logging reads, token rotation, or external probes!). Only then correlate the screen's live Network request/response (or a direct safe `GET` with matching role/tenant/branch/filters, pacing requests so `429` rate limits do not masquerade as auth/business failures).
5. **Database verification (read-only `SELECT` only, dev/test only):** Run sanitized `SELECT` queries (`COUNT(*)`, `GROUP BY`, `EXISTS`, `MIN/MAX` timestamps, distinct `status`/`operation`/`entity_type`, and `information_schema`/`pg_catalog`/`pg_constraint` checks) against the verified local/dev/test database to prove table ownership, constraints, legacy/empty stores, and actual writer presence. Never connect to production or dump customer PII, secrets, `.env` values, tokens, passwords, auth/cookie headers, password-reveal states, browser storage, or unredacted download/export contents — aggregate and sanitize everything.
6. **Prior phase artifacts as clues (read-only cross-reference):** If `qa/Poore_Project_Ke_Confirmed_Bugs_Severity_Fix_Status_Aur_Report_Links.md` or `qa_phase1/` / `qa_phase2/` / `qa_phase3/` runs exist, read them for known `BUG-XXXX`, `IMP-XXXX`, `CONTRACT_MISSING` / `CONTRACT_CONFLICT`, dead toggles and sibling-writer clues — **always verify every claim against current source/runtime/build before relying on it**. Never modify the shared Phase 1–3 bug registry from Phase 4; cross-reference existing IDs in Phase 4's report only.
7. **No environment? Still start cleanly — honestly:** A running environment is not required to begin, **but** skipping an available environment is forbidden. Label every fallback to code-only with the **exact probe result** (e.g., `NOT_RUNNING`, `AUTH_REQUIRED`, `BLOCKED_ENVIRONMENT`, `BLOCKED_BY_INFRA`, `DB_UNREACHABLE`, `TOOL_UNAVAILABLE`). Never invent local or production usage counts from repository references, and clearly state that local/test DB row counts do **not** prove production traffic.

## 2. Build the Verified Capability Inventory Before Comparing Features

### Step 0 — Mandatory Runtime Probe (Before Discovery Claims)
Record a non-secret `runtime_probe` snapshot in both the report and checkpoint JSON before listing candidates:
- `target_safety_verified`: `true` | `false` (resolved effective FE/BE/DB targets confirmed local/dev/test only; if `false`, set `BLOCKED_ENVIRONMENT` and stay `STATIC_ONLY`)
- `infra_mode`: `FULL` | `DEGRADED (<disabled/missing deps, e.g., Redis/Scheduler/SMTP/S3>)` | `UNKNOWN`
- `frontend`: `LIVE_REACHABLE` | `AUTH_REQUIRED` | `NOT_RUNNING` | `BLOCKED_ENVIRONMENT` | `UNAVAILABLE` (safe origin/port if known)
- `backend`: `LIVE_REACHABLE` | `AUTH_REQUIRED` | `NOT_RUNNING` | `BLOCKED_ENVIRONMENT` | `UNAVAILABLE` (safe origin/port & health status)
- `database`: `READ_ONLY_CONNECTED` | `NOT_RUNNING` | `PERMISSION_DENIED` | `BLOCKED_ENVIRONMENT` | `UNAVAILABLE` (non-secret DB name/env label only)
- `browser_devtools`: `USED_READ_ONLY` | `BLOCKED_BY_LOGIN` | `TOOL_UNAVAILABLE` | `NOT_APPLICABLE`
- `mock_or_stale_build_check`: `CONFIRMED_REAL_BACKEND` | `MOCK_OR_MSW_DETECTED` | `STALE_BUILD_SUSPECTED` | `NOT_CHECKED`
- `notes`: exact reason if any layer could not be checked live, or which authorized account/startup step would unlock live proof.

### Discovery & Tracing Steps
1. Record the requested scope, repository roots, branch/commit if available, relevant local changes and unavailable components. Use non-secret identifiers. Cross-check any existing `qa/` & `qa_phase{1,2,3}/` indexes as clues (verify every claim against current build). For a partial checkout or inaccessible service, identify the coverage gap. Never infer an absent capability from a failed search alone.
2. Discover real entry points: navigation and route registrations across supported roles and clients, deep links, settings, conditional tabs, hidden/unlinked routes, commands/APIs, scheduled jobs and external callbacks. Follow actual registrations, redirects, rewrites and call sites. Include plan, tenant, region, platform, version and feature-flag variants where present. Distinguish registered, conditional, redirect-alias, legacy and test/demo-only paths. Check **both** module locale files and merged/compiled locale bundles when mapping visible menu labels. When browser/DevTools is live, confirm whether the link, menu item, tab or control is actually rendered and clickable. An unlinked file alone does not establish user access.
3. Trace each in-scope outcome in both directions: entry point → actor and permission → action and key preconditions → handler/reader → business effect and downstream consumers. Then check registered handlers, jobs and integrations back against the inventory. Treat database entities and relationships as clues to ownership and consumers. Table names and field names alone cannot establish business purpose — confirm actual writers, readers and (when DB is reachable) sanitized row/operation presence.
   **4 Mandatory Overlap-Hunt Sweeps (from Phases 1–3 lessons):**
   - **Sibling-Writer Sweep:** Grep every `INSERT`/`UPDATE`/`DELETE`/service writing to the same table or resource (e.g., two backup engines writing one table, or two endpoints writing different audit tables for the same action).
   - **Policy-Sync / Dead-Toggle Sweep:** For every settings/policy table and feature/env flag, trace which fields are actually read and enforced at runtime vs persisted-only/ignored (e.g., two screens saving password/MFA/grace/maintenance settings where only one drives runtime behavior).
   - **Create/Preview vs Consume/Apply & Single vs Bulk Drift:** Compare paired paths (`validate` vs `redeem`, `single` vs `bulk`, `manual UI` vs `scheduled cron/sweep`, `Entity A` vs `Entity B`) for conflicting rules or missing guards.
   - **Degraded-Infra Honesty Check:** Where `infra_mode` is `DEGRADED`, note whether health/status screens report the disabled dependency honestly rather than implying both paths are live/equal.
4. Group by the user's goal, business object, lifecycle step and outcome. Search synonyms and alternate verbs across module boundaries, including different labels for the same action. Before grouping links to one route, trace the calling context through the handler: defaults, filters, role/tenant scope, mode and return path. Group them only when the effective task is the same; preserve meaningful variants in the inventory. Compare separate implementations of the same outcome even if their components, names or backing stores differ. For partial overlaps, identify the shared step and each feature's unique steps.
   **Pre-`CMP` Real-Only Gate (before allocating a comparison ID):**
   - Read the governing business rule where available and trace **each** proposed path from its actual screen control or trigger through its API caller, handler, decision rules, DB tables/effects and any handoff to another person or service. Give a source anchor per path and name the question supported by that evidence.
   - **Live sanity check (when `runtime_probe` is reachable):** Confirm each UI path's actual rendered presence (or mark redirect/dead/hidden), inspect its read-only Network call/response, and run sanitized `SELECT` checks (`COUNT(*)`, distinct operation/status types, writer presence) so phantom overlaps, empty legacy tables and pure redirect aliases are caught **before** entering `Y`.
   - For suspected user-facing duplicates, identify the same actor, starting conditions and task that either path appears to serve. For shared implementation, identify the repeated business step. For a proposed replacement or retirement, identify the supported contexts that must carry over (e.g., legacy client versus new client); simultaneous access by one user is unnecessary for that question.
   - **Leave outside `Y` (put in Inventory Notes instead):** matching labels/channels/tables/helpers with distinct tasks, pure server/client redirects (e.g., `?view=X` redirecting straight to route `X`), unrendered dead code without an active owner question, or stale build aliases unless two maintained business paths and a concrete owner decision exist.
   - If a path cannot be traced, record a discovery gap and the evidence needed; an explicit owner question may still be tracked as unresolved.
   - Check call direction: if A calls B, B consumes the event from A, or B only displays the result of A, map that sequence as **one workflow**. If B also has an independent entry point, compare only that entry point and its actual purpose (e.g., a "send reminder" button, its delivery worker and its delivery-history screen are three stages; a second independently initiated reminder might warrant comparison).
5. In the report, record each discovered area and its capability IDs, actors, beneficiaries or buyers where relevant, business objects, constraints, source references, runtime verification tag, and candidate comparison IDs (or brief reason why no plausible counterpart was found). Mark unassessed areas explicitly. For each genuine comparison, allocate one stable `CMP-001`-style ID to the pair or related group. Avoid repeated A/B and B/A entries and arbitrary all-pairs comparisons. Shared links need a comparison row only if there is a real owner question about retaining them.
   For three or more features, identify the shared step for each proposed consolidation. A overlaps B and B overlaps C does not establish that A can replace C. Split the comparison when the participants need different decisions.

### Verification Tag on Every Candidate Row
Tag every candidate in both the discovery reply and the saved report index:
- `LIVE_VERIFIED` — UI rendered state + read-only Network/API + sanitized DB check completed (for non-UI jobs: code + scheduler config/logs + DB rows checked).
- `PARTIAL_LIVE` — some live layers verified (e.g., DB/API checked, browser blocked by login); explicitly state what was checked and what was blocked.
- `CODE_ONLY` — no live layer reachable; MUST cite the exact `runtime_probe` reason. Never use `"browser mein dekhna baaki hai"` without that probe reason.

### Review Order & Context Parity
When the owner supplies the application without a role restriction, use application-wide scope. "Start with SuperAdmin" sets the order; "SuperAdmin only" limits the scope. Record the basis for any limit in the report. During discovery, map all in-scope actors once so the owner can see the whole queue. Organize detailed comparisons by the role that can actually perform the task. Follow the owner's role order; when present, start with `SuperAdmin → Admin → Manager`, then list other discovered roles in a stable order. Include public and automated entry points where applicable. Use the project's real names. Show a role with zero candidates as `"inventory checked; no comparison identified"` only after its inventory is assessed.

Start with plausible alternatives available to the same role. Two roles needing access to the same capability is ordinary shared access: list both roles on the capability without creating a duplicate finding. If discovery identifies distinct maintained implementations for the same outcome across roles (or manual UI vs automated job), or the owner asks about a specific pair, put that comparison once in a final cross-role / cross-context group. Explain what each context must retain. Looking up another role to understand a handoff does not start its review.

Before calling two paths duplicates for a user, check whether both are available under the same effective role, tenant/branch, plan and record state. A person who switches roles has two access contexts; a rollout that shows old and new forms to different customers has two variants. Describe those contexts separately. For such variants, a maintenance or retirement question can still be reviewed if supported by evidence.

### First Discovery Handoff
For a fresh run, complete Step 0 (`runtime_probe`), build the inventory (using live read-only UI/API/DB checks wherever reachable), save the report and checkpoint, and give the owner:
- scope, build, and **`runtime_probe` summary** (explicitly stating which live layers were verified vs unavailable and why),
- capability count and role/group order,
- each candidate ID grouped by role with its **verification tag** (`LIVE_VERIFIED` | `PARTIAL_LIVE` | `CODE_ONLY`), visible page/menu name, safe URL (and tab/section when known), and a recognizable one-line owner question. **Never call unassessed discovery items "duplicates"** — clearly label them **suspected overlap candidates to verify**,
- discovery gaps (and if blocked by login or stopped local FE/BE servers, ask the one concrete prerequisite question to unlock live UI+API proof),
- the first named comparison ID.

Stop before starting detailed comparisons (unless the owner explicitly asks to run a specific comparison or live-audit batch immediately). If discovery is interrupted, save the areas checked and the next unassessed area; label the total provisional. If the assessed areas yield no candidates, give that scoped result. When missing code or access could change it, keep discovery incomplete and name what would allow it to resume.

Keep file, table and controller names in **Developer proof** in the report (keep the owner-facing candidate list clean and recognizable). Count capabilities by distinct inventory outcomes; page/file counts describe discovery coverage.

## 3. Compare One Named Candidate (3-Layer Triangulation)

A bare `next` continues the one comparison named in the last handoff. If an explicitly queued ID is unknown, superseded, already assessed or still blocked, report its state (and successor IDs if split) and stop. If new evidence resolves the named blocker, resume that same ID. If discovery was interrupted and the handoff names a runnable inventory step instead of an ID, `next` resumes that step. Save the updated inventory and announce the first eligible ID before starting a comparison. If only a blocker remains, name the missing prerequisite. For routine `next`, finish the current role's runnable comparisons before announcing the first candidate of the next role. Disclose any blocked IDs before moving on and keep them pending. When a previous role's item becomes runnable again, announce its ID at the next handoff before returning to it. Stop after one comparison even at a role boundary. Reopen an assessed ID for a requested recheck, new material evidence or a relevant build change.

For the selected candidate, apply all checks below (triangulating **UI + API/Network + DB/Code** whenever live runtime is available):

- **Show the owner how to find each feature.** In both the saved finding and the owner reply, give a separate walkthrough for each compared path in plain Roman Hinglish. Start with the actual role and portal (or public access), then the safe page URL and the exact visible menu labels in click order from the landing screen. Include any necessary branch, plan, record state, tab, filter or modal. End with the screen heading and what the owner should see there. For a direct-link-only feature, identify the actual entry point. Describe the outcome of a write from its evidence; keep the owner's inspection steps read-only.
- **Use a reproducible address.** Give a clickable full URL when the environment origin and page route are established. Keep non-sensitive query parameters or fragments that select the view. When the origin is unknown, give the exact relative route. For a record-specific URL use a known shareable synthetic record if available; otherwise label the route pattern and explain how to select a permitted record in the UI. Omit sensitive identifiers and tokenized links. If two features share a URL, give both click paths to the distinct controls. For a mobile-only or automatic action with no browser page, give the actual navigation or trigger and where the owner can see its outcome. State any missing access or location evidence. Label each path accurately: `"browser mein dekha (live)"` or `"code se raasta mila; live check nahi ho saka — reason: <exact runtime_probe reason>"`.
- **Triangulate live evidence (when reachable):**
  1. **UI layer (browser/DevTools):** Confirm exact rendered headings, menu visibility, tabs, form fields, buttons, disabled/read-only banners, empty/error states, and relevant console errors/warnings. Open create/edit modals read-only to inspect fields; **do not submit**.
  2. **API / Network layer:** First check handler code to prove reads are side-effect-free. Align role, tenant/branch, filters, date range and record state (for cross-role/version paths, state the differences limiting comparison). Capture sanitized request (method, route, non-secret query) and response (HTTP status, key fields, business meaning of totals/buckets/empty states) on the assessed build. Confirm whether the view is live API-backed, server-rendered, cached, offline or mock/demo-backed (and freshness if known). Two `200` statuses or two empty arrays alone never prove equivalence.
  3. **Database layer (`SELECT` only, local/dev/test only):** Check table ownership, sanitized `COUNT(*)`, distinct `operation`/`status`/`entity_type` values, date spans, and actual writers/readers. State clearly if a table is empty in local DB — do not treat empty local data as proof of zero production usage.
- **Write actions & deliveries (never trigger them):** For any send, retry, payment, impersonation, backup, restore, export job or other write, inspect the request mapping, handler, and **existing attributable read-only evidence** (`audit_logs`, `outbox_events`, delivery/job rows via `SELECT`). Tie runtime evidence to the originating action using a sanitized record or operation reference where available. A matching recipient, timestamp or message on another screen alone cannot prove which path produced it. Report the **last proven step** (`prepared`, `recorded`, `queued`, `handed off`, or `delivered`). If the conclusion needs evidence beyond that step, leave it unresolved.
- **Find the difference that would matter if either path disappeared.** Check access and data scope, states and valid transitions, inputs/defaults/optional fields, writes versus previews, timing, approvals, notifications, billing/audit effects and external consumers where applicable. For partial overlap, say exactly what A can do that B cannot and vice versa. Identical output on one fixture proves only that example. For the shared step, compare applicable business checks and effects on both paths (approval authority, quota, period lock, currency, retry handling, idempotency, event emission). State which material differences the evidence establishes; keep unclear intent as an open question.
- **Distinguish business intent from implementation.** Anchor both paths to repository-relative file/line or symbol and identify the decisive shared or different effect. Cite an approved requirement or explicit owner decision when arguing that two behaviors *should* be interchangeable. Tests and implementation describe current behavior; either can be stale. Use the **exact shared proof-layer taxonomy** across Phases 1–4 (zero layer inflation — e.g., `LIVE_HTTP 200` never proves `LIVE_BROWSER_UI`!):
  `LIVE_BROWSER_UI` · `LIVE_HTTP` · `LIVE_DB_SELECT` *(read-only `SELECT` / `information_schema` / `pg_constraint`)* · `UNIT_MOCKED` *(existing tests read as clues only)* · `STATIC_ONLY` · `BLOCKED_BY_INFRA` · `BLOCKED_ENVIRONMENT` · `unknown`.
  Where intent is missing or conflicting across specs/code, classify **`CONTRACT_MISSING`** or **`CONTRACT_CONFLICT`** (matching Phases 1–3). If sources disagree (e.g., UI copy says enforced, code says persisted-only; merged locale bundle differs from module locale; or DTO exists while local DB table is empty), highlight the disagreement and its impact on the decision. Never blur static trace with live observation.
- **Mandatory Field-by-Field UI + API Response + DB Side-by-Side Diff Table (No "Looks Similar" Guessing):**
  For **every** assessed comparison, build a **complete** side-by-side table covering **every** relevant UI field/input/default/required rule/column/filter/tab/action button, **every** API request param & response JSON key (actual sanitized live value/type + business meaning when `LIVE_HTTP` runs), and **every** DB table/column/constraint/row count & runtime reader (no `"etc."` or `"baaki sab same"`):

  | Layer | Field / Control / API Key / Rule | Path A (UI label, API key, DB col, value/behavior) | Path B (UI label, API key, DB col, value/behavior) | Match? (`EXACT` / `DIFF` / `A_ONLY` / `B_ONLY` / `UNVERIFIED`) |
  |---|---|---|---|---|

  End the table with the exact tally: **`Match Summary: Exact: e | Diff: d | A-Only: a | B-Only: b | Unverified: u`**.
  - **Hard Duplicate Proof Rule:** Never label a pair **`EXACT_DUPLICATE`** unless `Diff = 0`, `A-Only = 0`, `B-Only = 0`, and `Unverified = 0` for all material UI, API, rule, and DB/effect items! Even one real differing field, missing filter, extra action, differing API response meaning, or unverified layer disqualifies `EXACT_DUPLICATE`.

- **Check what could disprove a merge (including the 6 proven SaaS divergence traps).** Pick realistic divergence cases and trace both paths:
  1. `NULL` optional fields vs explicit `0` / `false` (e.g., free/trial record with `NULL` price vs `0`).
  2. Soft-deleted, archived, or historical parent records (FK/visibility/audit-join behavior).
  3. Date-only `YYYY-MM-DD` UTC vs tenant-TZ off-by-one, month-end/Jan-31, leap-day, or overnight wraps.
  4. Currency, minor-unit vs major-unit rounding, `intra` vs `inter` tax, or inclusive vs exclusive totals.
  5. Cache invalidation / stale snapshot / alternate output format parity (e.g., `?format=rag` PII redaction, CSV/PDF exports).
  6. Enforced vs persisted-only ("dead toggle") policy fields, and fail-open vs fail-closed behavior when a security env var is unset.
  A shared handler may branch by caller or configuration. If external callers, actual production usage or maintenance cost are unknown, label them unknown; do not invent usage, savings or percentages.
- **Check what must survive a proposed consolidation.** Inspect known role-specific access, saved links, redirects, mobile/offline callers, public API contracts, history, reporting and integrations relevant to the change. If the proposal affects stored data, identify record ownership, keys and historical readers on each side. Explain whether existing data can stay in place and what compatibility, backfill or rollback question remains. Table count alone cannot establish effort.

Use these examples as comparison questions. Create a candidate from actual project paths; an example alone supplies neither a finding nor a reason to add a checklist item.

| Looks similar | Decisive question |
|---|---|
| Sidebar and dashboard both open "Create invoice" | Do both links resolve to the same action with the same defaults and context? A shortcut can be valuable even when it shares an implementation. |
| Two portals both offer "Plans" | Who buys what from whom? A platform subscription sold to an organization and a membership sold to its customer can have independent prices, terms and owners. |
| Expense submission and approval show the same fields | Which actor may perform each transition? Would combining them weaken separation of duties? |
| Profile and sign-in both store "email" | Can the contact address and sign-in identity change independently? Who verifies each change? Shared field names do not justify moving or deleting data. |
| Two reports show the same total today | Do date windows, branch scope, currency, historical snapshots or reconciliation rules differ? Can the totals legitimately diverge tomorrow? |
| Two audit logs show the same columns and first page, or both are empty | For the same role, branch and date range, trace which event types and tables each view includes, who writes to each table, how far back it goes, what fields mean and which details or exports exist. Matching samples alone leave equivalence unresolved. |
| Single-entry and bulk import create the same record | Do batch validation, partial failures, audit events or downstream contracts give each path a distinct purpose? |
| Old and new screens, or mobile and web, appear equivalent | Which versions, flags, clients or existing links still depend on each? A hidden route may remain a supported entry point. |
| An automatic reminder and a "Send reminder" button can send the same message | Is the button a supported recovery step after delivery fails, an intentional resend, or an alternative for the same pending reminder? Trace when each is available and what happens to the original delivery record. |
| Three screens offer WhatsApp | Who selects the recipients, what business event and message are involved, and does each path open a manual link, record a batch, or deliver a notification? A common delivery channel alone stays outside `Y`. Compare only paths with an evidenced common task. |
| The same role sees five similar fields on two Add Locker forms | Trace what each field means, where its value comes from, its default, when it is required or editable, and what the submit handler does with it. Does each path create an available locker in the same branch, or does one save a draft or approval request? Compare any unique input or outcome a user would lose. |

## 4. Give One Decision Per Comparison

Start every assessed comparison with:
1. A **Verification Basis** badge: `VERIFIED_LIVE` (UI + API/Network + DB/Code checked) | `VERIFIED_CODE_AND_DB` (code + `SELECT`-only DB checked; UI blocked/unavailable) | `VERIFIED_CODE_AND_API` (code + read-only API checked) | `CODE_ONLY_BLOCKED_BY_RUNTIME` (state exact `runtime_probe` reason).
2. An exact **`OVERLAP_CLASS`** label (never loosely say "duplicate"!):
   - `SAME_FEATURE_TWO_ROUTES` — literally one feature/handler reached via two links, tabs, redirects or shortcuts.
   - `EXACT_DUPLICATE` — distinct maintained paths where **all** material UI fields, API request/response keys & meaning, rules, and final DB/audit effects match (`Diff: 0 | A-Only: 0 | B-Only: 0 | Unverified: 0`); either can replace the other with zero loss.
   - `PARTIAL_OVERLAP` — only specific fields/steps overlap; A has `A_ONLY` and/or B has `B_ONLY` capabilities that would be lost on naive removal.
   - `CONFLICTING_COPY_OR_DEAD_TOGGLE` — same concept/policy saved in multiple stores with diverging values/rules, where only one copy (or neither!) is enforced at runtime.
   - `DIFFERENT_TASKS` — matched only by label/channel/table/helper; actual business tasks/outcomes differ.
   - `EVIDENCE_INCOMPLETE` — missing live UI/API/DB/owner fact could flip the class.
3. A plain **Roman Hinglish conclusion** for the assessed role and conditions matching the `OVERLAP_CLASS` above. For a claim of replacement (`EXACT_DUPLICATE` or `SAME_FEATURE_TWO_ROUTES`), prove it with the Field-by-Field Diff Table tally. If replacement works in only one direction, name the extra capability and the users who need it. If a missing fact could reverse the verdict, report `EVIDENCE_INCOMPLETE` / `Owner decision or evidence needed`. In the owner reply give the decisive example from A and B plus the Match Summary count; keep full field mappings and sanitized proof in the report.

| Recommendation | Evidence needed |
|---|---|
| **Keep both** | Identify the distinct actor, business outcome, lifecycle step, access requirement or supported context that would be lost. For an intentional shortcut, record its navigation purpose. |
| **Keep both entry points; consider sharing implementation** | Identify genuinely repeated implementation and the common behavior, plus the differences that must be preserved. Cite the applicable architecture rule and permitted owner before recommending extraction. If isolation is intentional (e.g., feature-local business logic with shared infrastructure only), keep the local implementations. If the entry points already share the same implementation, record that fact and recommend keeping them as they are. |
| **Merge candidate for owner review** | Show distinct maintained paths serving the same contracted goal, with evidence for both. Name the proposed surviving behavior, why consolidation helps, capabilities and callers to preserve, and any remaining implementation risk. If only a substep is interchangeable, limit the proposal to that substep. |
| **Retirement candidate for owner review** | Consider only within an identified overlap. Name the supported replacement, show it covers each still-required outcome and caller, and cite affirmative lifecycle or usage evidence covering supported clients. Explain continuity for saved links, integrations and historical records, and how access could be restored. If usage or replacement coverage is uncertain, record the question. Removal requires separate owner approval. |
| **Owner decision or evidence needed** | Name the exact uncertainty and the evidence or answer that would change the outcome. Ask a single concrete question when the owner can settle it. A potentially material unknown about permissions, history, workflow or business intent belongs here. |

For example: *"Kya branch contact email aur login email alag rakhna supported hai? Haan hua toh dono fields ka purpose alag hai. Agar dono hamesha same verified identity honi chahiye, toh unke update flows compare karne honge."* Avoid generic *"merge kar doon?"* questions. A recommendation is a product/design finding — exclude overlap suggestions from confirmed bug counts. If inspecting a path incidentally reveals an apparent defect (e.g., table name mismatch, non-enforced policy flag, dead unlinked route, encoding issue, missing `CHECK`/column, locale mismatch), add an **"Observations for follow-up"** section in the same report with path, observed/code-traced behavior, evidence, existing Phase 1–3 `BUG-XXXX` / `IMP-XXXX` link (if already tracked in `qa/Poore_Project_Ke_Confirmed_Bugs_Severity_Fix_Status_Aur_Report_Links.md`), and what needs verification. Leave bug registration, `IMP-XXXX` allocation and repair to Phase 1/2/3 or a separate authorized task.

If a comparison reveals an explicit `CONTRACT_MISSING` or `CONTRACT_CONFLICT` (e.g., two screens implement conflicting discount caps or policy defaults with no signed-off rule), record the contract status alongside **`Owner decision or evidence needed`** so Phases 1–3 stay aligned.

## 5. Save the Result, Schema v4 Checkpoint & Owner Reply

Under `qa_phase4/runs/<run-id>/`, maintain only these two files. Use a distinct run ID for a fresh scope or independent review.

1. **`Poore_Project_Ke_Similar_Features_Unke_Business_Differences_Aur_Merge_Recommendations.md`** — the owner's single reading file. At the top put the scope/build, **`runtime_probe` summary table**, discovery reach, verification breakdown (`LIVE_VERIFIED` / `PARTIAL_LIVE` / `CODE_ONLY`), progress (`X/Y`) and next named step. Include the capability inventory and one checklist row per active comparison: ID, reporting group, feature names, verification tag, review status, recommendation or pending question. Give each active ID exactly one reporting group; link the same ID from other relevant roles without counting it again. Use `[x] ASSESSED` (review complete), `[ ] ◐ PARTIAL` (started), `[ ] ⛔ BLOCKED` (include missing evidence), `[ ] UNSTARTED` (queued). A tick describes review progress; show the merge/keep decision and any owner approval separately. Start each reviewed comparison with one short Hinglish row: `Path A | Path B | Shared kya | Alag kya | User par asar | OVERLAP_CLASS | Faisla`, plus its **Verification Basis** badge and the **Field-by-Field UI + API + DB Diff Table** with its `Match Summary` count. Under the table, include the §3 walkthroughs, sanitized UI/API/DB evidence summary, decisive divergence test, and who would gain or lose what. For a proposed merge, name the behavior that must remain available and which user's steps would change. Record `assessed_on_build` for each completed comparison (commit/version plus relevant local changes as assessed). Put code references, full sanitized API JSON shapes, `SELECT` aggregates and technical evidence at the end under **Developer proof**. Name all paths when a group has more than two. Group the final summary by recommendation. Keep prior decisions and superseded evidence identifiable when a finding changes.
2. **`Feature_Overlap_Review_Kahan_Ruka_Pending_Decisions_Aur_Agla_Comparison.json`** — store the state using the keys below. For each active ID, `comparisons` maps its ID to one execution state (`UNSTARTED` | `PARTIAL` | `BLOCKED` | `ASSESSED`); `verification_by_cmp` maps its ID to its verification basis (`LIVE_VERIFIED` | `PARTIAL_LIVE` | `CODE_ONLY` | `UNVERIFIED`); `overlap_class_by_cmp` maps assessed IDs to `SAME_FEATURE_TWO_ROUTES` | `EXACT_DUPLICATE` | `PARTIAL_OVERLAP` | `CONFLICTING_COPY_OR_DEAD_TOGGLE` | `DIFFERENT_TASKS` | `EVIDENCE_INCOMPLETE` (omit or set `null` while unstarted); `pending_questions` maps IDs to owner questions. Use the report's group assignment for each ID. Derive counts from active states to avoid a second editable tally.

```json
{
  "schema_version": 4,
  "revision": 1,
  "run_id": "<run-id>",
  "repository": "<repository identity>",
  "scope": "<authorized scope>",
  "build": "<commit or version and relevant local changes>",
  "report_path": "Poore_Project_Ke_Similar_Features_Unke_Business_Differences_Aur_Merge_Recommendations.md",
  "runtime_probe": {
    "target_safety_verified": false,
    "infra_mode": "UNKNOWN",
    "frontend": "NOT_CHECKED",
    "backend": "NOT_CHECKED",
    "database": "NOT_CHECKED",
    "browser_devtools": "NOT_CHECKED",
    "mock_or_stale_build_check": "NOT_CHECKED",
    "checked_at_utc": "<ISO-8601 UTC>",
    "notes": ""
  },
  "discovery_state": "IN_PROGRESS",
  "discovery_gaps": [],
  "review_group_order": [],
  "current_review_group": null,
  "current_cmp_id": null,
  "next_cmp_id": null,
  "next_step": "Run runtime probe and inventory registered entry points",
  "comparisons": {},
  "verification_by_cmp": {},
  "overlap_class_by_cmp": {},
  "superseded_comparisons": {},
  "pending_questions": {},
  "updated_at_utc": "<ISO-8601 UTC>"
}
```

At each discovery-area or comparison milestone (including after tracing one side), and before every handoff, save the evidence and completed substep in the report. Then validate and atomically replace the checkpoint with the next revision. While work is partial, keep `current_cmp_id` on that ID and make `next_step` the exact unfinished check (path/role, layer to inspect, expected evidence). Set `next_cmp_id` to that same ID when it is next to resume, or to the next announced eligible ID when moving on. Use `null` when no comparison is eligible.

Before the first handoff as well as on resume, check the saved JSON against the checkpoint keys and version above. Recompute the group and overall progress from saved active IDs and use the same final line in the report and owner reply. On resume, read JSON → report → current repository/build (including relevant local changes) → re-verify `runtime_probe` if previously offline/stale. Reconcile IDs, counts and the next step from saved evidence before continuing. For older checkpoints (`schema_version` 2 or 3), preserve existing comparison IDs, outcomes and equivalent fields, derive groups from the inventory, reconstruct missing state from the report, and populate `runtime_probe` and `verification_by_cmp` additively on the next run. If a material source, role entitlement, policy, dependency or caller has changed since `assessed_on_build`, keep the old verdict as history and reopen the same ID as `PARTIAL` (or `BLOCKED` if required evidence is unavailable). Update counts before reporting current-build progress. If a legacy row's build is unknown, label it unknown and verify its evidence before relying on it. If several unfinished runs match, identify the intended run with the owner before writing.

**Counting rule.** `Y` is the number of unique active comparison IDs in scope. Assign each exactly one execution state: `UNSTARTED`, `PARTIAL` (work remains and can proceed), `BLOCKED` (missing evidence prevents assessing a material behavior), or `ASSESSED` (each path traced and recommendation recorded). `X = ASSESSED`; `remaining = unstarted + partial + blocked = Y − X`. When the behavior is established and only the owner's preferred policy or product decision remains, count the assessment once and list the pending decision separately. An unanswered question cannot stand in for missing implementation evidence. Retries and owner answers update the same ID. An assessed comparison that establishes distinct purposes stays in `X` and `Y` as `Keep both`; the owner should be able to find that answer again. Two queue entries that describe the very same comparison count once: keep the canonical ID, map the redundant ID to it in `superseded_comparisons`, and carry forward its evidence and open questions. Missing evidence keeps a candidate outstanding. On a split, remove the old ID from `comparisons` and record its successor IDs in `superseded_comparisons` (e.g. `"CMP-003": ["CMP-008", "CMP-009"]`). Retain the original finding as history, reconcile outstanding questions, `verification_by_cmp`, and checkpoint pointers to the active IDs, and count only active IDs. Record `old → new Y` and reason for any scope or inventory change. `0/0` describes the surveyed scope only.

**Owner reply.** Use plain **Roman Hinglish** (no Devanagari).
- For **discovery**, give the `runtime_probe` summary + inventory update from §2 (with verification tag on every candidate).
- For a **comparison**, lead with the **Verification Basis** badge, name the features, say what each one does, and include both §3 walkthroughs directly in the reply (preserving exact on-screen labels). Mention briefly what was confirmed live (UI/API/DB) vs traced from code only.
- For **blocked work**, lead with what is missing and which conclusion it prevents.
- Give the verdict, its reason in terms of the user's work, who is affected, and one report link for Developer proof. For an unresolved decision say what each answer would change.
- End with: `group <role or final cross-role group> assessed x/y | overall assessed X/Y | remaining N | blocked B | owner decisions Q | discovery gaps G | next: <ID/action or none>`. Compute `x/y` from IDs assigned to the named group and `X/Y` from all unique active IDs. During initial discovery use `group discovery` until the order is known. Mark `Y` provisional when discovery is incomplete. At closeout reconcile each in-scope role or non-human group with its surveyed entry points, inventory gaps and active comparison IDs. The sum of group numerators and denominators must match the overall counts. If `X = Y` while an area is unassessed, say `"saare identified comparisons review hue; <area> ki discovery baaki hai."` Keep the conclusion scoped to the assessed build.

**Closeout Reconciliation Check:** Before declaring a run complete (or switching AIs), verify: (a) `git status --short` shows zero edits to app/config/schema files (only `qa_phase4/runs/<run-id>/` touched), (b) no secrets/tokens/cookies/PII leaked into the report or JSON, (c) sum of group `x/y` equals overall `X/Y`, (d) no temporary browser sessions or owner-supplied secrets were stored, and (e) `schema_version: 4` JSON validates cleanly.

### AI Handoff & Resume Protocol (Jab AI / Chat Change Ho)
1. Read in order: (1) `Feature_Overlap_Review_Kahan_Ruka_Pending_Decisions_Aur_Agla_Comparison.json`, (2) `Poore_Project_Ke_Similar_Features_Unke_Business_Differences_Aur_Merge_Recommendations.md`, (3) `git status --short` + branch/commit vs `build`, (4) re-check `runtime_probe` if previously offline or stale.
2. Reconcile `X/Y`, `verification_by_cmp`, `superseded_comparisons` and `pending_questions` from saved evidence. Never redo `ASSESSED` comparisons blindly unless a material source/policy/role/build change occurred.
3. Send a brief Roman Hinglish handoff status (kitne `ASSESSED`/`PARTIAL`/`BLOCKED`/`UNSTARTED`, `runtime_probe` state, aur exact next ID) before executing the authorized step.

### Quick Copy-Paste Owner Instructions
- **Fresh Discovery (probe-first, read-only):** `"Phase 4: Step 0 runtime_probe (target safety + INFRA_MODE + FE/BE/DB/browser) run karo aur read-only live-verified capability inventory + candidate queue banao. Scope: <app ya role>. Pehla CMP ID batao aur ruk jao."`
- **Next Comparison:** `"next"` *(sirf announced single `CMP-ID` ka UI+API+DB+code comparison)*
- **Live Re-Verify Code-Only Item:** `"Phase 4: <CMP-ID> ko live browser + DevTools + SELECT-only DB se dobara verify karke update karo; koi write mat karna."`
- **Resume / AI Switch:** `"Phase 4 Resume: checkpoint JSON, report, git status aur runtime_probe padhkar reconcile karo, short status do aur next authorized ID continue karo."`

**Start:** On a fresh request, run Step 0 (`runtime_probe` incl. `target_safety_verified` & `infra_mode`), perform live-verified discovery (within strict read-only limits) and send the first owner update. When resuming, read the two saved files, check `runtime_probe` if needed, and follow the authorized named step.
