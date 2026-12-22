# Manager Dashboard & Portal — Deep Audit, Bug Registry & Simplification Blueprint

> **Audit Verdict: NOT PRODUCTION READY (HIGH UI BLOAT + MULTIPLE P0 RUNTIME FAILURES)**  
> Audited across Frontend (`frontend/src/app/frontend_manager/**`), Backend (`backend/src/backend-manager/**` vs `backend/src/backend-admin/**`), and live PostgreSQL (`89.251.29.42` / `library_os_master`).  
> Cross-referenced with [`FINANCE_PAYMENTS_DEEP_AUDIT_REPORT.md`](file:///home/pawan/Desktop/library_software/temp_test/FINANCE_PAYMENTS_DEEP_AUDIT_REPORT.md) for all Manager Finance & Accounting modules.

---

## 1. Executive Summary

1. **Sidebar & Cognitive Bloat (`36` Links / `9` Groups):**  
   [`MANAGER_NAVIGATION_ITEMS`](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_navigation/navigation/constants/ManagerNavigationNavigationConstants.ts#L135-L185) exposes **36 sidebar links** across **9 collapsible groups** plus 2 top-level links (`Dashboard`, `Reports`), with all 9 groups expanded by default in `ManagerNavigationNavigationSidebar.tsx`.
2. **High Dead/Empty Surface Area (`32` of `48` Live Tables Have `0` Rows):**  
   Live PostgreSQL inspection of `library_os_master` confirms **32** `manager_*`/`admin_*` tables hold **`0` rows**, while only **16** contain rows:
   - **Non-zero tables (`16`):** `admin_seats: 50`, `manager_idempotency_keys: 28`, `admin_lockers: 11`, `admin_members: 11`, `admin_payments: 11`, `manager_seat_allocation_history: 11`, `manager_member_attendances: 10`, `admin_membership_plans: 4`, `admin_expenses: 3`, `admin_shifts: 3`, `admin_support_tickets: 2`, `admin_daily_settlements: 1`, `admin_enquiries: 1`, `admin_staff: 1`, `manager_alumni_records: 1`, `manager_member_subscriptions: 1`.
   - **Zero-row tables (`32`):** `admin_assets`, `admin_auto_suspend_rules`, `admin_blacklist_entries`, `admin_branch_settings`, `admin_complaints`, `admin_coupons`, `admin_enquiry_follow_ups`, `admin_expense_categories`, `admin_library_pricing_rules`, `admin_locker_policies`, `admin_member_waivers`, `admin_notices`, `admin_notifications`, `admin_profile_settings`, `admin_referral_payout_vouchers`, `admin_referrals`, `admin_refunds`, `admin_security_deposits`, `admin_security_fraud_alerts`, `admin_security_policies`, `admin_staff_attendance`, `admin_staff_leave_requests`, `admin_staff_payrolls`, `admin_staff_roster_slots`, `admin_whatsapp_logs`, `admin_whatsapp_templates`, `ledger_entries`, `manager_admission_groups`, `manager_asset_maintenance_logs`, `manager_fines`, `manager_member_id_cards`, `manager_member_trust_scores`, `manager_payment_promises`. *(Note: `ledger_entries` + 32 empty manager/admin operational tables verified in session.)*
3. **Systemic Cross-Cutting Backend Defects:**
   - **Missing `branch_id` isolation on `:id` routes:** `JwtAuthGuard` (`manager-jwt-auth.guard.ts`) only validates/injects `query.branchId` and `body.branchId`. Audited Manager `:id` lookups and mutations omit `@ManagerBranchId()` and `AND branch_id = ...`, allowing a branch-scoped manager from Branch A to read/modify/delete Branch B records by UUID within the same `library_id`.
   - **Master DB vs Tenant DB Split Bug (`settings-security`):** `CoreUsersEntity` (`core/identity/repositories/core-users.entity.ts`) lives in `MASTER_DB`, yet `ManagerSettingsSecurityRepository` executes raw SQL against `public.users` on the `TENANT_DB` connection without checking `library_id` or revoking active sessions.
   - **Critical Postgres Enum / Schema Mismatches:** Even core actions (`seats-matrix`, `lockers-management`, `members-alumni`, `assets-register`, `assets-maintenance`, `finance_collect_fee`, `finance_security_deposits`, `accounts_daily_settlement`) fail at runtime because repositories read/write invalid statuses (`'AVAILABLE'` vs `'FREE'`, `'UNPAID'` in `manager_fines`, `'WORKING'`/`'UNDER_MAINTENANCE'` in `admin_assets`, `'OPEN'` in `manager_asset_maintenance_logs`, `'PENDING'` in `admin_expenses`, `'ESCALATED'` in `admin_complaints`, `'PARTIAL_DEDUCTED'` in `admin_security_deposits`, `'SUBMITTED'`/`'VARIANCE'` in `admin_daily_settlements`).
   - **`ValidationPipe({ forbidNonWhitelisted: true })` Crash:** `JwtAuthGuard` injects `request.query.branchId` for branch-scoped managers, causing GET DTOs that omit `branchId` (`ManagerWhatsappTemplatesQueryDto`, `ManagerWhatsappTemplatePreviewQueryDto`) to fail with `400 Bad Request`.

---

## 2. Simplification Decision Matrix (36 Links → 10 Core Links)

### 2.1 Target Navigation Architecture

```text
BEFORE (36 links, 9 groups)               AFTER (10 links, 4 groups)
───────────────────────────               ──────────────────────────
- Dashboard                               - Dashboard
- Reports (REMOVE)
                                          [FRONT DESK]
[CRM]                                     - Enquiries
- Enquiries                               - Students (Directory + New Admission + ID Card + Alumni)
                                          - Attendance & Absentees (Daily Check-in/out + Absentee Alerts + Auto-Suspend)
[MEMBERS] (7 links -> 1 link)             - Seats & Lockers (Matrix + Seat History tab + Lockers tab)
- Member Directory
- New Admission                           [MONEY]
- Group Admission (REMOVE / Admin)        - Fees & Dues (Collect/Renew + Fines & Receipts + Security Deposits)
- Alumni (Action/Tab in Students)         - Expenses
- Referral Bonus (Admin / Tab)            - Daily Settlement
- ID Card Generator (Student Drawer)
                                          [OPERATIONS]
[SEATS & SHIFTS] (3 links -> 1 link)      - Complaints & Maintenance
- Seat Matrix                             - Support & Notices
- Seat History (Drawer/Tab)
- Lockers (Tab)                           (Header Bar: Bell Notifications, Profile & Change Password)

[FINANCE] (8 links -> 1 link)
- Collect Fee / Renewals / Fines / Deposits -> Fees & Dues (3 tabs)
- Subscriptions (REMOVE)
- Payment Promises (REMOVE)
- Trust Scores (REMOVE)
- Auto-Suspend (Tab in Attendance & Absentees)

[OPERATIONS / ATTENDANCE] (4 links -> 1 link)
- Attendance Daily / Absentee Report -> Attendance & Absentees
- Monthly History (REMOVE - fake hash; show real log in Student Drawer)
- QR Scanner (REMOVE - prototype stub)

[ACCOUNTS & ASSETS] (5 links -> 2 links)
- Expenses / Daily Settlement -> Keep
- Seat Gap Report (REMOVE - moved to Admin Shifts)
- Assets (MOVE TO ADMIN)
- Asset Maintenance -> Merge with Complaints

[COMMUNICATION] (4 links -> 0 sidebar links)
- Complaints -> Merge with Maintenance
- Notification Center -> Top-bar Bell
- WhatsApp Logs / Templates -> REMOVE from Manager / Admin only

[HELP & SETTINGS] (3 links -> 1 link)
- Help & Support -> Support & Notices
- Branch Info -> Admin only
- Security Settings -> Admin (Policy/Alerts) + Profile Menu (Change Password)
```

---

## 3. Detailed Module-by-Module Audit & Recommendations

### A. REMOVE — Fake, Redundant, or Misleading Modules (10 Modules)

#### 1. `Reports` (`/dashboard_reports`)
- **Frontend:** Sends `startDate`/`endDate` ranges that Backend drops (`ManagerDashboardReportsQueryDto` only accepts `'This Week' | 'This Month' | 'Last 30 Days'`).
- **Backend (`manager-dashboard-reports-sql.helper.ts`, `ManagerDashboardReportsRepository`):**
  - Never queries `admin_payments` or `admin_expenses`; fabricates `grossRevenue = monthlyRate * studentsCount`.
  - 7 of 9 SQL builders (`buildSqlQuery1`, `2`, `5`, `6`, `7`, `8`, `9`) ignore `startExpr`.
  - `buildSqlQuery3` caps growth to `LIMIT 7` days; `buildSqlQuery4` hardcodes `CURRENT_DATE - INTERVAL '6 days'`.
  - `buildSqlQuery8` queries `admin_lockers` using non-entity statuses `('OCCUPIED', 'ALLOTTED', 'EXPIRING')`.
  - `buildSqlQuery9` labels all rows of `manager_asset_maintenance_logs` (regardless of status) as `"Pending Maintenance"`.
- **Why Remove:** Shows fabricated P&L numbers that contradict Admin Financial Reports. Operational metrics belong on **Dashboard**; true P&L belongs in **Admin**.

#### 2. `Subscriptions` (`/finance_subscriptions`)
- **Frontend:** Duplicates `Renewals`; `ManagerFinanceSubscriptionsRenewModal.tsx` runs a `250ms` `setTimeout` + local `setRows` mutation with hardcoded `1500000` paise (`₹15,000/mo`) and `800000` paise (`₹8,000/mo`).
- **Why Remove:** Redundant layer over plans/renewals that tricks managers with client-only Renew/Upgrade state.

#### 3. `Trust Scores` (`/finance_trust_scores`)
- **Database & Backend:** `manager_member_trust_scores` has **`0` rows** and **zero `INSERT`/`UPDATE` writers anywhere in the codebase**.
- **Frontend (`ManagerFinanceTrustScoresTrustScorePage.tsx`):** Compares lowercase `badge` against SQL `'RELIABLE'` and filters by `shift` which `manager-finance-trust-scores.repository.ts` never returns.
- **Why Remove:** Empty uncomputed metric; replace with simple overdue count/days on the student profile.

#### 4. `Payment Promises` (`/finance_payment_promises`)
- **Database:** `0` rows.
- **Frontend (`ManagerFinancePaymentPromisesPage.tsx`):** Create/Edit mutates React state only (lost on reload). "Collect Fee" button passes `id=${promise.id}` instead of `memberId`, and `Collect Fee` never marks a promise `'FULFILLED'`. Repository omits `daysUntilDue`.
- **Why Remove:** Over-engineered disconnected collections tab. Replace with a lightweight follow-up note/date on Enquiries or Collect Fee.

#### 5. `Seat Gap Report` (`/accounts_seat_gap_report`)
- **Backend (`manager-accounting-seat-gap-report.repository.ts`):** Queries `admin_shifts` + `admin_members` (**never reads `admin_seats`**), omits `sh.active = true` and `m.branch_id = sh.branch_id`, and duplicates `admin-shifts/shifts-gap`.
- **Frontend ([ManagerAccountsSeatGapReportApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/schemas/ManagerAccountsSeatGapReportApiSchema.ts), [useManagerAccountsSeatGapReportData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/hooks/useManagerAccountsSeatGapReportData.ts)):** Maps `shiftName (timing)` into `seatNo`, maps `vacantSeats` into `gapDays`, passes raw paise (`revenueGapMinor`) as `revenueLoss` (100x bug), and `updateSeatStatus` mutates TanStack Query cache only.
- **Why Remove:** Displays shift names under a "Seat No" column with 100x unit distortion. Shift utilization belongs in **Admin → Shifts**; vacant seats belong on **Seat Matrix**.

#### 6. `WhatsApp Templates` (`/communication_whatsapp_templates`)
- **Database:** `admin_whatsapp_templates` (`0` rows).
- **Frontend ([ManagerCommunicationWhatsappTemplatesPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesPage.tsx)):** `handleSave` & `handleTest` are toast-only stubs (`no` save/send backend endpoints exist).
- **Backend:** Read-only + preview (`'Rahul Sharma'`, `'INR 1,200'` fallback), omits `branchId` on query DTOs → throws **400 Bad Request** for branch-scoped JWTs due to `forbidNonWhitelisted`.
- **Why Remove:** Managers should not edit message templates; keep template management strictly in **Admin**.

#### 7. `WhatsApp Logs` (`/communication_whatsapp_logs`)
- **Database:** `admin_whatsapp_logs` (`0` rows).
- **Backend:** Duplicates `admin-communication/communication-whatsapp/logs`; omits `POST /`, `PATCH :id/status`, and `branch_id` isolation on `resendMessage`; `exportCsv` truncates to paginated 50 rows.
- **Why Remove:** Technical messaging delivery logs are an Admin/owner troubleshooting tool, not a front-desk daily workflow.

#### 8. `QR Scanner` (`/attendance_qr_scanner`)
- **Frontend:** Camera scanner permanently disabled; exposes hardcoded PIN `'1234'` + dev buttons (`LIB-001`, `LIB-005`); `ManagerAttendanceQrScannerHelpers.ts` hardcodes `STUDENT_SHIFT_SCHEDULE` + `const scanHour = 8.5`.
- **Backend:** Writes `'CHECKED_IN'`/`'CHECKED_OUT'` and `'QR_SCAN'`, conflicting with entity enum `PRESENT | ABSENT | LATE | EXCUSED` and `MANUAL | QR_SCANNER | BIOMETRIC`. `GET .../recent` is never called by FE.
- **Why Remove:** Prototype screen; integrate check-in/out cleanly inside **Attendance & Absentees**.

#### 9. `Monthly History` (`/attendance_monthly_history`)
- **Frontend:** `ManagerAttendanceMonthlyHistoryRegister.tsx` & `MemberModal.tsx` discard real backend logs returned by `manager-attendance-monthly-history.repository.ts` and generate fake grids via `pseudoAttendanceHash(...)` hardcoded to `'2026-11'`.
- **Why Remove:** Shows fabricated attendance calendars. Move real per-student attendance history into the **Student Profile Drawer** inside **Students**.

#### 10. `Group Admission` (`/members_group_admission`)
- **Database:** `manager_admission_groups` (`0` rows).
- **Frontend & Backend:** CSV upload (`handleBulkConfirmBatch`) is `localStorage`-only (`INITIAL_RECENT_GROUPS`). `admitGroup` duplicates `admitMember`'s loop, loses remainder paise (`Math.floor`), hardcodes `manager_member_subscriptions.discount_minor = 0`, skips validating `shiftId`/`paymentMode`, **never checks or updates `admin_lockers` when `lockerId` is set**, and skips `ledger_entries`.
- **Why Remove (or Gate via Admin/Superadmin Feature Flag):** Rare bulk flow better owned by Admin CSV import or disabled by default.

---

### B. MERGE / CONSOLIDATE — Reduce Fragmentation (**15 Modules → 6**)

1. **`Member Directory` + `New Admission` + `ID Card Generator` + `Alumni` + `Referral Bonus` → `Students` (with `+ New Admission` & Drawer Actions)**
   - **Verified Bugs & Overlaps:**
     - `members-directory` duplicates `admin-members/members-directory` (`admin_members`) without `DELETE :id`, KYC document endpoints, or seat/shift/locker edit support, and maps `PENDING` to `'Active'`.
     - `members-new-admission` duplicates `admin-members-directory.createMember`: Manager `admitMember` ignores `dto.paymentType`, omits `shiftId`/`referredByMemberId`/`enquiryId` validation, skips `ledger_entries`, and hardcodes `discount_minor = 0`.
     - `members_id_card_generator` FE ([manager_members_id_card_generator.url_config.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/config/manager_members_id_card_generator.url_config.ts#L17-L19)) **never calls** its own backend (`manager_member_id_cards` has `0` rows)—it fetches `/api/v1/manager/members/directory` and fakes WhatsApp dispatch with toasts, while BE allows `templateCode` length `64` vs entity `varchar(40)`.
     - `members-alumni` (`ManagerMembersAlumniClient.tsx`) deletes only from `localStorage` (`ALUMNI_STORAGE_KEY`), computes `officersPercent` via regex, and BE **crashes/corrupts DB enums** by setting `admin_seats.status = 'AVAILABLE'`, `admin_lockers.status = 'AVAILABLE'` (instead of `'FREE'`), and `deposit_settlement_status = 'PENDING'` (not in `HELD | SETTLED | REFUNDED | NONE`).
     - `members-referral-bonus` duplicates `admin-finance/finance-referrals` (`admin_referrals`, `admin_referral_payout_vouchers`) without `AdminReferralPayoutMode` (`FEE_ADJUSTMENT | CASH_UPI`) validation or `branch_id` checks.
   - **Consolidation:** Unified **Students** module with `+ New Admission` drawer, inline **Print/Download ID Card**, **Move to Alumni** action (delegating seat/locker release cleanly), and referral payout handled/verified in Admin.

2. **`Seat Matrix` + `Seat History` + `Lockers` → `Seats & Lockers`**
   - **P0 Runtime Blockers:**
     - `ManagerSeatsMatrixRepositoryBase.allocateSeat()` rejects all `'FREE'` seats because it checks `status !== 'AVAILABLE'`, and both `allocateSeat`/`releaseSeat` write `status = 'AVAILABLE'` (invalid `AdminSeatStatus`: `FREE | OCCUPIED | EXPIRING | MAINTENANCE | BROKEN`) and `'TRANSFERRED'` to `manager_seat_allocation_history` (`ACTIVE | COMPLETED | RELEASED`).
     - `manager_seats_matrix.api.ts` reads `studentName` instead of BE `student` (occupant names always `undefined`); `allocateMutation`/`releaseMutation` pass stripped `seat.id` (e.g. `"01"`) instead of `seat.uuid` → **`400 Bad Request` (`ParseUUIDPipe`)**. `addSeat`, `swapSeats`, `maintenance`, and `Config` are local-state only; `ModalHistoryTab` is hardcoded (`Priya Verma`).
     - `ManagerLockersManagementRepositoryBase.allotLocker()` checks `status !== 'AVAILABLE'` (rejects all `'FREE'` lockers with `409`); `releaseLocker()` sets `'AVAILABLE'`; `reportLostKey()` inserts `'UNPAID'` into `manager_fines` (crashes `CHK_mgr_fines_status`: `PENDING | PARTIAL | PAID | WAIVED | OVERDUE`); FE `ManagerLockersManagementMapper.ts` sends `r.id` (`"L-01"`) instead of `r.uuid` → **`400 Bad Request` (`ParseUUIDPipe`)**.
   - **Consolidation:** Single **Seats & Lockers** workspace with `Matrix`, `History` drawer/tab, and `Lockers` tab.

3. **`Collect Fee` + `Renewals` + `Fines & Payments` + `Security Deposits` → `Fees & Dues` (3 Sub-Tabs)**
   - **Verified Bugs ([`FINANCE_PAYMENTS_DEEP_AUDIT_REPORT.md`](file:///home/pawan/Desktop/library_software/temp_test/FINANCE_PAYMENTS_DEEP_AUDIT_REPORT.md)):**
     - `finance_collect_fee`: Sends `'BANK_TRANSFER'` (violates `chk_adm_pay_mode`), hardcodes `₹1,200`–`₹12,000` fallback rates, stubs Coupon `Apply` (`'unavailable'`), returns mismatched keys (`dueFeeMinor` vs `dueAmountMinor`, `paymentId` vs `id`), skips `ledger_entries`.
     - `finance_renewals`: **100x Overcharge Bug** (`planPriceMinor * 100` → `₹1,20,000`), overwrites prior unpaid `due_fee_minor`, leaves old `ACTIVE` subscription open, and uses client-only stubs for seat release/import/bulk SMS.
     - `finance_fines_payments`: Never queries `admin_payments` (`11` live payments invisible); UI `collectManagerFine` sends `{ amountPaidMinor, paymentMode, referenceId }` vs BE `{ mode, remark }`; UI filter names (`Overdue Book`, `Lost Book Charge`) mismatch DB `fine_type` (`LATE_FEE`, `LOST_KEY`, `DISCIPLINE`, `DAMAGE`); `DashboardTab` hardcodes `62%` UPI / `26%` Cash / `12%` Card; `waiveFine` overwrites `waived_minor` and lacks idempotency.
     - `finance_security_deposits`: **100x Display Bug** (`formatDepositInr` misses `/ 100`), mixes paise + rupees in `RefundModal`, crashes SQL on `'PARTIAL_DEDUCTED'` (`chk_adm_sec_dep_status`) and non-existent `admin_refunds` columns (`refund_number`, `amount_minor`, `mode`, `refund_date`, `approved_by`), and records all refunds as `'CASH'` due to `paymentMode` vs `mode` key mismatch.
   - **Consolidation:** One **Fees & Dues** center (`Collect / Renew`, `Fines & Receipts`, `Security Deposits`) backed by shared transactional services posting to `admin_payments`, `manager_fines`, `admin_refunds`, `admin_coupons`, and `ledger_entries`.

4. **`Attendance Daily` + `Absentee Report` + `Auto-Suspend` → `Attendance & Absentees`**
   - **Verified Bugs:**
     - `attendance_daily`: `markAttendance` increments `consecutive_absent_days` on every save (even duplicate same-day `ABSENT`) and doesn't reset on `CHECKED_OUT`; FE maps `CHECKED_IN`/`CHECKED_OUT`/`OVERSTAY` to `null`; `evictOverstay` is cache-only; `handleSyncAttendance` is a `600ms` timeout; `ManagerAttendanceDailyFloorTurnoverQueue.tsx` is static mock (`Rahul Sharma SL-001`).
     - `attendance_absentee_report`: `notifyParent` / `sendAlerts` ignore SMS/WhatsApp payload and only toggle `parent_notified = true`; FE `markExcused`/`revokeExcused` are cache-only.
     - `finance_auto_suspend`: Queue hardcodes `consecutive_absent_days >= 3` instead of reading `admin_auto_suspend_rules`; `reinstateMember` leaves `due_fee_minor` & `fee_status = 'DUE'` unchanged while FE toasts `"dues cleared!"`.
   - **Consolidation:** Unified **Attendance & Absentees** view (`Daily Attendance`, `3+ Day Absentees & Suspend Queue`).

5. **`Complaints` + `Asset Maintenance` → `Complaints & Maintenance`**
   - **Verified Bugs:**
     - `communication_complaints`: FE `ManagerCommunicationComplaintsAddModal.tsx` submits only to React `localComplaints` state (never calls `createManagerComplaint`); BE `MANAGER_COMPLAINT_STATUSES` includes `'ESCALATED'` (invalid `AdminComplaintStatus`: `OPEN | IN_PROGRESS | RESOLVED`); `subject` allows `200` chars vs `varchar(160)`.
     - `assets_maintenance`: BE inserts `'OPEN'` into `manager_asset_maintenance_logs` (`PENDING | IN_PROGRESS | COMPLETED`), sets `admin_assets.status` to invalid `'UNDER_MAINTENANCE'`/`'WORKING'`, auto-posts `admin_expenses` with invalid `'PENDING'` (needs `'PENDING_APPROVAL'`), and allows `issue` length `500` vs `varchar(255)`.

---

### C. MOVE TO ADMIN / REMOVE POLICY ACCESS (4 Modules)

| Manager Module | Reason to Move / Restrict |
|---|---|
| **`Security Settings`** | **Privilege Escalation + Dead UI:** `BRANCH_MANAGER` can currently mutate library-wide `admin_security_policies` (`mfaRequired`, `sessionTimeoutMinutes`) and receives cross-branch fraud alerts in response. FE **Active Sessions** (`setTimeout 250ms`), **Login History**, and **2FA Setup** are not backed by the Manager API, and `changePassword` writes to `public.users` on the wrong DB (`TENANT_DB` instead of `MASTER_DB`). Keep only **Change My Password** in the header profile menu; move policies & fraud alerts strictly to **Admin**. |
| **`Branch Info`** | Duplicates `admin-settings/settings-branches` (`admin_branch_settings`), returns `wifi_password` in plaintext, and throws 404 if row is missing. Centralize branch configuration in **Admin**. |
| **`Assets Register`** | Duplicates `admin-assets/assets-register` (`admin_assets`). Manager's copy crashes on `status = 'WORKING'` (`AdminAssetStatus` mismatch) and passes `null` for `NOT NULL` columns (`location_within_branch`, `vendor_name`). Keep capital asset inventory in **Admin**. |
| **`Notification Center`** | [ManagerCommunicationNotificationCenterNotificationDraftForm.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_forms/ManagerCommunicationNotificationCenterNotificationDraftForm.tsx#L76-L82) is a fake toast-only dispatcher (`no POST /` route exists on BE), tabs hardcode badge `'3'`, and inbox reads/clears duplicate Admin notifications. Move inbox alerts to the **top-bar bell icon**; move A4 flyer/broadcasts under Support/Notices or Admin. |

---

### D. KEEP & FIX — Daily Desk Essentials (`Dashboard`, `Enquiries`, `Expenses`, `Daily Settlement`, `Support & Notices`)

1. **`Dashboard` (`/dashboard_overview`):**
   - **Fix:** All 5 controller routes (`GET /`, `kpis`, `recent-activity`, `occupancy-summary`, `quick-stats`) run the identical query, `timeRange` is ignored, 4 widgets (`LiveShiftBar`, `CashDrawerCard`, `OperationalAlerts`, `BirthdayWidget`) never receive fields from `getOverview()`, `LIMIT 24` clips seats, `'LATE'` attendance is omitted, and seat queries disagree on `'OCCUPIED' | 'ALLOCATED' | 'EXPIRING' | 'RESERVED'`.
2. **`Enquiries` (`/members_enquiries`):**
   - **Fix:** Unblock FE `crm_mutations_unavailable_host_contract` & remove duplicate `sessionStorage` follow-up storage (`ManagerMembersEnquiriesDetailPage.tsx`); add `PATCH :id` & `DELETE :id` + `branch_id` isolation; harmonize `admin_enquiries` logic with Admin CRM.
3. **`Expenses` (`/accounts_expenses`):**
   - **Fix:** Persist user-entered `voucherNo` when provided instead of always auto-generating, return `source` instead of `isPettyCashRequest`, export >20 rows in CSV, and ensure Admin/Manager reports filter `status = 'APPROVED'` instead of `<> 'REJECTED'`.
4. **`Daily Settlement` (`/accounts_daily_settlement`):**
   - **Fix:** Align statuses (`'SUBMITTED'`/`'VARIANCE'` vs Admin `'PENDING_APPROVAL'`/`'DISCREPANCY_FLAGGED'`), fix `manager_id NOT NULL` (`dto.managerId ?? user.id`), separate `CARD` and `BANK` from `UPI` (`getKpis` currently uses `mode <> 'CASH'`), include `'COMPLETED'` payments, and avoid stamping branch-wide daily totals onto a single shift row.
5. **`Support & Notices` (`/settings_help_support`):**
   - **Fix:** Replace stubbed `getSystemStatus` (`Boolean(dataSource?.isInitialized)`) with an actual `SELECT 1` probe, align `subject` length (`200` vs `180`), validate `priority` enum, and verify branch-level vs library-wide `admin_notices` visibility.

---

## 4. Recommended Remediation Sequence

1. **P0 Unblockers (Runtime Crashes & Unit Bugs):** Fix `'FREE'` vs `'AVAILABLE'` + UUID param mapping in `Seats` & `Lockers` & `Alumni`; fix `100x` unit bugs in `Renewals` & `Security Deposits`; fix `'BANK_TRANSFER'` -> `'BANK'` in `Collect Fee`; fix `admin_refunds` column names; fix `manager_fines` `'UNPAID'` & `assets_maintenance` enum values; fix `ValidationPipe` `branchId` DTO rejection on `WhatsApp Templates` (or remove module).
2. **Security & Isolation:** Inject `@ManagerBranchId()` across all Manager `:id` repository queries/mutations; restrict `settings-security` policy edits to Admin and route `changePassword` to `MASTER_DB` (`core/identity`).
3. **UI Pruning & Consolidation:** Collapse the Manager sidebar from **36 links (9 groups)** to the **10 core desk links (4 groups)** above, eliminating fake local-state / mock screens and wiring the merged **Students**, **Seats & Lockers**, **Fees & Dues**, **Attendance & Absentees**, and **Complaints & Maintenance** workflows cleanly to PostgreSQL + `ledger_entries`.

