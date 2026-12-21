# Manager End-to-End Testing Flow (Phase-Wise Master Playbook)

> **Purpose:** Complete, zero-gap, dependency-ordered testing playbook for **100% of Manager** (all **8 Business Domain Containers**, **36 Leaf UI Pages** + `manager_navigation` shell, **all Modals/Dialogs/Filters/Pagination/Exports**, **Admin → Manager Provisioning Handoff**, **Manager → Admin Cross-Portal Sync**, **UI Geometry/Button Shape/Spacing**, and **Mobile/Tablet/Desktop Responsiveness**) — usable by both **Human QA** and **Autonomous AI Agents** as the final sign-off gate before client delivery.
> **Base URLs:**
> - Frontend: `http://localhost:3000/manager/...` (rewritten to `/frontend_manager/...`)
> - Backend API: `/api/v1/manager/...` (Auth: `/api/auth/login`)
> - Admin Prerequisite API: `/api/v1/admin/...`

---

## Pre-Flight Checklist (Before Phase 0)
- [ ] Backend and Frontend production/dev servers running (`http://localhost:3000` reachable, `NEXT_PUBLIC_FRONTEND_DEMO_MODE=false`, PostgreSQL healthy; note **`REDIS_ENABLED=false` is the current local baseline** — Redis **5.0+ / 7+** is required for live outbox `XADD` Streams and concurrent `SETNX` lease locking during staging/host runtime verification; legacy Windows Redis `3.0.504` returns `ERR unknown command 'XADD'`).
- [ ] PostgreSQL `library_os_master` synced via `npm --prefix backend run db:migrate` (**`171/171`** master runtime migrations applied, `173` tables, including `AdminCoreSyncEnumAndPartialIndexes1796600000041` & `ManagerCoreReconcileFreshSchemaDrift1796600000050`).
- [ ] `library_os_test` verified: **`ADMIN_ENUM_DRIFTS_REMAINING=0`** (all `34 + 3` `admin_*` enum columns aligned, `admin_referral_payout_vouchers_mode_enum` created, 10 missing Manager/core columns added, 3 legacy rows mapped: `WORKING→ACTIVE`, `SUBMITTED→PENDING_APPROVAL`, `PENDING→PENDING_APPROVAL`). Note: `library_os_test` has `97/173` tables (old snapshot missing mostly `superadmin_*` + 4 tables: `admin_library_pricing_rules`, `admin_locker_policies`, `admin_member_waivers`, `branch_manager_assignments`); use a **fresh disposable DB** with `db:migrate` for full `superadmin` + `manager` isolated testing.
- [ ] Static/build/unit baseline verified: `NEXT_BUILD=0` (all 37 Manager routes compiled in Next.js `14.2.35`), `FE_TSC=0`, `BE_TSC=0`, `BE_ESLINT=0`, `MIG_TEST=0 (2/2)`, `SQL_PARITY=0 (3/3)`, `api.test.ts` + `auth.test.ts` (`7/7` verifying `credentials: 'include'`, `X-CSRF-Token`, `Accept-Language`, `Idempotency-Key`).
- [ ] Dependency baseline verified (`@nestjs/swagger@11.4.8` aligned with `@nestjs/common@11.2.12`, `@nestjs/config@4.0.4`, `zod@4.6.7`; `npm --prefix backend audit --omit=dev` → `0 vulnerabilities`).
- [ ] **Safety Warning:** Never set `E2E_LIVE_MANAGER=1` against a real/dev database containing user data — `backend-e2e/conftest.py` invokes `backend-e2e/scripts/reset_test_db.mjs`. Use an isolated `library_os_test` DB only.
- [ ] Browser storage cleared before starting fresh cross-portal login tests; real browser (`chrome-devtools-mcp` / Playwright) ready with Console, Network, and Mobile Device Emulation (`375×812`, `768×1024`, `1024×768`, `1440×900`) enabled.

---

## Strict Pass/Fail Gates (Enforced on Every Step)

1. **Network & Silent UI/Envelope Gate:** Zero unexpected `4xx`/`5xx` responses (`400 VALIDATION.DTO.FAILED`, `401`, `403`, `404`, `500 SYSTEM.REQUEST.FAILED`, `501`), AND even when HTTP returns `200`/`304`, verify `document.querySelectorAll('[role="alert"]')` and error toasts (`[data-sonner-toast]`) show **zero** `"Failed to load..."`, `"Unexpected response..."`, or `"Service Error"` banners.
2. **Console & Null-Safety Gate:** Zero uncaught JS exceptions, `TypeError`s (including `.toLowerCase()` or `.toLocaleString()` on nullable fields during search/render), or `IntlError: MISSING_MESSAGE` — **re-check console after opening every modal and submitting every mutation**.
3. **Reload Persistence & Clean `isDirty` Reset Gate:** Every `POST` / `PUT` / `PATCH` / `DELETE` mutation must be verified after a **full page reload (`F5`)** — confirm zero spurious `beforeunload` ("unsaved changes") prompt fires after saving, and saved data reloads directly from PostgreSQL (never reverting to client defaults or RAM state).
4. **Search, Filter, Sort, Combobox, Refresh & Pagination Gate:** On every list/table screen, test search typing (including rows with nullable fields), `SearchableCombobox` open/search/select/clear, shift/status filters, **Refresh** button re-fetch, and `<ManagerTablePagination>` Next/Prev + page-size switching.
5. **Negative, Boundary, Length, Focus & Conflict Validation Gate:** On every form/modal, test empty required submits (Submit buttons stay clickable — never silently disabled — on `members_new_admission`, `finance_collect_fee`, `settings_security?tab=password`, `seats_matrix` quick-assign, and toast-validated modals so clicking Submit **smoothly scrolls `block: 'center'` & focuses the topmost missing/invalid field**, including `SearchableCombobox` danger ring, hidden-input shift cards, and multi-tab `Edit Member` tab auto-switching), invalid formats (bad phone, email, negative/zero fee/expense/fine/deduction amount, mismatched passwords, invalid QR/CSV), **realistic long inputs (`> 35` chars email/name)**, and conflict states (`409` duplicate seat/locker/code, over-deduction/over-refund `400`, swapping same seat) — verify inline/toast errors surface cleanly without crashing.
6. **Currency & Identity Gate:** Monetary amounts match minor-unit conversion (`₹1,500` → `₹1,500.00`, never `₹15.00`); header/profile/logout display real authenticated Manager name, email, and branch (never `"Ram"`, `"manager@library.com"`, or `"Main Branch"`).
7. **Live Copy, Live Options & Encoding Gate:** Zero stale `"demo only"`, `"contract not supplied"`, or `"host mutation contract"` blockers; zero preset seat/locker/plan/shift fallbacks when DB options exist; and **zero UTF-8 mojibake/gibberish text (`âˆ’ ₹35.00`, `â€”`, `â€“`, `â€¢`, `Â·`, `â†—`, `â€º`, `\uFFFD`)** across summaries, dropdowns, modals, or tables.
8. **1:1 Ownership, Branch Scope Isolation & Idempotency Gate:** All write requests (`POST`, `PATCH`, `PUT`, `DELETE`) target strictly the module's own `/api/v1/manager/...` endpoints with a strict **UUIDv4 `Idempotency-Key`** header (zero client RAM/`localStorage` fallbacks); replaying the same key+payload returns `X-Cache: IDEMPOTENCY_HIT`, changed payload returns `409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`, and attempting to read/mutate a sibling branch returns `403`/fails closed.
9. **Bilingual (`en` / `hi`) Localization, Pagination & Timezone Gate:** Toggling language updates module headings, table headers, pagination labels, modals, and status badges cleanly in both `en` and `hi` (Roman Hinglish backend locales) with zero raw keys; empty lists return canonical `PaginationMeta` with **`totalPages: 0`**; date/overdue/attendance/settlement defaults follow the library's configured `libraries.timezone` (never server UTC `CURRENT_DATE`); exported CSV cells starting with `=`, `+`, `-`, `@`, `\t`, `\r` are formula-neutralized.
10. **Audit Logs, Registered Outbox & `?format=rag` PII Gate:** Critical mutations persist transactional rows in `public.audit_logs` with real `actor_id` and registered `public.outbox_events` (from `src/core/event-registry.constants.ts`); `?format=rag` responses redact sensitive PII/credentials (`phone`, `email`, `wifiPassword`, `qrPayload`, `secretRef`, `libraryId`).
11. **UI Geometry, Button Shapes, Alignment & Component Spacing Gate:**
    - Action buttons share consistent height & corner radius (`rounded-xl`/`rounded-lg`), aligned vertical baselines, `whitespace-nowrap` on horizontal table action labels, and visible gap (`>= 6px–12px`) between adjacent buttons/pills/cards (zero touching borders or clipped icons).
    - Submit buttons show disabled/loading state while mutating; modals remain within `max-h-[90vh]` with internal scrolling and working Close (`X`) / `Escape` dismissal.
12. **Responsive Mobile (`375×812`), Tablet (`768×1024`), Small Laptop (`1024×768`) & Error Boundary Gate:**
    - Zero horizontal page overflow (`document.documentElement.scrollWidth <= window.innerWidth`) on mobile, tablet, and desktop — critical for desk Managers using Mobile/Tablet for **QR Scanner**, **Attendance**, **Collect Fee**, **Seats Matrix**, **Lockers**, and **Daily Settlement**.
    - Wide tables scroll inside `overflow-x-auto` card containers; simulated `500`/offline errors render `role="alert"` fallback + working **Retry** (`loading.tsx`, `error.tsx`, `not-found.tsx`).

---

## Phase 0: Superadmin + Admin Prerequisites, Manager Handoff & Branch Isolation (Mandatory)

> **Execution Rule:** Manager is branch-scoped and depends on **Library, Branch, Shifts, Seats, Lockers, Plans, Coupons, Notices, WhatsApp Templates, Assets**, and **Branch Manager Credentials** provisioned in Superadmin & Admin.

| Step | Portal / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 0.1 | **Superadmin & Admin Baseline** | `/superadmin/...` & `/admin/...` | `/api/v1/superadmin/...`, `/api/v1/admin/...` | Complete Phase 0–3 of `ADMIN_E2E_TESTING_FLOW.md`: active Library + Subscription + Branch (`Main Campus`) + Shifts (`Morning`, `Evening`) + Seats (`1`–`5`) + Membership Plan (`Full Day AC`) + Coupon (`E2E20`). | [ ] |
| 0.2 | **Admin Creates Notices, Templates & Assets** | `/admin/admin_communication/communication_notices`, `communication_whatsapp_templates`, `/admin/admin_assets/assets_register` | `POST /api/v1/admin/communication/notices`, `.../whatsapp/templates`, `/api/v1/admin/assets` | Create at least 1 Admin Notice, 1 WhatsApp Template, and 1 Branch Asset (`Main Campus`, e.g. `Dell Monitor`) so Manager can view/use them downstream. | [ ] |
| 0.3 | **Admin Provisions & Resets Branch Manager (`public.admin_staff` Sync)** | `http://localhost:3000/admin/admin_staff/staff_directory?view=add` | `POST /api/v1/admin/staff_users`<br>`POST /api/v1/admin/staff_users/:id/reset-password` | Test **both** provisioning modes on `?view=add`: (a) auto-generated temporary password (`is_temporary_password=true`) AND (b) **Manual Password** option (`>= 8` chars) creating Branch Managers (`e2e_mgr_01`, branch `Main Campus`). Also confirm any Superadmin/seeded `manager` appears in `staff_directory`, test **Reset Password** (`POST .../:id/reset-password` auto & manual, with & without `requirePasswordChange`), and verify login for both. | [ ] |
| 0.4 | **Manager First Login & Forced Password Reset** | `http://localhost:3000/auth/login` → `/manager/manager_settings/settings_security?tab=password&forcePasswordReset=1` | `POST /api/auth/login` → `PATCH /api/v1/manager/settings/security/password` | Sign out of Admin. Verify `/auth/login` inputs start **empty** with placeholders (zero auto-prefill) and switching role tabs preserves entered email. **Negative:** wrong temp password rejected safely; clicking **Update Password** with weak/mismatched password focuses exact field (`#currentPassword`/`#newPassword`/`#confirmPassword`). **Positive:** sign in with temp password (`mustChangePassword: true`) → redirect to forced password reset → submit current + new + confirm password (`200 OK`) → sign out & re-login with new password (`mustChangePassword: false`). | [ ] |
| 0.4A | **Refresh Token Rotation, Logout & Role-Scoped Concurrent Sessions** | `http://localhost:3000/auth/login` + Browser `localStorage` | `POST /api/auth/refresh`<br>`POST /api/auth/logout`<br>`GET /api/v1/manager/dashboard/overview` | Verify Manager login stores isolated `auth_token_manager` / `refresh_token_manager` keys so Admin, Superadmin, and Manager stay signed in simultaneously in one browser. **Negative:** sending `refreshToken` as Bearer to `/api/v1/manager/...` returns `401`; replaying a rotated `refreshToken` returns `401`. **Positive:** `POST /api/auth/refresh` rotates tokens silently; `POST /api/auth/logout` clears only Manager keys and revokes DB session. | [ ] |
| 0.5 | **Manager Dashboard Overview Baseline** | `http://localhost:3000/manager/manager_dashboard/dashboard_overview` | `GET /api/v1/manager/navigation/profile`<br>`GET /api/v1/manager/dashboard/overview`<br>`GET /api/v1/manager/dashboard/kpis`<br>`GET /api/v1/manager/dashboard/recent-activity`<br>`GET /api/v1/manager/dashboard/occupancy-summary`<br>`GET /api/v1/manager/dashboard/quick-stats` | Verify `200 OK` across all overview endpoints (zero `401`/`403`/`500`, zero console errors). Header displays real Manager name, email, and branch (NOT `"Ram"` / `"manager@library.com"` / `"Main Branch"`), and Cash Drawer card reflects DB settlement totals. | [ ] |
| 0.6 | **Branch Scope Isolation Negative Probe** | DevTools / API Request (`?branchId=<other_branch_id>`) | `/api/v1/manager/members/directory`, `/api/v1/manager/finance/collect-fee` | Using Branch A Manager JWT, attempt reading/mutating a different branch's `branchId` → confirm backend enforces assigned branch scope (`403` / zero cross-branch data leak). | [ ] |

---

## Phase 0.5: Manager Shell, Sidebar, Theme & Component Verification (`manager_navigation/navigation`)

| Step | Feature / Control | Target File / Scope | What to Test & Expected Result | Status |
|---|---|---|---|---|
| 0.5.1 | **Sidebar Default Expansion & Collapse** | `ManagerNavigationNavigationSidebar.tsx` | At desktop (`1440×900`), verify sidebar starts horizontally expanded; toggle collapse/expand and test sidebar search (`ManagerNavigationSidebarSearch.tsx`). | [ ] |
| 0.5.2 | **Mobile Sidebar Drawer (`375px`)** | `<= 767px` viewport | Open mobile menu button, navigate between modules, verify drawer auto-closes on navigation and closes via `Escape`/backdrop with zero page horizontal scroll. | [ ] |
| 0.5.3 | **Profile Menu & Logout Modal** | `ManagerNavigationNavigationHeader.tsx`, `ManagerNavigationSidebarLogoutModal.tsx` | Verify real Manager name & email in dropdown and Logout modal; confirm `Cancel` vs `Log out` button alignment/spacing (`>= 8px`) and `Cancel` keeps session active. | [ ] |
| 0.5.4 | **Light / Dark Theme Toggle** | `ThemeProvider` (`ThemeToggle`) | Toggle Light ↔ Dark mode across cards, tables, and modals; verify high-contrast text (`rgb(15, 23, 42)` on `rgb(248, 250, 252)` in Light Mode, `rgb(255, 255, 255)` on `rgb(3, 7, 18)` in Dark Mode — zero white-on-white headings). | [ ] |
| 0.5.5 | **Domain Root Redirects (`8` domains)** | `/manager`, `/manager/manager_<domain>` | Verify `/manager` and all 8 business domain roots resolve cleanly to their primary leaf pages without 404. | [ ] |
| 0.5.6 | **Header Notification Bell** | `GET /api/v1/manager/navigation/notifications`<br>`PATCH .../notifications/:id/read`<br>`POST .../notifications/clear-all` | Open top-bar Notification Bell, mark single unread item read (`PATCH 200`), click **Clear All** (`POST 200`), and hard-reload to confirm persisted state. | [ ] |
| 0.5.7 | **SearchableCombobox Portal & Viewport-Flip Containment** | `SearchableCombobox.tsx`, `SearchableComboboxPopover.tsx` | Open `SearchableCombobox` controls inside `.mgr-card` containers and scrolled modals (`375×812` & `1440×900`): confirm `[role="listbox"]` mounts in a `document.body` portal (`z-[120]`), flips cleanly above/below trigger without viewport clipping or overlapping neighboring controls. | [ ] |

---

## Phase 1: Branch Settings & Help/Support

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 1.1 | **Branch Info & Wi-Fi QR** | `/manager/manager_settings/settings_branch_info` | `GET` / `PATCH /api/v1/manager/settings/branch-info` | Verify `Main Campus` details (from Admin `settings_branches`) load (`200 OK`), open **Wi-Fi QR Modal** & **Print Standee QR** (check QR rendering & button spacing on mobile), enforce `wifiPassword <= 120`, confirm authenticated JSON retains `wifiPassword` for the QR card while `audit_logs` stores only `wifiPasswordChanged: boolean` and `?format=rag` / `outbox_events` redact it (`ADR_CONTRACT_DECISIONS.md`), confirm **payload-fingerprinted `Idempotency-Key`** + localized EN/HI error toasts (`68/68` keys), update editable operational info, hard-reload to confirm DB persistence. | [ ] |
| 1.2 | **Security Settings (4 Tabs: Password, 2FA, Sessions, History)** | `/manager/manager_settings/settings_security` | `GET` / `PATCH /api/v1/manager/settings/security`<br>`PATCH .../password`<br>`DELETE .../sessions/:sessionId`<br>`POST .../sessions/revoke-others` | **Negative:** mismatched/weak/wrong current password rejected cleanly (`400`/`401`); invalid 2FA OTP rejected; verify `GET` never invents deterministic HMAC TOTP secrets (`smartlibrary-manager-totp-v1` removed — new enrollment uses `crypto.randomBytes(20)`) and `?format=rag` deeply redacts `twoFactor`/`profile`/`activeSessions`/`loginHistory`. **Regression (Unit 37):** verify **non-reversible FNV-1a payload-fingerprinted `Idempotency-Key`** rotates key when password/MFA/session payload changes (never retains raw password in React ref), all 3 hooks emit localized `ERR_UNAUTHORIZED`..`ERR_GENERIC` toasts (`107/107` EN/HI keys), and note **2FA backup recovery codes** are transient client-side codes (no dedicated DB table in supplied contract). **Positive:** navigate all tabs (`?tab=password`, `?tab=2fa` QR setup & verify, `?tab=sessions` single revoke & repeat `404` & bulk revoke-others preserving current session, `?tab=history`), confirm auth cache invalidates post-commit, hard-reload confirms session/2FA persistence. | [ ] |
| 1.3 | **Help & Support** | `/manager/manager_settings/settings_help_support` | `GET` / `POST /api/v1/manager/settings/help-support/tickets`<br>`GET .../tickets/:id`, `.../announcements`, `.../system-status` | **Negative:** Submit empty ticket subject/description or `subject > 180` → inline/DTO errors block submit; cross-branch `GET /tickets/:id` or `POST /tickets` returns `403`. **Regression (Unit 36):** verify `admin_notices.priority` uses real PG enum values `{STANDARD, URGENT, EMERGENCY}` (never `HIGH`/`LOW`), client CSV export neutralizes formulas and uses **local IST date** in filename, and ticket submit uses full-payload fingerprinted `Idempotency-Key` + localized error toasts (`91/91` EN/HI keys). **Positive:** View announcements (filtered by tenant `businessDate`, not server UTC) & `GET /system-status` (live DB `SELECT 1 AS ok` + `databaseConnected: true` / `DEGRADED` on DB error), confirm attachment area cleanly notes text-only submission (`attachment_unavailable_without_upload_contract`), submit a branch support ticket (`POST 201`), inspect detail (`:id`), pagination, Refresh, and hard-reload persistence check. | [ ] |

---

## Phase 2: Seats, Shifts & Lockers (Branch Floor Operations)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 2.1 | **Seats Matrix (Config/History Tabs, Add, Swap, Allocate/Release)** | `/manager/manager_seats_shifts_lockers/seats_matrix` | `GET /api/v1/manager/seats/matrix`, `/allocations`, `/candidates`<br>`POST /api/v1/manager/seats/matrix`<br>`PATCH .../matrix/:seatId`<br>`POST .../allocate`, `.../swap`<br>`PATCH .../matrix/:seatId/release` | **Negative:** duplicate seat code (`409`), allocating an already-occupied seat, `reason > 120`, or swapping seat onto itself blocked cleanly. **P0 Regression (Unit 34):** specifically test **releasing an OCCUPIED seat** (`PATCH .../matrix/:seatId/release`) — previously crashed with PG `23502` / HTTP `500` due to TypeORM `[rows, affectedCount]` tuple unwrap bug on `UPDATE admin_members ... RETURNING id`; confirm seat frees, member row unlinks, and history closes cleanly with `'COMPLETED'` (never ghost `'TRANSFERRED'`). **Positive:** seats `1`–`5` & Admin shifts (`Morning`, `Evening`) appear (`200 OK`); verify `GET /matrix` returns both `student` and `studentName` (both stripped in `?format=rag`) and `/candidates` retains `phone` (stripped in `?format=rag`); filter by shift, switch Config & History tabs, add/edit seat (`AddModal`), inspect `StudentProfileModal`, swap seats (`SwapModal`) & allocate/release, client CSV export (local IST filename), verify mobile seat grid legibility & button spacing. | [ ] |
| 2.2 | **Seats History** | `/manager/manager_seats_shifts_lockers/seats_history` | `GET /api/v1/manager/seats/history` | Verify seat allocation/release history loads (`200 OK`), open **Audit Modal**, test date/type filters, Refresh & pagination. | [ ] |
| 2.3 | **Lockers Management (Add, Settings, Allot, Lost Key, Release)** | `/manager/manager_seats_shifts_lockers/lockers_management` | `GET` / `POST /api/v1/manager/lockers`<br>`GET .../member-options`<br>`POST .../:lockerId/allot`<br>`PATCH .../:lockerId/{report-lost-key,release}` | **Negative:** duplicate locker code (`409`), negative fee/deposit, or double-allotting an occupied locker blocked cleanly. **Positive:** add locker, configure fee/penalty, allot locker with key tag & member expiry (`SearchableCombobox`), inspect `StudentModal`, **Report Lost Key**, vacate/release (`VacateModal`), pagination/filters, hard-reload persistence check. | [ ] |

---

## Phase 3: CRM Enquiries & Member Admissions Lifecycle

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 3.1 | **Enquiries (CRM, Lost Reason, Bulk Actions)** | `/manager/manager_members/members_enquiries` | `GET .../enquiries/branch-context`, `.../enquiries`, `.../:id`<br>`POST .../enquiries`, `.../:id/follow-ups`, `.../bulk-delete`<br>`PATCH .../:id/status`, `DELETE .../:id` | **Negative:** empty name or invalid 10-digit phone blocked; marking Lost without reason blocked. **P0 Regression (Unit 26):** verify `PATCH .../:id/status`, `DELETE .../:id`, and `POST .../bulk-delete` unwrap TypeORM `[rows, count]` tuples cleanly (zero silent `404`/`500`). **Positive:** create walk-in enquiry (`201`), inspect detail (`:id`), log follow-up, test **LostReasonModal**, **BulkWhatsAppModal**, **Bulk Delete** / single **Delete** confirmation, client CSV export, pagination/filters, hard-reload persistence check. | [ ] |
| 3.2 | **New Admission (Single Member — Seats, Lockers, Pricing Rules, Live Coupons, KYC, Auto-Focus & Summary Encoding)** | `/manager/manager_members/members_new_admission` | `GET .../new-admission/{branch-context,options,coupons/validate}`<br>`POST /api/v1/manager/members/new-admission` | **Negative & Auto-Focus:** Click **Confirm Admission** (enabled, never prematurely disabled) with empty mandatory fields → scrolls & focuses topmost missing field (`Full Name`, `Phone`, `Gender` combobox, `Shift` cards, `Seat` combobox, `Plan` combobox, `Payment Mode` combobox, `Amount Paid`); bad phone/email blocked; clicking **Apply** on an expired, disabled, maxed-out, wrong-branch, or non-existent coupon code shows inline invalid message (`400`/`404`, ₹0 applied). **Regression (Unit 29):** verify **valid coupon Apply** does NOT display `GENERIC_TITLE` toast error (`validateCoupon()` bug fixed) and `dob`/`uploadDate` max date uses local IST date (no UTC shift). **Positive:** verify **Plan**, **Shift**, **Seat**, and **Locker** (including Admin Bulk-Generated lockers from `ADMIN_E2E_TESTING_FLOW` 2.5) `SearchableCombobox` dropdowns load **live PostgreSQL options** (including `pricingRules` multi-shift/duration/reserved-seat rules from `ADMIN 3.1`) and open cleanly via portal **without overlapping/clipping inside `.mgr-card`**; verify **KYC Document Type** dropdown shows all **6 ID types** (`Aadhaar Card`, `PAN Card`, `Passport`, `Driving License`, `Voter ID`, `Student ID Card`) and updates ID Number label; click **Apply** on live Admin **Coupon (`DIS-100` `FLAT ₹100` or `E2E20`)** (`GET .../new-admission/coupons/validate` `200`, also test **Remove** toggle), + **Locker** + **Partial Payment** and verify Admission Summary (`− ₹...`, `—`) and Payment Promise card (`Finance › Payment Promises`) render **zero mojibake (`âˆ’`, `â€”`, `â€º`)**; submit `Rohan Mehta` (`201 Created`) → verify in `members_directory`, Seat `2`, & Admin `members_coupons` `used_count` incremented (`+1`) after reload; test mobile `375×812` flow. | [ ] |
| 3.3 | **Group Admission (Manual Batch & Bulk CSV Import)** | `/manager/manager_members/members_group_admission` | `GET .../group-admission/{branch-context,options}`<br>`GET` / `POST .../group-admission`, `.../:id` | Verify fresh DB shows real DB batches only (zero hardcoded `"UPSC Aspirants Study Circle"` fake batches). **Negative:** uploading non-`.csv` file, duplicate 10-digit phone, or invalid phone blocked cleanly. **Positive:** open **Manual Entry Modal** (`Card View` & `Table View`) and confirm **Plans**, **Shifts**, and free **Seats** populate from **live DB `/options`** (zero hardcoded `ALL_SEAT_OPTIONS`); create 2+ member group (`POST 201` + inspect `:id`) + **Bulk CSV Modal** (download template → upload `.csv` → preview adjacent seats → **Confirm & Import** `POST 201`), hard-reload confirms batch persists in PostgreSQL. | [ ] |
| 3.4 | **Members Directory (Edit Multi-Tab Focus, Photo KYC, Leave/Freeze, Graduate, Privacy & Clean Text)** | `/manager/manager_members/members_directory` | `GET .../members/directory`, `.../edit-options`, `.../:id`<br>`PATCH .../:id`, `.../:id/status`<br>`POST .../:id/graduate`, `GET .../export-csv` | **Negative:** invalid phone/email edit (even while viewing `Seat & Locker` / `Plan & Status` tab → clicking **Save** switches back to invalid tab on **first** click and focuses field!) or graduating an already-graduated alumni blocked (`400`/`409`). **Positive:** `Rohan Mehta` & group members display with masked sensitive phone (`maskSensitiveData`), inspect detail (`:id`), open **Edit Modal** (`edit-options` populates live DB seats/lockers — zero preset fallback), inspect **PhotoKycModal**, **Freeze / Resume Leave Modal**, **Deposit Clearance Card**, **Graduate to Alumni** (`POST .../graduate`), and **BulkWhatsAppModal** confirming clean punctuation (`—`, `–`, `•`, `·`, `↗` — zero mojibake), pagination/filters, Refresh & CSV export. | [ ] |
| 3.5 | **ID Card Generator & Bulk Dispatch** | `/manager/manager_members/members_id_card_generator` | `GET .../id-cards/{candidates,:id}`<br>`GET` / `POST .../id-cards`<br>`PATCH .../id-cards/:id/print` | Load candidates, generate & mark printed ID card for `Rohan Mehta`, toggle front/back preview, inspect card (`:id`), test **Bulk Dispatch Modal**, pagination, Refresh & reload persistence. | [ ] |
| 3.6 | **Referral Bonus (Horizons, Add, Approve, Renewal, Delete)** | `/manager/manager_members/members_referral_bonus` | `GET .../referral-bonus/{member-options,export-csv}`<br>`GET` / `POST .../referral-bonus`<br>`PATCH .../:id/approve`, `DELETE .../:id` | **Negative:** zero/negative bonus amount or self-referral blocked; approving already-approved bonus returns `409`. **Regression (Unit 30):** verify `AddModal` waits for async `POST` (no premature success toast/close on failure; keeps input), `handleRenewalApplied()` waits for confirmed `approveReferral` (no premature optimistic state), and CSV export uses hardened formula-injection regex + local IST date. **Positive:** test time-horizon filter pills (`All Time`, `Today`, `This Week`, `This Month`, `Custom`), add referral (`201`), **Approve & Credit** (`PATCH 200`), **Apply to Renewal Modal**, delete (`DELETE`), pagination, CSV export & reload persistence. | [ ] |
| 3.7 | **Alumni Records (Add, Filters, Delete in DB)** | `/manager/manager_members/members_alumni` | `GET .../alumni/active-members`<br>`GET` / `POST .../alumni`<br>`DELETE /api/v1/manager/members/alumni/:id` | **P0 Regression (Unit 24):** verify `DELETE /alumni/:id` unwraps TypeORM `[rows, count]` tuple cleanly (no silent `404`/`500`). **Positive:** Open `ManagerMembersAlumniAddModal` (loads `active-members`), record alumni (`201`), test Year/Exam/Status filters, dynamic KPI cards & client CSV export. Click **Delete** → confirm modal (`DELETE 200` soft-delete), **hard-reload** → confirm deleted alumni stays gone (not restored from `localStorage`). | [ ] |

---

## Phase 4: Attendance Operations

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 4.1 | **Daily Attendance** | `/manager/manager_attendance/attendance_daily` | `GET /api/v1/manager/attendance/daily`, `.../export-csv`<br>`POST .../mark`, `.../bulk-mark` | **Negative:** marking invalid member/empty selection blocked cleanly. **Positive:** mark `Rohan Mehta` Present (`200`/`201`), test bulk-mark, status/shift filters, pagination, Refresh & CSV export, reload persistence. | [ ] |
| 4.2 | **QR Scanner & Kiosk Unlock** | `/manager/manager_attendance/attendance_qr_scanner` | `GET /api/v1/manager/attendance/qr-scanner/recent`<br>`POST .../{scan,verify}` | **Negative:** empty/invalid QR token returns safe inline/toast error without crash. **Positive:** scanner viewport + buttons fit cleanly on `375×812` mobile, test `ManagerAttendanceQrKioskUnlockModal`, manual Smart ID check-in (`200`/`201`), & verify recent scans list updates. | [ ] |
| 4.3 | **Monthly History** | `/manager/manager_attendance/attendance_monthly_history` | `GET /api/v1/manager/attendance/monthly-history`, `.../export-csv` | *(Note: NO `GET .../:id` backend endpoint exists — detail modal uses loaded row data.)* Verify `200 OK`, open **Member History Modal**, test month/member filters, Refresh, **Print**, & CSV export reflecting Phase 4.1 check-in. | [ ] |
| 4.4 | **Absentee Report (Excused Leave, Alerts, Bulk WhatsApp)** | `/manager/manager_attendance/attendance_absentee_report` | `GET .../absentee-report`, `.../export-csv`<br>`PATCH .../:memberId/excused-leave`<br>`POST .../send-alerts`, `.../:memberId/notify-parent` | Verify `200 OK`, open **Details Modal** & **BulkWhatsAppModal**, toggle **Excused Leave** (`PATCH 200`), trigger follow-up & parent alert (`POST`), pagination, Refresh & CSV export. | [ ] |

---

## Phase 5: Finance Operations (Counter & Dues)

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 5.1 | **Collect Fee, Live Coupon Redemption & Query Prefill Safety** | `/manager/manager_finance/finance_collect_fee` | `GET .../collect-fee/{lookup,student/:studentId/plan,payment-modes,coupons/validate}`<br>`POST /api/v1/manager/finance/collect-fee` | **Negative & Auto-Focus:** Click **Collect Fee** (clickable, not disabled) when student is unselected / amount `<= 0` / non-cash `txnId` missing → shows alert and focuses exact missing input (`#manager-collect-fee-student-search`, date, amount, txnId); enter an expired, wrong-branch, maxed-out, or invalid coupon code and click **Apply** → shows exact backend rejection inline (`400`/`404`, never `"endpoint unavailable"` / ₹0 discount); open `?name=NonExistentUser&amount=500` and verify search prefills **without fabricating any fake student** (`STU-PROMISE` / `id: 999` / `Desk S-01` must NOT appear). **Positive:** lookup `Rohan Mehta`, load active plan & payment modes, enter Admin coupon `DIS-100` (`FLAT ₹100`, or `PERCENT` coupon) and click **Apply** (`GET .../collect-fee/coupons/validate` `200` — test **Remove** toggle too), confirm Net Payable & Coupon Discount (`-₹100.00`) update live, collect fee (`POST 201` with `couponId`/`couponCode`), verify student's `due_fee_minor` credits full collected + coupon discount, verify `used_count` increments in Admin `members_coupons`, inspect **Post-Payment Receipt Modal**, & verify mobile form ergonomics. | [ ] |
| 5.2 | **Renewals (Reminder, Renew, Seat Release, Bulk WhatsApp)** | `/manager/manager_finance/finance_renewals` | `GET .../renewals`, `.../export-csv`<br>`POST .../renewals/:id/{reminder,renew,release-seat}`, `.../release-seats/auto` | **Negative:** renewing without valid plan/amount blocked cleanly. **Positive:** trigger reminder or renew subscription (`200`/`201`), test `BulkWhatsAppModal`, single & auto seat release, pagination, Refresh & CSV export. | [ ] |
| 5.3 | **Subscriptions (Detail, Renew, Upgrade, Cancel)** | `/manager/manager_finance/finance_subscriptions` | `GET .../subscriptions`, `.../:id`, `.../export-csv`<br>`POST .../:id/{renew,upgrade}`, `PATCH .../:id/cancel` | **Negative:** upgrading/cancelling an already-cancelled subscription handled cleanly (`409`). **Positive:** inspect `DetailModal`, test `RenewModal`, `UpgradeModal`, `CancelModal`, pagination, CSV export & reload persistence. | [ ] |
| 5.4 | **Payment Promises** | `/manager/manager_finance/finance_payment_promises` | `GET .../payment-promises/{members,export-csv}`, `.../payment-promises`<br>`POST`/`PATCH .../payment-promises`, `.../:id`, `.../:id/mark-paid` | **P0 Regression (Unit 19):** verify `GET /payment-promises` with optional/nullable filters succeeds cleanly (**no PG `42P18` ambiguous parameter type error**). **Negative:** `amount <= 0` or past promised date blocked cleanly; marking an already-paid promise paid returns `409`. **Positive:** load members, create (`AddModal`), edit (`EditModal`), **Mark Paid** (`POST`), pagination, **Print**, CSV export & reload persistence. | [ ] |
| 5.5 | **Fines & Payments (Dashboard/Ledger Tabs, Receipt)** | `/manager/manager_finance/finance_fines_payments` | `GET .../fines-payments`, `.../export-csv`<br>`POST .../:id/collect`, `PATCH .../:id/waive` | **Negative:** collecting/waiving already-settled fine returns `409`. **Positive:** switch Dashboard & Ledger tabs, collect/waive fine (`200 OK`), inspect `ReceiptModal`, pagination, CSV export & reload persistence. | [ ] |
| 5.6 | **Security Deposits** | `/manager/manager_finance/finance_security_deposits` | `GET .../security-deposits`, `.../export-csv`<br>`POST .../:id/{deduct,refund}` | **Negative:** deduction/refund exceeding held deposit (`400`) or submitting **Exit Clearance & Refund** without checking all 5 checklist items blocked cleanly. **Positive:** view held deposits, test partial **Deduct** (`POST .../deduct` `200`, stays `HELD` with deduction reason) & **Exit Clearance & Refund** (`POST .../refund` `200` → `REFUNDED` + Admin sync), pagination, CSV export & reload persistence. | [ ] |
| 5.7 | **Trust Scores** | `/manager/manager_finance/finance_trust_scores` | `GET .../trust-scores`, `.../:smartId`, `.../export-csv` | Verify `200 OK`, inspect individual member breakdown (`GET .../:smartId`), filter/search, pagination, Refresh & CSV export. | [ ] |
| 5.8 | **Auto-Suspend (Suspend, Reinstate, Kiosk & WhatsApp)** | `/manager/manager_finance/finance_auto_suspend` | `GET .../auto-suspend`, `.../export-csv`<br>`POST .../:id/{suspend,reinstate}` | **Negative:** suspending already-suspended or reinstating active member handled cleanly; confirm Policy Configuration **Edit** button stays intentionally disabled (configured by Admin in `5.5`). **Positive:** open `KioskModal` & `WhatsAppModal`, suspend & reinstate member, pagination, CSV export & reload persistence. | [ ] |

---

## Phase 6: Branch Accounts & Assets

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 6.1 | **Daily Settlement (Denomination & Handover Tabs)** | `/manager/manager_accounts_assets/accounts_daily_settlement` | `GET .../daily-settlements`, `/kpis`, `/export-csv`<br>`POST /api/v1/manager/accounts/daily-settlements/:shift/settle` | **Negative:** negative denomination counts or negative handover cash amount blocked cleanly. **Positive:** open `DenominationAndHandoverModal` (both tabs) even when table has **0 existing rows** (first shift of the day → submits `POST .../Morning/settle` `200`) + `ConfirmModal`, inspect `DetailsModal`, verify Admin Approve / Flag Discrepancy sync on reload, pagination, CSV export & hard-reload persistence check. | [ ] |
| 6.2 | **Branch Expenses** | `/manager/manager_accounts_assets/accounts_expenses` | `GET .../expenses/branch-context`, `.../expenses`, `.../export-csv`<br>`POST .../expenses`, `DELETE .../:id` | **Negative:** empty title, `categoryName > 80`, `description > 255`, `vendorName > 120` (live PG widths), or `amount <= 0` blocked cleanly. **Positive:** record branch expense via `AddExpenseModal` (`POST 201`), inspect `DetailsModal`, soft-delete scratch expense (`DELETE 200` with `Idempotency-Key`; see `ADR_CONTRACT_DECISIONS.md` for `APPROVED` deletion policy), pagination, formula-safe CSV export & reload persistence check. | [ ] |
| 6.3 | **Seat Gap Report (Matching Leads & Retarget)** | `/manager/manager_accounts_assets/accounts_seat_gap_report` | `GET .../seat-gap-report`, `/matching-leads`, `/export-csv`<br>`PATCH .../:id/status` | Verify `200 OK`, inspect `DetailsModal` & `RetargetModal` (loading `matching-leads`), update status (`PATCH 200` uses tenant `businessDate`, never server UTC `CURRENT_DATE`), pagination, Refresh & formula-safe CSV export (filename uses tenant `businessDate`) reflecting Phase 2–3 occupancy. | [ ] |
| 6.4 | **Assets Register** | `/manager/manager_accounts_assets/assets_register` | `GET` / `POST /api/v1/manager/assets/register`, `.../export-csv`<br>`PATCH` / `DELETE .../:id` | **Negative:** empty asset name/code, `name > 120`, `category > 64`, `locationWithinBranch > 120`, or negative cost blocked cleanly. **Positive:** verify Admin-created asset (`Dell Monitor`) renders (`200 OK`), add/edit asset (`201`/`200`), soft-delete scratch asset (`DeleteDialog`), pagination, formula-safe CSV export & reload persistence. | [ ] |
| 6.5 | **Assets Maintenance** | `/manager/manager_accounts_assets/assets_maintenance` | `GET .../maintenance/asset-options`, `.../maintenance`, `.../export-csv`<br>`POST .../maintenance`, `PATCH .../:id/status`, `DELETE .../:id` | **Negative:** empty issue summary, `issue > 255`, or invalid/terminal (`RETIRED`/`DISPOSED`) asset selection blocked (`400`/`409`). **Positive:** log maintenance ticket for `Dell Monitor` from `asset-options` (`POST 201`), mark resolved (`PATCH .../status`), delete test ticket (`DeleteDialog`), pagination, formula-safe CSV export & reload persistence. | [ ] |

---

## Phase 7: Communication, Reports & Final Manager Dashboard

| Step | Submodule / Screen | Frontend URL | Backend Endpoint | What to Test & Expected Result | Status |
|---|---|---|---|---|---|
| 7.1 | **Complaints** | `/manager/manager_communication/communication_complaints` | `GET .../complaints/member-options`, `.../complaints`<br>`POST .../complaints`, `PATCH .../:id/status` | **Negative:** empty subject/description or blank resolution note blocked. **Positive:** log student complaint from `member-options` (`POST 201`), inspect `ViewModal`, resolve via `ResolveModal` (`PATCH .../status`), pagination, Refresh & reload persistence check. | [ ] |
| 7.2 | **Notification Center** | `/manager/manager_communication/communication_notification_center` | `GET .../notifications/member-options`, `.../notifications/quick-templates`, `.../notifications`<br>`POST .../notifications`, `.../clear-all`<br>`PATCH .../:id/read`, `DELETE .../:id` | **Negative:** empty title/message blocked on compose. **Positive:** verify Superadmin & Admin notifications appear (`200 OK`), quick templates load from DB (`GET .../quick-templates` from `public.admin_whatsapp_templates`), compose & send announcement (`POST`), inspect `FlyerModal` & `HistoryInspectModal`, mark read, delete (`DELETE`), clear all, pagination & reload check. | [ ] |
| 7.3 | **WhatsApp Templates (Preview, Edit & Test Send)** | `/manager/manager_communication/communication_whatsapp_templates` | `GET .../whatsapp-templates`, `.../:id/preview`<br>`PATCH .../:id`, `POST .../:id/test` | Verify Admin templates appear (`200 OK`), preview (`:id/preview`), edit template (`PATCH`), **Negative:** invalid phone on Test Send blocked; **Positive:** send test via `TestModal` (`POST .../test`), pagination & Refresh. | [ ] |
| 7.4 | **WhatsApp Logs** | `/manager/manager_communication/communication_whatsapp_logs` | `GET .../whatsapp-logs`, `.../export-csv`<br>`POST .../:id/resend` | Verify `200 OK`, filters, pagination, Refresh, CSV export, `WhatsappLogDetailsDialog` inspection & **Resend** action (`POST .../:id/resend`). | [ ] |
| 7.5 | **Manager Reports** | `/manager/manager_dashboard/dashboard_reports` | `GET /api/v1/manager/dashboard/reports` | Verify `200 OK`, switch date ranges, verify charts/metrics reflect Phases 3–6 and render cleanly on mobile (`375px`). | [ ] |
| 7.6 | **Final Manager Dashboard Overview** | `/manager/manager_dashboard/dashboard_overview` | `GET /api/v1/manager/dashboard/overview` | Confirm KPIs, occupancy, recent activity, Cash Drawer & quick stats match Phases 2–7 with zero `[role="alert"]` banners. | [ ] |
| 7.7 | **Full Logout & Auth Guard** | Header Profile Menu → **Log out** → `/auth/login` | `ManagerNavigationSidebarLogoutModal.tsx` | Log out → session cleared & redirect to `/auth/login`; unauthenticated request to `/api/v1/manager/dashboard/overview` returns `401 Unauthorized` (zero data leak). | [ ] |

---

## Phase 8: Cross-Portal Verification Back in Admin (`/admin`)

| Step | Admin Screen | What to Verify | Status |
|---|---|---|---|
| 8.1 | `/admin/admin_members/members_directory` & `members_enquiries` | Members enrolled in Manager Phase 3.2–3.3 (`Rohan Mehta` & Manual/CSV group) and walk-in enquiry from Phase 3.1 appear live in Admin. | [ ] |
| 8.2 | `/admin/admin_lockers/lockers_matrix`, `/admin/admin_members/members_coupons`, `/admin/admin_finance/finance_payments` & `finance_security_deposits` | Locker allotment (Phase 2.3), fee collected + `coupon_id` (Phase 5.1), `DIS-100` `used_count` increment from Phase 3.2/5.1, and deposit deductions/refunds (Phase 5.6) reflect accurately in Admin ledgers. | [ ] |
| 8.3 | `/admin/admin_accounting/accounts_daily_settlement` | Cash settlement submitted in Manager Phase 6.1 appears in Admin Pending Approval queue; test both **Approve** (`PATCH .../approve`) and flagging **Discrepancy** on a 2nd shift (`PATCH .../flag-discrepancy`), then reload **Manager** `/manager/manager_accounts_assets/accounts_daily_settlement` to confirm `APPROVED` / `DISCREPANCY` status reflects back cleanly. | [ ] |
| 8.4 | `/admin/admin_accounting/accounts_expenses` & `admin_communication/communication_complaints` | Branch expense (Phase 6.2) appears in Admin **Pending Approvals** → **Approve & Release** (or **Reject** / **Delete** a scratch expense) (`PATCH .../approval`, `DELETE .../:id`) → **hard-reload Manager `accounts_expenses`** and confirm status (`APPROVED`/`REJECTED`/deleted) syncs back. Student complaint (Phase 7.1) appears in Admin → **Resolve** (`PATCH .../status`) → confirm **Manager `communication_complaints`** displays `Resolved` on reload. | [ ] |
| 8.5 | `/admin/admin_settings/settings_support` & `/admin/admin_assets/assets_register` | Branch ticket created in Manager `settings_help_support` (Phase 1.3) appears in Admin `settings_support`; Asset created/updated/deleted in Manager (`assets_register` Phase 6.4) reflects in Admin `assets_register` (and vice versa) after reload. | [ ] |
| 8.6 | **Bidirectional Delete, Password Reset & Access Lock Check (Admin → Manager)** | Admin **soft-deletes** a scratch Plan/Coupon/Shift/Seat/Notice/Member, issues **Reset Password** (`POST /api/v1/admin/staff_users/:id/reset-password`), OR **suspends/locks** Manager account (`staff_directory` / `settings_security`) → confirm deleted items vanish from Manager after reload, old Manager sessions revoke (`401`) on password reset & new password signs in cleanly, and locked Manager receives `401`/`403` until re-activated. | [ ] |
| 8.7 | `/admin/admin_dashboard/dashboard_overview` | Admin KPIs (Active Members, Occupied Seats, Monthly Revenue) reflect all Manager operations cleanly. | [ ] |
| 8.8 | **Manager 2FA Enable ↔ Superadmin Reset MFA** (`public.user_mfa_enrollments`) | Enable TOTP 2FA in Manager `settings_security?tab=2fa` → Superadmin sees Enabled in `users_roles_permissions` (**User Security & Sessions**) / `security_mfa` → Superadmin clicks **Reset MFA Token** → reload Manager `settings_security?tab=2fa` and confirm MFA reverted to Pending/Disabled. | [ ] |
| 8.9 | **Admin Auto-Suspend Rules → Manager** (`public.admin_auto_suspend_rules`) | Admin updates grace days/rule in `/admin/admin_finance/finance_auto_suspend` → hard-reload Manager `finance_auto_suspend` and confirm updated rule/grace days reflect. | [ ] |
| 8.10 | **Security Policy & Fraud Alert Sync** (`public.admin_security_policies` / `admin_security_fraud_alerts`) | Verify lockout/security policy edits and fraud alerts stay consistent between Admin and Manager `settings_security` after reload. | [ ] |
| 8.11 | **Manager Branch Info / Wi-Fi QR → Admin** (`public.admin_branch_settings`) | Update editable branch info in Manager `settings_branch_info` → hard-reload Admin `settings_branches` and confirm updated values appear. | [ ] |
| 8.12 | **Referrals & Payout Vouchers Sync** (`public.admin_referrals` / `admin_referral_payout_vouchers`) | Referral created/approved in Manager `members_referral_bonus` appears in Admin `finance_referrals`; payout voucher issued in Admin reflects back in Manager after reload. | [ ] |
| 8.13 | **Refunds & Security Deposits Sync** (`public.admin_refunds` / `admin_security_deposits`) | Deposit deductions/refunds recorded in Manager `finance_security_deposits` match exact minor-unit INR amounts in Admin `finance_refunds` & `finance_security_deposits` after reload. | [ ] |
| 8.14 | **WhatsApp Logs & Templates Sync** (`public.admin_whatsapp_logs` / `admin_whatsapp_templates`) | Manager test/alert/reminder logs appear in Admin `communication_whatsapp_logs` (with retry); Manager template edits sync to Admin; Admin template soft-deletes remove from Manager. | [ ] |
| 8.15 | **Notifications Dispatch, Read & Dismiss Sync** (`public.admin_notifications`) | Superadmin/Admin/Manager dispatched notifications, read/unread state, and dismissals (`DELETE`) stay synced across Superadmin, Manager, and Admin `communication_notification_center` & header bell after reload. | [ ] |

---

## Phase 8B: Cross-Role RBAC Negative Matrix, Idempotency Replay & Field Edge Cases (Mandatory Security Gate)

| Step | Probe / Edge Case | Expected HTTP / UI / DB Result | Status |
|---|---|---|---|
| 8B.1 | **Unauthenticated Access** → `GET /api/v1/manager/dashboard/overview`, `POST /api/v1/manager/finance/collect-fee` | Strictly `401 Unauthorized` (zero data leak). | [ ] |
| 8B.2 | **Manager JWT → Admin API** (`GET /api/v1/admin/staff_payroll`, `PATCH /api/v1/admin/accounts/daily-settlements/:id/approve`) | Strictly `403 Forbidden`. | [ ] |
| 8B.3 | **Manager JWT → Superadmin API** (`GET /api/v1/superadmin/dashboard/overview`, `POST /api/v1/superadmin/users/security-accounts/lock`) | Strictly `403 Forbidden`. | [ ] |
| 8B.4 | **Cross-Branch Scope Spoof** (Branch A Manager JWT requesting Branch B `branchId` on `/api/v1/manager/members/directory` & `/api/v1/manager/finance/collect-fee`) | Strictly `403 Forbidden` or scoped strictly to Branch A (zero Branch B rows leaked). | [ ] |
| 8B.5 | **Idempotency-Key Replay, Conflict & Method Coverage (`POST`/`PUT`/`PATCH`/`DELETE`)** | Missing/non-UUIDv4 key → `400 IDEMPOTENCY.KEY.INVALID`. Identical replay (including shuffled JSON key order) on **Collect Fee**, **New Admission**, **Daily Settlement**, or `DELETE` → `200` with **`X-Cache: IDEMPOTENCY_HIT`** and strictly **1** DB row. Reusing same key with **changed payload** → **`409 IDEMPOTENCY.KEY.PAYLOAD_MISMATCH`**. Concurrent duplicate across nodes (live Redis `SETNX` lease) → **`409 IDEMPOTENCY.REQUEST.IN_PROGRESS`**. | [ ] |
| 8B.6 | **QR Scanner Camera Permission Denied Fallback** (`attendance_qr_scanner`) | Deny camera permission in browser (`375×812` & desktop) → shows clear non-crashing permission banner/fallback; manual Smart ID check-in continues to work cleanly. | [ ] |
| 8B.7 | **Offline / Network Drop Recovery & Double-Click Protection** (**Collect Fee**, **New Admission**, **Daily Settlement**) | Toggle DevTools **Offline** on submit → clean error toast/banner with retry (zero silent loss or blank crash); restore network and rapid double-click **Submit** → button stays disabled (`isPending`) and commits strictly **1** DB row. | [ ] |
| 8B.8 | **JWT Hardening Negative Probes** | Forged `alg: none` / `alg: RS256` JWT, non-finite `exp`, future `nbf`, wrong `iss`/`aud` (when configured), or `tokenType: 'refresh'` Bearer → **`401 Unauthorized`**. Spoofed `x-library-id` header mismatching JWT tenant → **`403 Forbidden`**. | [ ] |
| 8B.9 | **CSV Formula Injection, Empty Pagination & Outbox Redaction** | Exported CSV values starting with `=`, `+`, `-`, `@`, `\t`, `\r` are prefixed/neutralized; empty filtered list returns `meta.totalPages === 0`; `audit_logs`/`outbox_events` never persist raw `wifiPassword`, TOTP `secretRef`, `qrPayload`, or plaintext passwords. | [ ] |
| 8B.10 | **Local IST Date & Print Preview Gate (`00:00–05:30 IST`)** | Verify FE date defaults (`add expense`, `renew modal`, `group/new admission max`, CSV filenames across `accounts_daily_settlement`, `accounts_expenses`, `settings_help_support`, `seats_matrix`) use local `en-CA` / `YYYY-MM-DD` (never UTC `toISOString().slice(0,10)`), BE `resolveTenantBusinessDate` falls back to `Asia/Kolkata`, and **`window.print()`** print preview renders cleanly without hidden tables/overflow on key printable pages (`settings_branch_info` Wi-Fi standee QR, `members_id_card_generator`, `finance_collect_fee` receipt, `accounts_daily_settlement` handover receipt, `dashboard_reports`, `accounts_expenses`). | [ ] |

---

## Phase 9: Responsive Mobile, UI Geometry, Button Shape, Spacing & Error Boundary Audit (Client-Signoff Gate)

> **Why this phase exists:** Library Desk Managers routinely operate from phones & tablets as well as desktop counters — execute these explicit layout, button shape, spacing, and responsiveness checks across representative Manager screens (`dashboard_overview`, `seats_matrix`, `lockers_management`, `members_new_admission`, `members_directory`, `attendance_qr_scanner`, `attendance_daily`, `finance_collect_fee`, `accounts_daily_settlement`, `communication_notification_center`):

| Step | Audit Area | Viewports / Mode | Concrete Verification Criteria (Pass/Fail) | Status |
|---|---|---|---|---|
| 9.1 | **Mobile Portrait (`375 × 812`)** | `375×812` + Touch Emulation | Verify `document.documentElement.scrollWidth <= window.innerWidth` (**zero horizontal page overflow**); cards stack into 1 column; header/filter action buttons wrap below headings cleanly; QR scanner, New Admission, Collect Fee, and Denomination Calculator fit comfortably without clipping; mobile drawer opens/closes smoothly. | [ ] |
| 9.2 | **Tablet & Small Laptop (`768 × 1024`, `1024 × 768`)** | `768×1024`, `1024×768` | KPI grids render clean `2–3` columns with matched card heights; toolbar filters & time horizons wrap cleanly without overlapping `<ManagerTablePagination>`. | [ ] |
| 9.3 | **Desktop (`1440 × 900`)** | `1440×900` | Clean desk counter workspace spacing, balanced container max-width, sticky headers intact inside scrollable modals. | [ ] |
| 9.4 | **Button Shape, Sizing, Baselines & Adjacent Gap** | Forms, Modals, Seat Grid, Table Row Actions | Inspect button groups (`Cancel` + `Save`, `Collect` + `Waive`, `Approve` + `Delete`, `Mark Present`/`Absent`, KPI/Filter tabs): verify consistent corner radius (`rounded-lg`/`rounded-xl`), aligned baselines, **minimum `6px–12px` visual gap between neighboring buttons**, `whitespace-nowrap` on horizontal table actions, and visible disabled (`opacity-50`) spinner feedback during pending writes. | [ ] |
| 9.5 | **Table & Seat Matrix Containment** | All Data Tables + Seats/Lockers Grids | Wide tables (`Members`, `Renewals`, `Settlements`, `Trust Scores`, `WhatsApp Logs`) stay bounded inside `overflow-x-auto` card containers; header columns (`th`) stay single-line with readable padding. | [ ] |
| 9.6 | **Modal / Drawer Containment & Focus Order** | Seat Swap, Photo KYC, ID Card Preview, Collect Fee Receipt, Denomination Handover | Open modals on both `1440×900` and `375×812`: dialog stays within `max-h-[90vh]`, internal body scrolls without hiding footer action buttons, and Close (`X`) + `Escape` + backdrop dismiss cleanly. | [ ] |
| 9.7 | **Light / Dark Contrast & Bilingual (`en` ↔ `hi`)** | Both Themes & Locales | Verify high-contrast text in Light & Dark modes across KPI cards, tables, status pills (`PRESENT`/`ABSENT`/`PAID`/`LOCKED`/`EXCUSED`), `SearchableCombobox` popovers, and validation alerts; switch `en` ↔ `hi` with zero raw translation keys. | [ ] |
| 9.8 | **Error Recovery & Invalid Route Boundaries** | `loading.tsx`, `error.tsx`, `not-found.tsx` | Simulate temporary `500` API error → loading skeleton transitions cleanly to localized `role="alert"` error banner with working **Retry** button; visit `/manager/manager_members/nonexistent-subpage` → clean `not-found` screen with Dashboard return link. | [ ] |
| 9.9 | **Automated UI Geometry, Button Shape, Popover, Mojibake & Overflow Probe** | DevTools Console / `chrome-devtools-mcp evaluate_script` at `375×812`, `768×1024`, `1024×768`, `1440×900` | Run the snippet below on each core desk screen + open modal + open `SearchableCombobox` (e.g. `members_new_admission` Locker dropdown); confirm `overflowX === false`, `clippedButtons.length === 0`, `crowdedPairs.length === 0`, `overlappingPairs.length === 0`, `alerts.length === 0`, `missingAria.length === 0`, `clippedListboxes === 0`, and `mojibakeHits.length === 0`. | [ ] |
| 9.10 | **End-of-Test Cleanup & Client `GO / NO-GO` Sign-Off** | Scratch Data + Settings/Theme/Locale | Delete scratch `E2E*` test records (enquiries, alumni, maintenance tickets, expenses, notifications, assets); reset mutated branch info, 2FA test enrollment, theme, and locale (`en`); fill sign-off sheet below. | [ ] |

### Runnable UI Geometry, Button Shape, Spacing & Overflow Snippet (Paste into DevTools / `evaluate_script`)
```js
(() => {
  const vis = (el) => {
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0 && r.width > 0 && r.height > 0;
  };
  const btns = [...document.querySelectorAll('button, a[role="button"], [role="button"]')].filter(vis);
  const clippedButtons = btns.filter(b => b.scrollWidth > b.clientWidth + 2).map(b => b.innerText.trim() || b.getAttribute('aria-label'));
  const missingAria = btns.filter(b => !b.innerText.trim() && !b.getAttribute('aria-label') && !b.getAttribute('title')).length;
  const crowdedPairs = [], overlappingPairs = [], shapeDrift = [];
  const radii = [...new Set(btns.filter(b => b.innerText.trim()).map(b => getComputedStyle(b).borderRadius))];
  for (let i = 0; i < btns.length; i++) {
    const a = btns[i].getBoundingClientRect();
    for (let j = i + 1; j < btns.length; j++) {
      const b = btns[j].getBoundingClientRect();
      if (Math.abs(a.top - b.top) < Math.min(a.height, b.height) * 0.6) {
        const gapX = Math.max(b.left - a.right, a.left - b.right);
        const gapY = Math.max(b.top - a.bottom, a.top - b.bottom);
        if (gapX < 0 && gapY < 0) overlappingPairs.push([btns[i].innerText.trim(), btns[j].innerText.trim()]);
        else if (gapX >= 0 && gapX < 6 && btns[i].parentElement === btns[j].parentElement) crowdedPairs.push([btns[i].innerText.trim(), btns[j].innerText.trim(), Math.round(gapX)]);
      }
    }
  }
  const modalsClipped = [...document.querySelectorAll('[role="dialog"]')].filter(vis).filter(m => {
    const r = m.getBoundingClientRect();
    return r.right > window.innerWidth + 1 || r.left < -1 || r.height > window.innerHeight + 1;
  }).length;
  const clippedListboxes = [...document.querySelectorAll('[role="listbox"]')].filter(vis).filter(lb => {
    const r = lb.getBoundingClientRect();
    return r.right > window.innerWidth + 1 || r.left < -1 || r.bottom > window.innerHeight + 1 || r.top < -1 || r.height < 20;
  }).length;
  const mojibakeRe = /(?:\u00e2[\u0080-\u024F\u20AC\u201A\u0192\u201E\u2026\u2020\u2021\u02C6\u2030\u0160\u2039\u0152\u017D\u2018\u2019\u201C\u201D\u2022\u2013\u2014\u02DC\u2122\u0161\u203A\u0153\u017E\u0178]|\u00c2[\u00A0-\u00FF]|\u00c3[\u0080-\u00FF]|\u00f0\u0178|\uFFFD)/gu;
  const mojibakeHits = [...new Set((document.body.innerText || '').match(mojibakeRe) || [])];
  if (radii.length > 4) shapeDrift.push(...radii);
  return {
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    overflowX: document.documentElement.scrollWidth > window.innerWidth + 1,
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    alerts: [...document.querySelectorAll('[role="alert"]')].map(a => a.innerText.trim()).filter(Boolean),
    clippedButtons,
    crowdedPairs,
    overlappingPairs,
    missingAria,
    modalsClipped,
    clippedListboxes,
    mojibakeHits,
    buttonRadiiCount: radii.length,
    shapeDrift,
  };
})();
```

### Final Client Hand-Off Sign-Off Sheet (Manager)
| Gate | Status (`PASS` / `FAIL`) | Evidence / Reviewer Notes | Date |
|---|---|---|---|
| All `36/36` Leaf Pages + `37/37` Modules (`68` Controllers, `170` Endpoints) Verified | `[ ] PASS  [ ] FAIL` | | |
| Bidirectional Cross-Portal Sync (`8.1`–`8.15`) Verified | `[ ] PASS  [ ] FAIL` | | |
| RBAC, Idempotency, Local Date, Print & Edge Cases (`8B.1`–`8B.10`) Verified | `[ ] PASS  [ ] FAIL` | | |
| UI Geometry, Button Shape, Spacing & Mobile (`9.1`–`9.9`) Verified | `[ ] PASS  [ ] FAIL` | | |
| Scratch Test Data Cleaned & Settings Restored (`9.10`) | `[ ] PASS  [ ] FAIL` | | |
| **Release Recommendation** | **`[ ] GO  [ ] NO-GO`** | **Tester / Approver:** | |

---

## Backend API Verification Matrix (`37` Logical Manager Modules / `68` Controllers: `1` Navigation + `36` Business Submodules)
> Every row enforces 1:1 module ownership, real PostgreSQL persistence, `?format=rag` PII redaction, and `Idempotency-Key` support on write operations.

| # | Controller / Module | Base / Owning Endpoints | Phase | Status |
| :--- | :--- | :--- | :--- | :--- |
| 0 | **Navigation Shell** (`manager-navigation/navigation-shell` — extracted from `manager-core`) | `/api/v1/manager/navigation` (`profile`, `notifications`, `notifications/:id/read`, `notifications/clear-all`) | Phase 0.5 | [ ] |
| 1 | **Dashboard Overview** | `/api/v1/manager/dashboard/overview` *(aliases: `/api/v1/manager/overview`, `/api/v1/manager/dashboard`)* (`/`, `/kpis`, `/recent-activity`, `/occupancy-summary`, `/quick-stats`) | Phase 0.5 / 7.6 | [ ] |
| 2 | **Dashboard Reports** | `/api/v1/manager/dashboard/reports` *(alias: `/api/v1/manager/reports`)* | Phase 7.5 | [ ] |
| 3 | **Settings: Branch Info** | `/api/v1/manager/settings/branch-info` | Phase 1.1 | [ ] |
| 4 | **Settings: Security** | `/api/v1/manager/settings/security` (`/password`, `/sessions/:sessionId`, `/sessions/revoke-others`) | Phase 0.4 / 1.2 | [ ] |
| 5 | **Settings: Help & Support** | `/api/v1/manager/settings/help-support` (`/tickets`, `/tickets/:id`, `/announcements`, `/system-status`) | Phase 1.3 | [ ] |
| 6 | **Seats: Matrix** | `/api/v1/manager/seats/matrix` (`POST /`, `PATCH /:seatId`, `/allocations`, `/candidates`, `/allocate`, `/swap`, `/:seatId/release`) | Phase 2.1 | [ ] |
| 7 | **Seats: History** | `/api/v1/manager/seats/history` | Phase 2.2 | [ ] |
| 8 | **Lockers Management** | `/api/v1/manager/lockers` (`/member-options`, `/:lockerId/allot`, `/:lockerId/report-lost-key`, `/:lockerId/release`) | Phase 2.3 | [ ] |
| 9 | **Members: Enquiries** | `/api/v1/manager/members/enquiries` (`/branch-context`, `/:id`, `/:id/status`, `/:id/follow-ups`, `/bulk-delete`) | Phase 3.1 | [ ] |
| 10 | **Members: New Admission** | `/api/v1/manager/members/new-admission` (`/branch-context`, `/options`, `/coupons/validate`) | Phase 3.2 | [ ] |
| 11 | **Members: Group Admission** | `/api/v1/manager/members/group-admission` (`/branch-context`, `/options`, `/:id`) | Phase 3.3 | [ ] |
| 12 | **Members: Directory** | `/api/v1/manager/members/directory` (`/edit-options`, `/:id`, `/:id/status`, `/:id/graduate`, `/export-csv`) | Phase 3.4 | [ ] |
| 13 | **Members: ID Card Generator** | `/api/v1/manager/members/id-cards` (`/candidates`, `/:id`, `/:id/print`; emits `MEMBER.ID_CARD.GENERATED` / `PRINTED`) | Phase 3.5 | [ ] |
| 14 | **Members: Referral Bonus** | `/api/v1/manager/members/referral-bonus` (`/member-options`, `/:id/approve`, `/:id`, `/export-csv`; emits `FINANCE.REFERRAL.CREATED` / `VOUCHER_ISSUED` / `DELETED`) | Phase 3.6 | [ ] |
| 15 | **Members: Alumni** | `/api/v1/manager/members/alumni` (`/active-members`, `/:id`) | Phase 3.7 | [ ] |
| 16 | **Attendance: Daily** | `/api/v1/manager/attendance/daily` (`/mark`, `/bulk-mark`, `/export-csv`) | Phase 4.1 | [ ] |
| 17 | **Attendance: QR Scanner** | `/api/v1/manager/attendance/qr-scanner` (`/recent`, `/scan`, `/verify`) | Phase 4.2 | [ ] |
| 18 | **Attendance: Monthly History** | `/api/v1/manager/attendance/monthly-history` (`GET /`, `GET /export-csv` — no `/:id` endpoint) | Phase 4.3 | [ ] |
| 19 | **Attendance: Absentee Report** | `/api/v1/manager/attendance/absentee-report` (`/:id/notify-parent`, `/:id/excused-leave`, `/send-alerts`, `/export-csv`) | Phase 4.4 | [ ] |
| 20 | **Finance: Collect Fee** | `/api/v1/manager/finance/collect-fee` (`/lookup`, `/student/:studentId/plan`, `/payment-modes`, `/coupons/validate`) | Phase 5.1 | [ ] |
| 21 | **Finance: Renewals** | `/api/v1/manager/finance/renewals` (`/:id/reminder`, `/:id/renew`, `/release-seats/auto`, `/:id/release-seat`, `/export-csv`) | Phase 5.2 | [ ] |
| 22 | **Finance: Subscriptions** | `/api/v1/manager/finance/subscriptions` (`GET /`, `GET /:id`, `GET /export-csv`, `POST /:id/renew`, `POST /:id/upgrade`, `PATCH /:id/cancel`) | Phase 5.3 | [ ] |
| 23 | **Finance: Payment Promises** | `/api/v1/manager/finance/payment-promises` (`/members`, `/:id`, `/:id/mark-paid`, `/export-csv`) | Phase 5.4 | [ ] |
| 24 | **Finance: Fines & Payments** | `/api/v1/manager/finance/fines-payments` (`/:id/collect`, `/:id/waive`, `/export-csv`) | Phase 5.5 | [ ] |
| 25 | **Finance: Security Deposits** | `/api/v1/manager/finance/security-deposits` (`/:id/deduct`, `/:id/refund`, `/export-csv`) | Phase 5.6 | [ ] |
| 26 | **Finance: Trust Scores** | `/api/v1/manager/finance/trust-scores` (`/:smartId`, `/export-csv`) | Phase 5.7 | [ ] |
| 27 | **Finance: Auto-Suspend** | `/api/v1/manager/finance/auto-suspend` (`/:id/suspend`, `/:id/reinstate`, `/export-csv`) | Phase 5.8 | [ ] |
| 28 | **Accounts: Daily Settlement** | `/api/v1/manager/accounts/daily-settlements` (`/kpis`, `/:shift/settle`, `/export-csv`) | Phase 6.1 | [ ] |
| 29 | **Accounts: Branch Expenses** | `/api/v1/manager/accounts/expenses` (`/branch-context`, `/:id`, `/export-csv`) | Phase 6.2 | [ ] |
| 30 | **Accounts: Seat Gap Report** | `/api/v1/manager/accounts/seat-gap-report` (`/matching-leads`, `/:id/status`, `/export-csv`) | Phase 6.3 | [ ] |
| 31 | **Assets: Register** | `/api/v1/manager/assets/register` (`/:id`, `/export-csv`) | Phase 6.4 | [ ] |
| 32 | **Assets: Maintenance** | `/api/v1/manager/assets/maintenance` (`/asset-options`, `/:id/status`, `/:id`, `/export-csv`) | Phase 6.5 | [ ] |
| 33 | **Communication: Complaints** | `/api/v1/manager/communication/complaints` (`/member-options`, `/:id/status`) | Phase 7.1 | [ ] |
| 34 | **Communication: Notification Center** | `/api/v1/manager/communication/notifications` (`/member-options`, `/quick-templates`, `/:id/read`, `/clear-all`, `/:id`) | Phase 7.2 | [ ] |
| 35 | **Communication: WhatsApp Templates** | `/api/v1/manager/communication/whatsapp-templates` (`/:id/preview`, `/:id`, `/:id/test`) | Phase 7.3 | [ ] |
| 36 | **Communication: WhatsApp Logs** | `/api/v1/manager/communication/whatsapp-logs` (`/:id/resend`, `/export-csv`) | Phase 7.4 | [ ] |

---

## Host Outbox Relay Workers & Event Registry Note
- Four bounded polling workers are wired in `backend/src/main.ts` against `public.outbox_events`:
  1. `CoreResourceChangeOutboxDispatchService` (`RESOURCE_CHANGE_EVENT_TYPES`) → `${streamKey}`
  2. `SuperadminDomainOutboxDispatchService` (`SUPERADMIN_DOMAIN_EVENT_TYPES` + `7` read-only legacy lowercase aliases relayed with `legacy_event_type`) → `${streamKey}:superadmin`
  3. `AdminDomainOutboxDispatchService` (`ADMIN_DOMAIN_EVENT_TYPES`, incl. `FINANCE.REFERRAL.DELETED`, `MEMBER.ID_CARD.GENERATED`, `MEMBER.ID_CARD.PRINTED`) → `${streamKey}:admin`
  4. `AuthDomainOutboxDispatchService` (`AUTH_DOMAIN_EVENT_TYPES`) → `${streamKey}:auth`
- Poison rows (nil UUID `aggregate_id`, unregistered `event_type`, missing/mismatched `events_log`) are quarantined to `DEAD_LETTER`. Draining `PENDING` rows requires **Redis `5.0+` / `7+`** (`XADD` Streams support).

## Complete Coverage Ledger
- **Frontend Leaf Pages Covered:** `36 / 36` active Manager leaf pages (`2` Dashboard + `7` Members + `4` Attendance + `3` Seats/Shifts/Lockers + `8` Finance + `5` Accounts/Assets + `4` Communication + `3` Settings) + `/auth/login` + Admin/Superadmin Phase 0 & Phase 8 cross-portal checks.
- **Domain Root Redirects (`8` Frontend domains):** `manager_dashboard`, `manager_members`, `manager_attendance`, `manager_seats_shifts_lockers`, `manager_finance`, `manager_accounts_assets`, `manager_communication`, `manager_settings`.
- **Backend Domains & Controllers Covered:** `11` Backend domain modules (`manager-navigation` extracted from `manager-core/` per Rule 2), `37 / 37` logical Manager modules (`68 / 68` NestJS controller files: `1` Navigation Shell + `36` Business submodules, `170` routes, `0` cross-domain imports).
- **Migrations & Governance References:** `171` master runtime migrations (`1796600000050-ManagerCore-ReconcileFreshSchemaDrift` aligns all `13` manager enum columns on fresh DBs); contract decisions recorded in `backend/src/backend-manager/ADR_CONTRACT_DECISIONS.md`; audit evidence tracked in `backend/BACKEND_MANAGER_RULE_CHECKLIST.md`.
