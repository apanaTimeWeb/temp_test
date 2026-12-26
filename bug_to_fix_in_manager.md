Ran list Screen 1 Manager files
Ran call live Manager Dashboard & Navigation APIs on VPS
Ran query live VPS DB state for Manager Screen 1 · Exited with code 1
Analyzed manager-dashboard-overview.repository.ts:L1-192
Analyzed manager-dashboard-overview-counts.repository.ts:L1-130
Analyzed manager-dashboard-overview.mapper.ts:L1-102
Analyzed ManagerNavigationNavigationHeader.tsx:L70-140
Ran check DB & full Manager Dashboard API across timeRanges
Analyzing ManagerDashboardOverviewPage.tsx:L1-150
Analyzing ManagerDashboardOverviewHeaderBar.tsx:L100-195
Analyzing ManagerDashboardOverviewCashDrawerCard.tsx:L1-120
Analyzing ManagerDashboardOverviewActionItems.tsx:L1-110
Analyzing ManagerDashboardOverviewSeatMapSection.tsx:L1-130
Analyzed admin-dashboard-overview-read.repository.ts:L1-110
Ran query VPS tables for Manager Screen 1 cross-check · Exited with code 1
Ran list Manager dashboard_overview components & check DB rows · Exited with code 1
Ran list sub-component paths & inspect live DB state
Analyzed ManagerDashboardOverviewClient.tsx:L1-160
Analyzed ManagerDashboardOverviewHeaderBar.tsx:L1-189
Analyzed ManagerDashboardOverviewKpiGrid.tsx:L1-120
Analyzed ManagerDashboardOverviewLiveShiftBar.tsx:L1-110
Analyzed ManagerDashboardOverviewCashDrawerCard.tsx:L1-120
Analyzed ManagerDashboardOverviewActionItems.tsx:L1-110
Analyzed ManagerDashboardOverviewSeatMatrix.tsx:L1-86
Analyzed ManagerDashboardOverviewOperationalAlerts.tsx:L1-100
Analyzed ManagerDashboardOverviewBirthdayWidget.tsx:L1-100
Analyzed ManagerDashboardOverviewRecentActivity.tsx:L1-120
Analyzed ManagerDashboardOverviewClient.tsx:L161-223
Analyzed ManagerDashboardOverviewKpiThemes.ts:L1-100
Analyzed manager_dashboard_overview_domain_en.json:L80-130
Ran list navigation-shell backend files
Ran check VPS DB and custom range error
Analyzed manager-navigation-shell.service.ts:L1-100
Analyzed manager_dashboard_overview.url_config.ts:L1-25
Ran inspect VPS tables and custom date error
Analyzed manager-navigation-shell.service.ts:L101-200
Analyzed manager-dashboard-overview.service.ts:L1-100
Analyzed manager-dashboard-overview.controller.ts:L1-100
Ran check admin_notifications, libraries, custom dates, kpis week
Analyzed manager-navigation-shell.service.ts:L201-291
Analyzed ManagerDashboardOverviewKpiThemes.ts:L101-161
Ran find auth login DTO fields
Ran inspect branches and users on VPS DB · Exited with code 1
Analyzed manager-dashboard-overview.dto.ts:L1-51
Ran locate auth login controller
Ran query branches and users with roles · Exited with code 1
Analyzing public-auth-sign-in.dto.ts:L1-65
Ran check branches, users, and admin_staff rows · Exited with code 1
Analyzed public-auth-sign-in-command.controller.ts:L1-60
Ran inspect admin_staff and users rows
Ran test custom inverted dates and week KPIs on live API
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L1-111
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

Both tracking files are updated and synchronized:
- Bug Tracker: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) (artifact mirror: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md))
- Feature & Merge Tracker: [MANAGER_FEATURES_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_FEATURES_TRACKER.md) (artifact mirror: [MANAGER_FEATURES_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_FEATURES_TRACKER.md))

---

## Manager Screen 1 (`01 Dashboard Overview`) — Deep Audit (`13aaea9`)

**Screenshot Verified:** [media_1798295838408_f1f222be.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798295838408_f1f222be.png) (`Sat, 26 Dec 2026`, `Good Evening anand`)

### 1. Live VPS API & PostgreSQL Check (`13aaea9`)
- **Profile & Bell (`navigation-shell`):**
  - `GET /api/v1/manager/navigation/profile` returns `userName: "anand"`, `branchLabel: "lahartara branch"`, `branchId: null`, and **no `libraryName`** (even though `public.libraries.name = 'buildroonix library'`).
  - `GET /api/v1/manager/navigation/notifications` returns `data: []` (`public.admin_notifications = 0` rows while `public.outbox_events` has 42 unconsumed event types).
- **Dashboard APIs (`timeRange=today` vs `week` vs inverted `custom`):**
  - `timeRange=today`: `Total Members: 5`, `Today Attendance: 0`, `New Inquiries: 1 ("+0 today")`, `Seats Occupied: "5/12"`; `liveShift.currentShiftName: "Morning Shift"`; `cashDrawer`: `₹0.00 / ₹0.00` (`settlementStatus: "pending"`).
  - `timeRange=week` (`/manager/dashboard` & `/manager/dashboard/kpis`): `Today Attendance: 3` (`60% capacity`), **`New Inquiries: 1 ("+3 today")`** (leaks `"+3 today"` on weekly scope), `cashDrawer`: Cash `₹2,050.00` (`205000`), UPI `₹11,936.00` (`1193600`), Total `₹13,986.00` (`1398600`).
  - `timeRange=custom&startDate=2026-12-26&endDate=2026-12-20`: fails with **HTTP `400`** (`MANAGER.DASH_OVERVIEW.VALIDATION_FAILED`: `"startDate cannot be after endDate"`).
- **Live PostgreSQL (`library_os_master`):**
  - `public.admin_seats`: `12` rows (`5` `OCCUPIED`, `6` `FREE`, **`1` `MAINTENANCE` `B-06`** — all `shift_id IS NULL`).
  - `public.admin_members`: `6` rows (`5` `ACTIVE`, `1` `EXPIRED` `Sneha Gupta`, `1` `DUE` `Vikram Tiwari`, `Ananya Mishra` hidden by `LIMIT 5`).
  - `public.manager_payment_promises`: `2` `PENDING` rows (`₹500` Vikram Tiwari + `₹250` Sneha Gupta).
  - `public.admin_expenses`: `2` rows (`2026-12-24`: `₹5,200` `BANK` `PENDING_APPROVAL`, `₹450` `CASH` `APPROVED`).
  - `public.admin_daily_settlements`: `1` row (`2026-12-24`, `DISCREPANCY_FLAGGED`, `opening_cash_minor = 50000`, `actual_handover_cash_minor = 205000`).
  - `public.branches.shifts_count = 2` despite `4` active shifts in `public.admin_shifts`; `public.admin_staff` has active manager `anand` (`admin@anand.com`), while Admin Screen 26 (`Attendance & Shifts`) shows `0` staff.

---

### 2. Admin vs Manager Sync Status
- **FIXED in `13aaea9`:** [admin-dashboard-overview-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-repositories/admin-dashboard-overview-read.repository.ts#L90-L102) now filters `admin_payments` by `('PAID', 'COMPLETED')` and `admin_enquiries` by `('NEW', 'FOLLOW_UP', 'VISITED')`, matching Manager.
- **STILL IN CONFLICT:** Admin tracks `maintenance_seats` (`IN ('MAINTENANCE', 'BROKEN')`), exposes both `total_members` (`6`) and `active_members` (`5`), and nets `admin_refunds` / tracks `admin_expenses`. Manager does none of these on Screen 1.

---

### 3. Open Bugs Found on Manager Screen 1 (`13aaea9`)

1. **[HIGH] Hardcoded Header Library Name (`Central Library`) & Empty Notification Bell (`0`)**
   - [ManagerNavigationNavigationHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationHeader.tsx#L94-L106) hardcodes `{tManagerUi('central_library')}` (`"Central Library"`) because [manager-navigation-shell.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.ts#L220-L264) `getHeaderProfile` omits `libraryName` (and returns `branchId: null`).
   - Notification bell reads `public.admin_notifications` ([manager-navigation-shell.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-navigation/navigation-shell/navigation-shell-services/manager-navigation-shell.service.ts#L92-L127)) which stays at `0` while `outbox_events` is not drained.

2. **[HIGH] `B-06` (`MAINTENANCE`) Shown Green (`available`) & Counted in `5/12` Capacity**
   - [manager-dashboard-overview.mapper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-mappers/manager-dashboard-overview.mapper.ts#L73-L78) (`mapOverviewSeatStatus`) only checks `OCCUPIED` / `EXPIRING` -> `'occupied'` and defaults everything else (including `MAINTENANCE` seat `B-06`) to `'available'`, while [manager-dashboard-overview-counts.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-counts.repository.ts#L45-L60) includes `B-06` in the denominator `12`.

3. **[HIGH] Clock-Blind `Current Shift` (`Morning Shift` at `Good Evening`) & `In Hall Now: 5 Students` vs `0` Attendance**
   - [manager-dashboard-overview.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview.repository.ts#L1-L192) picks `ORDER BY start_time ASC, id ASC LIMIT 1` (`Morning Shift 06:00 - 12:00 • Ends 12:00`) without checking `NOW()` (IST) against shift hours.
   - `In Hall Now: 5 Students (42% Full)` in [ManagerDashboardOverviewHeaderBar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_sections/ManagerDashboardOverviewHeaderBar.tsx#L1-L189) uses `occupied_seats` (`5`) even though live biometric/QR `Attendance Today` is `0`.

4. **[HIGH] Misleading `Today's Cash Drawer` (`Register #1 • Counter Balance`)**
   - [manager-dashboard-overview-counts.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-repositories/manager-dashboard-overview-counts.repository.ts#L65-L130) sums gross `CASH` `admin_payments` as `cashInDrawerMinor` / `Counter Balance`, ignoring `opening_cash_minor` (`₹500`), approved `CASH` expenses (`₹450`), and `admin_refunds`.
   - `settlement_verified` uses `EXISTS` across the entire selected range, so approving any single day marks a full `week`/`month` range `Reconciled`.

5. **[MEDIUM] Scope Badges, `"+3 today"` Leak, `Action Items: 3`, Plural Grammar, Unvalidated `Custom` Dates & Local Birthday Wish**
   - **7 cards ignore `timeRange`** (`Current Shift`, `Total Students`, `Occupied Seats`, `Mini Seat Matrix`, `My Action Items`, `Recent New Admissions`, `Recent Enquiries`) while still stamping `[TODAY]` / `[THIS WEEK]` / `[THIS MONTH]` badges (causing `25 Dec` rows under `Sat, 26 Dec` `[TODAY]`).
   - **Week/Month API leaks `"+3 today"`:** [ManagerDashboardOverviewKpiGrid.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_sections/ManagerDashboardOverviewKpiGrid.tsx#L1-L120) switches card titles on non-`today` periods, but `/manager/dashboard?timeRange=week` still sends `trend: "+3 today"` on `New Inquiries`.
   - **`My Action Items` badge prints `3`** ([ManagerDashboardOverviewActionItems.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_widgets/ManagerDashboardOverviewActionItems.tsx#L101-L103) renders `{items.length}` instead of open total `2`) and misses the `2` `PENDING` rows in `manager_payment_promises`.
   - **`Floor & Ops Attention` renders `"1 Action Items"`** ([ManagerDashboardOverviewOperationalAlerts.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_widgets/ManagerDashboardOverviewOperationalAlerts.tsx#L49), [manager_dashboard_overview_domain_en.json](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_overview/locales/manager_dashboard_overview_domain_en.json#L106)) and reuses `openEnquiriesCount` (`1`) across KPI, Action Items, and Ops Attention.
   - **`Total Students` (`5`) vs `Recent New Admissions` mismatch:** Excludes `EXPIRED` `Sneha Gupta` from KPI `5` while displaying her in `Recent New Admissions`, and `LIMIT 5` hides active `Ananya Mishra`.
   - **`Custom` date inputs (`HeaderBar`):** `<input type="date">` lets users pick `startDate > endDate`, triggering API `HTTP 400`.
   - **`BirthdayWidget` `"Send WhatsApp Wish"`:** [ManagerDashboardOverviewBirthdayWidget.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_overview/components/manager_dashboard_overview_widgets/ManagerDashboardOverviewBirthdayWidget.tsx#L22-L41) opens `wa.me/...` and toggles local React state only — zero API/DB `admin_whatsapp_logs` tracking.

---

### 4. Clickable Buttons / Routes & Feature Complexity Verdict
- **Buttons & Links:** All Quick Actions (`New Admission`, `New Enquiry`, `Collect Fee`, `Attendance`, `QR Scanner`), `View Reports`, `Full Matrix`, `View all` links, KPI cards, and Action Item cards route via [manager_dashboard_overview.url_config.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_overview/config/manager_dashboard_overview.url_config.ts) to valid Manager routes; Mini Seat Matrix tiles navigate to `seats_matrix` on click.
- **Feature Merge Verdict:** **Keep (`01 Dashboard Overview`)** as the primary daily landing workspace (`manager:dashboard`), though `Action Items` and `Floor & Ops Attention` overlap visually and share `openEnquiriesCount`.



Ran list Manager Screen 2 Reports files
Ran query VPS DB and live Screen 2 Reports APIs
Analyzed manager-dashboard-reports.dto.ts:L1-41
Analyzed manager-dashboard-reports.controller.ts:L1-70
Analyzed manager-dashboard-reports-base.repository.ts:L1-35
Analyzed manager-dashboard-reports.repository.ts:L1-150
Analyzed manager-dashboard-reports.mapper.ts:L1-79
Ran read full file list of dashboard_reports
Ran query live DB rows for Screen 2 Reports · Exited with code 1
Analyzed manager-dashboard-reports-sql.helper.ts:L1-122
Analyzed manager-dashboard-reports-sql.helper.ts:L122
Analyzed ManagerDashboardReportsPage.tsx:L1-120
Analyzed ManagerDashboardReportsHeader.tsx:L1-130
Analyzed ManagerDashboardReportsComplaintsChart.tsx:L1-71
Analyzed ManagerDashboardReportsTablesGrid.tsx:L1-130
Ran query live DB tables and Screen 2 Reports APIs
Analyzed ManagerDashboardReportsHeader.tsx:L131-200
Analyzed manager_dashboard_reports.api.ts:L1-63
Analyzed useManagerDashboardReports.ts:L1-51
Analyzed ManagerDashboardReportsCsvExport.ts:L1-86
Analyzed ManagerDashboardReportsTableCard.tsx:L1-43
Analyzed manager-dashboard-reports.repository.ts:L145-156
Analyzed ManagerDashboardReportsManager_reports.css:L1-100
Ran inspect DB rows from step 6860 output
Analyzed ManagerDashboardReportsTablesGrid.tsx:L131-210
Analyzed ManagerDashboardReportsNativeTable.tsx:L1-120
Analyzed ManagerDashboardReportsAttendanceChart.tsx:L1-80
Analyzed ManagerDashboardReportsShiftOccupancyChart.tsx:L1-71
Analyzed ManagerDashboardReportsGrowthChart.tsx:L1-79
Analyzed ManagerDashboardReportsKpiGrid.tsx:L1-100
Ran read admin_shifts and admin_members from step 6860 output
Ran check Admin reports equivalents
Ran verify shifts, maintenance logs, payments breakdown, custom error
Analyzed ManagerDashboardReportsPage.tsx:L121-152
Ran verify admin_shifts capacity and admin_refunds count
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L100-128
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

Both tracking files are updated for **Manager Screen 2 (`02 Reports & Analytics`)**: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) (artifact: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md)).

---

## Manager Screen 2 (`02 Reports & Analytics`) — Deep Audit (`13aaea9`)

**Screenshot Verified:** [media_1798296709654_eddc6ff6.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798296709654_eddc6ff6.png) (`This Month` selected)

### 1. Live VPS API & PostgreSQL Verification (`13aaea9`)
- **`GET /api/v1/manager/dashboard/reports?range=This Month` (`This Week` & `Last 30 Days` return the exact same JSON):**
  - `kpiCards`: `Active Members: "5"`, `Avg Attendance: "100%"`, `New Admissions: "6"`, `Open Enquiries: "1"`.
  - `occupancyData` (`Shift-wise Occupancy`): `Morning Shift: 2`, `Full Day Shift: 1`, `Afternoon Shift: 1`, `Evening Shift: 0` (displayed on donut as `50.0% / 25.0% / 25.0%`).
  - `growthData` (`Student Growth Trend`): `20 Dec .. 26 Dec` (`25 Dec joined: 6`).
  - `attendanceData` (`Monthly Attendance Trend`): `Sun..Sat` (`Thu: 100`, all others `0`).
  - `complaintsData`: `[{"name": "Facilities", "value": 1}]`.
  - `seatRows`: `Morning Shift 2%`, `Full Day Shift 1%`, `Afternoon Shift 1%`, `Evening Shift 0%`.
  - `lockerRows`: `All Lockers: occupied 2, total 10, pct "20%"`.
  - `conversionRows`: `Dec 2026: newEnq 3, converted 2, rate "67%"`.
  - `maintenanceRows`: `[]`.
  - `shiftProfitabilityRows`:
    - `Morning Shift`: `3` enrolled, `₹1,200`, gross `₹3,900`, `100%`, `High`
    - `Full Day Shift`: `1` enrolled, `₹2,200`, gross `₹2,916`, `100%`, `High`
    - `Afternoon Shift`: `1` enrolled (`Vikram Tiwari`), `₹1,000`, gross **`₹700`**, **`0%`** collection rate, `Moderate`
    - `Evening Shift`: **`0` enrolled** (`Sneha Gupta` `EXPIRED`), `₹900`, gross **`₹6,470`**, **`0%`** collection rate, `Moderate`
- **Live DB (`library_os_master`):**
  - `public.admin_shifts.capacity`: `Morning 150`, `Full Day 100`, `Afternoon 150`, `Evening 100` (while `public.admin_seats` only has **`12`** physical seats).
  - `public.admin_payments`: `EXPIRED` `Sneha Gupta` (`Evening Shift`) paid `₹6,120 + ₹250 + ₹100 = ₹6,470`; `ACTIVE` `Vikram Tiwari` (`Afternoon Shift`, `fee_status = 'DUE'`) paid `₹700`; total gross = `₹13,986` (`admin_refunds = 0`).
  - `public.manager_member_attendances`: `3` rows (`2026-12-24` Thu: `PRESENT`, `LATE`, `PRESENT`), `0` rows on `2026-12-25` or `2026-12-26`.
  - `public.manager_asset_maintenance_logs`: `0` rows (while `public.admin_seats` has `B-06 = MAINTENANCE`).

---

### 2. Bugs & Cross-Portal Conflicts Found on Screen 2

1. **[HIGH] `Evening Shift` Ghost `₹6,470` Revenue With `0` Enrolled & `Afternoon Shift` `₹700` Showing Green `0%` Collection Rate**
   - [manager-dashboard-reports-sql.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L20-L40) (`buildSqlQuery2`) filters `students_count` and `paid_students` to `m.status = 'ACTIVE'`, whereas `actual_collected_minor` sums `admin_payments` across **all** member statuses (`Sneha Gupta` is `EXPIRED`), producing `0 Enrolled` alongside `₹6,470` gross revenue on `Evening Shift`.
   - [manager-dashboard-reports.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports.repository.ts#L145-L155) computes `collectionRate` from `paid_students / students_count` instead of collected vs billed revenue (`Vikram Tiwari` paid `₹700` of `₹1,000` yet shows **`0%`**), and [ManagerDashboardReportsTablesGrid.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_table_parts/ManagerDashboardReportsTablesGrid.tsx#L114-L118) hardcodes green `text-success-text` even on `0%`.

2. **[HIGH] `Avg Attendance = 100%` Inflation, Shift Capacity `150` Illusion (`2%` vs `42%` Matrix) & Donut-of-Percentages**
   - `buildSqlQuery1` ([manager-dashboard-reports-sql.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L7-L14)) computes `COUNT(PRESENT | LATE) / COUNT(*)` only across logged attendance rows (`3/3 = 100%`), ignoring the `5` active members absent on `25 Dec` and `26 Dec`.
   - `seatRows` & `occupancyData` divide active members by `admin_shifts.capacity` (`150 / 100 / 150 / 100` — same root conflict as Admin `Shift Gap` inflation) instead of physical `admin_seats` (`12`), turning `5/12 (42%)` occupancy into **`2% / 1% / 1% / 0%`**. Worse, `occupancyData` feeds those rounded per-shift percentages (`2, 1, 1, 0`) into a **Donut Chart**, rendering `50.0% / 25.0% / 25.0%`.

3. **[HIGH] `Custom Range` Inverted Dates Lock User Out of Header Controls**
   - Selecting `startDate > endDate` sends `range=This Month&startDate=...&endDate=...` -> API `HTTP 400` (`MANAGER.DASH_REPORTS.VALIDATION_FAILED`).
   - In [ManagerDashboardReportsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_views/ManagerDashboardReportsPage.tsx#L65-L95), `if (query.isError)` returns an error block **instead of `<ManagerDashboardReportsHeader>`**, hiding the date inputs so `Retry` only loops on the same invalid URL.

4. **[HIGH] `This Month`, `Last 30 Days` & `Custom Range` Truncated to 7 Days (`Student Growth` & `Monthly Attendance Trend`)**
   - `buildSqlQuery3` (`LIMIT 7`) and `buildSqlQuery4` (`GREATEST($2::date, ($3::date - INTERVAL '6 days')::date)`) hardcode a **7-day window** ([manager-dashboard-reports-sql.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L42-L64)) even when **"This Month"** / **"Last 30 Days"** is active and the card reads **"Monthly Attendance Trend"**.
   - Conversely, `buildSqlQuery7` (`Enquiry Conversion Rate`) forces `date_trunc('month', $3::date) - INTERVAL '5 months'` (6 months) even when **`This Week`** is selected, while `Top Absentees` (`buildSqlQuery5`) & `Locker Utilization` (`buildSqlQuery8`) ignore the date range completely.

5. **[MEDIUM] `Complaints Status` Plots Category (`Facilities`), Not Status (`RESOLVED`); `Pending Maintenance` Misses `B-06`**
   - `buildSqlQuery6` groups by `category` (`Facilities: 1`) instead of `status` (`RESOLVED: 1`), contradicting the `"Complaints Status"` chart title.
   - `buildSqlQuery9` reads only `manager_asset_maintenance_logs` (`0` rows), ignoring `B-06` (`MAINTENANCE`) in `admin_seats`.

6. **[MEDIUM] `Shift Profitability` Card Clips `Evening Shift` Row Inside `280px` Scroll Box**
   - `.mgr-grid-height-280 { max-height: 280px; overflow: auto; }` ([ManagerDashboardReportsManager_reports.css](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_styles/ManagerDashboardReportsManager_reports.css#L92)) is shorter than the header + 4 rows + pagination footer, slicing off `Evening Shift` in the screenshot. Also `absentee` rows key on `row.smartId` (`'PENDING'` collision if multiple members lack a code).

7. **[MEDIUM] `Export CSV` Hardcodes `"CENTRAL LIBRARY MANAGEMENT"` & Omits 4 Tables**
   - [ManagerDashboardReportsCsvExport.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsCsvExport.ts#L22-L73) writes `"CENTRAL LIBRARY MANAGEMENT — BRANCH PERFORMANCE REPORT"` instead of `buildroonix library` / `lahartara branch`, hardcodes `'High'` on the summary row, and omits Enquiry Conversion, Seat Utilization, Complaints, and Pending Maintenance tables.

---

### 3. Buttons, Controls & Feature Complexity Verdict
- **Controls Checked:** `Refresh`, `Export CSV`, `Print / Export PDF`, `This Week / This Month / Last 30 Days / Custom Range`, `View chart data as a table` accordions, table column sort headers (`↑↓`), and `Rows per page / Previous / Next` are all wired (`DashboardReports` -> `/api/v1/manager/dashboard/reports` with `@RequireFeature('manager:dashboard-reports')`). Only **`Custom Range` inverted date handling** and **CSS height clipping** break interactive UX.
- **Feature Merge Verdict:** **Keep (`02 Reports & Analytics`)**, but once we audit Screen 28 (`Seat Gap Report`), evaluate keeping `Seat Utilization` vs `Seat Gap` aligned on physical `admin_seats` (`12`) rather than `admin_shifts.capacity` (`100–150`).



Ran list Manager Screen 2 Reports files
Ran query VPS DB and live Screen 2 Reports APIs
Analyzed manager-dashboard-reports.dto.ts:L1-41
Analyzed manager-dashboard-reports.controller.ts:L1-70
Analyzed manager-dashboard-reports-base.repository.ts:L1-35
Analyzed manager-dashboard-reports.repository.ts:L1-150
Analyzed manager-dashboard-reports.mapper.ts:L1-79
Ran read full file list of dashboard_reports
Ran query live DB rows for Screen 2 Reports · Exited with code 1
Analyzed manager-dashboard-reports-sql.helper.ts:L1-122
Analyzed manager-dashboard-reports-sql.helper.ts:L122
Analyzed ManagerDashboardReportsPage.tsx:L1-120
Analyzed ManagerDashboardReportsHeader.tsx:L1-130
Analyzed ManagerDashboardReportsComplaintsChart.tsx:L1-71
Analyzed ManagerDashboardReportsTablesGrid.tsx:L1-130
Ran query live DB tables and Screen 2 Reports APIs
Analyzed ManagerDashboardReportsHeader.tsx:L131-200
Analyzed manager_dashboard_reports.api.ts:L1-63
Analyzed useManagerDashboardReports.ts:L1-51
Analyzed ManagerDashboardReportsCsvExport.ts:L1-86
Analyzed ManagerDashboardReportsTableCard.tsx:L1-43
Analyzed manager-dashboard-reports.repository.ts:L145-156
Analyzed ManagerDashboardReportsManager_reports.css:L1-100
Ran inspect DB rows from step 6860 output
Analyzed ManagerDashboardReportsTablesGrid.tsx:L131-210
Analyzed ManagerDashboardReportsNativeTable.tsx:L1-120
Analyzed ManagerDashboardReportsAttendanceChart.tsx:L1-80
Analyzed ManagerDashboardReportsShiftOccupancyChart.tsx:L1-71
Analyzed ManagerDashboardReportsGrowthChart.tsx:L1-79
Analyzed ManagerDashboardReportsKpiGrid.tsx:L1-100
Ran read admin_shifts and admin_members from step 6860 output
Ran check Admin reports equivalents
Ran verify shifts, maintenance logs, payments breakdown, custom error
Analyzed ManagerDashboardReportsPage.tsx:L121-152
Ran verify admin_shifts capacity and admin_refunds count
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L100-128
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

Both tracking files are updated for **Manager Screen 2 (`02 Reports & Analytics`)**: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) (artifact: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md)).

---

## Manager Screen 2 (`02 Reports & Analytics`) — Deep Audit (`13aaea9`)

**Screenshot Verified:** [media_1798296709654_eddc6ff6.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798296709654_eddc6ff6.png) (`This Month` selected)

### 1. Live VPS API & PostgreSQL Verification (`13aaea9`)
- **`GET /api/v1/manager/dashboard/reports?range=This Month` (`This Week` & `Last 30 Days` return the exact same JSON):**
  - `kpiCards`: `Active Members: "5"`, `Avg Attendance: "100%"`, `New Admissions: "6"`, `Open Enquiries: "1"`.
  - `occupancyData` (`Shift-wise Occupancy`): `Morning Shift: 2`, `Full Day Shift: 1`, `Afternoon Shift: 1`, `Evening Shift: 0` (displayed on donut as `50.0% / 25.0% / 25.0%`).
  - `growthData` (`Student Growth Trend`): `20 Dec .. 26 Dec` (`25 Dec joined: 6`).
  - `attendanceData` (`Monthly Attendance Trend`): `Sun..Sat` (`Thu: 100`, all others `0`).
  - `complaintsData`: `[{"name": "Facilities", "value": 1}]`.
  - `seatRows`: `Morning Shift 2%`, `Full Day Shift 1%`, `Afternoon Shift 1%`, `Evening Shift 0%`.
  - `lockerRows`: `All Lockers: occupied 2, total 10, pct "20%"`.
  - `conversionRows`: `Dec 2026: newEnq 3, converted 2, rate "67%"`.
  - `maintenanceRows`: `[]`.
  - `shiftProfitabilityRows`:
    - `Morning Shift`: `3` enrolled, `₹1,200`, gross `₹3,900`, `100%`, `High`
    - `Full Day Shift`: `1` enrolled, `₹2,200`, gross `₹2,916`, `100%`, `High`
    - `Afternoon Shift`: `1` enrolled (`Vikram Tiwari`), `₹1,000`, gross **`₹700`**, **`0%`** collection rate, `Moderate`
    - `Evening Shift`: **`0` enrolled** (`Sneha Gupta` `EXPIRED`), `₹900`, gross **`₹6,470`**, **`0%`** collection rate, `Moderate`
- **Live DB (`library_os_master`):**
  - `public.admin_shifts.capacity`: `Morning 150`, `Full Day 100`, `Afternoon 150`, `Evening 100` (while `public.admin_seats` only has **`12`** physical seats).
  - `public.admin_payments`: `EXPIRED` `Sneha Gupta` (`Evening Shift`) paid `₹6,120 + ₹250 + ₹100 = ₹6,470`; `ACTIVE` `Vikram Tiwari` (`Afternoon Shift`, `fee_status = 'DUE'`) paid `₹700`; total gross = `₹13,986` (`admin_refunds = 0`).
  - `public.manager_member_attendances`: `3` rows (`2026-12-24` Thu: `PRESENT`, `LATE`, `PRESENT`), `0` rows on `2026-12-25` or `2026-12-26`.
  - `public.manager_asset_maintenance_logs`: `0` rows (while `public.admin_seats` has `B-06 = MAINTENANCE`).

---

### 2. Bugs & Cross-Portal Conflicts Found on Screen 2

1. **[HIGH] `Evening Shift` Ghost `₹6,470` Revenue With `0` Enrolled & `Afternoon Shift` `₹700` Showing Green `0%` Collection Rate**
   - [manager-dashboard-reports-sql.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L20-L40) (`buildSqlQuery2`) filters `students_count` and `paid_students` to `m.status = 'ACTIVE'`, whereas `actual_collected_minor` sums `admin_payments` across **all** member statuses (`Sneha Gupta` is `EXPIRED`), producing `0 Enrolled` alongside `₹6,470` gross revenue on `Evening Shift`.
   - [manager-dashboard-reports.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports.repository.ts#L145-L155) computes `collectionRate` from `paid_students / students_count` instead of collected vs billed revenue (`Vikram Tiwari` paid `₹700` of `₹1,000` yet shows **`0%`**), and [ManagerDashboardReportsTablesGrid.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_table_parts/ManagerDashboardReportsTablesGrid.tsx#L114-L118) hardcodes green `text-success-text` even on `0%`.

2. **[HIGH] `Avg Attendance = 100%` Inflation, Shift Capacity `150` Illusion (`2%` vs `42%` Matrix) & Donut-of-Percentages**
   - `buildSqlQuery1` ([manager-dashboard-reports-sql.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L7-L14)) computes `COUNT(PRESENT | LATE) / COUNT(*)` only across logged attendance rows (`3/3 = 100%`), ignoring the `5` active members absent on `25 Dec` and `26 Dec`.
   - `seatRows` & `occupancyData` divide active members by `admin_shifts.capacity` (`150 / 100 / 150 / 100` — same root conflict as Admin `Shift Gap` inflation) instead of physical `admin_seats` (`12`), turning `5/12 (42%)` occupancy into **`2% / 1% / 1% / 0%`**. Worse, `occupancyData` feeds those rounded per-shift percentages (`2, 1, 1, 0`) into a **Donut Chart**, rendering `50.0% / 25.0% / 25.0%`.

3. **[HIGH] `Custom Range` Inverted Dates Lock User Out of Header Controls**
   - Selecting `startDate > endDate` sends `range=This Month&startDate=...&endDate=...` -> API `HTTP 400` (`MANAGER.DASH_REPORTS.VALIDATION_FAILED`).
   - In [ManagerDashboardReportsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_views/ManagerDashboardReportsPage.tsx#L65-L95), `if (query.isError)` returns an error block **instead of `<ManagerDashboardReportsHeader>`**, hiding the date inputs so `Retry` only loops on the same invalid URL.

4. **[HIGH] `This Month`, `Last 30 Days` & `Custom Range` Truncated to 7 Days (`Student Growth` & `Monthly Attendance Trend`)**
   - `buildSqlQuery3` (`LIMIT 7`) and `buildSqlQuery4` (`GREATEST($2::date, ($3::date - INTERVAL '6 days')::date)`) hardcode a **7-day window** ([manager-dashboard-reports-sql.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-dashboard/dashboard-reports/reports-repositories/manager-dashboard-reports-sql.helper.ts#L42-L64)) even when **"This Month"** / **"Last 30 Days"** is active and the card reads **"Monthly Attendance Trend"**.
   - Conversely, `buildSqlQuery7` (`Enquiry Conversion Rate`) forces `date_trunc('month', $3::date) - INTERVAL '5 months'` (6 months) even when **`This Week`** is selected, while `Top Absentees` (`buildSqlQuery5`) & `Locker Utilization` (`buildSqlQuery8`) ignore the date range completely.

5. **[MEDIUM] `Complaints Status` Plots Category (`Facilities`), Not Status (`RESOLVED`); `Pending Maintenance` Misses `B-06`**
   - `buildSqlQuery6` groups by `category` (`Facilities: 1`) instead of `status` (`RESOLVED: 1`), contradicting the `"Complaints Status"` chart title.
   - `buildSqlQuery9` reads only `manager_asset_maintenance_logs` (`0` rows), ignoring `B-06` (`MAINTENANCE`) in `admin_seats`.

6. **[MEDIUM] `Shift Profitability` Card Clips `Evening Shift` Row Inside `280px` Scroll Box**
   - `.mgr-grid-height-280 { max-height: 280px; overflow: auto; }` ([ManagerDashboardReportsManager_reports.css](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_reports/components/manager_dashboard_reports_styles/ManagerDashboardReportsManager_reports.css#L92)) is shorter than the header + 4 rows + pagination footer, slicing off `Evening Shift` in the screenshot. Also `absentee` rows key on `row.smartId` (`'PENDING'` collision if multiple members lack a code).

7. **[MEDIUM] `Export CSV` Hardcodes `"CENTRAL LIBRARY MANAGEMENT"` & Omits 4 Tables**
   - [ManagerDashboardReportsCsvExport.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_dashboard/dashboard_reports/utils/ManagerDashboardReportsCsvExport.ts#L22-L73) writes `"CENTRAL LIBRARY MANAGEMENT — BRANCH PERFORMANCE REPORT"` instead of `buildroonix library` / `lahartara branch`, hardcodes `'High'` on the summary row, and omits Enquiry Conversion, Seat Utilization, Complaints, and Pending Maintenance tables.

---

### 3. Buttons, Controls & Feature Complexity Verdict
- **Controls Checked:** `Refresh`, `Export CSV`, `Print / Export PDF`, `This Week / This Month / Last 30 Days / Custom Range`, `View chart data as a table` accordions, table column sort headers (`↑↓`), and `Rows per page / Previous / Next` are all wired (`DashboardReports` -> `/api/v1/manager/dashboard/reports` with `@RequireFeature('manager:dashboard-reports')`). Only **`Custom Range` inverted date handling** and **CSS height clipping** break interactive UX.
- **Feature Merge Verdict:** **Keep (`02 Reports & Analytics`)**, but once we audit Screen 28 (`Seat Gap Report`), evaluate keeping `Seat Utilization` vs `Seat Gap` aligned on physical `admin_seats` (`12`) rather than `admin_shifts.capacity` (`100–150`).


Ran list Screen 4 Member Directory backend and frontend files
Ran query VPS DB and Screen 4 Directory APIs
Ran list Manager Directory frontend components
Analyzed manager-members-directory-query.controller.ts:L1-108
Analyzed manager-members-directory-command.controller.ts:L1-101
Analyzed manager-members-directory-read.repository.ts:L1-140
Analyzed manager-members-directory.repository.ts:L1-150
Analyzed manager-members-directory-profile.helper.ts:L1-95
Analyzed manager-members-directory.repository.ts:L151-188
Analyzed ManagerMembersDirectoryPage.tsx:L1-150
Analyzed ManagerMembersDirectoryHeader.tsx:L1-67
Analyzed ManagerMembersDirectoryFilterBar.tsx:L1-140
Analyzed ManagerMembersDirectoryKpiSection.tsx:L1-100
Analyzed ManagerMembersDirectoryTableRow.tsx:L1-120
Analyzed ManagerMembersDirectoryEditModal.tsx:L1-140
Analyzed ManagerMembersDirectoryEditFormTabs.tsx:L1-180
Analyzed ManagerMembersDirectoryFilterBar.tsx:L141-187
Analyzed ManagerMembersDirectoryPage.tsx:L151-290
Analyzed ManagerMembersDirectoryTable.tsx:L1-120
Analyzed ManagerMembersDirectoryPhotoKycModal.tsx:L1-120
Analyzed ManagerMembersDirectoryProfileSection.tsx:L1-150
Analyzed useManagerMembersDirectoryPageState.ts:L1-120
Analyzed ManagerMembersDirectoryEditFormTabs.tsx:L181-303
Analyzed ManagerMembersDirectoryProfileSection.tsx:L151-271
Analyzed ManagerMembersDirectoryTable.tsx:L121-207
Analyzed ManagerMembersDirectoryBulkWhatsAppModal.tsx:L1-120
Analyzed useManagerMembersDirectoryBulkWhatsApp.ts:L1-66
Analyzed manager_members_directory.api.ts:L1-120
Analyzed ManagerMembersDirectoryKpiSection.tsx:L101-158
Analyzed ManagerMembersDirectoryMapper.ts:L1-49
Analyzed useManagerMembersDirectoryMutations.ts:L1-100
Analyzed manager-members-directory.dto.ts:L1-89
Ran verify global ValidationPipe forbidNonWhitelisted in main.ts
Analyzed ManagerMembersDirectorySupportingSections.tsx:L1-8
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

Updated both trackers for **Manager Screen 4 (`04 Member Directory`)**: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) (artifact: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md)).

---

## Manager Screen 4 (`04 Member Directory`) — Deep Audit (`13aaea9`)

**Screenshot Verified:** [media_1798297538259_975500c8.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798297538259_975500c8.png)

### 1. Live VPS API & PostgreSQL Verification (`13aaea9`)
- **`GET /api/v1/manager/members/directory`:** Returns all `6` members (`meta: { total: 6, page: 1, limit: 25 }`), **omitting `feeStatus` & `dueFeeMinor`** (`Vikram Tiwari` `DUE ₹500` shows only `Active` with zero fee-due indicator), and omitting `gender` on `Arjun Yadav` & `Kiran Patel`.
- **`GET /api/v1/manager/members/directory/edit-options`:** Returns ALL `12` seats (including **occupied `A-01..A-06`** and **`MAINTENANCE` seat `B-06`**) inside `"availableSeats"`, and ALL `10` lockers (including **occupied `L-01`, `L-02`**) inside `"availableLockers"` with no status or occupant labels.
- **Data anomaly visible:** `Sneha Gupta` shows status `Expired` alongside `EXPIRY DATE: Jun 23, 2027` (`General Study • Evening Shift`).

---

### 2. Bugs & Cross-Portal Conflicts Found on Screen 4

1. **[CRITICAL] `EditModal` `"Target Exam / Goal"` Sends Non-Whitelisted Fields (`HTTP 400`) & Silently Drops `Account Status`**
   - Global `ValidationPipe` sets `whitelist: true, forbidNonWhitelisted: true` ([main.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/main.ts#L167)).
   - [useManagerMembersDirectoryMutations.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryMutations.ts#L38-L47) (`profileMutation`) sends `college`, `preparationFor`, and `remarks` to `PATCH /api/v1/manager/members/directory/:id`, **none of which exist on [`UpdateManagerMemberProfileDto`](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-directory/directory-dto/manager-members-directory.dto.ts#L43-L68)** -> saving `"Target Exam / Goal"` fails with **`400 VALIDATION.DTO.FAILED`**.
   - [ManagerMembersDirectoryEditFormTabs.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryEditFormTabs.tsx#L290-L295) also renders an **`Account Status`** (`Active / Expired / Suspended / Blocked`) `<select>` that `profileMutation` never submits anywhere — changing status inside `Edit Profile` silently vanishes on save.

2. **[HIGH] Edit Seat/Locker Corruption (`B-06 MAINTENANCE` Bookable, Lockers Never Synced, `"Unassigned"` Ignored)**
   - [manager-members-directory-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-read.repository.ts#L121-L128) (`getEditOptions`) exposes occupied seats AND **`B-06` (`MAINTENANCE`)** under `availableSeats`, plus occupied lockers (`L-01`, `L-02`) under `availableLockers`.
   - [manager-members-directory-profile.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-directory/directory-repositories/manager-members-directory-profile.helper.ts#L44-L95) only rejects `rows[0].status === 'OCCUPIED'` for seats — letting managers **assign a member to `B-06` (`MAINTENANCE`) and overwrite it to `OCCUPIED`**.
   - **Lockers completely unsynced:** `L-01`/`L-02` have zero availability check, and changing a member's locker never updates `public.admin_lockers` (`status`, `allotted_member_id`).
   - **Cannot intentionally clear seat or locker:** Picking `"-- Unassigned --"`/`"-- No Locker --"` leaves `refs.seatId = null` / `refs.lockerId = null`, and `UPDATE ... seat_id = COALESCE($16::uuid, seat_id)` keeps the previous seat/locker (opposite extreme of Admin S2 which accidentally wiped them).

3. **[HIGH] Missing `@RequireFeature('manager:members-directory')` on Query & Command Controllers**
   - Neither [ManagerMembersDirectoryQueryController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-query.controller.ts#L45-L49) nor [ManagerMembersDirectoryCommandController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/manager-members-directory-command.controller.ts#L45-L49) applies `CoreFeatureEntitlementGuard` / `@RequireFeature('manager:members-directory')` (only `export-csv` guards plan capability), leaving API endpoints open if SuperAdmin disables Member Directory.

4. **[HIGH] Client-Side KPIs/Filters Locked to `limit=25` + Hardcoded `"Central Library"` WhatsApp Templates**
   - [useManagerMembersDirectoryPageState.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryPageState.ts#L63-L70) calls `fetchManagerMembersDirectory()` without query params (`limit=25`), so KPIs, Join Date Horizon, Plan/Shift/Gender/Expiry dropdowns, and `Bulk WhatsApp` operate purely on Page 1 rows.
   - [ManagerMembersDirectoryProfileSection.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryProfileSection.tsx#L117), [ManagerMembersDirectoryBulkWhatsAppModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryBulkWhatsAppModal.tsx#L17-L27), and [useManagerMembersDirectoryBulkWhatsApp.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/hooks/useManagerMembersDirectoryBulkWhatsApp.ts#L47) all hardcode **`"Central Library Management"` / `"Central Library Administration"`** instead of `buildroonix library` and send raw UUID `member.id` instead of `member.smartId` (`SM-72CF03`).

5. **[MEDIUM] Dead Selection State (`BulkToolbar` Never Rendered) & Raw UUID Shown in KYC/Profile Badges**
   - [ManagerMembersDirectoryPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_views/ManagerMembersDirectoryPage.tsx#L4-L285) imports `ManagerMembersDirectoryBulkToolbar` and creates `selectedIds`/`toggleSelectOne`, yet neither passes checkboxes to [ManagerMembersDirectoryTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryTable.tsx#L156-L195) nor renders `BulkToolbar`. [ManagerMembersDirectoryPhotoKycModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryPhotoKycModal.tsx#L86) and Profile view print raw 36-char UUIDs instead of Smart IDs.

---

### 3. UI Complexities & Simplification Opportunities (`media_1798297538259_975500c8.png`)

1. **Duplicate `Export CSV` Button:** Rendered twice on screen — once in the top [ManagerMembersDirectoryHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryHeader.tsx#L43-L52) and again inside [ManagerMembersDirectoryFilterBar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryFilterBar.tsx#L172-L181). Keeping one canonical `Export CSV` in the Header (or Toolbar) removes clutter.
2. **Truncated `TOTAL MEM... [ACTIVE]` KPI Card & Confusing Double `"Active"` Label:** Adding the inline `Active` pill inside [ManagerMembersDirectoryKpiSection.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_directory/components/manager_members_directory_sections/ManagerMembersDirectoryKpiSection.tsx#L119) clips `"TOTAL MEMBERS"` to `"TOTAL MEM..."` and places an `ACTIVE` tag right next to the `ACTIVE (5)` card (border highlight or `"Selected"` pill is much cleaner).
3. **Heavy 2-Tier Filter Bar Stack:** `Filter by Join Date` sits *above* the KPI cards (silently changing KPI counts), while `Search` + `4 dropdowns` (`Plans`, `Shifts`, `Genders`, `Expiry Dates`) + `Bulk WhatsApp` + duplicate `Export CSV` wrap across 2 rows below (`All Genders` is mostly dead weight when DB `gender` is missing for several members).
4. **Tall, Overcrowded Table Rows:** `Monthly Focus Pass` wraps across 3 lines in `PLAN`, `Name` combines seat + shift on extra lines, and **4 full text+icon buttons (`₹ Fee`, `WhatsApp`, `KYC`, `View`)** repeat per row — even though `View` (`Profile`) already houses `Collect Fee` and `WhatsApp`, while `Edit`, `Freeze`, `Graduate to Alumni`, and `Delete` sit 2 clicks deep (`KYC` modal is read-only preview with no upload/verify).
5. **Merge Opportunity (`M3` Hub in [MANAGER_FEATURES_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_FEATURES_TRACKER.md)):** Consolidating **`Alumni` (`07`), `ID Card Generator` (`09`), and `Trust Scores` (`17`)** into tabs/actions inside `Member Directory` (`04`) shrinks `4` separate sidebar pages down to `1` clean Member Hub.Ran list Screen 5 New Admission backend and frontend files
Ran query VPS DB plans/pricing/coupons and New Admission options API
Analyzed manager-members-new-admission-query.controller.ts:L1-100
Analyzed manager-members-new-admission-command.controller.ts:L1-100
Analyzed manager-members-new-admission.dto.ts:L1-80
Analyzed manager-members-new-admission-extra.dto.ts:L1-34
Analyzed manager-members-new-admission-base.dto.ts:L1-63
Analyzed ManagerMembersNewAdmissionPayloadBuilder.ts:L1-71
Analyzed ManagerMembersNewAdmissionPricingBreakdown.ts:L1-63
Ran check coupons, pricing tables, and New Admission options with branchId
Ran list Screen 5 components and repositories
Analyzed ManagerMembersNewAdmissionLivePricing.ts:L1-112
Analyzed ManagerMembersNewAdmissionPricingEngine.ts:L1-68
Analyzed ManagerMembersNewAdmissionAdmissionSchema.ts:L1-93
Analyzed manager-members-new-admission.repository.ts:L1-150
Used tool: read_file
Analyzed manager-members-new-admission-bill-guard.helper.ts:L1-84
Analyzed manager-members-new-admission.repository.ts:L151-192
Analyzed ManagerMembersNewAdmissionAdmissionForm.tsx:L1-150
Analyzed ManagerMembersNewAdmissionPageHeader.tsx:L1-58
Analyzed ManagerMembersNewAdmissionAdmissionPaymentSection.tsx:L1-140
Analyzed ManagerMembersNewAdmissionAdmissionPersonalSection.tsx:L1-120
Analyzed ManagerMembersNewAdmissionAdmissionDocumentSection.tsx:L1-120
Analyzed ManagerMembersNewAdmissionAdmissionForm.tsx:L151-342
Analyzed ManagerMembersNewAdmissionAdmissionEnrollmentSection.tsx:L1-120
Analyzed ManagerMembersNewAdmissionPersonalExtendedFields.tsx:L1-120
Analyzed manager-members-new-admission-audit.helper.ts:L1-102
Analyzed manager-members-new-admission-sql.constants.ts:L1-92
Analyzed useManagerMembersNewAdmissionAdmission.ts:L1-55
Analyzed useManagerMembersNewAdmissionLiveData.ts:L1-100
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

Updated both trackers for **Manager Screen 5 (`05 New Admission`)**: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) (artifact: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md)).

---

## Manager Screen 5 (`05 New Admission`) — Deep Audit (`13aaea9`)

**Screenshot Verified:** [media_1798297746967_3da20991.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798297746967_3da20991.png)

### 1. Live VPS API & PostgreSQL Verification (`13aaea9`)
- **`GET /api/v1/manager/members/new-admission/options` (no `branchId`):** Returns **HTTP `400`** (`branchId must be a UUID`).
- **`GET /api/v1/manager/members/new-admission/options?branchId=0d2cb8d4-...`:**
  - `plans`: `Monthly Focus Pass (₹1,200 / 30d)`, `Quarterly Achiever (₹3,240 / 90d)`, `Half-Yearly Scholar (₹6,120 / 180d)`, `Annual Elite Pass (₹11,520 / 365d)` (`shiftRatesMinor: null`).
  - `shifts`: `Morning (₹1,200)`, `Full Day (₹2,200)`, `Afternoon (₹1,000)`, `Evening (₹900)`.
  - `availableSeats`: Clean `6` `FREE` seats (`A-04, B-01..B-05`) — **properly excludes `B-06 MAINTENANCE` and occupied `A-01..A-06`**.
  - `availableLockers`: Clean `8` `FREE` lockers (`L-03..L-10`).
  - `pricingRules`: `{ multiShiftDiscountPercent: 10, durationTiers: [1m: 0%, 3m: 10%, 6m: 15%, 12m: 20%], reservedSeatMonthlyFee: 300, defaultRegistrationFee: 200, defaultSecurityDeposit: 500, lockerMonthlyFee: 200 }`.

---

### 2. Bugs & Cross-Portal Conflicts Found on Screen 5

1. **[CRITICAL] Security Deposit Double-Counted in `admin_payments` & Ledger Entries + Client-Trusted Bill Math**
   - [ManagerMembersNewAdmissionLivePricing.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionLivePricing.ts#L62) adds `securityDeposit` directly into `finalPayable` and `amountPaid`. [ManagerMembersNewAdmissionPayloadBuilder.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPayloadBuilder.ts#L55-L57) then sends **both** `amountPaidMinor: finalPayable` **and** `securityDepositMinor`.
   - [manager-members-new-admission-audit.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-audit.helper.ts#L29-L64) inserts `admin_payments` + `DEBIT CASH / CREDIT MEMBER_FEE_REVENUE` for the **full** `amountPaidMinor` **and separately** inserts `admin_security_deposits` + `DEBIT CASH / CREDIT SECURITY_DEPOSIT_LIABILITY` for `securityDepositMinor` — double-counting deposits in Cash Drawer, Revenue Reports, and Accounting Ledgers!
   - Meanwhile, [manager-members-new-admission-bill-guard.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-bill-guard.helper.ts#L50-L77) sets `grossBig = paidBig + dueBig + discountBig` from client values instead of computing expected bill totals on the server.

2. **[HIGH] Pricing Watchlist #4 Confirmed: Multi-Shift Combo Discount Zeroed (`0%`), Reserved Cabin Surcharge Applied to Any Seat (`+₹300/mo`) & DB Multi-Month Plans Double-Discounted**
   - [ManagerMembersNewAdmissionLivePricing.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionLivePricing.ts#L25-L28) charges `+₹300/mo` **"Reserved Cabin Desk Surcharge"** for **every** seat (`Boolean(watchedSeat)`), not just cabin seats.
   - `ManagerMembersNewAdmissionLivePricing.ts` (`L60-L77`) hardcodes `comboDiscountMonthly: dbPlanRupees > 0 ? 0 : comboDiscountMonthly` and `multiShiftDiscountPercent: dbPlanRupees > 0 ? 0 : ...` — since every DB plan has `priceMinor > 0`, **multi-shift combo discount (`10%`) is always `0`**, selecting 2+ shifts (`Morning ₹1,200 + Evening ₹900`) keeps flat `₹1,200` and persists only `selectedShifts[0]` (`PayloadBuilder.ts` `L23-L26`).
   - At the same time, `tenureDiscountPercent` (`10%` / `15%` / `20%`) is deducted **a second time** off `Quarterly Achiever (₹3,240)` / `Half-Yearly (₹6,120)` / `Annual (₹11,520)` whose DB `price_minor` already reflects those discounts (`₹3,240 -> ₹2,916` observed in DB!).

3. **[HIGH] 6+ Personal & Fee Fields Collected in UI But Never Persisted**
   - [ManagerMembersNewAdmissionPayloadBuilder.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_new_admission/utils/ManagerMembersNewAdmissionPayloadBuilder.ts#L42-L68) and [CreateManagerNewAdmissionDto](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-dto/manager-members-new-admission.dto.ts#L35-L75) drop **`parentName`**, **`bloodGroup`**, **`medicalIssues`**, **`disability`**, full-payment **`remarks`** (`SQL_QUERY_5` hardcodes `'New admission fee'`), and **`registrationFee`** breakdown (`₹200` is rolled anonymously into `amountPaidMinor`). Selecting `preparationFor` (`UPSC Civil Services`) also discards `college`.

4. **[HIGH] Missing `@RequireFeature('manager:members-new-admission')` on Query & Command Controllers**
   - Both [ManagerMembersNewAdmissionQueryController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-controllers/manager-members-new-admission-query.controller.ts#L45-L49) and [ManagerMembersNewAdmissionCommandController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-controllers/manager-members-new-admission-command.controller.ts#L45-L49) lack `CoreFeatureEntitlementGuard` / `@RequireFeature('manager:members-new-admission')`.

5. **[MEDIUM] `LIB-NEW` Placeholder Smart ID, Empty Default Fees vs Placeholders & Dead Submit State**
   - [ManagerMembersNewAdmissionPageHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_forms/ManagerMembersNewAdmissionPageHeader.tsx#L51) and Summary show **`LIB-NEW`**, while backend creates **`SM-xxxxxx`**.
   - [useManagerNewAdmissionAdmission.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_new_admission/hooks/useManagerMembersNewAdmissionAdmission.ts#L35-L37) sets `registrationFee: ''` and `securityDeposit: ''` even though `pricingRules` returns `defaultRegistrationFee: 200, defaultSecurityDeposit: 500` — inputs display grey `200` / `500` placeholders while Summary calculates `₹0`.
   - [ManagerMembersNewAdmissionAdmissionForm.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_new_admission/components/manager_members_new_admission_forms/ManagerMembersNewAdmissionAdmissionForm.tsx#L290) sets `canSubmit={isValid && !isSubmitting}`, disabling `Confirm Admission` with no field error cue when a required field (`Gender *`, `Shift *`, `Seat *`, `Payment Mode *`) is untouched.

6. **[MEDIUM] Referral Selection Does Not Credit Referrer Points**
   - [manager-members-new-admission.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission.repository.ts#L135-L147) saves `referred_by_member_id` on `admin_members`, with zero referral bonus transaction or points increment during admission.

---

### 3. UI Complexity & Simplification Verdict (`media_1798297746967_3da20991.png`)
- **UI Bloat (`28+` inputs in 1 single scroll form):** Section `01 Personal Information` alone packs `16` fields (several unpersisted like `Blood Group`, `Medical Issues`, `Disability`, `Parent Name`, plus read-only `Library Branch`) before reaching Seat/Shift/KYC/Payment. Moving optional/medical fields behind an `"Additional Details"` accordion dramatically declutters daily counter admissions.
- **Working Interactive Flows Verified:** Two-step photo (`POST :memberId/photo`) & KYC file (`POST :memberId/documents`) multipart uploads with magic-byte validation execute cleanly after admission succeeds; Coupon validation (`GET coupons/validate`) + Enquiry prefill (`GET enquiries/:enquiryId`) are wired.
- **Merge Verdict (`M4` Hub in [MANAGER_FEATURES_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_FEATURES_TRACKER.md)):** Keep **Screen 5 (`05 New Admission`)** as the primary intake hub and merge **`06 Group Admission`** as an `[Individual | Group]` mode switcher inside this page.Ran list Screen 6 Group Admission files
Ran query VPS DB and Screen 6 Group Admission APIs
Ran list Screen 6 repositories and components
Analyzed manager-members-group-admission-query.controller.ts:L1-100
Analyzed manager-members-group-admission-command.controller.ts:L1-64
Analyzed manager-members-group-admission.dto.ts:L1-107
Analyzed ManagerMembersGroupAdmissionCsv.ts:L1-8
Analyzed ManagerMembersGroupAdmissionValidation.ts:L1-62
Analyzed ManagerMembersGroupAdmissionGroupPage.tsx:L1-160
Analyzed ManagerMembersGroupAdmissionManualModal.tsx:L1-160
Analyzed ManagerMembersGroupAdmissionBulkModal.tsx:L1-140
Analyzed ManagerMembersGroupAdmissionRecentGroupsTable.tsx:L1-130
Analyzed manager-members-group-admission.repository.ts:L1-140
Analyzed manager-members-group-admission-mid.repository.ts:L1-124
Analyzed manager-members-group-admission-audit.helper.ts:L1-64
Analyzed useManagerMembersGroupAdmissionData.ts:L1-139
Analyzed ManagerMembersGroupAdmissionBulkModal.tsx:L141-256
Analyzed ManagerMembersGroupAdmissionManualModal.tsx:L161-285
Analyzed manager-members-group-admission.repository.ts:L141-198
Analyzed ManagerMembersGroupAdmissionCardView.tsx:L1-130
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

Updated both trackers for **Manager Screen 6 (`06 Group Admission`)**: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) (artifact: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md)).

---

## Manager Screen 6 (`06 Group Admission`) — Deep Audit (`13aaea9`)

**Screenshot Verified:** [media_1798298354573_3f00e34e.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798298354573_3f00e34e.png)

### 1. Live VPS API & PostgreSQL Verification (`13aaea9`)
- **`GET /api/v1/manager/members/group-admission`:** Returns `1` batch from `public.manager_admission_groups`:
  - `id: "562c29de-d168-4ab7-ba44-288ef323ff58"`, `groupName: "BHU Law Study Circle"`, `organizationName: "BHU Campus Group"`, `coordinatorName: "Arjun Yadav"`, `memberCount: 2`, `discountMinor: 20000` (`₹200`), `totalFeeMinor: 220000` (`₹2,200`), `status: "COMPLETED"`, `shiftName: "Morning Shift"`, `createdAt: "2026-12-24 22:14:59.211658+00"`.
- **`GET /api/v1/manager/members/group-admission/options?branchId=0d2cb8d4-...`:** Returns `4` plans, `4` shifts, and `6` `FREE` seats (`A-04, B-01..B-05`) — properly excluding `B-06 MAINTENANCE` and occupied seats.

---

### 2. Bugs & Cross-Portal Conflicts Found on Screen 6

1. **[HIGH] Bulk CSV Template & Parser Corrupt Rows on Quoted Commas (`₹1,500`), Fake `S-01` Seats & False "Excel" Label**
   - [ManagerMembersGroupAdmissionGroupPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_views/ManagerMembersGroupAdmissionGroupPage.tsx#L71-L74) (`downloadTemplate`) generates sample rows with non-existent plans/shifts (`Pro Monthly (₹1,500/mo)`, `Morning (06:00 AM – 02:00 PM)`).
   - [ManagerMembersGroupAdmissionBulkModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_dialogs/ManagerMembersGroupAdmissionBulkModal.tsx#L55-L85) (`handleCsvFileUpload`) advertises `Bulk Upload (Excel/CSV)` yet rejects non-`.csv` files, splits lines with naive **`lines[i]?.split(',')`** (which breaks *inside* quoted `"₹1,500"` commas and shifts columns!), and calls `autoAllocateAdjacentSeats(..., 'row-a')` assigning fake `S-01, S-02` seats instead of live DB `availableSeats` (`A-04, B-01..B-05`).

2. **[HIGH] `ManualModal` Collects 10+ Unpersisted Fields, Ignores Per-Student Plans, Hardcodes `discountMinor: 0` & Lacks Coupons**
   - [ManagerMembersGroupAdmissionManualModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_forms/ManagerMembersGroupAdmissionManualModal.tsx#L228-L232) displays `"Group Discount Eligible"` and collects `gender`, `dob`, `bloodGroup`, `college`, `address`, `guardianName`, `guardianPhone`, `emergencyPhone`, `preparationFor`, and `lockerPreference`.
   - [useManagerMembersGroupAdmissionData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_group_admission/hooks/useManagerMembersGroupAdmissionData.ts#L68-L112) (`submitManualBatch`) strips all profile fields & `lockerId`, sends only `{ fullName, phone, email, shiftId, seatId }`, **hardcodes `discountMinor: 0`**, lacks any coupon code input (`Watchlist #4`), and applies `students[0].plan` + `students[0].paymentMode` across the entire batch even if rows pick different plans.
   - Backend [manager-members-group-admission.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission.repository.ts#L109-L197) trusts client `amountPaidMinor` without validating against plan prices.

3. **[HIGH] `Recent Group Admissions` Renders Raw UUID, UTC Date (`2026-12-24` vs `2026-12-25` IST), Status `Active` vs `COMPLETED` & Has No Click-Through Detail View**
   - [ManagerMembersGroupAdmissionRecentGroupsTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_group_admission/components/manager_members_group_admission_tables/ManagerMembersGroupAdmissionRecentGroupsTable.tsx#L85-L132) prints the 36-char UUID (`562c29de-...`) across two lines, renders UTC `createdAt` (`2026-12-24` vs members' `join_date = 2026-12-25` IST), reads `"1 batches enrolled"`, converts backend `COMPLETED` -> `'Active'`, offers no batch detail modal (even though `GET /group-admission/:id` returns enrolled members, coordinator, `totalFeeMinor`, `discountMinor`), and scopes search/pagination strictly to Page 1 (`limit=25`).

---

### 3. UI Complexity & Feature Merge Verdict (`media_1798298354573_3f00e34e.png`)
- **UI Redundancy:** Header **`+ New Group Admission`** and right card **`+ Start Manual Entry`** trigger the exact same modal, and `ManualModal` builds 2 separate entry views (`Detailed Form View` + `Compact Roster`) with many unpersisted fields.
- **Merge Verdict (`M4` -> Merge into `05 New Admission`):** Fold `Group Admission` (`06`) into `New Admission` (`05`) as an `[Individual | Group]` mode switcher so batch intake automatically inherits live DB pricing rules, coupons, lockers, and security deposits without maintaining two divergent forms.Ran list Screen 7 Alumni backend and frontend files
Ran query VPS DB and Screen 7 Alumni APIs
Ran list Screen 7 frontend components
Analyzed manager-members-alumni-query.controller.ts:L1-83
Analyzed manager-members-alumni-command.controller.ts:L1-80
Analyzed manager-members-alumni.dto.ts:L1-98
Analyzed manager-members-alumni.repository.ts:L1-140
Analyzed manager-members-alumni-read.repository.ts:L1-120
Analyzed ManagerMembersAlumniClient.tsx:L1-130
Analyzed ManagerMembersAlumniAddModal.tsx:L1-140
Analyzed ManagerMembersAlumniAddFormFields.tsx:L1-130
Analyzed ManagerMembersAlumniTable.tsx:L1-120
Analyzed ManagerMembersAlumniTableRow.tsx:L1-120
Analyzed ManagerMembersAlumniKpisAndDeleteModal.tsx:L1-120
Analyzed ManagerMembersAlumniCsv.ts:L1-8
Analyzed ManagerMembersAlumniTable.tsx:L121-249
Analyzed useManagerMembersAlumniData.ts:L1-120
Analyzed ManagerMembersAlumniDepositSettlement.ts:L1-108
Analyzed ManagerMembersAlumniFormatting.ts:L1-108
Analyzed ManagerMembersAlumniClient.tsx:L131-217
Analyzed manager_members_alumni.api.ts:L1-76
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

Updated both trackers for **Manager Screen 7 (`07 Alumni`)**: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) (artifact: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md)).

---

## Manager Screen 7 (`07 Alumni`) — Deep Audit (`13aaea9`)

**Screenshot Verified:** [media_1798298650387_d31c8b62.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798298650387_d31c8b62.png)

### 1. Live VPS API & PostgreSQL Verification (`13aaea9`)
- **`GET /api/v1/manager/members/alumni`:** Returns `1` row (`Sneha Gupta`): `id: "21df68d9-a8a1-4530-8e6c-c3611a1b686f"`, `memberId: "3cbe4c9e-..."`, `phone: "9876543214"`, `leftDate: "2026-12-24"`, `duration: "6 Months"`, `exam: "CA Final"`, `designation: "Article Assistant"`, `currentStatus: "OTHER"`, `depositSettlementStatus: "NONE"`, `depositAmountMinor: 0`.
- **Cross-table DB check (`public.admin_security_deposits`):** `Sneha Gupta` still has an **active `HELD` deposit of `₹500.00`** (`50000`, `collected_date = 2026-12-25`), contradicting `Deposit Cleared` shown in Screen 7 — and `leftDate: "2026-12-24"` sits before her `join_date: "2026-12-25"`.

---

### 2. Bugs & Cross-Portal Conflicts Found on Screen 7

1. **[HIGH] Raw UUID (`21df68d9-...`) Overflows Desktop Table & Unmasked Phone PII (`+91 98765 43214`)**
   - [ManagerMembersAlumniTableRow.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniTableRow.tsx#L14-L28) renders the full 36-char UUID under `ALUMNI ID` instead of `SM-94E546`, pushing `TENURE`, `JUNIOR ADVICE`, `DEPOSIT CLEARANCE`, `STATUS`, and `ACTIONS` (`Delete`) horizontally off the viewport in [media_1798298650387_d31c8b62.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798298650387_d31c8b62.png).
   - `CONTACT PHONE` displays full unmasked **`+91 98765 43214`** (violating the phone masking enforced across Screens 1, 3, and 4).

2. **[HIGH] Held Deposit Shown as `Deposit Cleared` & Settlement Skips `admin_refunds` (`Watchlist #6`)**
   - Even though `Sneha Gupta` holds a `HELD` `₹500` security deposit in PostgreSQL, `manager_alumni_records` stores `NONE`, rendering a green **`Deposit Cleared`** shield in [ManagerMembersAlumniTableRow.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniTableRow.tsx#L90-L95).
   - When settling via [manager-members-alumni.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni.repository.ts#L73-L95) (`archiveMemberAsAlumni`), backend flips `admin_security_deposits.status` to `REFUNDED` and writes `ledger_entries`, **skipping `admin_refunds` (`Watchlist #6`)**; [ManagerMembersAlumniDepositSettlement.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_alumni/utils/ManagerMembersAlumniDepositSettlement.ts#L35-L51) still contains legacy `browserStorage` fallback logic (`manager_finance_security_deposits_records`).

3. **[HIGH] Soft-Deleted Alumni Blocks Re-Archiving (`409`) & `OTHER` Status Breaks Metrics/Filters**
   - `archiveMemberAsAlumni` ([manager-members-alumni.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-alumni/alumni-repositories/manager-members-alumni.repository.ts#L38-L44)) checks `manager_alumni_records` for duplicate `member_id` **without `AND deleted_at IS NULL`** and lacks `ON CONFLICT DO UPDATE` (unlike `Member Directory`'s `graduateMember`). Soft-deleting an alumni entry via `DELETE :id` makes that member permanently un-archivable from `+ Add Alumni` (`409 Conflict`).
   - `currentStatus = 'OTHER'` drops from [ManagerMembersAlumniTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniTable.tsx#L158-L162) (`All Statuses` = Cleared Exam / Employed / Higher Studies) and drags `EXAM SUCCESS RATE` to `0%` ([ManagerMembersAlumniClient.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_alumni/components/manager_members_alumni_views/ManagerMembersAlumniClient.tsx#L148-L154)).

4. **[HIGH] Client-Side KPIs/Filters Capped at `limit=25` & Hardcoded Filter Years (`2024–2026`)**
   - [useManagerMembersAlumniData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_alumni/hooks/useManagerMembersAlumniData.ts#L42-L58) fetches `/members/alumni` with no query params (`limit=25`), filtering/calculating KPIs only on Page 1; `ManagerMembersAlumniTable.tsx` hardcodes dropdown years `2024–2026`.

---

### 3. UI Complexity & Feature Merge Verdict (`media_1798298650387_d31c8b62.png`)
- **UI Complexity:** Notice the compressed `Rows per page` select box wrapping at bottom right alongside horizontal overflow caused by showing 10 wide columns including the 36-char UUID and inline testimonial quotes — yet rows offer **no Edit or Profile link**, only `Delete`.
- **Merge Verdict (`M3` -> Merge into `04 Member Directory`):** Screen 4 (`Directory -> Convert to Alumni`) and Screen 7 (`+ Add Alumni`) duplicate the exact same archival modal and `manager_alumni_records` writes. Moving Alumni into a tab inside **`04 Member Directory`** removes an entire redundant sidebar page and modal pair.Ran list ID Card Generator files
Ran check VPS id cards table · Exited with code 1
Ran test live Manager ID card APIs · Exited with code 1
Ran list ID card frontend source files
Analyzed manager-members-id-card-generator-query.controller.ts:L1-97
Analyzed manager-members-id-card-generator-command.controller.ts:L1-80
Analyzed manager-members-id-card-generator-read.repository.ts:L1-129
Ran check auth login endpoint signature
Analyzed manager-members-id-card-generator-audit.helper.ts:L1-100
Analyzed manager-members-id-card-generator.repository.ts:L1-114
Analyzed manager-members-id-card-generator.mapper.ts:L1-49
Analyzed ManagerMembersIdCardGeneratorIdCardClient.tsx:L1-150
Analyzed useManagerMembersIdCardGenerator.ts:L1-84
Ran test live Manager ID card endpoints
Analyzed ManagerMembersIdCardGeneratorIdCardClient.tsx:L151-260
Analyzed ManagerMembersIdCardBulkDispatchModal.tsx:L1-160
Analyzed ManagerMembersIdCardGeneratorStudentIdCard.tsx:L1-160
Analyzed ManagerMembersIdCardGeneratorStudentIdCardQuarterly.tsx:L1-160
Analyzed ManagerMembersIdCardGeneratorStudentIdCardBack.tsx:L1-160
Analyzed ManagerMembersIdCardGeneratorQrSvgs.tsx:L1-71
Analyzed ManagerMembersIdCardGeneratorCardRenderer.tsx:L1-77
Analyzed ManagerMembersIdCardBulkDispatchModal.tsx:L161-246
Analyzed ManagerMembersIdCardGeneratorStudentIdCardQuarterlyBack.tsx:L1-100
Analyzed ManagerMembersIdCardGeneratorStudentIdCardHalfYearly.tsx:L75-100
Ran check QR Scanner expected format
Analyzed manager-members-id-card-generator.dto.ts:L1-33
Analyzed manager_members_id_card_generator.api.ts:L1-110
Analyzed ManagerMembersIdCardGeneratorStudentIdCardFullYear.tsx:L60-120
Ran check live library name, branch settings & member statuses · Exited with code 1
Ran check live DB library name, wifi & statuses
Analyzed manager-attendance-qr-scanner.repository.ts:L1-90
Analyzed manager-members-id-card-generator.service.ts:L1-100
Analyzed ManagerMembersIdCardGeneratorConstants.ts:L1-18
Analyzed manager_members_id_card_generator.url_config.ts:L1-24
Analyzed ManagerMembersIdCardGeneratorStudentIdCard.tsx:L161-249
Analyzed useManagerMembersIdCardGeneratorFormatting.ts:L1-16
Editing MANAGER_TESTING_BUGS_TRACKER.md
Editing MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L45-65
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Manager Screen 9: `09 ID Card Generator` (`manager_members/members_id_card_generator`) — **Audited (Critical & High Bugs Found)**

- **Screenshot:** [media_1798308475429_62cf156a.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798308475429_62cf156a.png)
- **Trackers Updated:** [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- **SuperAdmin Toggle:** `manager:members-id-card-generator` (`mod_barcode_qr`, `@RequireFeature` ✅ present)
- **Live VPS & Database Check (`library_os_master` on `89.251.29.42`):**
  - `GET /api/v1/manager/members/id-cards` returned `200 OK` (`0` rows; `public.manager_member_id_cards` has `0` rows).
  - `GET /api/v1/manager/members/id-cards/candidates` returned `200 OK` with `6` candidates (`Ananya Mishra`, `Arjun Yadav`, `Kiran Patel`, `Rohan Verma`, `Sneha Gupta` [`EXPIRED`], `Vikram Tiwari`).
  - PostgreSQL ground truth: `public.libraries.name = 'buildroonix library'`, branch `lahartara branch`, `admin_branch_settings.support_phone = '9580181698'`, `wifi_ssid = NULL`, `wifi_password = NULL`.

---

### Verified Bugs & Cross-Module / Security Conflicts

1. **[CRITICAL] Front & Back QR Codes Are Fake Static SVGs & Barcode Is Decorative (Broken With Screen 25 `QR Scanner`)**
   - In [ManagerMembersIdCardGeneratorQrSvgs.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorQrSvgs.tsx#L31-L71), `ManagerMembersIdCardGeneratorQrSvg` renders a **hardcoded static `QR_BITS` array**, completely ignoring the `code` (`smartId`) prop — so **every student's ID card displays the exact same fake QR matrix** instead of an actual scannable QR code.
   - Similarly, `WifiQrSvgBack` ([ManagerMembersIdCardGeneratorStudentIdCardBack.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCardBack.tsx#L19-L69)) and `QtrQrSvgBack` / `QtrWifiQrSvgBack` ([ManagerMembersIdCardGeneratorStudentIdCardQuarterlyBack.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCardQuarterlyBack.tsx#L10-L98)) render hardcoded static SVGs, and `ManagerMembersIdCardGeneratorBarcodeStripes` renders decorative non-standard stripes instead of Code128/Code39.
   - Meanwhile, the backend (`generateCard` in [manager-members-id-card-generator.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator.repository.ts#L45-L47)) stores a real `qrPayload` (`JSON.stringify({ libraryId, memberId, smartId, cardNumber })`) that the frontend never fetches or encodes.

2. **[HIGH] Plaintext `wifiPassword` Returned in Candidates API + Fabricated Fallback Credentials on Card Back**
   - [manager-members-id-card-generator-audit.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-members/members-id-card-generator/id-card-generator-repositories/manager-members-id-card-generator-audit.helper.ts#L34) selects `bs.wifi_password AS "wifiPassword"` in plaintext into `/manager/members/id-cards/candidates`.
   - When branch Wi-Fi or emergency phone is `NULL` (as in live DB), [ManagerMembersIdCardGeneratorStudentIdCardBack.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCardBack.tsx#L77-L80) fills the printable card back with fabricated values (`Central_Library_5G`, `Study@Silent2026`, Helpdesk `+91 98765 43210`, Emergency `+91 98765 00000`).

3. **[HIGH] Hardcoded Library Branding (`STUDY LIB OS` & `Central Library`)**
   - `CANDIDATE_SELECT_SQL` never joins `public.libraries` (`buildroonix library`).
   - All PVC card headers ([StudentIdCard.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCard.tsx#L85), [Quarterly](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCardQuarterly.tsx#L73), [FullYear](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCardFullYear.tsx#L61), [Back](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorStudentIdCardBack.tsx#L98)) render hardcoded **`STUDY LIB OS`**, and both WhatsApp shares ([IdCardClient](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorIdCardClient.tsx#L108) and [BulkDispatchModal](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardBulkDispatchModal.tsx#L53)) sign off with hardcoded **`— Central Library Management`** / **`— Central Library Administration`**.

4. **[HIGH] Print Count Tracking, Bulk Selection & Status Bugs**
   - **Bulk Print Ignores Other Selected Students:** Clicking `Print ID Card (PVC)` ([IdCardClient.tsx#L232](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorIdCardClient.tsx#L232)) calls `recordPrintActivity` only for `selected` (1 student) even when `bulkSelectedIds.length > 1` (`Print N Cards`), hardcodes `templateCode: 'STANDARD_QR'`, and fires `window.print()` immediately before API confirmation; `Print All Cards` inside [BulkDispatchModal.tsx#L211](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardBulkDispatchModal.tsx#L211) calls `window.print()` without calling `recordPrintActivity` at all.
   - **`Bulk WhatsApp (6)` Count Bug:** Button label ([IdCardClient.tsx#L129](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/components/manager_members_id_card_generator_sections/ManagerMembersIdCardGeneratorIdCardClient.tsx#L129)) always displays `filtered.length` (`6`) even when checkboxes are selected (`bulkSelectedIds.length > 0`).
   - **Status Coercion + Unblocked `EXPIRED` / `BLACKLISTED` Issuance:** `normalizeCandidateRow` ([manager_members_id_card_generator.api.ts#L25-L33](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_members/members_id_card_generator/api/manager_members_id_card_generator.api.ts#L25-L33)) turns any unknown DB status (e.g. graduated/inactive) into `'Active'`, and `generateCard` allows issuing/printing active PVC cards for `EXPIRED` / `BLACKLISTED` members (`Sneha Gupta` shows in `Select Student`) with no duplicate-card guard per member.

5. **[MEDIUM] Date & Plan Display Inconsistencies (Visible in Screenshot)**
   - **Date Format Mismatch:** On Ananya Mishra's card, `VALID FROM` shows formatted **`Dec 25, 2026`** while `EXPIRES` shows raw ISO **`2027-03-25`**.
   - **Hardcoded Short Plan Name:** `StudentIdCardQuarterly.tsx#L118` and `StudentIdCardFullYear.tsx#L118` display hardcoded `Quarterly` / `Full Year` instead of the member's real plan name (`Quarterly Achiever`).

---

### UI Complexity & Merge Recommendation (`Merge → M3 Member Directory`)

- Keeping `ID Card Generator` as a separate sidebar entry forces extra navigation after admission or search. Moving ID Card preview & bulk/single print into **`Member Directory (04)`** as a **Row Action + Bulk Print Action (or Tab)** removes a sidebar page while preserving the `manager:members-id-card-generator` SuperAdmin toggle.Ran list Seat Matrix files
Ran check VPS admin_seats & history tables · Exited with code 1
Ran test live Manager Seat Matrix APIs
Ran locate backend seat matrix module
Ran check VPS admin_seats & allocation history · Exited with code 1
Analyzed ManagerSeatsMatrixClient.tsx:L1-160
Analyzed ManagerSeatsMatrixTableView.tsx:L1-160
Analyzed ManagerSeatsMatrixSwapModal.tsx:L1-160
Ran inspect admin_seats schema and history rows
Analyzed manager-seats-matrix-query.controller.ts:L1-120
Analyzed manager-seats-matrix-command.controller.ts:L1-140
Analyzing manager-seats-matrix-read.repository.ts:L1-160
Analyzed manager-seats-matrix.repository.ts:L1-200
Analyzed useManagerSeatsMatrixSeatMatrix.ts:L1-110
Analyzed manager-seats-matrix-base.repository.ts:L1-150
Analyzed manager-seats-matrix-swap.helper.ts:L1-98
Analyzed ManagerSeatsMatrixSeatHelpers.ts:L1-48
Analyzed ManagerSeatsMatrixFreeSeatPanel.tsx:L1-150
Analyzed ManagerSeatsMatrixModalActionsTab.tsx:L1-150
Analyzed ManagerSeatsMatrixClient.tsx:L161-251
Analyzed manager-seats-matrix-base-sql.helper.ts:L1-93
Analyzed ManagerSeatsMatrixShiftRoster.tsx:L1-85
Analyzed ManagerSeatsMatrixAddModal.tsx:L1-118
Analyzed useManagerSeatsMatrixMutations.ts:L1-113
Analyzed manager_seats_matrix.api.ts:L1-150
Ran check Admin vs Manager seat writes · Exited with code 2
Analyzed manager-seats-matrix-base.repository.ts:L145-193
Analyzed manager-seats-matrix.repository.ts:L195-245
Analyzed ManagerSeatsMatrixFreeSeatPanel.tsx:L151-288
Analyzed ManagerSeatsMatrixModals.tsx:L1-98
Analyzed ManagerSeatsMatrixToolbar.tsx:L1-160
Analyzed ManagerSeatsMatrixModal.tsx:L1-140
Analyzed ManagerSeatsMatrixModalConfigTab.tsx:L1-87
Analyzed ManagerSeatsMatrixStudentProfileModal.tsx:L1-120
Analyzed manager_seats_matrix.url_config.ts:L1-30
Analyzed ManagerSeatsMatrixGridView.tsx:L1-100
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Manager Screen 10: `10 Seat Matrix` (`manager_seats_shifts_lockers/seats_matrix`) — **Audited (Critical & High Bugs Found)**

- **Screenshot:** [media_1798308978563_cf25d39d.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798308978563_cf25d39d.png)
- **Trackers Updated:** [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- **SuperAdmin Toggle:** `manager:seats-matrix` (`mod_seats`) — **⚠️ `@RequireFeature` missing on backend controllers!**
- **Live VPS & Database Check (`library_os_master` on `89.251.29.42`):**
  - `GET /api/v1/manager/seats/matrix` → `12` seats (`5` occupied: `A-01`, `A-02`, `A-03`, `A-05`, `A-06`; `7` free: `A-04`, `B-01..B-06`; zones `Ground Floor - AC Hall`, `First Floor - Silent Zone`).
  - `/allocations` → `5` active allocations; `/candidates` → `5` active members; `/shifts` → `4` active shifts (`Full Day Shift`, `Morning Shift`, `Afternoon Shift`, `Evening Shift`).
  - `public.manager_seat_allocation_history`: `6` rows (`5 ACTIVE`, `1 RELEASED` for `Sneha Gupta`).

---

### Verified Bugs & Cross-Portal Conflicts

1. **[CRITICAL] SuperAdmin Feature Toggle Bypassed (`@RequireFeature('manager:seats-matrix')` Missing)**
   - Both [manager-seats-matrix-query.controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-controllers/manager-seats-matrix-query.controller.ts#L45-L49) and [manager-seats-matrix-command.controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-controllers/manager-seats-matrix-command.controller.ts#L50-L54) only apply `@UseGuards(JwtAuthGuard, RolesGuard)`. Neither applies `CoreFeatureEntitlementGuard` or `@RequireFeature('manager:seats-matrix')`, leaving every seat API callable even when SuperAdmin disables Seat Matrix.

2. **[HIGH] Shift Tabs Hide Every Free Seat + Fake Multi-Shift Sharing Promise**
   - **Shift Filter Bug:** [ManagerSeatsMatrixSeatHelpers.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/utils/ManagerSeatsMatrixSeatHelpers.ts#L3-L14) returns `false` inside `matchesSeatShift` whenever `seat.shift` is empty. Unassigned (`FREE`) seats in `admin_seats` have `shift_id = NULL`, so clicking **`Morning Shift`**, **`Afternoon Shift`**, **`Evening Shift`**, or **`Full Day Shift`** hides **100% of available seats**.
   - **False Multi-Shift Availability:** Inside `Manage`, [ManagerSeatsMatrixShiftRoster.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixShiftRoster.tsx#L28-L41) advertises non-overlapping shifts on an occupied seat (e.g., `Afternoon Shift` on `A-01`) as **`Available for Booking`**, yet `allocateSeat` ([manager-seats-matrix-base.repository.ts#L120](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-base.repository.ts#L120)) strictly blocks allocation unless `targetSeat.status === 'FREE'`, and `manager_seats_matrix.api.ts` never parses `shiftAllocations`.

3. **[HIGH] Broken `+ New Walk-in`, Premature Green Success Banners & Dropped `hasSocket` Config**
   - **`+ New Walk-in` Always Fails:** In [ManagerSeatsMatrixFreeSeatPanel.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixFreeSeatPanel.tsx#L105-L120), `+ New Walk-in` lets the user type any student name; [ManagerSeatsMatrixModal.tsx#L67](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixModal.tsx#L67) immediately renders `"Seat X successfully allocated"`, while [useManagerSeatsMatrixSeatMatrix.ts#L85-L89](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/hooks/useManagerSeatsMatrixSeatMatrix.ts#L85-L89) rejects it with an error toast (`Please select a registered student from the list...`).
   - **False Success Banners on All Modals:** `+ Add Seat` ([AddModal.tsx#L39](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixAddModal.tsx#L39)), `Vacate`, `Maintenance`, and `Save Configuration` fire `onAddSeat` / `onUpdateSeat` asynchronously and show success banners unconditionally before API completion (even if `409 Conflict` / error occurs).
   - **Electrical Socket Setting Not Saved:** `Dedicated Electrical Power Socket Available` in [ModalConfigTab.tsx#L49](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixModalConfigTab.tsx#L49) is stripped by [useManagerSeatsMatrixMutations.ts#L86-L91](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/hooks/useManagerSeatsMatrixMutations.ts#L86-L91) (no column in `admin_seats`).

4. **[HIGH] Fabricated Student Profile Defaults, Wrong Shift Hours & Admin↔Manager History Drift**
   - In the screenshot, `Arjun Yadav (A-05)` and `Kiran Patel (A-06)` show `GENDER = —`. Clicking **`Profile`** or the shield icon opens [ManagerSeatsMatrixStudentProfileModal.tsx#L61-L72](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixStudentProfileModal.tsx#L61-L72), which fabricates `'Male'` for missing gender, fabricates `'UPSC Civil Services / State PSC'` for missing exam, and hardcodes wrong shift hours (`Afternoon: 12:00 PM – 04:00 PM`, `Full Day: 24 Hours`) vs live `admin_shifts` (`12:00 – 18:00`, `06:00 – 22:00`).
   - **Admin ↔ Manager Cross-Portal Conflict:** [admin-members-directory-write.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-write.repository.ts#L52-L125) modifies `admin_seats.status` and `admin_members.seat_id` without logging to `public.manager_seat_allocation_history`, leaving Manager allocation history incomplete after Admin changes. Also mutual 2-student swaps in [manager-seats-matrix-swap.helper.ts#L85](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-seats/seats-matrix/matrix-repositories/manager-seats-matrix-swap.helper.ts#L85) never update `admin_seats.shift_id` on swapped seats.

5. **[MEDIUM] UI & Filter Issues**
   - `Swap Seats` modal receives `visible` instead of all `seats` ([Modals.tsx#L73](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_matrix/components/manager_seats_matrix_dialogs/ManagerSeatsMatrixModals.tsx#L73)), preventing swaps across filtered shift tabs.
   - `Grid` view header displays `a_wing_floor_plan` despite multiple zones (`Ground Floor - AC Hall`, `First Floor - Silent Zone`).

---

### UI Complexity & Merge Recommendation (`M6` Merge Hub)

- `Manage Seat` already includes a live **`History`** tab (`GET /api/v1/manager/seats/matrix/:seatId/history`). Keeping **`Seat History (11)`** as a separate sidebar page adds extra navigation — fold **`Seat History (11)`** into **`Seat Matrix (10)`** as an `Allocation History` tab while preserving the `manager:seats-history` feature guard.Ran list Seat History files
Ran test live Manager Seat History APIs
Analyzed manager-seats-history.controller.ts:L1-66
Analyzed manager-seats-history.repository.ts:L1-98
Analyzed ManagerSeatsHistoryClient.tsx:L1-150
Analyzed ManagerSeatsHistoryToolbar.tsx:L1-160
Analyzed ManagerSeatsHistoryAuditModal.tsx:L1-160
Analyzed ManagerSeatsHistoryStatusNormalization.ts:L1-7
Analyzed manager_seats_history.api.ts:L1-73
Analyzed manager-seats-history.mapper.ts:L1-22
Analyzed ManagerSeatsHistoryColumns.tsx:L1-120
Analyzed ManagerSeatsHistoryToolbar.tsx:L161-254
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Manager Screen 11: `11 Seat History` (`manager_seats_shifts_lockers/seats_history`) — **Audited (High & Medium Bugs Found)**

- **Screenshot:** [media_1798309297026_dc33705d.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798309297026_dc33705d.png)
- **Trackers Updated:** [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- **SuperAdmin Toggle:** `manager:seats-history` (`mod_seats`, `@RequireFeature` ✅ present)
- **Live VPS & Database Check (`library_os_master` on `89.251.29.42`):**
  - `GET /api/v1/manager/seats/history` → `200 OK` with `6` records (`meta: { total: 6, page: 1, limit: 25 }`; `/options` returns `404`).
  - PostgreSQL (`public.manager_seat_allocation_history`): `5 ACTIVE` + `1 RELEASED` (`Sneha Gupta`, `occupied_from = '2026-12-25'`, `occupied_till = '2026-12-24'`, `duration_days = 180`).

---

### Verified Bugs & Cross-Portal Conflicts

1. **[HIGH] Client Filters, `Audit Seat Incident`, & CSV Export Locked to Page 1 (`limit = 25`)**
   - [manager-seats-history.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-seats/seats-history/history-repositories/manager-seats-history.repository.ts#L50-L72) supports server-side filters (`seatId`, `memberId`, `status`, `reason`, `search`, `page`, `limit = 25`).
   - However, [manager_seats_history.api.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_history/api/manager_seats_history.api.ts#L59) fetches `MANAGER_SEATS_HISTORY_API.HISTORY` with **no query params** (`page=1, limit=25` default). Once history grows beyond `25` rows, search, seat/shift/reason/date filters, `Audit Seat Incident (Past 1 Month)`, and `Export CSV` silently miss older records.

2. **[HIGH] `RELEASED` / `COMPLETED` Status Coerced to `'Expired'` + Backwards Dates & Static `180 days` Duration**
   - In [manager_seats_history.api.ts#L50-L56](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_history/api/manager_seats_history.api.ts#L50-L56), `normalizeHistoryStatus` merges `COMPLETED`, `RELEASED`, and `EXPIRED` into **`'Expired'`** — which is why **`Sneha Gupta` (`A-04`)** shows **`Expired`** in the screenshot even though PostgreSQL `status` is **`RELEASED`** (while [ManagerSeatsHistoryStatusNormalization.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_history/utils/ManagerSeatsHistoryStatusNormalization.ts#L1-L7) sits unused).
   - Live DB row `Sneha Gupta` has **`occupied_from = '2026-12-25'`** and **`occupied_till = '2026-12-24'`** (end date earlier than start date due to IST/UTC date mismatch at graduation) while still showing static plan `duration_days = 180` (**`180 days`**).

3. **[HIGH] Cross-Portal Drift With Admin + Flawed Date-Range & `"Present"` Audit Filtering**
   - **Admin ↔ Manager Conflict:** Admin [admin-members-directory-write.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-write.repository.ts#L52-L125) updates `admin_seats` / `admin_members.seat_id` without logging to `public.manager_seat_allocation_history`, so Admin-side seat transfers/vacates never appear on Screen 11.
   - **Date & `"Present"` Bugs:** [ManagerSeatsHistoryClient.tsx#L103-L106](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_history/components/manager_seats_history_views/ManagerSeatsHistoryClient.tsx#L103-L106) has no `dateFrom > dateTo` guard and checks `effectiveTill <= dateTo`, which excludes currently `ACTIVE` (`Present`) students when filtering any past date range; [ManagerSeatsHistoryAuditModal.tsx#L85](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_history/components/manager_seats_history_dialogs/ManagerSeatsHistoryAuditModal.tsx#L85) relies on ASCII comparison `"Present" >= cutoffStr` (`'P' > '2'`).

4. **[MEDIUM] UI Clutter, Crushed Search Box & Horizontal Table Overflow (Visible in Screenshot)**
   - [ManagerSeatsHistoryToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/seats_history/components/manager_seats_history_views/ManagerSeatsHistoryToolbar.tsx) packs **9 filter controls** (`All Fields` scope, crushed `Search by s...` input, `Past 1 Month` button, `All Recorded Time` dropdown, `All Seats`, `All Shifts`, `All Reasons`, `FROM`, `TO`) plus `Audit Seat Incident (Past 1 Month)`, while the table clips `STATUS` on the right with a horizontal scrollbar.
   - `normalizeHistoryReason` converts `New Admission` to `Admission` while leaving `Group Admission` raw uppercase (`GROUP ADMISSION`).

---

### UI Complexity & Merge Recommendation (`M6` → Fold into `Seat Matrix` `10`)

- Screen 10 (`Seat Matrix -> Manage -> History`) already embeds per-seat history (`GET /manager/seats/matrix/:seatId/history`). Merging **`Seat History (11)`** + its Incident Audit modal into **`Seat Matrix (10)`** as **Tab 2 (`Allocation History`)** eliminates an entire redundant sidebar screen and cleans up the 9-control filter bar while keeping `manager:seats-history` feature gating active.Ran list Manager Lockers files
Ran check VPS admin_lockers & policies · Exited with code 1
Ran test live Manager Lockers APIs
Ran check VPS admin_lockers rows and policies
Analyzed manager-lockers-management-command.controller.ts:L1-118
Analyzed manager-lockers-management-query.controller.ts:L1-96
Analyzed manager-lockers-management.repository.ts:L1-160
Analyzed manager-lockers-management-base.repository.ts:L1-160
Ran check Admin & Manager admin_lockers usages
Analyzed manager-lockers-management.service.ts:L1-120
Analyzed manager-lockers-management.repository.ts:L155-199
Analyzed ManagerLockersManagementToolbar.tsx:L1-150
Analyzed ManagerLockersManagementClient.tsx:L1-160
Analyzed ManagerLockersManagementMapper.ts:L1-43
Analyzed useManagerLockersManagementData.ts:L1-150
Analyzed ManagerLockersManagementGridView.tsx:L1-120
Analyzed ManagerLockersManagementLostKeyModal.tsx:L1-140
Analyzed ManagerLockersManagementVacateModal.tsx:L1-140
Analyzing ManagerLockersManagementAllotModal.tsx:L1-140
Analyzed ManagerLockersManagementClient.tsx:L161-220
Analyzed ManagerLockersManagementGridView.tsx:L121-202
Ran check Admin lockers endpoints & status transitions
Ran check manager user branch_id and security deposits · Exited with code 1
Ran verify manager branch_id & held security deposits · Exited with code 1
Ran check live admin_security_deposits rows
Analyzed ManagerLockersManagementStudentModal.tsx:L1-140
Analyzed manager-lockers-management-audit.helper.ts:L1-60
Analyzed ManagerLockersManagementStudentModal.tsx:L141-230
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Manager Screen 12: `12 Lockers` (`manager_seats_shifts_lockers/lockers_management`) — **Audited (High & Medium Bugs Found)**

- **Screenshot:** [media_1798309393333_d497b709.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798309393333_d497b709.png)
- **Trackers Updated:** [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- **SuperAdmin Toggle:** `manager:lockers-management` (`mod_lockers`, `@RequireFeature` ✅ present)
- **Live VPS & Database Check (`library_os_master` on `89.251.29.42`):**
  - `GET /api/v1/manager/lockers` → `200 OK` (`10` lockers: `L-01` Rohan Verma, `L-02` Ananya Mishra, `L-03..L-10` Free). `key_number` and `seat_number` are `NULL` across all `10` rows in `public.admin_lockers`.
  - `GET /api/v1/manager/lockers/member-options` → `3` eligible students (`Arjun Yadav`, `Kiran Patel`, `Vikram Tiwari`) — **none of whom hold a row in `public.admin_security_deposits`** (deposits exist only for `Ananya Mishra`, `Rohan Verma`, and `Sneha Gupta`).
  - `GET /api/v1/manager/lockers/policy` → **`200 OK` with `data: null`**, EVEN THOUGH `public.admin_locker_policies` has a live row for the branch (`monthly_rent_minor = 20000`, `security_deposit_minor = 50000`, `lost_key_fee_minor = 15000`, `late_fee_per_day_minor = 2000`).

---

### Verified Bugs & Cross-Portal Conflicts

1. **[HIGH] Live Locker Policy Ignored (`GET /manager/lockers/policy` Returns `null`)**
   - [manager-lockers-management-base.repository.ts#L145-L154](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management-base.repository.ts#L145-L154) filters `WHERE ... AND (branch_id = $2::uuid OR branch_id IS NULL)`. When `query.branchId` is omitted and manager `actor.actorBranchId` is unset (`public.users` has no `branch_id` column), `$2` is `NULL`, skipping the branch-scoped policy row (`0d2cb8d4-...`).
   - **Result in Modals:** [StudentModal](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementStudentModal.tsx#L144), [VacateModal](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementVacateModal.tsx#L60), and [LostKeyModal](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementLostKeyModal.tsx#L118) all display **`Not configured`**, and the lost-key fine defaults to **`₹0`** instead of `₹150` against a `₹500` deposit.

2. **[HIGH] `MAINTENANCE` Lockers Become a Permanent Dead-End**
   - Calling `reportLostKey` with `vacateNow = true` ([manager-lockers-management.repository.ts#L139](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management.repository.ts#L139)) sets `admin_lockers.status = 'MAINTENANCE'`.
   - Manager Lockers has **neither a backend endpoint nor a UI button** ([StudentModal.tsx#L211-L227](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementStudentModal.tsx#L211-L227) renders only `"This locker is currently maintenance..."` + a **`Close`** button) to restore a repaired locker to `FREE` — requiring Admin `lockers_matrix` intervention.

3. **[HIGH] Partial Lost-Key Deposit Deduction Writes Zero `ledger_entries` & Crashes (`409`) Without a `HELD` Deposit**
   - [manager-lockers-management.repository.ts#L166-L180](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management.repository.ts#L166-L180) only posts `ledger_entries` (`SECURITY_DEPOSIT_LIABILITY` → `DEPOSIT_FORFEIT_INCOME`) when 100% of the deposit is exhausted (`nextDepStatus === 'FORFEITED'`), leaving partial fines (e.g., `₹150` of `₹500`) unposted in the general ledger while simultaneously inserting a `PAID` row in `manager_fines`.
   - All `3` assignable students in `member-options` currently have **0 rows** in `admin_security_deposits`; submitting `deductFromDeposit = true` for any of them fails with `409 Conflict: No HELD security deposit found for member`.

4. **[HIGH] Client Locker List Locked to Page 1 (`limit = 25`)**
   - [useManagerLockersManagementData.ts#L55](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/hooks/useManagerLockersManagementData.ts#L55) calls `fetchManagerLockers()` with no pagination params (`listLockers` defaults to `limit = 25`), truncating grid/table/CSV/duplicate checks if a branch exceeds 25 lockers.

5. **[MEDIUM] UI Clutter & Duplicate Controls (Visible in Screenshot)**
   - **Duplicate Status Filters:** [ManagerLockersManagementToolbar.tsx#L25-L140](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementToolbar.tsx#L25-L140) renders both **5 status pills** AND a **redundant `<select>` dropdown** (missing `Expired`), squeezing the pills into a horizontal scrollbar that clips `Maintenance` as **`• Maint...`**.
   - **Duplicate Yellow Dot & Fake Key Tags:** `Plan Expired / Overdue` and `Under Maintenance` share the same `bg-warning` dot ([GridView.tsx#L41-L48](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_seats_shifts_lockers/lockers_management/components/manager_lockers_management_views/ManagerLockersManagementGridView.tsx#L41-L48)), while free cards show redundant `KEY-L-03` + `Key: #L-03` even though DB `key_number` is `NULL`.

---

### UI Complexity & Merge Recommendation (`Keep`)

- Keep **Lockers (`12`)** standalone because key/deposit/locker inventory is separate from reading hall desks (`admin_lockers` + `admin_security_deposits`), and remove the duplicate `<select>` status dropdown.Ran list Collect Fee files
Ran check VPS admin_payments & ledger count · Exited with code 1
Ran test live Collect Fee APIs
Analyzed manager-finance-collect-fee-command.controller.ts:L1-61
Analyzed manager-finance-collect-fee-query.controller.ts:L1-110
Analyzed manager-finance-collect-fee.dto.ts:L1-120
Analyzed manager-finance-collect-fee.repository.ts:L1-170
Analyzed manager-finance-collect-fee-settlement.helper.ts:L1-104
Ran inspect VPS admin_payments & ledger_entries · Exited with code 1
Ran list Collect Fee components
Analyzed useManagerFinanceCollectFeeData.ts:L1-113
Analyzed ManagerFinanceCollectFeeReceiptPreview.tsx:L1-160
Analyzed ManagerFinanceCollectFeePaymentInputs.tsx:L1-160
Ran inspect VPS payments & ledger entries
Analyzed ManagerFinanceCollectFeePage.tsx:L1-160
Analyzed ManagerFinanceCollectFeeCollectionTypeCard.tsx:L1-120
Analyzing ManagerFinanceCollectFeeCompositeCard.tsx:L1-120
Analyzed ManagerFinanceCollectFeeDiscountsSection.tsx:L1-120
Analyzed manager-finance-collect-fee-read.repository.ts:L1-100
Analyzed ManagerFinanceCollectFeePage.tsx:L161-294
Analyzed ManagerFinanceCollectFeeReconciliation.ts:L1-42
Analyzed ManagerFinanceCollectFeePaymentDetailsCard.tsx:L1-120
Analyzed ManagerFinanceCollectFeeConstants.ts:L1-69
Analyzed manager_finance_collect_fee.api.ts:L1-70
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Manager Screen 13: `13 Collect Fee` (`manager_finance/finance_collect_fee`) — **Audited (Critical & High Bugs Found)**

- **Screenshot:** [media_1798309507273_1610e127.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798309507273_1610e127.png)
- **Trackers Updated:** [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- **SuperAdmin Toggle:** `manager:finance-collect-fee` (`mod_finance`) — **⚠️ `@RequireFeature` missing on backend controllers!**
- **Live VPS & Database Check (`library_os_master` on `89.251.29.42`):**
  - `GET /api/v1/manager/finance/collect-fee/lookup?q=` → `200 OK` (returns `Vikram Tiwari` `dueFeeMinor: 50000`, `Ananya Mishra` `dueFeeMinor: 0`, etc.); `/payment-modes` → `["CASH", "UPI", "CARD", "BANK"]`; `/student/:id/plan` → returns live `planPriceMinor` (`324000`) & `expiryDate` (`2027-03-25`).
  - PostgreSQL (`public.admin_payments`): `7` rows (`plan_name`, `shift_name`, `period_start`, `period_end` are **`NULL` on every payment row**); `public.ledger_entries` shows Group Admission recorded `UPI_RECEIPTS`, whereas Collect Fee writes `UPI_CLEARING`.

---

### Verified Bugs & Cross-Portal / Accounting Conflicts

1. **[CRITICAL] SuperAdmin `@RequireFeature('manager:finance-collect-fee')` Missing on Both Backend Controllers**
   - Both [manager-finance-collect-fee-command.controller.ts#L40-L43](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-controllers/manager-finance-collect-fee-command.controller.ts#L40-L43) and [manager-finance-collect-fee-query.controller.ts#L49-L52](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-controllers/manager-finance-collect-fee-query.controller.ts#L49-L52) apply only `@UseGuards(JwtAuthGuard, RolesGuard)` — `CoreFeatureEntitlementGuard` and `@RequireFeature('manager:finance-collect-fee')` are completely absent, so toggling Collect Fee OFF in SuperAdmin still allows fee collection via API.

2. **[CRITICAL] `Monthly Fee / Renewal`, `Locker Allocation Fee`, & `Partial Payment` Never Execute Their Domain Updates**
   - [ManagerFinanceCollectFeePage.tsx#L155-L165](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeePage.tsx#L155-L165) collects `Monthly Fee / Renewal`, `Target payment cycle`, `Months Paying For (1/3/6/12/Custom)`, `Billing Period`, `Next Due Date`, `Payment Date`, and `Composite Billing` items, yet `handleCollect` does **not send any of them** (`CreateManagerCollectFeeDto` lacks `months`, `collectionType`, `paymentDate`, `periodStart`/`periodEnd`, or `compositeItems`).
   - In [manager-finance-collect-fee.repository.ts#L40-L125](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee.repository.ts#L40-L125):
     - **Expiry Never Extends:** `collectFee()` inserts `admin_payments` with **`plan_name = NULL, period_start = NULL, period_end = NULL`**, uses `input.businessDate` instead of selected `paymentDate`, and **never extends `admin_members.expiry_date` or `manager_member_subscriptions.end_date`** (nor reactivates `EXPIRED` members — it only transitions `'SUSPENDED' -> 'ACTIVE'` and updates `WHERE status = 'ACTIVE'` subscriptions).
     - **Locker Rent Never Extends Locker:** `Locker Allocation Fee` (`₹400` hardcoded fallback instead of DB `₹200` policy) never updates `public.admin_lockers`.
     - **Partial Payment Carries Nothing Forward:** When `due_fee_minor = 0` on a new cycle, paying part of it sets `nextDueBig = 0` (`PAID`) and never creates a `manager_payment_promises` row.
     - **Composite Billing Is Local-Only:** Multi-item breakdown appears only in `lastPaidReceipt` React state; backend records a single lump sum.

3. **[HIGH] `Late Fine / Penalty Only` Double-Charges Amount + Late Fee (`₹200 + ₹200 = ₹400`) & Fails Partial Fine Settlement**
   - Clicking `Late Fine / Penalty Only` (`applyCollectionType('fine')` in [ManagerFinanceCollectFeePage.tsx#L114](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_collect_fee/components/manager_finance_collect_fee_views/ManagerFinanceCollectFeePage.tsx#L114)) fills **both `amount = '200'` and `lateFee = '200'`**, causing `total = ₹400` and submitting `amountMinor = 20000` + `lateFeeMinor = 20000` (doubling the fine charged and added to `total_paid_minor`).
   - Also `settleOpenFinesFifoTx` ([settlement.helper.ts#L30](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-settlement.helper.ts#L30)) only settles a fine if `remaining >= netDue`, leaving partial fine payments unsettled.

4. **[HIGH] Ledger Account Drift (`UPI_CLEARING` vs `UPI_RECEIPTS`), Stale Caches & `limit = 25` Lookup**
   - Collect Fee debits **`UPI_CLEARING`** while Group Admission debits **`UPI_RECEIPTS`** in `public.ledger_entries`.
   - `collectMutation` invalidates only `collect-fee` query keys ([useManagerFinanceCollectFeeData.ts#L86](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_collect_fee/hooks/useManagerFinanceCollectFeeData.ts#L86)), leaving Dashboard, Subscriptions, Renewals, Promises, and Fines caches stale; lookup fetches only top `25` rows when `q=''`.

5. **[MEDIUM] Hardcoded Receipt Brand & Misleading Pre-Selection State (Visible in Screenshot)**
   - Thermal receipt preview shows hardcoded **`Library OS`** (instead of `buildroonix library`), random pre-submit **`REC-491962`** (overwritten after submit by server `RCP-...`), and displays **`Auto-fetched Plan Cycle Rate: ₹1,200 for 1 Month(s).`** (`STANDARD_CYCLE_AMOUNTS` fallback) even with **no student selected** and `Amount = ₹0.00`.

---

### UI Complexity & Merge Recommendation (`M2` Merge Hub)

- Collecting cycle renewals on Screen 13 while Screen 14 (`Subscriptions`) & Screen 15 (`Renewals`) also collect renewals creates an overlap where **Screen 13 accepts money without extending membership dates**. Keep **`Collect Fee (13)`** focused as the **`Dues / Fines / Promises Payment Desk` (`M2`)** — absorbing **`Payment Promises (#16)`** and **`Fines & Payments (#19)`** into tabs (mirroring Admin `Payments + Fines`) — and route true cycle renewals through **`Subscriptions & Renewals` (`M1`)**.Ran list Subscriptions files
Ran check VPS manager_member_subscriptions rows · Exited with code 1
Ran test live Manager Subscriptions API
Ran inspect VPS manager_member_subscriptions rows · Exited with code 1
Analyzed manager-finance-subscriptions-command.controller.ts:L1-118
Analyzed manager-finance-subscriptions-query.controller.ts:L1-94
Analyzed manager-finance-subscriptions.repository.ts:L1-160
Analyzed ManagerFinanceSubscriptionsPage.tsx:L1-160
Analyzed ManagerFinanceSubscriptionsHeader.tsx:L1-100
Ran fetch live manager_member_subscriptions rows
Analyzed manager-finance-subscriptions-audit.helper.ts:L1-100
Analyzed manager-finance-subscriptions.repository.ts:L150-192
Analyzed ManagerFinanceSubscriptionsRenewModal.tsx:L1-140
Analyzed ManagerFinanceSubscriptionsUpgradeModal.tsx:L1-140
Analyzed useManagerFinanceSubscriptionsData.ts:L1-118
Analyzed ManagerFinanceSubscriptionsPage.tsx:L161-254
Analyzed manager-finance-subscriptions-audit.helper.ts:L90-117
Analyzed ManagerFinanceSubscriptionsUpgradeModal.tsx:L141-205
Analyzed manager-finance-subscriptions.dto.ts:L1-100
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Manager Screen 14: `14 Subscriptions` (`manager_finance/finance_subscriptions`) — **Audited (Critical & High Bugs Found)**

- **Screenshot:** [media_1798309782346_e93a935a.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798309782346_e93a935a.png)
- **Trackers Updated:** [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- **SuperAdmin Toggle:** `manager:finance-subscriptions` (`mod_finance`) — **⚠️ `@RequireFeature` missing on both backend controllers!**
- **Live VPS & Database Check (`library_os_master` on `89.251.29.42`):**
  - `GET /api/v1/manager/finance/subscriptions` → `200 OK` with `6` records (`meta: { total: 6, page: 1, limit: 25 }`).
  - PostgreSQL (`public.manager_member_subscriptions`): all `6` rows have `status = 'ACTIVE'`, **including `Sneha Gupta` (`end_date = '2027-06-23'`, `paid_amount_minor = 637000 > total_amount_minor = 612000`)**, even though `Sneha Gupta` has `admin_members.status = 'EXPIRED'` and already graduated to Alumni (Screen 7)!

---

### Verified Bugs & Cross-Module / Billing Conflicts

1. **[CRITICAL] SuperAdmin `@RequireFeature('manager:finance-subscriptions')` Missing on Both Backend Controllers**
   - Both [manager-finance-subscriptions-command.controller.ts#L45-L48](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-controllers/manager-finance-subscriptions-command.controller.ts#L45-L48) and [manager-finance-subscriptions-query.controller.ts#L42-L45](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-controllers/manager-finance-subscriptions-query.controller.ts#L42-L45) omit `CoreFeatureEntitlementGuard` and `@RequireFeature('manager:finance-subscriptions')`. Turning Subscriptions OFF in SuperAdmin still allows Managers to call `GET`, `renew`, `upgrade`, `cancel`, and `bulk-notify` endpoints.

2. **[CRITICAL] Severe Billing & Math Bugs in `Renew`, `Upgrade`, & Backend Trust of Client Totals**
   - **3x–6x Overcharge / Pro-Rata Bug on Multi-Month Plans:** Both [ManagerFinanceSubscriptionsRenewModal.tsx#L83-L86](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsRenewModal.tsx#L83-L86) (`grossTotalMinor = subscription.base * selectedMonths`) and [ManagerFinanceSubscriptionsUpgradeModal.tsx#L64-L70](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsUpgradeModal.tsx#L64-L70) (`currentMonthlyRate = subscription.total / 100`) treat `subscription.base` / `total` as a **1-month rate**, even on 3-month (`Quarterly Achiever`, `₹3,240`) or 6-month (`Half-Yearly Scholar`, `₹6,120`) subscriptions! Renewing **Ananya Mishra** for 3 months computes **`₹3,240 × 3 = ₹9,720`**, and upgrading her with `89` days left calculates **`₹9,612` unused credit** on a `₹2,916` subscription.
   - **Backend Trusts Browser Price & Wipes Out Prior Unpaid Dues:** `renewSubscription` ([manager-finance-subscriptions.repository.ts#L69-L89](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.ts#L69-L89)) takes `amountPaidMinor` & `discountMinor` blindly from the client DTO (zero `admin_membership_plans` price verification) AND sets **`due_fee_minor = 0`, `fee_status = 'PAID'`** unconditionally — wiping out existing unpaid dues (such as Vikram Tiwari's `₹500` due) on renewal.
   - **Free-Text `Upgrade` Silently Keeps Old Plan/Shift When Name Fails to Match:** [UpgradeModal.tsx#L145-L157](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsUpgradeModal.tsx#L145-L157) uses manual free-text inputs (`Target Plan Name`, `Target Shift Name`, `Target Monthly Rate`) instead of branch plan/shift dropdowns. In `upgradeSubscription` ([L127-L135](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.ts#L127-L135)), if no `ILIKE` match is found, `COALESCE(NULL, plan_id)` silently keeps the old plan/shift while still recording payment and showing a success toast.

3. **[HIGH] Cross-Module Lifecycle Desync (`Sneha Gupta` Still `ACTIVE` + `Cancel` Leaves Seat/Locker Occupied)**
   - **Alumni/Expired Desync (Visible in Screenshot):** Dashboard KPIs show **`ACTIVE PLANS: 6 active now`** and **`ACTION NEEDED: 0 expired or hold`** because graduating `Sneha Gupta` to Alumni (`admin_members.status = 'EXPIRED'`) never updated `manager_member_subscriptions.status`.
   - **Cancel Leaves Member Active & Seat Occupied:** `cancelSubscription` ([manager-finance-subscriptions.repository.ts#L34-L53](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.ts#L34-L53)) only updates `manager_member_subscriptions.status = 'CANCELLED'` and **never releases the student's seat/locker or updates `admin_members.status`**.

4. **[HIGH] Ledger Drift (`UPI_CLEARING` vs `UPI_RECEIPTS`) & Fake/Broken Header Actions (`limit = 25`)**
   - `insertSubscriptionPayment` ([subscriptions-audit.helper.ts#L85-L115](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-audit.helper.ts#L85-L115)) debits **`UPI_CLEARING`** vs Group Admission's **`UPI_RECEIPTS`**.
   - **Fake `Import` Button:** Clicking **`Import`** ([ManagerFinanceSubscriptionsPage.tsx#L125](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsPage.tsx#L125)) performs zero file upload/import — it only calls `void refetch()`.
   - **`Renew Plan` Auto-Guess & Unfiltered CSV:** Top **`Renew Plan`** (`L123`) blindly picks the row with smallest `daysLeft` instead of letting the manager select a student; **`Export CSV`** exports unfiltered `rows` instead of `filteredRows`; and `fetchManagerSubscriptions()` passes no pagination params (`limit = 25` default).

5. **[MEDIUM] Horizontal Table Overflow (Visible in Screenshot)**
   - The right columns (`PAID (INR)`, `DUE (INR)`, `STATUS`, `ACTIONS`) are pushed off-screen behind a horizontal scrollbar on desktop.

---

### UI Complexity & Merge Recommendation (`M1` Merge Hub → Combine with `15 Renewals`)

- `Subscriptions (#14)` and `Renewals (#15)` both operate on `manager_member_subscriptions`, `admin_members`, `admin_payments`, and `bulk-notify` with competing renewal modals. Unify **`14 Subscriptions` + `15 Renewals`** into one **`Subscriptions & Renewals` (`M1`)** module while preserving both SuperAdmin entitlement keys (`manager:finance-subscriptions` & `manager:finance-renewals`).Ran list Subscriptions files
Ran check VPS manager_member_subscriptions rows · Exited with code 1
Ran test live Manager Subscriptions API
Ran inspect VPS manager_member_subscriptions rows · Exited with code 1
Analyzed manager-finance-subscriptions-command.controller.ts:L1-118
Analyzed manager-finance-subscriptions-query.controller.ts:L1-94
Analyzed manager-finance-subscriptions.repository.ts:L1-160
Analyzed ManagerFinanceSubscriptionsPage.tsx:L1-160
Analyzed ManagerFinanceSubscriptionsHeader.tsx:L1-100
Ran fetch live manager_member_subscriptions rows
Analyzed manager-finance-subscriptions-audit.helper.ts:L1-100
Analyzed manager-finance-subscriptions.repository.ts:L150-192
Analyzed ManagerFinanceSubscriptionsRenewModal.tsx:L1-140
Analyzed ManagerFinanceSubscriptionsUpgradeModal.tsx:L1-140
Analyzed useManagerFinanceSubscriptionsData.ts:L1-118
Analyzed ManagerFinanceSubscriptionsPage.tsx:L161-254
Analyzed manager-finance-subscriptions-audit.helper.ts:L90-117
Analyzed ManagerFinanceSubscriptionsUpgradeModal.tsx:L141-205
Analyzed manager-finance-subscriptions.dto.ts:L1-100
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Manager Screen 14: `14 Subscriptions` (`manager_finance/finance_subscriptions`) — **Audited (Critical & High Bugs Found)**

- **Screenshot:** [media_1798309782346_e93a935a.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798309782346_e93a935a.png)
- **Trackers Updated:** [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- **SuperAdmin Toggle:** `manager:finance-subscriptions` (`mod_finance`) — **⚠️ `@RequireFeature` missing on both backend controllers!**
- **Live VPS & Database Check (`library_os_master` on `89.251.29.42`):**
  - `GET /api/v1/manager/finance/subscriptions` → `200 OK` with `6` records (`meta: { total: 6, page: 1, limit: 25 }`).
  - PostgreSQL (`public.manager_member_subscriptions`): all `6` rows have `status = 'ACTIVE'`, **including `Sneha Gupta` (`end_date = '2027-06-23'`, `paid_amount_minor = 637000 > total_amount_minor = 612000`)**, even though `Sneha Gupta` has `admin_members.status = 'EXPIRED'` and already graduated to Alumni (Screen 7)!

---

### Verified Bugs & Cross-Module / Billing Conflicts

1. **[CRITICAL] SuperAdmin `@RequireFeature('manager:finance-subscriptions')` Missing on Both Backend Controllers**
   - Both [manager-finance-subscriptions-command.controller.ts#L45-L48](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-controllers/manager-finance-subscriptions-command.controller.ts#L45-L48) and [manager-finance-subscriptions-query.controller.ts#L42-L45](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-controllers/manager-finance-subscriptions-query.controller.ts#L42-L45) omit `CoreFeatureEntitlementGuard` and `@RequireFeature('manager:finance-subscriptions')`. Turning Subscriptions OFF in SuperAdmin still allows Managers to call `GET`, `renew`, `upgrade`, `cancel`, and `bulk-notify` endpoints.

2. **[CRITICAL] Severe Billing & Math Bugs in `Renew`, `Upgrade`, & Backend Trust of Client Totals**
   - **3x–6x Overcharge / Pro-Rata Bug on Multi-Month Plans:** Both [ManagerFinanceSubscriptionsRenewModal.tsx#L83-L86](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsRenewModal.tsx#L83-L86) (`grossTotalMinor = subscription.base * selectedMonths`) and [ManagerFinanceSubscriptionsUpgradeModal.tsx#L64-L70](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsUpgradeModal.tsx#L64-L70) (`currentMonthlyRate = subscription.total / 100`) treat `subscription.base` / `total` as a **1-month rate**, even on 3-month (`Quarterly Achiever`, `₹3,240`) or 6-month (`Half-Yearly Scholar`, `₹6,120`) subscriptions! Renewing **Ananya Mishra** for 3 months computes **`₹3,240 × 3 = ₹9,720`**, and upgrading her with `89` days left calculates **`₹9,612` unused credit** on a `₹2,916` subscription.
   - **Backend Trusts Browser Price & Wipes Out Prior Unpaid Dues:** `renewSubscription` ([manager-finance-subscriptions.repository.ts#L69-L89](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.ts#L69-L89)) takes `amountPaidMinor` & `discountMinor` blindly from the client DTO (zero `admin_membership_plans` price verification) AND sets **`due_fee_minor = 0`, `fee_status = 'PAID'`** unconditionally — wiping out existing unpaid dues (such as Vikram Tiwari's `₹500` due) on renewal.
   - **Free-Text `Upgrade` Silently Keeps Old Plan/Shift When Name Fails to Match:** [UpgradeModal.tsx#L145-L157](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsUpgradeModal.tsx#L145-L157) uses manual free-text inputs (`Target Plan Name`, `Target Shift Name`, `Target Monthly Rate`) instead of branch plan/shift dropdowns. In `upgradeSubscription` ([L127-L135](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.ts#L127-L135)), if no `ILIKE` match is found, `COALESCE(NULL, plan_id)` silently keeps the old plan/shift while still recording payment and showing a success toast.

3. **[HIGH] Cross-Module Lifecycle Desync (`Sneha Gupta` Still `ACTIVE` + `Cancel` Leaves Seat/Locker Occupied)**
   - **Alumni/Expired Desync (Visible in Screenshot):** Dashboard KPIs show **`ACTIVE PLANS: 6 active now`** and **`ACTION NEEDED: 0 expired or hold`** because graduating `Sneha Gupta` to Alumni (`admin_members.status = 'EXPIRED'`) never updated `manager_member_subscriptions.status`.
   - **Cancel Leaves Member Active & Seat Occupied:** `cancelSubscription` ([manager-finance-subscriptions.repository.ts#L34-L53](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions.repository.ts#L34-L53)) only updates `manager_member_subscriptions.status = 'CANCELLED'` and **never releases the student's seat/locker or updates `admin_members.status`**.

4. **[HIGH] Ledger Drift (`UPI_CLEARING` vs `UPI_RECEIPTS`) & Fake/Broken Header Actions (`limit = 25`)**
   - `insertSubscriptionPayment` ([subscriptions-audit.helper.ts#L85-L115](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-subscriptions/subscriptions-repositories/manager-finance-subscriptions-audit.helper.ts#L85-L115)) debits **`UPI_CLEARING`** vs Group Admission's **`UPI_RECEIPTS`**.
   - **Fake `Import` Button:** Clicking **`Import`** ([ManagerFinanceSubscriptionsPage.tsx#L125](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_subscriptions/components/manager_finance_subscriptions_views/ManagerFinanceSubscriptionsPage.tsx#L125)) performs zero file upload/import — it only calls `void refetch()`.
   - **`Renew Plan` Auto-Guess & Unfiltered CSV:** Top **`Renew Plan`** (`L123`) blindly picks the row with smallest `daysLeft` instead of letting the manager select a student; **`Export CSV`** exports unfiltered `rows` instead of `filteredRows`; and `fetchManagerSubscriptions()` passes no pagination params (`limit = 25` default).

5. **[MEDIUM] Horizontal Table Overflow (Visible in Screenshot)**
   - The right columns (`PAID (INR)`, `DUE (INR)`, `STATUS`, `ACTIONS`) are pushed off-screen behind a horizontal scrollbar on desktop.

---

### UI Complexity & Merge Recommendation (`M1` Merge Hub → Combine with `15 Renewals`)

- `Subscriptions (#14)` and `Renewals (#15)` both operate on `manager_member_subscriptions`, `admin_members`, `admin_payments`, and `bulk-notify` with competing renewal modals. Unify **`14 Subscriptions` + `15 Renewals`** into one **`Subscriptions & Renewals` (`M1`)** module while preserving both SuperAdmin entitlement keys (`manager:finance-subscriptions` & `manager:finance-renewals`).Ran list Renewals files
Ran test live Manager Renewals APIs
Analyzed manager-finance-renewals-command.controller.ts:L1-120
Analyzed manager-finance-renewals-query.controller.ts:L1-80
Analyzed manager-finance-renewals.repository.ts:L1-160
Analyzed manager-finance-renewals-read.repository.ts:L1-99
Analyzed ManagerFinanceRenewalsPage.tsx:L1-160
Analyzed useManagerFinanceRenewalsActions.ts:L1-155
Analyzed useManagerFinanceRenewalsData.ts:L1-78
Analyzed ManagerFinanceRenewalsPage.tsx:L161-302
Analyzed ManagerFinanceRenewalsTimeHorizonBar.tsx:L1-120
Analyzed manager-finance-renewals-seat.helper.ts:L1-91
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Manager Screen 15: `15 Renewals` (`manager_finance/finance_renewals`) — **Audited (Critical & High Bugs Found)**

- **Screenshot:** [media_1798310337870_65d54980.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798310337870_65d54980.png)
- **Trackers Updated:** [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- **SuperAdmin Toggle:** `manager:finance-renewals` (`mod_finance`) — **⚠️ `@RequireFeature` missing on both backend controllers!**
- **Live VPS & Database Check (`library_os_master` on `89.251.29.42`):**
  - `GET /api/v1/manager/finance/renewals` → `200 OK` (`4` records within default `daysAhead = 30`, `daysLeft = 28`); `GET /manager/finance/renewals?daysAhead=365` → `6` records (`0` expired by date because `Sneha Gupta` has `expiry_date = 2027-06-23` even though `admin_members.status = 'EXPIRED'`).
  - Default `Expiring in 7 days` tab displays **`0 Renewals Due` / `No renewal records found.`**; switching to `Expired` hides `Sneha Gupta` because `Expired` checks `expiry_date < businessDate` only.

---

### Verified Bugs & Cross-Module / Billing Conflicts

1. **[CRITICAL] SuperAdmin `@RequireFeature('manager:finance-renewals')` Missing on Both Backend Controllers**
   - Both [manager-finance-renewals-command.controller.ts#L45-L48](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-controllers/manager-finance-renewals-command.controller.ts#L45-L48) and [manager-finance-renewals-query.controller.ts#L40-L43](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-controllers/manager-finance-renewals-query.controller.ts#L40-L43) apply `@UseGuards(JwtAuthGuard, RolesGuard)` without `CoreFeatureEntitlementGuard` or `@RequireFeature('manager:finance-renewals')`, leaving `renew`, `release-seat`, `release-seats/auto`, `import-csv`, and `bulk-notify` unprotected if SuperAdmin disables Renewals.

2. **[CRITICAL] Clicking `Renew` Charges `₹0` on Paid Members, Creates Uncollected Debt, & Extends Wrong Duration**
   - In [useManagerFinanceRenewalsActions.ts#L120-L130](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_renewals/hooks/useManagerFinanceRenewalsActions.ts#L120-L130), clicking **`Renew`** confirms `"Extend subscription by 30 days?"` and sends `amountPaidMinor = Math.max(0, Math.round(Number(target?.due ?? 0)))`, hardcoded `paymentMode: 'CASH'`, with **no amount/mode/coupon/referral modal**.
   - For any paid member (`due = ₹0`), backend `renewMember` ([manager-finance-renewals.repository.ts#L31-L96](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals.repository.ts#L31-L96)) extends `expiry_date` by `plan.duration_days` (**+90/+180 days on multi-month plans despite confirming +30 days**), writes a **`₹0.00` `PAID` row** into `admin_payments`, skips `ledger_entries`, flips the member into **`fee_status = 'DUE'`** with `due_fee_minor += planPrice`, AND marks any linked `?fineId=...` `manager_fines` row **`PAID` for ₹0**!

3. **[HIGH] Seat Release Skips `manager_seat_allocation_history` & `manager_member_subscriptions` + Auto-Release Is Manual-Only**
   - `releaseSingleSeatTx` and `autoReleaseSeatsTx` ([manager-finance-renewals-seat.helper.ts#L20-L85](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-seat.helper.ts#L20-L85)) set `admin_seats.status = 'FREE'` and `admin_members.seat_id = NULL` (`status = 'EXPIRED'`) **without closing `manager_seat_allocation_history` (`RELEASED`) or updating `manager_member_subscriptions` (`EXPIRED`)**.
   - Despite the red banner `"Seats expired for > 3 days are unassigned automatically..."`, no background cron executes `autoReleaseSeatsTx` — it runs only when manually clicked.

4. **[HIGH] `Custom Range` Filter Ignored, `Export CSV` Ignores Search/Filters, & Stale Cross-Module Caches**
   - In [ManagerFinanceRenewalsPage.tsx#L46-L52](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_renewals/components/manager_finance_renewals_views/ManagerFinanceRenewalsPage.tsx#L46-L52), `customStartDate` and `customEndDate` are never applied inside `horizonFiltered` (choosing `Custom Range` returns all items). `handleExportCsv` exports `visible` instead of `searchedRenewals`.
   - `renewMember` debits `UPI_CLEARING` (vs Group Admission's `UPI_RECEIPTS`), leaves `admin_payments.plan_name/period_start/period_end` `NULL`, and `useManagerFinanceRenewalsActions.ts#L45` only invalidates `MANAGER_FINANCE_RENEWALS_QUERY_KEYS.all` (leaving `Subscriptions`, `Dashboard`, `Seat Matrix`, `Seat History`, and `Fines` stale).

5. **[HIGH] `Expired` Filter Omits `status = 'EXPIRED'` + `limit = 25` / `daysAhead = 30` Truncation**
   - [manager-finance-renewals-read.repository.ts#L49](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-renewals/renewals-repositories/manager-finance-renewals-read.repository.ts#L49) checks `m.expiry_date < $2::date` only (`Expired` misses `Sneha Gupta`), and the frontend calls `fetchManagerRenewals()` with default `limit = 25` / `daysAhead = 30`.

6. **[MEDIUM] Heavy UI Overlap With Screen 14 (`Subscriptions`)**
   - Stacks 3 separate filter tiers (`Renewal Period` bar + `Expired / 7d / 15d` pills + search/shift/plan/due bar) alongside duplicate `Import`, `Export CSV`, `Print`, `WA`, `Email`, `SMS`, `1-Click Bulk WhatsApp`, and `All Reminders` controls.

---

### UI Complexity & Merge Recommendation (`M1` → Fold into `Subscriptions & Renewals`)

- Unify **`Renewals (#15)`** as the **`Expiring / Overdue & Grace Seat Release` tab** inside **`Subscriptions & Renewals` (`M1`)**, sharing one accurate renewal dialog (live plan rate, coupons/referral discounts, payment mode, actual amount collected) and eliminating the duplicate toolbar/actions while keeping both `manager:finance-subscriptions` & `manager:finance-renewals` toggles intact.Ran list Payment Promises files
Ran check VPS manager_payment_promises rows
Ran test live Payment Promises APIs
Analyzed manager-finance-payment-promises-command.controller.ts:L1-100
Analyzed manager-finance-payment-promises-query.controller.ts:L1-100
Analyzed manager-finance-payment-promises.repository.ts:L1-160
Analyzed manager-finance-payment-promises-read.repository.ts:L1-120
Analyzed ManagerFinancePaymentPromisesPage.tsx:L1-160
Analyzed useManagerFinancePaymentPromisesData.ts:L1-137
Analyzed ManagerFinancePaymentPromisesPage.tsx:L161-270
Analyzed ManagerFinancePaymentPromisesAddModal.tsx:L1-120
Analyzed ManagerFinancePaymentPromisesEditModal.tsx:L1-120
Analyzed manager_finance_payment_promises.api.ts:L1-100
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Manager Screen 16: `16 Payment Promises` (`manager_finance/finance_payment_promises`) — **Audited (High & Medium Bugs Found)**

- **Screenshot:** [media_1798310394652_7a17f870.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798310394652_7a17f870.png)
- **Trackers Updated:** [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- **SuperAdmin Toggle:** `manager:finance-payment-promises` (`mod_finance`, `@RequireFeature` ✅ present)
- **Live VPS & Database Check (`library_os_master` on `89.251.29.42`):**
  - `GET /api/v1/manager/finance/payment-promises` → `200 OK` with `2` `PENDING` rows (`Vikram Tiwari` `50000` due `2027-01-05`; **`Sneha Gupta` `25000` due `2027-01-10`**).
  - `/payment-promises/members` → `6` candidates, including `EXPIRED`/paid members (`Sneha Gupta`).
  - **PostgreSQL Cross-Check:** `Sneha Gupta` already has `due_fee_minor = 0`, `status = 'EXPIRED'` (Alumni Screen 7), and a ₹250 receipt (`RCP-20261225-569C63`), yet her commitment stays `PENDING`, inflating **`TOTAL COMMITMENTS`** to **`₹750.00`** instead of `₹500.00`.

---

### Verified Bugs & Cross-Module / Finance Conflicts

1. **[HIGH] Phantom/Stale Promise After Payment/Graduation + `Mark Paid` Risk of Double-Counting Revenue**
   - Paying a due in `Collect Fee` (Screen 13 without `?promiseId=`), `Subscriptions`, `Renewals`, or **Admin** never fulfills matching open `PENDING` rows in `public.manager_payment_promises`, and `+ Record Payment Promise` ([manager-finance-payment-promises.repository.ts#L34-L53](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises.repository.ts#L34-L53)) allows creating promises for `EXPIRED`/Alumni or zero-due (`due_fee_minor = 0`) students.
   - Clicking **`Mark Paid`** on Sneha Gupta's stale `₹250.00` promise invokes `markPaid` (`L106-L150`), which creates a **second `PAID` `CASH` receipt (`RCP-PTP-...`)**, credits **`MEMBER_FEE_REVENUE` / debits `CASH_RECEIPTS`** in `ledger_entries`, and increments `total_paid_minor` & `paid_amount_minor` by ₹250 even though her `due_fee_minor` is already `0`.

2. **[HIGH] `Mark Paid` Hardcodes `'CASH'` Mode Only & Leaves `Trust Scores` / `Dashboard` Caches Stale**
   - `markPaid` ([L120](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises.repository.ts#L120)) accepts **no request body** (no payment mode, txn ID, or payment date) and hardcodes `'CASH'` / `'CASH_RECEIPTS'`.
   - `invalidateAll` ([useManagerFinancePaymentPromisesData.ts#L32](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_payment_promises/hooks/useManagerFinancePaymentPromisesData.ts#L32)) only invalidates `MANAGER_FINANCE_PAYMENT_PROMISES_QUERY_KEYS.all`, leaving **`Trust Scores (#17)`** (updated atomically via `upsertMemberTrustScoreTx`), `Dashboard (#1)`, `Collect Fee (#13)`, and `Subscriptions (#14)` caches stale.

3. **[HIGH] Client Filtering/KPIs Locked to Page 1 (`limit = 25`) + Plan Export Gate Bypassed**
   - `fetchManagerPaymentPromises()` sends zero query params (`listPromises` defaults to `limit = 25`), silently truncating KPI cards, search, time-horizon filters, and CSV export beyond 25 promises.
   - Clicking **`Export CSV`** ([ManagerFinancePaymentPromisesPage.tsx#L194](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_payment_promises/components/manager_finance_payment_promises_views/ManagerFinancePaymentPromisesPage.tsx#L194)) runs client-side `exportPaymentPromisesCsv(filtered)` instead of `GET /api/v1/manager/finance/payment-promises/export-csv`, bypassing the backend `@RequirePlanCapability('exportAccess')` check.

4. **[MEDIUM] Status/Date Edge Cases & Admin ↔ Manager Trust Score Drift**
   - `updatePromise` checks `status === 'BROKEN'` while `buildWhere` checks `'OVERDUE'` (`expected_date < businessDate`); `Custom Range` filters `expectedDate` with no `customStartDate > customEndDate` validation.
   - **Admin ↔ Manager Conflict:** Admin payments (`admin_finance/payments`) never fulfill `manager_payment_promises` or recompute `manager_member_trust_scores`.

---

### UI Complexity & Merge Recommendation (`M2` → Fold into `Collect Fee` `13`)

- Every payment promise finishes in either `₹ Collect` (redirecting to Screen 13 with `?promiseId=`) or `Mark Paid`. Moving **`Payment Promises (#16)`** into **`Collect Fee (#13)` (`M2`)** as **Tab 2** eliminates a separate sidebar screen while keeping `manager:finance-payment-promises` capability gated cleanly.Ran list Trust Scores files
Ran check VPS manager_member_trust_scores rows
Ran test live Manager Trust Scores API
Analyzed manager-finance-payment-promises-audit.helper.ts:L45-100
Analyzed manager-finance-payment-promises-audit.helper.ts:L101-142
Analyzed manager-finance-trust-scores.controller.ts:L1-97
Analyzed manager-finance-trust-scores.repository.ts:L1-100
Analyzed ManagerFinanceTrustScoresTrustScorePage.tsx:L1-160
Analyzed ManagerFinanceTrustScoresTable.tsx:L1-120
Analyzed useManagerFinanceTrustScoresData.ts:L1-70
Analyzed ManagerFinanceTrustScoresTable.tsx:L121-180
Analyzed ManagerFinanceTrustScoresTable.tsx:L181-235
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit Report — Manager Screen 17 (`17 Trust Scores`)

Updated both trackers: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and [artifact tracker](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md).

---

#### 1. Live UI, DB & API Verification (`13aaea9`)
- **Screenshot Observed:** `SCORED STUDENTS: 1`, `LOW TRUST STUDENTS: 0`, `AVERAGE TRUST SCORE: 100 /100`, 1 table row (`#1`: `Sneha Gupta (SM-94E546)`, `Evening Shift`, `TRUST SCORE: 100`, `TOTAL PROMISES: 1`, `TIMES CHANGED: 0`, `FULFILLED: 0`, `BADGE: Reliable`).
- **Live PostgreSQL (`public.manager_member_trust_scores`):** Exactly `1` row (`fb0dd372-c6e6-428e-951a-15f361f72fd9`, `member_id = 3cbe4c9e-6390-41c4-be0a-68853c735986` = `Sneha Gupta`, `trust_score = 100`, `total_promises = 1`, `times_changed = 0`, `fulfilled_count = 0`, `badge = RELIABLE`). `Vikram Tiwari` (`SM-04C0EA`), who has an active `₹500.00 PENDING` promise in `manager_payment_promises` (Screen 16), has **0 rows** here.
- **Live API (`GET /api/v1/manager/finance/trust-scores`):** Returned `200 OK` (`count = 1`). Protected by `@RequireFeature('manager:finance-trust-scores')` and `CoreFeatureEntitlementGuard` in [manager-finance-trust-scores.controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-controllers/manager-finance-trust-scores.controller.ts).

---

#### 2. Bugs Found (`3 Bugs`)

1. **`[CRITICAL]` Two Conflicting Scoring Formulas + Inflated `100 / 100 RELIABLE` on Unfulfilled Promises**
   - **Formula A (Promise Creation / Audit helper)** in [manager-finance-payment-promises-audit.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-payment-promises/payment-promises-repositories/manager-finance-payment-promises-audit.helper.ts#L119-L120) (`upsertMemberTrustScoreTx`):
     ```ts
     const score = Math.min(100, Math.max(0, 100 - changed * 5 - broken * 20 + fulfilled * 2));
     const badge = score >= 75 ? 'RELIABLE' : score >= 45 ? 'MODERATE' : 'LOW';
     ```
     Because `fulfilled = 0` and `broken = 0` starts everyone at `100`, `Sneha Gupta` gets **`100 / 100 RELIABLE`** despite `0` fulfilled promises.
   - **Formula B (Collect Fee Settlement helper)** in [manager-finance-collect-fee-settlement.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-collect-fee/collect-fee-repositories/manager-finance-collect-fee-settlement.helper.ts#L81-L82) (`fulfillLinkedPromiseAndTrustTx`):
     ```ts
     const ratio = total > 0 ? fulfilled / total : 1;
     const score = Math.max(0, Math.min(100, Math.round(ratio * 100 - Math.min(40, changed * 8))));
     const badge = score >= 75 ? 'RELIABLE' : score >= 45 ? 'MODERATE' : 'LOW';
     ```
     Formula B scores `0 / 1` fulfilled as **`0` (`LOW`)**, and if a student later pays 1 of 2 promises, Formula B drops them to `50` (`MODERATE`) even while Formula A would rate `100`. Whichever action ran last overwrites `manager_member_trust_scores` with a completely different math model.

2. **`[HIGH]` Missing Scored Student (`Vikram Tiwari` Omitted) + No Overdue Flip + Zero Admin Sync**
   - Screen 16 (`Payment Promises`) lists `2` students (`Vikram Tiwari` ₹500 + `Sneha Gupta` ₹250), yet `manager_member_trust_scores` only holds `Sneha Gupta`.
   - Overdue promises stay `PENDING` indefinitely (never auto-marked `BROKEN`), keeping scores artificially high, and Admin-portal fee collections never trigger trust score recomputation.

3. **`[HIGH]` 3-Way Score Threshold Drift + `limit = 25` Truncation + Plan Export Capability Bypass**
   - **Threshold mismatch across 3 places:**
     - Backend badge cutoffs: `>= 75 RELIABLE`, `45–74 MODERATE`, `< 45 LOW`.
     - Frontend `LOW TRUST STUDENTS` KPI card in [ManagerFinanceTrustScoresTrustScorePage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_trust_scores/components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTrustScorePage.tsx#L88) filters `s.trustScore < 40`.
     - Table gauge tooltip/color in [ManagerFinanceTrustScoresTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_trust_scores/components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTable.tsx#L125) checks `score >= 70` / `score >= 40`. A student with score `42` or `72` renders conflicting risk statuses on the same row (`KPI` vs `Gauge` vs `Badge`).
   - **Silent `limit = 25` truncation:** [useManagerFinanceTrustScoresData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_trust_scores/hooks/useManagerFinanceTrustScoresData.ts) invokes `fetchManagerTrustScores` without pagination params, hitting the backend default `limit = 25` in [manager-finance-trust-scores.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-repositories/manager-finance-trust-scores.repository.ts#L88). Beyond 25 scored students, KPI totals, rankings, and exports silently drop records.
   - **Plan entitlement bypass on CSV export:** [ManagerFinanceTrustScoresTrustScorePage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_trust_scores/components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTrustScorePage.tsx#L97) exports client-side via `exportTrustScoresCsv(sortedRows, shiftLabels)` instead of calling `GET /api/v1/manager/finance/trust-scores/export-csv` (which enforces `@RequirePlanCapability('exportAccess')`).

---

#### 3. UI Complexity & Merge Recommendation (`Merge -> M2 / M3`)
- **UI Glitch:** The `BADGE` pill renders `.fin-badge` dot styling together with `<Icon size={11} />` ([ManagerFinanceTrustScoresTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_trust_scores/components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTable.tsx#L181-L184)), producing a redundant double indicator (`● 🛡️ Reliable`).
- **Merge Verdict:** This screen is pure read-only derived metrics from Screen 16 (`Payment Promises`) with zero interactive actions or forms, occupying a full sidebar entry. Recommend **removing the standalone sidebar route** and surfacing **Trust Score / Badge** directly as a column in **`Payment Promises` (`M2`)** and a profile pill in **`Member Directory` (`M3`)** (with unified backend formula + thresholds).

---Ran locate security deposit files
Ran check VPS deposit tables and UUID · Exited with code 1
Ran search security deposit references
Ran list manager security deposit files
Ran inspect live admin_security_deposits DB · Exited with code 1
Ran test live Manager security deposits API · Exited with code 1
Ran query VPS deposits, members, and users · Exited with code 1
Ran list Manager security deposit TS files
Ran check Admin security deposit files
Ran find all deposit writers and readers
Analyzed manager-finance-security-deposits-query.controller.ts:L1-83
Analyzed manager-finance-security-deposits-command.controller.ts:L1-86
Analyzed manager-finance-security-deposits-read.repository.ts:L1-114
Analyzed manager-finance-security-deposits.repository.ts:L1-174
Ran query live VPS security deposit rows · Exited with code 1
Ran check VPS deposits, lockers, and collector user · Exited with code 1
Analyzed manager-finance-security-deposits-audit.helper.ts:L1-92
Analyzed manager-finance-security-deposits.service.ts:L1-157
Analyzed admin-finance-security-deposits-write.repository.ts:L1-173
Analyzed ManagerFinanceSecurityDepositsPage.tsx:L1-250
Analyzed useManagerFinanceSecurityDepositsData.ts:L1-120
Analyzed ManagerFinanceSecurityDepositsTable.tsx:L1-171
Analyzed ManagerFinanceSecurityDepositsDeductionModal.tsx:L1-129
Analyzed ManagerFinanceSecurityDepositsRefundModal.tsx:L1-180
Ran find all SQL writers to admin_security_deposits
Ran check VPS users, locker tables, and ledger entries · Exited with code 1
Ran check VPS users, admin_lockers, alumni, ledger · Exited with code 1
Analyzed ManagerFinanceSecurityDepositsKpis.tsx:L1-100
Analyzed ManagerFinanceSecurityDepositsRefundModal.tsx:L175-217
Analyzed manager-members-new-admission-sql.constants.ts:L65-92
Analyzed admin-finance-security-deposits-command.controller.ts:L1-81
Ran find Admin security deposits UI files
Ran inspect VPS schema, users, lockers, alumni, ledger · Exited with code 1
Analyzed admin-finance-security-deposits.service.ts:L1-170
Analyzed manager_finance_security_deposits.api.ts:L1-108
Analyzed admin-finance-security-deposits-read.repository.ts:L1-155
Ran check login endpoint path and DTO
Analyzed admin-finance-security-deposits.service.ts:L171-287
Analyzed manager-finance-security-deposits.mapper.ts:L1-48
Analyzed AdminFinanceSecurityDepositsPage.tsx:L1-160
Ran query VPS lockers, alumni, refunds, and deposit ledger
Ran check auth login endpoint and payload format
Analyzed AdminFinanceSecurityDepositsPage.tsx:L155-195
Analyzed manager-members-new-admission.repository.ts:L1-120
Analyzed manager-members-alumni.repository.ts:L60-120
Ran check sign-in controller route
Ran check feature governance catalog for deposits
Analyzed manager-members-new-admission-audit.helper.ts:L1-95
Analyzed manager-lockers-management.repository.ts:L140-199
Analyzing public-auth-sign-in.dto.ts:L1-60
Ran check Admin Refunds <-> Security Deposits link
Ran find login DTO and check ledger counts
Analyzed public-auth-sign-in-request.dto.ts:L1-45
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L1-55
Ran run live Manager security-deposits API check
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L56-85
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L585-591
Ran check admin_locker_policies values on VPS
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit Report — Manager Screen 18 (`18 Security Deposits`)

Updated both trackers: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and [artifact tracker](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md).

---

#### 1. Live UI, DB & API Verification (`13aaea9`)
- **Screenshot Observed:** `ACTIVE ESCROW POOL: ₹1,500 (IN ESCROW)`, `FORFEITED DEPOSITS: 0`, `DAMAGES / DEDUCTIONS: ₹0`, `DISBURSED REFUNDS: 0`, `3 Student Deposits`: `Rohan Verma (SM-72CF03, ₹500, Held)`, `Sneha Gupta (SM-94E546, ₹500, Held)`, `Ananya Mishra (SM-5F7013, ₹500, Held)`. All 3 rows render `COLLECTED BY: 02338f80-12cd-410e-a9e7-81b8daa1f880`, and the table overflows horizontally (`DEDUCTION REASON | R...` clipped with horizontal scrollbar).
- **Live API (`GET /api/v1/manager/finance/security-deposits`):** Returned `200 OK`, `count = 3`, `meta = { total: 3, page: 1, limit: 25 }` — literally returns `collectedBy: "02338f80-12cd-410e-a9e7-81b8daa1f880"`. Guarded by `@RequireFeature('manager:finance-security-deposits')` in [manager-finance-security-deposits-query.controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-controllers/manager-finance-security-deposits-query.controller.ts).
- **Live PostgreSQL:**
  - `public.users`: `02338f80-12cd-410e-a9e7-81b8daa1f880` is `display_name = 'anand'`, `email = 'admin@anand.com'`.
  - `public.admin_security_deposits`: `Ananya Mishra` (`ACTIVE`, `A-02`, `₹500 HELD`), `Sneha Gupta` (`EXPIRED`, `A-04`, `₹500 HELD`), `Rohan Verma` (`ACTIVE`, `A-01`, `₹500 HELD`).
  - `public.manager_alumni_records`: `Sneha Gupta` (`left_date = 2026-12-24`, `deposit_settlement_status = 'NONE'`, `deposit_amount_minor = 0`) despite holding a `2026-12-25` `HELD` deposit row.
  - `public.ledger_entries`: `20` rows total (`source_type IS NULL`); **`0` rows** with `source_type = 'SECURITY_DEPOSIT'`. `public.admin_refunds`: **`0` rows**.

---

#### 2. Bugs Found (`5 Bugs`)

1. **`[CRITICAL]` Non-Atomic 2-Step Refund + Damage Deduction Crash (`409 Conflict`) & Missing Forfeit Ledger Entries**
   - In [ManagerFinanceSecurityDepositsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsPage.tsx#L148-L167), **`Confirm & Release Refund`** executes two separate HTTP transactions (`deductDeposit`, then `refundDeposit`). When inspection damage (`max={refundTarget.depositAmount}` in [ManagerFinanceSecurityDepositsRefundModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsRefundModal.tsx#L179)) brings total deductions equal to the full deposit (e.g. ₹500 on ₹500), `deductDeposit` commits `status = 'FORFEITED'` in [manager-finance-security-deposits.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits.repository.ts#L51), then `refundDeposit` immediately crashes in `lockOpenDeposit` (`L169`) with **`409 Conflict` (`Deposit is already FORFEITED`)**.
   - **Missing accounting entry:** Unlike Admin's `settleDeposit` ([admin-finance-security-deposits-write.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits-write.repository.ts#L118-L131)) and Manager Lockers ([manager-lockers-management.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-lockers/lockers-management/management-repositories/manager-lockers-management.repository.ts#L168-L171)), Manager Finance `deductDeposit` (`L41-L72`) **never writes `DEBIT SECURITY_DEPOSIT_LIABILITY` / `CREDIT DEPOSIT_FORFEIT_INCOME`** into `ledger_entries` when a deposit flips to `FORFEITED`, leaving liability orphaned on the balance sheet.

2. **`[HIGH]` Raw Actor UUID Exposed in `COLLECTED BY` Column (`02338f80-12cd-410e-a9e7-81b8daa1f880`)**
   - `DEPOSIT_SELECT_SQL` / `DEPOSIT_JOINS_SQL` in [manager-finance-security-deposits-audit.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-audit.helper.ts#L10-L27) selects `d.collected_by` directly without joining `public.users`.
   - Meanwhile, Admin's [admin-finance-security-deposits-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits-read.repository.ts#L22-L35) joins `collector_u ON collector_u.id::text = sd.collected_by` to show `anand`.

3. **`[HIGH]` Stale `HELD` Deposit on `EXPIRED` Alumni (`Sneha Gupta`) + Unsynced `manager_alumni_records` + Misrouted `refundRef`**
   - `Sneha Gupta` (`EXPIRED`, already in `manager_alumni_records` with `left_date = 2026-12-24`, `deposit_settlement_status = 'NONE'`) still holds `₹500 HELD` in `ACTIVE ESCROW POOL`, and Manager's `refundDeposit`/`deductDeposit` never update `manager_alumni_records.deposit_settlement_status`.
   - [ManagerFinanceSecurityDepositsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsPage.tsx#L157) sends `refundRef` (UPI transaction ref) as `reason` to `POST /:id/refund` (`admin_refunds.reason`) instead of storing it in `admin_refunds.transaction_utr`.

4. **`[HIGH]` Cross-Portal Drift (`Admin` vs `Manager` Security Deposits & Ledger/Refunds Sync)**
   - **Refunds ledger discrepancy:** Manager `refundDeposit` (`L114-L130`) inserts into `admin_refunds`, whereas Admin `settleDeposit` ([admin-finance-security-deposits-write.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-finance/finance-security-deposits/security-deposits-repositories/admin-finance-security-deposits-write.repository.ts#L76-L153)) only updates `admin_security_deposits` + `ledger_entries` and inserts **0 rows** into `admin_refunds`.
   - **Feature disparity:** Admin ([AdminFinanceSecurityDepositsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_admin/admin_finance/finance_security_deposits/components/AdminFinanceSecurityDepositsPage.tsx)) has a **`Collect Deposit` modal**, **`SEAT / BRANCH`** column, and **`Bank`** refund mode; Manager lacks standalone deposit collection, omits `seatCode` from the table, supports only `upi | cash`, and hardcodes `damageAmount = 150` ([RefundModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsRefundModal.tsx#L47)) instead of querying `admin_locker_policies.lost_key_fee_minor`.
   - **Seeded ledger gap:** Live `admin_security_deposits` (`₹1,500`) have `0` opening `SECURITY_DEPOSIT_LIABILITY` rows in `ledger_entries`, so refunding writes `DEBIT` without a matching prior `CREDIT`.

5. **`[MEDIUM]` `Deduct` Modal `min="0"` -> Silent `1 paisa` Charge + `limit = 25` Truncation + Plan Export Bypass + UI Clipping**
   - [ManagerFinanceSecurityDepositsDeductionModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsDeductionModal.tsx#L106) sets `min="0"` with no `max`, while [useManagerFinanceSecurityDepositsData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_security_deposits/hooks/useManagerFinanceSecurityDepositsData.ts#L60) computes `Math.max(1, Math.round(vars.amountMajor * 100))` — submitting `0` silently deducts `₹0.01`.
   - [manager_finance_security_deposits.api.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_security_deposits/api/manager_finance_security_deposits.api.ts#L34-L45) omits pagination params (hitting `limit = 25` default in [manager-finance-security-deposits-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-security-deposits/security-deposits-repositories/manager-finance-security-deposits-read.repository.ts#L65)), truncating KPIs/exports past 25 rows; and **`Export CSV`** (`ManagerFinanceSecurityDepositsPage.tsx#L186`) runs client-side instead of calling `exportManagerSecurityDepositsReport()` (`GET /export-csv` guarded by `@RequirePlanCapability('exportAccess')`).
   - Desktop table (`min-w-[950px]`) overflows horizontally on desktop (`REFUNDED DATE` and `ACTIONS` clipped off-screen), and `FORFEITED` rows show blank `ACTIONS` ([ManagerFinanceSecurityDepositsTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_security_deposits/components/manager_finance_security_deposits_views/ManagerFinanceSecurityDepositsTable.tsx#L118-L139)).

---

#### 3. UI Complexity & Merge Recommendation (`Keep`)
- **`Keep`** standalone `Security Deposits` (`manager:finance-security-deposits`): it owns a distinct escrow vault lifecycle, 5-point physical exit-clearance checklist, partial deductions, and refund disbursement, matching Admin's `Security Deposits Ledger`. Focus fixes on atomic single-call settle, resolving `collected_by` UUIDs to staff names, removing `min-w-[950px]` horizontal clipping, and syncing `admin_refunds` / `ledger_entries` / `manager_alumni_records` across both portals.

---Ran locate Manager and Admin fines/payments files
Ran inspect VPS manager_fines and admin_payments
Ran check hardcoded strings/percentages in fines UI
Analyzed ManagerFinanceFinesPaymentsDashboardTab.tsx:L1-190
Analyzing ManagerFinanceFinesPaymentsPage.tsx:L1-190
Analyzed manager-finance-fines-payments-read.repository.ts:L1-152
Analyzed manager-finance-fines-payments-query.controller.ts:L1-97
Analyzed manager-finance-fines-payments-command.controller.ts:L1-86
Ran list Manager fines frontend files
Analyzed manager-finance-fines-payments.repository.ts:L1-170
Ran check live Manager fines-payments API endpoints
Analyzed ManagerFinanceFinesPaymentsFinesAndPaymentsPage.tsx:L1-250
Analyzed useManagerFinanceFinesPaymentsPageData.ts:L1-194
Analyzed ManagerFinanceFinesPaymentsMetrics.ts:L1-63
Analyzed ManagerFinanceFinesPaymentsHeaderBanner.tsx:L1-107
Ran list Admin finance_payments files
Analyzed manager_finance_fines_payments.api.ts:L1-136
Analyzed ManagerFinanceFinesPaymentsTableColumns.tsx:L1-160
Analyzed ManagerFinanceFinesPaymentsTableFilterBar.tsx:L1-97
Analyzed ManagerFinanceFinesPaymentsReceiptModal.tsx:L1-127
Ran find manager_fines writers and inspect Admin fines panel
Analyzed ManagerFinanceFinesPaymentsApiSchema.ts:L1-140
Analyzed ManagerFinanceFinesPaymentsExportAndShare.ts:L1-114
Analyzed ManagerFinanceFinesPaymentsTablesSection.tsx:L1-140
Ran check fineId in Renewals and book fine labels
Analyzed ManagerFinanceFinesPaymentsApiSchema.ts:L140-163
Analyzed ManagerFinanceFinesPaymentsFormattingHook.ts:L1-15
Analyzed ManagerFinanceFinesPaymentsTableColumns.tsx:L161-234
Analyzed manager-finance-fines-payments-audit.helper.ts:L1-100
Analyzed AdminFinancePaymentsPage.tsx:L1-120
Ran check Admin payments received_by & manager_fines sql
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L60-95
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit Report — Manager Screen 19 (`19 Fines & Payments`)

Updated both trackers: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and [artifact tracker](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md).

---

#### 1. Live UI, DB & API Verification (`13aaea9`)
- **Screenshot Observed:** `LEDGER TIME HORIZON: This Month` selected (`Synchronized with This Month`), sub-tabs `Fine Dashboard`, `Pending Fines (0)`, `Paid Fines (7)`, `Partially Paid (0)`, `Receipts (7)`. KPI cards: `PERIOD COLLECTION: ₹13,986.00`, `TOTAL PENDING: ₹0.00`, `OVERDUE FINES: ₹0.00`, `LOST BOOK CHARGES: ₹0.00 (BOOK REPLACEMENT)`, `DAMAGE CHARGES: ₹0.00`. `Payment Method Realization`: `UPI / QR Code 37%`, `Cash Counter 15%`, `Debit / Credit Card & Bank 48%` (`7 Live Receipts`). Settlement status text: `"balanced automatically against the daily settlement vault at end of day (10:00 PM)"`.
- **Live API:**
  - `GET /api/v1/manager/finance/fines-payments`: `200`, `count = 1` (`ffdfdc96-989b-43a9-a70f-7e1bed3eb918`, `Sneha Gupta`, `LATE_FEE`, `amountMinor: 10000` = ₹100.00, `status: PAID`, `collectedBy: "02338f80-12cd-410e-a9e7-81b8daa1f880"`).
  - `GET /api/v1/manager/finance/fines-payments/payments`: `200`, `count = 7` (`amountMinor + lateFeeMinor` = `₹13,886.00 + ₹100.00 = ₹13,986.00`: `4` New Admission receipts, `1` Group Admission, `1` Balance Fee Part Payment, `1` `RCP-FINE-20261225-96B32E`), all returning raw UUID `receivedBy: "02338f80-12cd-410e-a9e7-81b8daa1f880"`.
- **Live PostgreSQL:**
  - `public.manager_fines`: `1` row (`LATE_FEE`, `10000` minor, `PAID`).
  - `public.admin_payments`: `7` rows (`CASH`: 3 / ₹2,050, `UPI`: 2 / ₹5,116, `CARD`: 1 / ₹700, `BANK`: 1 / ₹6,120).

---

#### 2. Bugs Found (`6 Bugs`)

1. **`[CRITICAL]` Time Horizon Filter Completely Disconnected from Dashboard KPIs, Method Breakdown & Tab Counts**
   - In [ManagerFinanceFinesPaymentsFinesAndPaymentsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage.tsx#L140-L156), `tabsWithCounts` counts unfiltered `livePendingFines`, `liveHistoryRows`, and `receiptRows`, and line `#L232` passes unfiltered `receipts={receiptRows}` into [ManagerFinanceFinesPaymentsDashboardTab.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsDashboardTab.tsx).
   - Meanwhile [useManagerFinanceFinesPaymentsPageData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/hooks/useManagerFinanceFinesPaymentsPageData.ts#L162-L168) computes `dashboardKpis` from unfiltered `receiptRows` and `livePendingFines`. Selecting `Today`, `This Week`, or `Custom Range` leaves **`₹13,986.00`**, `37% / 15% / 48%` bars, and all `(0)/(7)` tab badges frozen at All-Time while claiming `"Synchronized with Today"`.

2. **`[CRITICAL]` Regular Admission / Tuition Fees Misclassified as `Paid Fines (7)` + CSV Exports Raw Paise (100× Inflated)**
   - [useManagerFinanceFinesPaymentsPageData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/hooks/useManagerFinanceFinesPaymentsPageData.ts#L59-L96) merges ALL `admin_payments` rows (`New admission fee`, `Group admission`, `Part payment`) into **`paymentHistory`**, so the **`Paid Fines (7)`** tab displays `6` non-fine tuition receipts alongside the single `₹100` fine.
   - [ManagerFinanceFinesPaymentsExportAndShare.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsExportAndShare.ts#L39-L67) writes raw minor units (`r.amount`, `r.lateFee`, `f.amount` in **paise**, e.g. `1398600` instead of `13986.00`, `10000` instead of `100.00`) into CSV exports, and **`Export CSV`** runs client-side instead of calling `exportManagerFinesReport()` (`GET /api/v1/manager/finance/fines-payments/export-csv` guarded by `@RequirePlanCapability('exportAccess')`).

3. **`[HIGH]` No Manual `+ Issue Fine` Flow + Hardcoded `CASH` & Full-Amount Actions + Ephemeral `Add to Next Renewal`**
   - [manager-finance-fines-payments-command.controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-controllers/manager-finance-fines-payments-command.controller.ts) only exposes `PATCH :id/waive` and `POST :id/collect` (no `POST` endpoint to issue a fine), and [ManagerFinanceFinesPaymentsHeaderBanner.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsHeaderBanner.tsx) has no `+ Add / Issue Fine` button or modal.
   - Clicking `Collect` ([ManagerFinanceFinesPaymentsFinesAndPaymentsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsFinesAndPaymentsPage.tsx#L98-L105)) hardcodes `paymentMode: 'CASH'` & full `fine.amount` (no mode picker or partial collection); `Waive` (`#L107-L114`) hardcodes 100% waive & `'Waived by branch manager'`.
   - Clicking `+ Add to Next Renewal` (`#L88-L96`) stores the fine ID only in React `useState(new Set())` (wipes on refresh) before pushing `/renewals?name=...&fineId=...`.

4. **`[HIGH]` Study-Library Domain Mismatch (`LOST BOOK CHARGES`) + Hardcoded `(10:00 PM)` Settlement Copy**
   - This product is a Study Hall / Reading Library (`admin_seats`, `admin_lockers`), yet [ManagerFinanceFinesPaymentsMetrics.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/utils/ManagerFinanceFinesPaymentsMetrics.ts#L59) displays **`LOST BOOK CHARGES` (`BOOK REPLACEMENT`)** for `filterType: 'LOST_KEY'` (locker keys!), and `translateFineType` ([useManagerFinanceFinesPaymentsPageData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/hooks/useManagerFinanceFinesPaymentsPageData.ts#L140-L141)) retains `'Overdue Book'` / `'Lost Book Charge'`.
   - [ManagerFinanceFinesPaymentsDashboardTab.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsDashboardTab.tsx#L178) hardcodes `"against the daily settlement vault at end of day (10:00 PM)"` regardless of branch timings.

5. **`[HIGH]` Raw Actor UUID Exposed in `COLLECTED BY` (`02338f80-12cd-410e-a9e7-81b8daa1f880`)**
   - Unlike Admin's [admin-finance-payments-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/admin-finance-payments-read.repository.ts#L71-L79) (which resolves UUID `received_by` against `staff` and `public.users.display_name`), Manager's `FINE_SELECT_SQL` ([manager-finance-fines-payments-audit.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-audit.helper.ts#L17)) and `listPaymentsLedger` ([manager-finance-fines-payments-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-fines-payments/fines-payments-repositories/manager-finance-fines-payments-read.repository.ts#L126)) select raw `p.received_by`, rendering `02338f80-12cd-410e-a9e7-81b8daa1f880` across `Paid Fines`, `Receipts`, and [ManagerFinanceFinesPaymentsReceiptModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/components/manager_finance_fines_payments_views/ManagerFinanceFinesPaymentsReceiptModal.tsx#L73).

6. **`[MEDIUM]` Pagination Limit Truncation (`limit=25` / `limit=100`) & Cross-Portal `Payments` Feature Parity**
   - [manager_finance_fines_payments.api.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_fines_payments/api/manager_finance_fines_payments.api.ts) calls `fetchManagerFinesPayments()` with no `limit` (backend default `25`) and `fetchManagerPaymentsLedger({ limit: 100 })` (backend cap `100`).
   - Admin ([AdminFinancePaymentsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_admin/admin_finance/finance_payments/components/AdminFinancePaymentsPage.tsx)) separates **Payments Ledger** (with `Record Payment`, `Reverse Payment`, PDF invoice download, Excel export) from **Fines & Waivers** (`AdminFinanceFinesWaiversPanel`), whereas Manager splits collection onto `Collect Fee` (`13`) and receipts/fines onto `Fines & Payments` (`19`).

---

#### 3. UI Complexity & Merge Recommendation (`Merge -> M2`)
- **Why Merge (`M2`):** Manager already redirects from Promises (`16`) to Collect Fee (`13`) and embeds all 7 fee receipts (`admin_payments`) inside `Fines & Payments` (`19`). Merging **`Collect Fee (#13)` + `Payment Promises (#16)` + `Fines & Payments (#19)`** into a single **`Fee Collection, Promises & Receipts (M2)`** workspace eliminates 2 sidebar entries, separates real **Fines** (`manager_fines`) from **Receipts** (`admin_payments`), and lets managers collect/waive/issue fines in the same treasury desk.

---Ran locate Manager and Admin auto-suspend files
Ran check VPS suspend tables and admin_members
Ran call live Manager auto-suspend API
Analyzed manager-finance-auto-suspend-read.repository.ts:L1-160
Analyzed manager-finance-auto-suspend.repository.ts:L1-180
Analyzed admin-finance-auto-suspend-read.repository.ts:L1-159
Analyzed ManagerFinanceAutoSuspendPage.tsx:L1-180
Ran inspect VPS auto_suspend rules, members, audits
Analyzed manager-finance-auto-suspend-audit.helper.ts:L1-100
Analyzed ManagerFinanceAutoSuspendPage.tsx:L181-282
Analyzed ManagerFinanceAutoSuspendTable.tsx:L1-160
Analyzed useManagerFinanceAutoSuspendData.ts:L1-140
Analyzed admin-finance-auto-suspend-write.repository.ts:L1-160
Analyzed ManagerFinanceAutoSuspendTable.tsx:L161-256
Analyzed ManagerFinanceAutoSuspendKioskModal.tsx:L1-120
Analyzed ManagerFinanceAutoSuspendCsvAndWhatsapp.ts:L1-73
Analyzed manager-finance-auto-suspend-query.controller.ts:L1-84
Analyzed manager-finance-auto-suspend-command.controller.ts:L1-90
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit Report — Manager Screen 20 (`20 Auto-Suspend`)

Updated both trackers: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and [artifact tracker](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md).

---

#### 1. Live UI, DB & API Verification (`13aaea9`)
- **Screenshot Observed:** KPIs display `DAYS BEFORE SUSPEND: 7 Days`, `CURRENTLY SUSPENDED: 0 Students`, `AUTO-RESTORED (MONTH): 5 Restored`, `MANUAL RESTORES: 5 Overrides`. Below a disabled `Edit` policy banner, `Suspended Students • 1 Active Suspensions` lists `Vikram Tiwari (SM-04C0EA)`, `SEAT: A-03`, `SHIFT: Afternoon Shift`, `LAST PAYMENT DATE: 2026-12-25`, **`DAYS OVERDUE: 0d`**, **`SUSPENDED SINCE: 2027-01-24`**, with `Test Gate` and `WhatsApp` visible (`Suspend`/`Restore` clipped past right edge by horizontal scrollbar).
- **Live API (`GET /api/v1/manager/finance/auto-suspend`):** Returned `200 OK`:
  - `config: { daysBeforeSuspend: 7, currentlySuspended: 0, autoRestoredThisMonth: 5, manualRestores: 5 }`
  - `items: [{ id: "b9720080-ef67-462a-9b94-9d4b6efaebbd", smartId: "SM-04C0EA", studentName: "Vikram Tiwari", status: "ACTIVE", feeStatus: "DUE", dueFeeMinor: 50000, daysOverdue: 0, suspendedSince: "2027-01-24", expiryDate: "2027-01-24", reason: "Overdue Fee" }]`
- **Live PostgreSQL:**
  - `public.admin_auto_suspend_rules`: `1` row (`enabled = t`, `overdue_grace_days = 7`, `max_consecutive_absent_days = 14`, `release_seat_on_suspend = f`, `send_whatsapp_warning = f`).
  - `public.admin_members`: `5` `ACTIVE` (`Vikram Tiwari` `fee_status = 'DUE'`, `due_fee_minor = 50000`, `expiry_date = '2027-01-24'`, `suspended_since = NULL`), `1` `EXPIRED` (`Sneha Gupta`), **`0` `SUSPENDED`**.
  - `public.audit_logs`: `0` suspend/reinstate records (`1` `FINANCE.AUTO_SUSPEND.RULE_UPDATED` only).

---

#### 2. Bugs Found (`5 Bugs`)

1. **`[CRITICAL]` Fabricated `5 Restored` / `5 Overrides` KPIs & `0 Students` vs `1 Active Suspensions` Contradiction**
   - In [manager-finance-auto-suspend-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend-read.repository.ts#L137-L151) (`getSummaryConfig`), `restored_month` queries `COUNT(*) FILTER (WHERE status::text = 'ACTIVE' AND updated_at >= date_trunc('month', $2::date))`, which counts **all `5` active students created/updated this month** and assigns that identical count to **both** `autoRestoredThisMonth: 5` and `manualRestores: 5` despite `0` restores in `audit_logs`.
   - `currentlySuspended` (`L138`) counts `status::text = 'SUSPENDED'` (`0 Students`), whereas `listQueue` (`L70`) includes `m.fee_status::text = 'DUE'` (`Vikram Tiwari`, who is **`ACTIVE`**, `0d` overdue, with a pending payment promise due `2027-01-05`) and displays him under **`Suspended Students • 1 Active Suspensions`**.

2. **`[CRITICAL]` `SUSPENDED SINCE` Returns Future `expiry_date` (`2027-01-24`) + Manager Write Drift vs Admin**
   - `buildAutoSuspendSelect` in [manager-finance-auto-suspend-audit.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend-audit.helper.ts#L31) projects `COALESCE(m.expiry_date::text, m.updated_at::date::text) AS "suspendedSince"` instead of reading `admin_members.suspended_since`, outputting next month's `expiry_date` (`2027-01-24`) as `SUSPENDED SINCE`.
   - Compared to Admin ([admin-finance-auto-suspend-write.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend-write.repository.ts#L65-L135)), Manager `suspendMember` ([manager-finance-auto-suspend.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-repositories/manager-finance-auto-suspend.repository.ts#L67-L94)) **never sets `suspended_since` / `status_changed_at`**, **never suspends `manager_member_subscriptions`**, **never releases `admin_lockers`** when `release_seat_on_suspend = true`, and **never exempts `manager_payment_promises`** (`expected_date >= today`). Manager `reinstateMember` (`L137-L153`) also omits clearing `suspended_since = NULL` and updating `status_changed_at`.

3. **`[HIGH]` Disabled `Edit` Policy Button & Hidden Branch Rule Parameters**
   - [ManagerFinanceAutoSuspendPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendPage.tsx#L148-L162) renders a disabled `Edit` button and hides `max_consecutive_absent_days` (`14` in DB), `release_seat_on_suspend` (`false`), and `send_whatsapp_warning` (`false`), displaying only `daysBeforeSuspend` (`7`).

4. **`[HIGH]` `Bulk WhatsApp` Sends Only 1 Student + Mock Kiosk Returns `GRANTED` for Listed Student + Plan Export Bypass**
   - `dispatchBulkSuspendedWhatsApp` ([ManagerFinanceAutoSuspendCsvAndWhatsapp.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_auto_suspend/utils/ManagerFinanceAutoSuspendCsvAndWhatsapp.ts#L57-L73)) opens `wa.me` for only `firstReachable` (1 student) and skips all remaining rows.
   - [ManagerFinanceAutoSuspendKioskModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendKioskModal.tsx#L73-L84) evaluates `matched.status === 'SUSPENDED'` locally on the browser instead of calling the live check-in endpoint — so running `Test Gate` on `Vikram Tiwari` (`ACTIVE`) from the Suspended Students table returns **`ACCESS GRANTED`**.
   - `Export CSV` (`ManagerFinanceAutoSuspendPage.tsx#L121-L124`) calls client-side `exportAutoSuspendCsv` instead of `GET /api/v1/manager/finance/auto-suspend/export-csv` (`@RequirePlanCapability('exportAccess')`), bypassing plan gating.

5. **`[MEDIUM]` Desktop Table Clipping (`Suspend`/`Restore` Hidden) & Missing `dueFeeMinor` / `Reason`**
   - [ManagerFinanceAutoSuspendTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_finance/finance_auto_suspend/components/manager_finance_auto_suspend_views/ManagerFinanceAutoSuspendTable.tsx#L114) (`min-w-[850px]`) overflows horizontally on desktop so the 3rd action button (`Suspend` / `Restore`) is clipped behind scroll, and omits `dueFeeMinor` (`₹500.00`) and `reason` (`Overdue Fee`) despite the API returning both.

---

#### 3. UI Complexity & Merge Recommendation (`Keep`)
- **`Keep`** standalone `Auto-Suspend` (`manager:finance-auto-suspend`): it provides the operational delinquency enforcement queue, QR access preview, and manual suspend/reinstate controls linked to Admin's `admin_auto_suspend_rules`. Fix `getSummaryConfig` (read real suspend/restore counts from `audit_logs`), separate `At-Risk / Due` queue from `Currently Suspended`, fix `suspendedSince`, and enforce promise exemptions + locker release parity with Admin.

---Ran find Manager staff attendance & catalog files
Ran test live Manager staff attendance API error
Ran inspect VPS staff and staff attendance tables
Analyzed manager-attendance-staff-query.controller.ts:L1-74
Analyzed manager-attendance-staff.service.ts:L1-107
Analyzed manager-attendance-staff.repository.ts:L1-160
Analyzed ManagerAttendanceStaffPage.tsx:L1-170
Analyzed manager_attendance_staff.api.ts:L1-73
Ran check VPS admin_staff, attendances, and actor branch assignment · Exited with code 1
Analyzed manager-attendance-staff-command.controller.ts:L1-74
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit Report — Manager Screen 22 (`22 Staff Attendance`)

Updated both trackers: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and [artifact tracker](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md).

---

#### 1. Live UI, DB & API Verification (`13aaea9`)
- **Screenshot Observed:** Screen fails completely on load: `Active Branch Staff: 0`, `Present / Late: 0`, `Absent: 0`, with red alert banner **`"Unable to load branch staff attendance right now."`** and no Retry button.
- **Live API (`GET /api/v1/manager/attendance/staff?date=2026-12-27`):**
  - Returned **HTTP `403 Forbidden`**:
    `{"success":false,"message":"Branch scope is required for manager staff attendance","error":"FORBIDDEN","errorCode":"AUTH.PLATFORM.FORBIDDEN","statusCode":403}`
- **Live PostgreSQL:**
  - `public.admin_staff`: `1` active branch staff member (`anand`, `36a95c7c-08d9-4126-ac1d-69abe6032ad6`, `branch_id = 0d2cb8d4-6ee2-45c1-b0a9-963f4e97f029`).
  - `public.admin_staff_attendance`: `0` rows.

---

#### 2. Bugs Found (`4 Bugs`)

1. **`[CRITICAL]` Live `HTTP 403` Crash for Logged-In Manager (`branchId = null` in JWT)**
   - [ManagerAttendanceStaffService.assertScope](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-services/manager-attendance-staff.service.ts#L36-L43) strictly requires `actor.branchId` from `req.tenantContext?.branchId` and throws **`403 ForbiddenException`** when it is null.
   - Manager `anand` (`admin@anand.com`) signs in with `branchId: null` (unlike other manager modules that fall back to the library's active branch or accept `branchId`), and [manager_attendance_staff.api.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_staff/api/manager_attendance_staff.api.ts) passes no `branchId`, so both `/roster` and `/attendance/staff` return `403` and break the entire screen in production.

2. **`[CRITICAL]` Unregistered Feature Governance (`No @RequireFeature` Guard & Missing Catalog Entry)**
   - Both [ManagerAttendanceStaffQueryController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-controllers/manager-attendance-staff-query.controller.ts#L34-L38) and [ManagerAttendanceStaffCommandController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-controllers/manager-attendance-staff-command.controller.ts#L39-L43) use `@UseGuards(JwtAuthGuard, RolesGuard)` **without `CoreFeatureEntitlementGuard` or `@RequireFeature(...)`**.
   - Neither `core-feature-entitlement.catalog.ts` nor `superadmin_features_overview_portal_catalog.ts` registers a `manager:attendance-staff` key, and [ManagerFeatureModuleMap.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_navigation/navigation/constants/ManagerFeatureModuleMap.ts#L29) aliases `/attendance_staff` to `manager:attendance-daily` (Student Daily Attendance). SuperAdmin cannot toggle Staff Attendance independently, and the backend remains unguarded even when locked (`admin:staff-attendance` is `Professional` tier).

3. **`[HIGH]` Half-Built Leaves UI + Orphan `Punch Out` + UTC Time Slicing (`slice(11, 16)`) + No Retry**
   - Backend exposes `GET leaves` ([query.controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-controllers/manager-attendance-staff-query.controller.ts#L60-L67)) and `POST leaves` ([command.controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-controllers/manager-attendance-staff-command.controller.ts#L59-L66)), yet [ManagerAttendanceStaffPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_staff/components/ManagerAttendanceStaffPage.tsx) and `manager_attendance_staff.api.ts` have **zero UI/API client for Staff Leaves**, no `LATE` or `ON_LEAVE` actions, no search/pagination beyond `LIMIT 200`, hardcoded English text (no `useTranslations`), and no Retry button on error.
   - `upsertPunch` ([manager-attendance-staff.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-staff/staff-repositories/manager-attendance-staff.repository.ts#L78-L88)) lets a manager click **`Punch Out`** when no check-in exists, inserting `status = 'PRESENT'`, `check_in_at = NULL`, `check_out_at = clock_timestamp()`, `total_hours = 0`.
   - `ManagerAttendanceStaffPage.tsx#L121` formats timestamps via `rec.checkInAt.slice(11, 16)` on a `timestamptz` value (rendering raw UTC `HH:mm` instead of tenant timezone IST `+05:30`), and `todayLocalIso()` (`L16-L19`) ignores `libraries.timezone`.

4. **`[HIGH]` Cross-Portal Drift vs Admin `Staff Attendance & Shifts` (`admin:staff-attendance`)**
   - Admin shares the same `admin_staff`, `admin_staff_attendance`, `admin_staff_roster_slots`, and `admin_staff_leave_requests` tables and supports Shift Roster, Leave Decisions (`PATCH leaves/:id/decision`), and Attendance Regularization (`POST regularize`), while Manager's portal crashes with `403`.

---

#### 3. UI Complexity & Merge Recommendation (`Keep` + Register `manager:attendance-staff`)
- **`Keep`** standalone `Staff Attendance` (`22`) separate from Student Attendance (`M5`), as it feeds `admin_staff_attendance` and Admin Staff Payroll (`staff_payroll`). Register **`manager:attendance-staff`** in both SuperAdmin/Core catalogs, enforce `@RequireFeature`, resolve default branch scope cleanly when `tenantContext.branchId` is null, and add Retry + Staff Leaves UI.Ran locate Monthly History backend and frontend files
Ran test live Manager monthly-history API
Ran check member join_date and status on VPS
Analyzed manager-attendance-monthly-history.repository.ts:L1-122
Analyzed ManagerAttendanceMonthlyHistoryMain.tsx:L1-20
Analyzed useManagerAttendanceMonthlyHistoryData.ts:L1-75
Analyzed ManagerAttendanceMonthlyHistoryUtilities.ts:L1-76
Analyzed ManagerAttendanceMonthlyHistoryCalendarGrid.tsx:L1-140
Analyzed manager-attendance-monthly-history.mapper.ts:L1-115
Analyzed ManagerAttendanceMonthlyHistoryPage.tsx:L1-147
Analyzing ManagerAttendanceMonthlyHistoryTable.tsx:L1-150
Analyzed ManagerAttendanceMonthlyHistoryKpis.tsx:L1-94
Analyzed ManagerAttendanceMonthlyHistoryToolbar.tsx:L1-120
Analyzed ManagerAttendanceMonthlyHistoryRegister.tsx:L1-149
Analyzed ManagerAttendanceMonthlyHistoryRegister.tsx:L149
Analyzed ManagerAttendanceMonthlyHistoryConstants.ts:L1-62
Analyzed manager-attendance-monthly-history.controller.ts:L1-89
Analyzed ManagerAttendanceMonthlyHistoryRegisterTable.tsx:L1-130
Analyzed ManagerAttendanceMonthlyHistoryMemberModal.tsx:L1-100
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L60-85
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit Report — Manager Screen 23 (`23 Monthly History`)

Updated both trackers: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and [artifact tracker](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md).

---

#### 1. Live UI, DB & API Verification (`13aaea9`)
- **Screenshot Observed:** `ENROLLED IN SCOPE: 6 (Active members)`, `AVG MONTHLY RATE: 2%`, `HIGH CONSISTENT (>=90%): 0`, `DROPOUT RISK (<75%): 6`, `STUDY HOURS LOGGED: 11.1h`. Toolbar shows both **`Server CSV`** and **`Export CSV`**, plus hardcoded `Night` shift chip. Every student row prints double `"Shift Shift"` (`Full Day Shift Shift`, `Morning Shift Shift`, `Evening Shift Shift`, `Afternoon Shift Shift`). `Vikram Tiwari` shows **`4%` (`0/27 days`, `PRESENT 0`, `LATE 1`)**.
- **Live API (`GET /api/v1/manager/attendance/monthly-history?month=2026-12`):** `200`, `count = 6` (`Ananya Mishra` `presentDays=1`, `Sneha Gupta` `presentDays=1`, `Vikram Tiwari` `lateDays=1`, `Arjun`/`Kiran`/`Rohan` `0`).
- **Live PostgreSQL (`public.admin_members`):** All `6` members joined `2026-12-25` (`5` `ACTIVE`, `1` `EXPIRED` `Sneha Gupta`).

---

#### 2. Bugs Found (`4 Bugs`)

1. **`[HIGH]` False `DROPOUT RISK (<75%): 6/6` via Full-Month `27`-Day Denominator Ignoring `join_date` & Future Days**
   - `buildMemberMonthlySummary` in [manager-attendance-monthly-history.mapper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-mappers/manager-attendance-monthly-history.mapper.ts#L50-L89) loops all `1..daysInMonth` (`31` minus `4` Sundays = `27` working days), completely ignoring `member.join_date` (`2026-12-25`) and future unelapsed days (`28–31`). As a result, newly enrolled members on Day 2 score `0%–4%` (`1/27 days`) and all `6/6` trigger false `DROPOUT RISK (<75%)` alerts.

2. **`[HIGH]` `Late` Rate vs `0/27 days` Display Drift + `EXPIRED` Member Counted as `Active members`**
   - `attendanceRate` (`mapper.ts#L87`) counts `(presentDays + lateDays) / totalWorkingDays` (`Vikram Tiwari` = `4%`), whereas [ManagerAttendanceMonthlyHistoryRegisterTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryRegisterTable.tsx#L80) renders `days_ratio` with `present: item.presentDays` only (`0/27 days` alongside `4%`).
   - `getMonthlySummaries` ([manager-attendance-monthly-history.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-repositories/manager-attendance-monthly-history.repository.ts#L59)) loads all `6` `admin_members` (including `EXPIRED` `Sneha Gupta`), while [ManagerAttendanceMonthlyHistoryKpis.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryKpis.tsx#L28) labels `ENROLLED IN SCOPE` as `"Active members"` (mismatching `Daily Attendance`'s `5`).

3. **`[HIGH]` Duplicate `Export CSV` Bypasses `@RequirePlanCapability('exportAccess')` + `limit = 100` Truncation**
   - [ManagerAttendanceMonthlyHistoryToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryToolbar.tsx#L73-L93) renders both `Server CSV` (`GET /export-csv` guarded by `@RequirePlanCapability('exportAccess')` in [controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-monthly-history/monthly-history-controllers/manager-attendance-monthly-history.controller.ts#L69-L72)) and client-side `Export CSV`, bypassing plan gating; [MemberModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_monthly_history/components/manager_attendance_monthly_history_views/ManagerAttendanceMonthlyHistoryMemberModal.tsx#L94) also runs client-side CSV export.
   - [useManagerAttendanceMonthlyHistoryData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_monthly_history/hooks/useManagerAttendanceMonthlyHistoryData.ts#L37) omits pagination (`limit = 100` cap in `repository.ts#L56`), truncating KPIs and shift filtering beyond 100 members.

4. **`[MEDIUM]` Double `"Shift Shift"` Text & Hardcoded `Night` Filter**
   - `ManagerAttendanceMonthlyHistoryRegisterTable.tsx#L73` passes `"Full Day Shift"` / `"Morning Shift"` into `shift_badge` (`"{shift} Shift"`), outputting **`"Full Day Shift Shift"`**, **`"Morning Shift Shift"`**, etc. on every row.
   - [ManagerAttendanceMonthlyHistoryConstants.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_monthly_history/constants/ManagerAttendanceMonthlyHistoryConstants.ts#L28-L35) hardcodes `'Night'` instead of deriving active shifts from `admin_shifts`.

---

#### 3. UI Complexity & Merge Recommendation (`Merge -> M5`)
- **`Daily Attendance (#21)`** already links its `Monthly Attendance History` tab directly here, and this page links right back (`<- Daily Attendance`). Consolidate **`Monthly History (#23)`** as **Tab 2** inside **`Attendance Hub (#21 / M5)`**, compute percentage against elapsed working days since `join_date`, and keep a single server-gated `Export CSV`.

---Ran locate Absentee Report backend and frontend files
Ran test live Manager absentee-report API · Exited with code 1
Ran check VPS member absent counts and parent contacts
Analyzed manager-attendance-absentee-report-read.repository.ts:L1-126
Analyzed manager-attendance-absentee-report.repository.ts:L1-149
Analyzed manager-attendance-absentee-report.dto.ts:L1-64
Analyzed useManagerAttendanceAbsenteeReportData.ts:L1-100
Ran list Absentee Report component files
Analyzed ManagerAttendanceAbsenteeReportPage.tsx:L1-160
Analyzed useManagerAttendanceAbsenteeFilters.ts:L1-87
Analyzed useManagerAttendanceAbsenteeMutations.ts:L1-130
Analyzed manager-attendance-absentee-report.service.ts:L1-140
Analyzed ManagerAttendanceAbsenteeDetailsModal.tsx:L1-140
Analyzed manager-attendance-absentee-report.service.ts:L135-227
Analyzed ManagerAttendanceAbsenteeToolbar.tsx:L1-100
Analyzed ManagerAttendanceAbsenteeBulkWhatsAppModal.tsx:L1-100
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit Report — Manager Screen 24 (`24 Absentee Report`)

Updated both trackers: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and [artifact tracker](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md).

---

#### 1. Live UI, DB & API Verification (`13aaea9`)
- **Screenshot Observed:** `📋 Absentee Report (0 Students)`, Header buttons `Print Report`, **`Export CSV`**, **`Server CSV`**, `Bulk WhatsApp Alerts (0)`. KPIs: `TOTAL ABSENTEES: 0`, `CRITICAL RISK (7+ D): 0`, `MODERATE (3-6 D): 0`, `ON LEAVE / EXCUSED: 0`, `PARENTS NOTIFIED: 0`. Filters: `Shift: All Shifts`, `Alert: All Statuses / Pending / Notified`, `Status: All Absentees / Dropout Risk / On Leave`, `Threshold: 3+ Days`.
- **Live API (`GET /api/v1/manager/attendance/absentee-report`):** Returned `200 OK`, `data: []`, `meta: { total: 0, page: 1, limit: 100 }`. (Passing `?threshold=1` returns `400 Bad Request` because the DTO parameter in [manager-attendance-absentee-report.dto.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.ts#L22-L26) is `minDays`, not `threshold`.)
- **Live PostgreSQL (`public.admin_members`):** All `6` members currently have `consecutive_absent_days = 0`, `parent_phone = NULL`, and `parent_email = NULL`.

---

#### 2. Bugs Found (`4 Bugs`)

1. **`[HIGH]` `parent_email` Returns Student Email (`m.email`) + `notifyParent`/`sendAlerts` Skip `admin_whatsapp_logs` & Drop `message`**
   - `ABSENTEE_FROM_AND_SELECT` ([manager-attendance-absentee-report-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-read.repository.ts#L28)) projects `m.email AS parent_email` (the student's email) instead of `COALESCE(NULLIF(BTRIM(m.parent_email), ''), m.email)` even though `admin_members.parent_email` exists on the table.
   - `sendAlerts` ([manager-attendance-absentee-report.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-services/manager-attendance-absentee-report.service.ts#L139-L166)) flips `parent_notified = true` and queues an outbox event (whose worker isn't running on VPS) **without writing into `admin_whatsapp_logs`**.
   - `notifyParent` ([manager-attendance-absentee-report.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report.repository.ts#L53-L86)) discards `dto.message` and upserts an `ABSENT` attendance row on `businessDate` without updating `consecutive_absent_days`.

2. **`[HIGH]` `On Leave / Excused` Drops Excused Students with `0` Consecutive Days + Unsynced Streak**
   - `listAbsentees` ([read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-read.repository.ts#L74)) enforces `COALESCE(m.consecutive_absent_days, 0) >= $2::int` (`>= 1`), so an active student marked `EXCUSED` leave while at `0` prior unexcused absences is invisible in the `On Leave / Excused` filter.
   - `setExcusedLeave` ([repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report.repository.ts#L97-L115)) changes `manager_member_attendances.status` between `'EXCUSED'` and `'ABSENT'` without adjusting `admin_members.consecutive_absent_days`.

3. **`[HIGH]` Duplicate `Export CSV` Bypass + Bulk `sendAlerts` Ignores Filter `minDays`/`shift` + `limit = 100` & Empty `lastSeen` Filter Leak**
   - The Header renders both `Server CSV` (`/export-csv` guarded by `@RequirePlanCapability('exportAccess')`) and client-side `Export CSV` (bypassing plan gating).
   - `dispatchBulkAlerts` ([useManagerAttendanceAbsenteeMutations.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeMutations.ts#L67)) calls `POST /send-alerts` without passing the active `threshold` (`minDays`) or `shift`, silently marking all `>= 1`-day absentees notified even when the manager filtered to `3+ Days` / `7+ Days` / one shift.
   - [useManagerAttendanceAbsenteeReportData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeReportData.ts#L78-L83) hits backend `limit = 100` (`read.repository.ts#L79`), truncating lists/KPIs past 100 absentees, and [ManagerAttendanceAbsenteeReportPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeReportPage.tsx#L73-L97) treats an empty `lastSeen` (`NaN`) as passing `Today` / `This Week` / `This Month` horizon filters.

4. **`[MEDIUM]` Raw Emoji `📋` in `<h1>` Title & Siloed Operations Screen**
   - `<h1>` renders a raw `📋` emoji instead of a Lucide icon, and Screen 21's `"Send Alert"` toast explicitly directs managers over to this screen.

---

#### 3. UI Complexity & Merge Recommendation (`Merge -> M5`)
- **`Attendance Hub (#21 / M5)`:** Fold **`Absentee Report (#24)`** as **Tab 3** inside **`Daily Attendance (#21)`** alongside **Tab 2: `Monthly History (#23)`**, unifying student attendance marking, monthly analytics, and absentee parent follow-up under one module with a single server-gated `Export CSV`.

---Ran locate Absentee Report backend and frontend files
Ran test live Manager absentee-report API · Exited with code 1
Ran check VPS member absent counts and parent contacts
Analyzed manager-attendance-absentee-report-read.repository.ts:L1-126
Analyzed manager-attendance-absentee-report.repository.ts:L1-149
Analyzed manager-attendance-absentee-report.dto.ts:L1-64
Analyzed useManagerAttendanceAbsenteeReportData.ts:L1-100
Ran list Absentee Report component files
Analyzed ManagerAttendanceAbsenteeReportPage.tsx:L1-160
Analyzed useManagerAttendanceAbsenteeFilters.ts:L1-87
Analyzed useManagerAttendanceAbsenteeMutations.ts:L1-130
Analyzed manager-attendance-absentee-report.service.ts:L1-140
Analyzed ManagerAttendanceAbsenteeDetailsModal.tsx:L1-140
Analyzed manager-attendance-absentee-report.service.ts:L135-227
Analyzed ManagerAttendanceAbsenteeToolbar.tsx:L1-100
Analyzed ManagerAttendanceAbsenteeBulkWhatsAppModal.tsx:L1-100
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit Report — Manager Screen 24 (`24 Absentee Report`)

Updated both trackers: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and [artifact tracker](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md).

---

#### 1. Live UI, DB & API Verification (`13aaea9`)
- **Screenshot Observed:** `📋 Absentee Report (0 Students)`, Header buttons `Print Report`, **`Export CSV`**, **`Server CSV`**, `Bulk WhatsApp Alerts (0)`. KPIs: `TOTAL ABSENTEES: 0`, `CRITICAL RISK (7+ D): 0`, `MODERATE (3-6 D): 0`, `ON LEAVE / EXCUSED: 0`, `PARENTS NOTIFIED: 0`. Filters: `Shift: All Shifts`, `Alert: All Statuses / Pending / Notified`, `Status: All Absentees / Dropout Risk / On Leave`, `Threshold: 3+ Days`.
- **Live API (`GET /api/v1/manager/attendance/absentee-report`):** Returned `200 OK`, `data: []`, `meta: { total: 0, page: 1, limit: 100 }`. (Passing `?threshold=1` returns `400 Bad Request` because the DTO parameter in [manager-attendance-absentee-report.dto.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-dto/manager-attendance-absentee-report.dto.ts#L22-L26) is `minDays`, not `threshold`.)
- **Live PostgreSQL (`public.admin_members`):** All `6` members currently have `consecutive_absent_days = 0`, `parent_phone = NULL`, and `parent_email = NULL`.

---

#### 2. Bugs Found (`4 Bugs`)

1. **`[HIGH]` `parent_email` Returns Student Email (`m.email`) + `notifyParent`/`sendAlerts` Skip `admin_whatsapp_logs` & Drop `message`**
   - `ABSENTEE_FROM_AND_SELECT` ([manager-attendance-absentee-report-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-read.repository.ts#L28)) projects `m.email AS parent_email` (the student's email) instead of `COALESCE(NULLIF(BTRIM(m.parent_email), ''), m.email)` even though `admin_members.parent_email` exists on the table.
   - `sendAlerts` ([manager-attendance-absentee-report.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-services/manager-attendance-absentee-report.service.ts#L139-L166)) flips `parent_notified = true` and queues an outbox event (whose worker isn't running on VPS) **without writing into `admin_whatsapp_logs`**.
   - `notifyParent` ([manager-attendance-absentee-report.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report.repository.ts#L53-L86)) discards `dto.message` and upserts an `ABSENT` attendance row on `businessDate` without updating `consecutive_absent_days`.

2. **`[HIGH]` `On Leave / Excused` Drops Excused Students with `0` Consecutive Days + Unsynced Streak**
   - `listAbsentees` ([read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report-read.repository.ts#L74)) enforces `COALESCE(m.consecutive_absent_days, 0) >= $2::int` (`>= 1`), so an active student marked `EXCUSED` leave while at `0` prior unexcused absences is invisible in the `On Leave / Excused` filter.
   - `setExcusedLeave` ([repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-absentee-report/absentee-report-repositories/manager-attendance-absentee-report.repository.ts#L97-L115)) changes `manager_member_attendances.status` between `'EXCUSED'` and `'ABSENT'` without adjusting `admin_members.consecutive_absent_days`.

3. **`[HIGH]` Duplicate `Export CSV` Bypass + Bulk `sendAlerts` Ignores Filter `minDays`/`shift` + `limit = 100` & Empty `lastSeen` Filter Leak**
   - The Header renders both `Server CSV` (`/export-csv` guarded by `@RequirePlanCapability('exportAccess')`) and client-side `Export CSV` (bypassing plan gating).
   - `dispatchBulkAlerts` ([useManagerAttendanceAbsenteeMutations.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeMutations.ts#L67)) calls `POST /send-alerts` without passing the active `threshold` (`minDays`) or `shift`, silently marking all `>= 1`-day absentees notified even when the manager filtered to `3+ Days` / `7+ Days` / one shift.
   - [useManagerAttendanceAbsenteeReportData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_absentee_report/hooks/useManagerAttendanceAbsenteeReportData.ts#L78-L83) hits backend `limit = 100` (`read.repository.ts#L79`), truncating lists/KPIs past 100 absentees, and [ManagerAttendanceAbsenteeReportPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_absentee_report/components/manager_attendance_absentee_report_views/ManagerAttendanceAbsenteeReportPage.tsx#L73-L97) treats an empty `lastSeen` (`NaN`) as passing `Today` / `This Week` / `This Month` horizon filters.

4. **`[MEDIUM]` Raw Emoji `📋` in `<h1>` Title & Siloed Operations Screen**
   - `<h1>` renders a raw `📋` emoji instead of a Lucide icon, and Screen 21's `"Send Alert"` toast explicitly directs managers over to this screen.

---

#### 3. UI Complexity & Merge Recommendation (`Merge -> M5`)
- **`Attendance Hub (#21 / M5)`:** Fold **`Absentee Report (#24)`** as **Tab 3** inside **`Daily Attendance (#21)`** alongside **Tab 2: `Monthly History (#23)`**, unifying student attendance marking, monthly analytics, and absentee parent follow-up under one module with a single server-gated `Export CSV`.

---Ran locate QR Scanner backend and frontend files
Ran check VPS QR tables and test QR Scanner API
Analyzed manager-attendance-qr-scanner-query.controller.ts:L1-62
Analyzed manager-attendance-qr-scanner-command.controller.ts:L1-82
Analyzed manager-attendance-qr-scanner.repository.ts:L1-193
Analyzed ManagerAttendanceQrScannerPage.tsx:L1-160
Analyzed useManagerAttendanceQrScanner.ts:L1-133
Analyzed ManagerAttendanceQrCameraPanel.tsx:L1-55
Analyzed ManagerAttendanceQrKioskOverlay.tsx:L1-170
Analyzed ManagerAttendanceQrScannerPage.tsx:L161-278
Analyzed manager-attendance-qr-scanner-base.repository.ts:L1-87
Ran test live Manager qr-scanner/recent endpoint
Analyzed manager-attendance-qr-scanner.service.ts:L1-110
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L65-85
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit Report — Manager Screen 25 (`25 QR Scanner`)

Updated both trackers: [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and [artifact tracker](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md).

---

#### 1. Live UI, DB & API Verification (`13aaea9`)
- **Screenshot Observed:** Left 50% camera card is permanently disabled (`Camera and QR decoding unavailable` / `Live scanning not connected` / `Start scanning unavailable`). Right card (`Desk / Barcode Gate Check-In`) accepts manual/USB Smart ID or barcode (`Verify Check-In`, `Record Check-Out`). Top-right PIN input clips its placeholder mid-phrase (**`"Optional lock PIN (min"`**). Bottom section shows `Today's Persisted Gate Scans (0 records)`.
- **Live API (`GET /api/v1/manager/attendance/qr-scanner/recent`):** Returned `200 OK`, `data: []`, `meta: { total: 0, page: 1, limit: 100 }`. Guarded by `@RequireFeature('manager:attendance-qr-scanner')` in [manager-attendance-qr-scanner-query.controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-controllers/manager-attendance-qr-scanner-query.controller.ts).
- **Live PostgreSQL (`public.manager_member_attendances`):** `0` scans recorded for `2026-12-27` (`1` historical `QR_SCANNER` check-in for `Ananya Mishra` on `2026-12-24`).

---

#### 2. Bugs Found (`4 Bugs`)

1. **`[CRITICAL]` Subscription-Expired-Date Check-In Leak & Incomplete Blacklist Check in `processScan`**
   - [ManagerAttendanceQrScannerRepository.processScan](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner.repository.ts#L63-L75) rejects only `m.status !== 'ACTIVE'` and **never checks `m.expiry_date < clock.businessDate`**, allowing expired-subscription students to check in at the gate whenever status hasn't been flipped yet.
   - Its blacklist query (`L68-L74`) checks **only `bl.member_id = $3::uuid`**, whereas `Daily Attendance` ([manager-attendance-daily.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-daily/daily-repositories/manager-attendance-daily.repository.ts#L59)) blocks both `member_id` and normalized 10-digit `phone` bans.

2. **`[HIGH]` Overstay Erased on QR Check-Out & Re-Check-In Wipes `out_time`**
   - On `CHECK_OUT` ([repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner.repository.ts#L132-L137)), SQL unconditionally forces `is_overstay = false, overstay_minutes = 0` without comparing `clock.businessMinutes` against `shift_end_time`, erasing late-exit overstay detection.
   - Re-scanning later on the same day (`AUTO` mode when `existing.out_time` is already populated, `L103`) executes `CHECK_IN` (`L145`) and overwrites **`out_time = NULL`**, wiping the earlier exit timestamp and breaking `Monthly History` `studyHours`. `CHECK_IN` also hardcodes `status = 'PRESENT'` without late-grace checks, overwriting any earlier `LATE` mark.

3. **`[HIGH]` Permanently Disabled Left-Half Camera Card & Client-Only Kiosk PIN Bypass**
   - [ManagerAttendanceQrCameraPanel.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrCameraPanel.tsx#L9-L55) renders a permanently disabled `Live scanning not connected` panel (`50%` of the page) with no WebRTC / `BarcodeDetector` / `jsQR` integration.
   - `Launch Locked Kiosk Mode` ([ManagerAttendanceQrScannerPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrScannerPage.tsx#L65)) permits entering Kiosk Mode with an empty PIN (`hasSessionPin = false` exits without PIN), and `sessionLockPin` lives in volatile React state so a browser refresh (`F5`) unlocks the kiosk immediately.

4. **`[MEDIUM]` Clipped PIN Input Placeholder (`"Optional lock PIN (min"`) & UTC Clock Fallback**
   - [ManagerAttendanceQrScannerPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_attendance/attendance_qr_scanner/components/manager_attendance_qr_scanner_views/ManagerAttendanceQrScannerPage.tsx#L121) uses `sm:w-52`, clipping the placeholder mid-word in desktop view. `resolveTenantBusinessClock` ([base.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-attendance/attendance-qr-scanner/qr-scanner-repositories/manager-attendance-qr-scanner-base.repository.ts#L28)) falls back to UTC `now.toISOString().slice(11, 16)` if library timezone lookup returns empty.

---

#### 3. UI Complexity & Merge Recommendation (`Keep`)
- **`Keep`** standalone `QR Scanner` (`manager:attendance-qr-scanner`, `Professional` tier): it serves as a dedicated front-desk USB barcode / camera turnstile kiosk overlay distinct from manual roster marking. Fix the `expiry_date` / `phone` blacklist check, calculate overstay minutes on checkout, preserve prior `out_time` or append multiple daily sessions cleanly, widen the PIN field, and wire real browser camera QR decoding.

---

.Ran locate Manager and Admin expenses files
Ran check VPS admin_expenses schema and rows
Ran call live Manager expenses API
Analyzed manager-accounting-expenses-query.controller.ts:L1-102
Analyzed manager-accounting-expenses.repository.ts:L1-115
Analyzed manager-accounting-expenses-read.repository.ts:L1-150
Ran list Manager accounts_expenses frontend files
Ran call live Manager /accounting/expenses API
Ran call live Manager /accounts/expenses API
Analyzed ManagerAccountsExpensesPage.tsx:L1-160
Analyzed ManagerAccountsExpensesAddExpenseModal.tsx:L1-160
Analyzed ManagerAccountsExpensesExpenseSummaryCards.tsx:L1-103
Analyzed manager-accounting-expenses.service.ts:L1-160
Analyzed manager-accounting-expenses.service.ts:L161-298
Analyzed ManagerAccountsExpensesApiSchema.ts:L1-96
Analyzed ManagerAccountsExpensesAddExpenseModal.tsx:L161-255
Analyzed ManagerAccountsExpensesExpenseColumnDefinitions.tsx:L1-120
Analyzed ManagerAccountsExpensesToolbar.tsx:L1-120
Analyzed admin-accounting-expenses-write.repository.ts:L1-130
Analyzed ManagerAccountsExpensesPaymentModeSelector.tsx:L1-90
Analyzed useManagerAccountsExpensesData.ts:L1-94
Analyzed useManagerAccountsExpensesMutations.ts:L1-100
Analyzed ManagerAccountsExpensesToolbar.tsx:L121-151
Analyzed admin-accounting-expenses-write.repository.ts:L131-197
Ran inspect VPS expense categories and ledger entries · Exited with code 2
Analyzed ManagerAccountsExpensesPage.tsx:L161-258
Analyzed ManagerAccountsExpensesExpenseColumnDefinitions.tsx:L121-147
Analyzing ManagerAccountsExpensesViewExpenseModal.tsx:L1-100
Analyzed ManagerAccountsExpensesConstants.ts:L1-69
Analyzing manager-accounting-expenses-mutation.controller.ts:L1-100
Ran check VPS expense tables and ledger_entries
Analyzed ManagerAccountsExpensesExpenseColumnDefinitions.tsx:L90-125
Analyzed ManagerAccountsExpensesDetailsModal.tsx:L1-100
Analyzing ManagerAccountsExpensesCategoryReview.tsx:L1-100
Analyzed manager_accounts_expenses.api.ts:L1-100
Ran check VPS admin_expense_categories and expense ledger entries · Exited with code 1
Analyzed ManagerAccountsExpensesPage.tsx:L1-60
Analyzed ManagerAccountsExpensesDetailsModal.tsx:L101-186
Ran check expense ledger_entries on VPS
Analyzed ManagerAccountsExpensesCategoryReview.tsx:L1-65
Analyzed ManagerAccountsExpensesExpenseDraftSchema.ts:L1-78
Analyzed ManagerAccountsExpensesExpenseCategoryFilter.tsx:L1-88
Analyzed ManagerAccountsExpensesHelpers.ts:L1-100
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 26: `26 Expenses` (`manager_accounts_assets/accounts_expenses`)

**Verdict:** **6 bugs found (`3 Critical`, `1 High`, `1 Medium`, `1 Low / UI Complexity`)** across the live Expense Ledger UI, Manager forms/schemas, Manager backend, live VPS PostgreSQL DB, and Admin Expense approval/ledger sync.  
**UI Complexity / Merge Decision:** **Keep** (`manager:accounting-expenses` — standalone branch voucher & petty cash desk), but simplify the duplicate CSV export buttons and redundant category filter bar.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798311937787_832dc318.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798311937787_832dc318.png) (`/manager/accounts-assets/expenses` → `Expense Ledger (2 Records)`)
- **Live API (`GET /api/v1/manager/accounts/expenses`):** `200 OK` (`2` items, `meta.total = 2`, `limit = 20`).
- **Live DB `public.admin_expenses` (`2` rows):**
  1. `ac413e5b-e86c-4ca9-ac6d-26164726690e` (`#EXP-20261224-E6B23F`, `2026-12-24`) — `Utilities`, `RO water cans & whiteboard markers`, `amount_minor = 45000` (`₹450.00`), `mode = 'CASH'`, `is_petty_cash_request = f`, `status = 'APPROVED'`, `paid_by = 'anand'`, `notes = 'Branch petty cash'`
  2. `3ac15903-659a-45dd-8bd9-4291f4ccfebb` (`#EXP-20261224-D78B5F`, `2026-12-24`) — `Electricity`, `Lahartara Branch monthly electricity & inverter bill`, `amount_minor = 520000` (`₹5,200.00`), `mode = 'BANK'`, `is_petty_cash_request = f`, `status = 'PENDING_APPROVAL'`, `paid_by = 'shivam (Admin)'`, `requested_by = NULL`, `approved_by = NULL`
- **Live DB `public.ledger_entries` (`20` total rows):** **`0` rows** matching `account_id LIKE '%EXPENSE%'` or `source_id IN ('3ac15903-659a-45dd-8bd9-4291f4ccfebb', 'ac413e5b-e86c-4ca9-ac6d-26164726690e')`.
- **Live DB `public.admin_expense_categories`:** **`0` rows**.

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-26.1** | **CRITICAL** | [ManagerAccountsExpensesApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/schemas/ManagerAccountsExpensesApiSchema.ts) / [ManagerAccountsExpensesExpenseSummaryCards.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesExpenseSummaryCards.tsx) | **`CASH` expense misclassified as `Bank / Owner` (`PETTY CASH FLOAT: ₹0.00`):** `normalizeExpense` sets `source = typeof r.isPettyCashRequest === 'boolean' ? (r.isPettyCashRequest ? 'petty_cash' : 'bank_direct') : ...`. Because `#EXP-20261224-E6B23F` (`₹450.00`, `mode = 'CASH'`, `notes = 'Branch petty cash'`) has `is_petty_cash_request = f`, the table badge renders `CASH • Bank / Owner`, `PETTY CASH FLOAT` shows `₹0.00 (0 vouchers)`, and `BANK / OWNER ACCOUNT` absorbs all `₹5,650.00 (2 vouchers)`. |
| **MGR-26.2** | **CRITICAL** | [ManagerAccountsExpensesExpenseSummaryCards.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesExpenseSummaryCards.tsx) / [ManagerAccountsExpensesExpenseColumnDefinitions.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_table_parts/ManagerAccountsExpensesExpenseColumnDefinitions.tsx#L90-L147) / [ManagerAccountsExpensesHelpers.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/utils/ManagerAccountsExpensesHelpers.ts#L98-L100) | **`PENDING_APPROVAL` Admin row (`₹5,200.00`) counted as realized outflow & `Status` column missing:** `SummaryCards` sums every expense row regardless of `status`. Admin's unapproved `#EXP-20261224-D78B5F` (`₹5,200.00`, `PENDING_APPROVAL`, **0** `ledger_entries` rows — Admin Watchlist #7) inflates `TOTAL EXPENSES` and `BANK / OWNER ACCOUNT` to `₹5,650.00`. Moreover, the ledger table (`Date, Category, Description, Amount (INR), Mode, Paid By, Actions`) and client `exportExpensesToCsv` completely omit `Status` (only visible inside [ManagerAccountsExpensesDetailsModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_dialogs/ManagerAccountsExpensesDetailsModal.tsx#L53-L57)). |
| **MGR-26.3** | **CRITICAL** | [manager-accounting-expenses.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-repositories/manager-accounting-expenses.repository.ts#L85-L98) / [manager-accounting-expenses.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-services/manager-accounting-expenses.service.ts) vs [admin-accounting-expenses-write.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-accounting/accounting-expenses/expenses-repositories/admin-accounting-expenses-write.repository.ts#L131-L157) | **Manager can delete `APPROVED` and Admin-created expenses with no status/owner guard & no ledger reversal:** Admin `softDelete` enforces `AND status = 'PENDING_APPROVAL'`, whereas Manager `softDeleteExpense` only checks `library_id + id + branchId`. On the UI, both `Delete` buttons are active (`₹450 APPROVED` and `₹5,200 Admin`), letting a Manager soft-delete an already-`APPROVED` or Admin-owned voucher without reversing `OPERATING_EXPENSE` double-entry rows in `ledger_entries`. |
| **MGR-26.4** | **HIGH** | [ManagerAccountsExpensesPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_views/ManagerAccountsExpensesPage.tsx#L194-L210) / [manager_accounts_expenses.api.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/api/manager_accounts_expenses.api.ts#L59-L90) / [ManagerAccountsExpensesConstants.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants.ts#L45-L48) | **KPI cards ignore selected Time Horizon & fetch truncates at `100` rows:** Cards 1–3 (`TOTAL EXPENSES`, `PETTY CASH FLOAT`, `BANK / OWNER ACCOUNT`) read all `data.expenses` instead of horizon-filtered `visible`, while only card 4 switches by `timeHorizonLabel`. Additionally, frontend caps `?limit=100` (`DEFAULT_QUERY_LIMIT = 100`) with no server pagination or date/mode/category query parameters (`listExpenses` filters only `branchId` and `status`), so branches with `>100` rows silently truncate KPIs and client CSV. |
| **MGR-26.5** | **MEDIUM** | [ManagerAccountsExpensesConstants.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants.ts#L2-L4) / [ManagerAccountsExpensesCategoryReview.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesCategoryReview.tsx#L1-L65) / [ManagerAccountsExpensesExpenseDraftSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/schemas/ManagerAccountsExpensesExpenseDraftSchema.ts#L43-L74) | **Hardcoded categories ignore Admin `admin_expense_categories` & Add Expense form lacks voucher date field:** Categories are hardcoded to 9 static strings (`Electricity`–`Miscellaneous`), never synced from `public.admin_expense_categories` (`View Categories` shows generic static text with no budgets). Also `managerAccountsExpensesAddExpenseModalSchema` omits an `expenseDate` field even though `toCreatePayload` in [useManagerAccountsExpensesMutations.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/hooks/useManagerAccountsExpensesMutations.ts#L27-L38) sends `expenseDate: expense.date`. |
| **MGR-26.6** | **LOW** | [ManagerAccountsExpensesToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesToolbar.tsx#L123-L144) / [ManagerAccountsExpensesExpenseCategoryFilter.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/components/manager_accounts_expenses_sections/ManagerAccountsExpensesExpenseCategoryFilter.tsx#L65-L85) | **Duplicate CSV export buttons with conflicting units & redundant category controls:** Toolbar has both `Export CSV` (client INR rupees, missing `Status`) and `Server CSV` (`'Amount (Paise)'`), and `CategoryFilter` renders a pill strip above a `More Categories` `<select>` repeating the same 9 options. |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 26.Ran locate Daily Settlement frontend and backend files
Ran check VPS settlement tables and live API
Ran list Manager Daily Settlement files
Analyzed manager_accounts_daily_settlement.url_config.ts:L1-11
Analyzed useManagerAccountsDailySettlementData.ts:L1-100
Analyzed ManagerAccountsDailySettlementApiSchema.ts:L1-100
Ran query admin_daily_settlements on VPS · Exited with code 1
Analyzed manager-accounting-daily-settlement-query.controller.ts:L1-100
Analyzed manager-accounting-daily-settlement-command.controller.ts:L1-69
Analyzing manager-accounting-daily-settlement-read.repository.ts:L1-100
Analyzing manager-accounting-daily-settlement-write.repository.ts:L1-100
Analyzed ManagerAccountsDailySettlementPage.tsx:L1-100
Ran check VPS admin_daily_settlements and live APIs
Analyzed manager-accounting-daily-settlement.service.ts:L1-100
Analyzed ManagerAccountsDailySettlementPage.tsx:L101-215
Analyzed useManagerAccountsDailySettlementFilters.ts:L1-100
Analyzed useManagerAccountsDailySettlementMutations.ts:L1-100
Analyzed ManagerAccountsDailySettlementDenominationAndHandoverModal.tsx:L1-100
Ran list repo files and curl live settlement APIs
Analyzed manager-accounting-daily-settlement.service.ts:L101-200
Analyzed manager-accounting-daily-settlement.repository.ts:L1-100
Analyzed ManagerAccountsDailySettlementApiSchema.ts:L101-160
Analyzed ManagerAccountsDailySettlementHeader.tsx:L1-100
Analyzed ManagerAccountsDailySettlementToolbar.tsx:L1-100
Ran debug login token and test daily-settlements APIs
Analyzed manager-accounting-daily-settlement-base.repository.ts:L1-100
Analyzed useManagerAccountsDailySettlementHandoverForm.ts:L1-100
Analyzed ManagerAccountsDailySettlementColumns.tsx:L1-100
Analyzed ManagerAccountsDailySettlementDetailsModal.tsx:L1-100
Used tool: read_file
Ran curl live Manager daily-settlements APIs
Analyzed manager-accounting-daily-settlement-base.repository.ts:L101-183
Analyzed admin-accounting-daily-settlement-read.repository.ts:L1-100
Analyzed admin-accounting-daily-settlement-write.repository.ts:L1-100
Analyzed ManagerAccountsDailySettlementDenominationHelpers.ts:L1-40
Analyzed ManagerAccountsDailySettlementHelpers.ts:L1-82
Ran inspect VPS admin_payments and shift tables
Analyzed ManagerAccountsDailySettlementToolbar.tsx:L101-202
Analyzed ManagerAccountsDailySettlementColumns.tsx:L101-192
Analyzed ManagerAccountsDailySettlementKpis.tsx:L1-100
Analyzed manager-accounting-daily-settlement.repository.ts:L101-175
Analyzed useManagerAccountsDailySettlementFilters.ts:L95-100
Ran check VPS admin_payments, admin_shifts, security deposits
Analyzed admin-accounting-daily-settlement-kpi.helper.ts:L1-100
Analyzed ManagerAccountsDailySettlementFormattingHook.ts:L1-12
Analyzed useManagerAccountsDailySettlementHandoverForm.ts:L101-141
Analyzed ManagerAccountsDailySettlementDenominationAndHandoverModal.tsx:L101-251
Analyzed ManagerAccountsDailySettlementTimeHorizonBar.tsx:L1-100
Ran check 2026-12-25 KPIs and security deposits columns
Analyzed admin-accounting-daily-settlement-cashbook.helper.ts:L1-96
Analyzed ManagerAccountsDailySettlementConfirmModal.tsx:L1-100
Analyzed ManagerAccountsDailySettlementExport.ts:L1-59
Analyzed ManagerAccountsDailySettlementFormatting.ts:L1-14
Analyzed ManagerAccountsDailySettlementWhatsApp.ts:L1-100
Used tool: read_file
Analyzed manager-accounting-daily-settlement.mapper.ts:L1-87
Analyzed ManagerAccountsDailySettlementDetailsModal.tsx:L101-197
Analyzed manager-accounting-daily-settlement.service.ts:L201-296
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 27: `27 Daily Settlement` (`manager_accounts_assets/accounts_daily_settlement`)

**Verdict:** **6 bugs found (`3 Critical`, `2 High`, `1 Medium / UI Complexity`)** across the live UI, Denomination & Handover modal/form, Manager backend, live VPS PostgreSQL DB, and Admin Settlement + Payroll deduction cross-portal integration.  
**UI Complexity / Merge Decision:** **Keep** (`manager:accounting-daily-settlement` — distinct end-of-shift drawer denomination & owner handover workflow vs `26 Expenses`), while removing the duplicate `Export CSV` button in the Toolbar.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798312059080_a143d8d0.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798312059080_a143d8d0.png) (`/manager/accounts-assets/daily-settlement` → `Daily Settlement`, `0 Shifts • Scope: Today`, `12/27/2026`)
- **Live API (`GET /api/v1/manager/accounts/daily-settlements?limit=100`):** `200 OK`, `1` row (`2026-12-24`, `shiftName: 'MORNING'`, `managerName: 'Branch Manager'`, `openingCashMinor: 50000`, `cashCollectedMinor: 0`, `upiCollectedMinor: 0`, `expensesPaidMinor: 0`, `expectedClosingCashMinor: 50000`, `actualHandoverCashMinor: 205000`, `differenceMinor: 155000`, `status: 'DISCREPANCY_FLAGGED'`, `managerNotes: 'Morning shift settled cleanly by anand'`).
- **Live KPI API Responses:**
  - `GET /api/v1/manager/accounts/daily-settlements/kpis` (no `date`, used by `All Dates`): `200 OK`, returns all zeros (`0 / 0 / 0 / 0 / pendingCount: 0 / settledCount: 0`).
  - `GET /kpis?date=2026-12-24`: `totalExpensesMinor: 45000`, `netExpectedCashMinor: -45000`, `pendingCount: 1`, `settledCount: 0`.
  - `GET /kpis?date=2026-12-25`: `totalCashCollectedMinor: 355000`, `totalUpiCollectedMinor: 511600`, `totalExpensesMinor: 0`, `netExpectedCashMinor: 355000`.
- **Live DB Verification (`2026-12-25`):**
  - `public.admin_payments`: Cash = `₹2,050.00` (`170000 + 10000 + 25000`), UPI = `₹5,116.00` (`220000 + 291600`), Bank = `₹6,120.00`, Card = `₹700.00`.
  - `public.admin_security_deposits`: `3` rows × `50000` (`₹1,500.00`) on `2026-12-25` (`admin_security_deposits` has **no** payment mode column).
  - `public.ledger_entries`: the 3 deposits posted as **1** `CASH_RECEIPTS` (`50000`), **1** `UPI_RECEIPTS` (`50000`), and **1** `BANK_RECEIPTS` (`50000`).
  - `public.admin_shifts` (`4` active shifts): `Morning Shift (06:00–12:00)`, `Afternoon Shift (12:00–18:00)`, `Evening Shift (18:00–22:00)`, `Full Day Shift (06:00–22:00)`.

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-27.1** | **CRITICAL** | [manager-accounting-daily-settlement-base.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement-base.repository.ts#L165-L169) & [admin-accounting-daily-settlement-cashbook.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-cashbook.helper.ts#L50-L71) vs [admin-accounting-daily-settlement-write.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-accounting/accounting-daily-settlement/daily-settlement-repositories/admin-accounting-daily-settlement-write.repository.ts#L50-L98) | **100% of Security Deposits dumped into `CASH` regardless of payment mode (+₹1,000 phantom cash on `2026-12-25`):** `admin_security_deposits` lacks a payment mode column, so both Manager KPIs and Admin Cashbook sum ALL deposits (`₹1,500`) into `totalCashCollectedMinor`. Live `ledger_entries` proves only `₹500` was `CASH_RECEIPTS`, while `₹500` was `UPI_RECEIPTS` and `₹500` was `BANK_RECEIPTS` — inflating `2026-12-25` Cash to `₹3,550` (actual `₹2,550`) and shorting UPI to `₹5,116` (actual `₹5,616`). If Manager settles `2026-12-25` with actual drawer cash (`₹2,550`), backend flags a `-₹1,000` shortage (`DISCREPANCY_FLAGGED`), and Admin's `applySalaryShortageDeduction` can deduct that phantom `₹1,000` from the Manager's payroll! |
| **MGR-27.2** | **CRITICAL** | [ManagerAccountsDailySettlementPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementPage.tsx#L127) & [ManagerAccountsDailySettlementPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementPage.tsx#L197-L205) | **Manager cannot initiate/settle any shift on an empty date (`Today` dead-end):** Backend returns only already-submitted `admin_daily_settlements` rows instead of synthesizing open shift slots from `admin_shifts`. On `Today` (`2026-12-27`), `daily-settlements` returns `[]`; clicking `Denomination & Owner Handover` sets `activeDenominationEntry = filteredEntries[0] \|\| horizonEntries[0] \|\| null`, lets the user fill out denominations and owner details, and then rejects submission with `toast.error(tUi('denom_no_entry_warning'))` because the modal has no shift picker. Even when shifts exist, the header button always binds index `[0]`. |
| **MGR-27.3** | **CRITICAL** | [manager-accounting-daily-settlement-base.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement-base.repository.ts#L145-L171) & [ManagerAccountsDailySettlementPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementPage.tsx#L73-L77) | **`All Dates` (`horizon=all`) KPIs query ONLY Today (`₹0.00`) instead of cumulative totals:** When `query.date` is omitted, `getKpis` falls back to `resolveTenantBusinessDate` (`2026-12-27`), and `ManagerAccountsDailySettlementPage` checks `isRangeView = this_week \|\| this_month` — excluding `all`. Switching to `All Dates` displays `2026-12-24` in the table while all 4 KPI cards show `₹0.00` (`0 Pending` / `0 Settled`). Also `pendingCount` combines `PENDING_APPROVAL` and `DISCREPANCY_FLAGGED` into one number despite separate toolbar tabs. |
| **MGR-27.4** | **HIGH** | [manager-accounting-daily-settlement.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement.repository.ts#L34-L41) & [ManagerAccountsDailySettlementToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementToolbar.tsx#L172-L177) | **Shift settlements store full-day totals (double-counting multi-shift days) & Toolbar shift options mismatch `admin_shifts`:** `settleShift` calls `getKpis(manager, libraryId, { branchId, date })` with no shift/time filter, saving the entire day's collections/expenses into each settled shift row. Meanwhile, Toolbar `<select>` hardcodes `Morning / Afternoon / Evening / Night / Full Day` instead of loading `admin_shifts` (`Morning Shift..Full Day Shift`; `Night` does not exist, whereas DB row `39075ce1` has `'MORNING'`). |
| **MGR-27.5** | **HIGH** | [useManagerAccountsDailySettlementHandoverForm.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/useManagerAccountsDailySettlementHandoverForm.ts#L64) / [useManagerAccountsDailySettlementMutations.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/hooks/useManagerAccountsDailySettlementMutations.ts#L53-L61) / [manager-accounting-daily-settlement.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-repositories/manager-accounting-daily-settlement.repository.ts#L129) | **`Retained Drawer Float` causes false shortage (`DISCREPANCY_FLAGGED`) & fallback `'Branch Manager'` name:** Page submits `actualHandoverCashMinor = (totalPhysicalCash - retainedFloat) * 100`, while backend computes `diff = actualHandover - expectedClosing` without subtracting `retainedFloat` — so retaining any drawer float after an exact cash count triggers a shortage equal to `retainedFloat`! Also row `Settle Shift` sends stale `targetEntry.closingBalance` (`₹500`) while backend recomputes live `₹450` expenses (`expectedClosing = ₹50`, forcing `+₹450` variance), and `repository.ts#L129` falls back to `'Branch Manager'` (`39075ce1`) instead of resolving `actorId`. |
| **MGR-27.6** | **MEDIUM** | [ManagerAccountsDailySettlementHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementHeader.tsx#L73-L84) / [ManagerAccountsDailySettlementToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/components/manager_accounts_daily_settlement_views/ManagerAccountsDailySettlementToolbar.tsx#L179-L192) / [manager-accounting-daily-settlement.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-services/manager-accounting-daily-settlement.service.ts#L211-L235) | **Duplicate `Export CSV` buttons & server CSV exports raw Paise omitting fields:** Both Header and Toolbar render identical `Export CSV` buttons calling `data.exportServerCsv()`, and backend `export-csv` outputs raw `Paise` integers omitting `openingCashMinor`, `bankReferenceNumber`, and `managerNotes` (diverging from client `exportDailySettlementsCsv` INR formatting in [ManagerAccountsDailySettlementExport.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/utils/ManagerAccountsDailySettlementExport.ts#L29-L58)). |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 27.Ran locate Seat Gap Report files
Ran check VPS seat-gap API and seat tables
Analyzed ManagerAccountsSeatGapReportApiSchema.ts:L1-100
Analyzed ManagerAccountsSeatGapReportPage.tsx:L1-100
Analyzing useManagerAccountsSeatGapReportMutations.ts:L1-100
Analyzing ManagerAccountsSeatGapReportKpiCards.tsx:L1-100
Analyzed manager-accounting-seat-gap-report.repository.ts:L1-100
Ran list backend seat-gap files and inspect VPS seats/shifts/branches · Exited with code 1
Analyzed manager-accounting-seat-gap-report-read.repository.ts:L1-100
Analyzed ManagerAccountsSeatGapReportPage.tsx:L101-227
Analyzed ManagerAccountsSeatGapReportKpis.tsx:L1-77
Analyzed ManagerAccountsSeatGapReportToolbar.tsx:L1-100
Analyzed ManagerAccountsSeatGapReportHelpers.ts:L1-100
Ran inspect VPS admin_shifts, branches, and admin_seats
Analyzed ManagerAccountsSeatGapReportRetargetModal.tsx:L1-100
Analyzed ManagerAccountsSeatGapReportHeader.tsx:L1-85
Analyzed ManagerAccountsSeatGapReportFormatting.ts:L1-14
Analyzed manager-accounting-seat-gap-report.service.ts:L1-100
Analyzed admin-accounting-seat-gap-report.repository.ts:L1-100
Analyzed ManagerAccountsSeatGapReportCsv.ts:L1-50
Analyzed manager-accounting-seat-gap-report.service.ts:L101-185
Analyzed ManagerAccountsSeatGapReportTable.tsx:L1-100
Analyzed ManagerAccountsSeatGapReportRetargetModal.tsx:L101-197
Editing MANAGER_TESTING_BUGS_TRACKER.md
Editing MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L40-75
Editing MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L835-845
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 28: `28 Seat Gap Report` (`manager_accounts_assets/accounts_seat_gap_report`)

**Verdict:** **6 bugs found (`3 Critical`, `2 High`, `1 Medium / UI Complexity`)** — including a severe **backend–frontend data model mismatch** (`vacantSeats` displayed as `GAP DAYS`) and a **dangerous `Service` mutation** that turns off an entire branch shift instead of marking a physical seat under maintenance.  
**UI Complexity / Merge Decision:** **Review / Merge → `M6` (`Seat Matrix` Vacancy & Retarget Tab)** OR keep `manager:accounting-seat-gap-report` standalone **only after** replacing Manager's shift-level backend query with Admin's physical `admin_seats` gap SQL and removing the duplicate CSV buttons / broken filters.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798312628758_3e119a79.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798312628758_3e119a79.png) (`/manager/accounts-assets/seat-gap-report` → `TOTAL GAP SEATS: 4`, `REVENUE LOSS: ₹633,200.00` overflowing card border, `AVG GAP DAYS: 124 days`, `UNDER MAINTENANCE: 0`)
- **Live API (`GET /api/v1/manager/accounts/seat-gap-report?limit=100`):** `200 OK`, returns **`4` shift summary objects** (not seats):
  1. `Morning Shift` (`06:00 - 12:00`, `totalCapacity: 150`, `occupiedSeats: 3`, `vacantSeats: 147`, `occupancyPct: 2`, `revenueGapMinor: 17640000`)
  2. `Full Day Shift` (`06:00 - 22:00`, `totalCapacity: 100`, `occupiedSeats: 1`, `vacantSeats: 99`, `occupancyPct: 1`, `revenueGapMinor: 21780000`)
  3. `Afternoon Shift` (`12:00 - 18:00`, `totalCapacity: 150`, `occupiedSeats: 1`, `vacantSeats: 149`, `occupancyPct: 1`, `revenueGapMinor: 14900000`)
  4. `Evening Shift` (`18:00 - 22:00`, `totalCapacity: 100`, `occupiedSeats: 0`, `vacantSeats: 100`, `occupancyPct: 0`, `revenueGapMinor: 9000000`)
- **Live DB Verification (`public.admin_seats` vs `public.admin_shifts`):**
  - `public.admin_seats`: **`12` physical seats** total (`6` `FREE`, `5` `OCCUPIED`, **`1` `MAINTENANCE`**) with `zone_label = 'First Floor - Silent Zone'`.
  - `public.admin_shifts`: `4` active shifts (`500` combined capacity across shifts).

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-28.1** | **CRITICAL** | [manager-accounting-seat-gap-report-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report-read.repository.ts#L41-L60) & [ManagerAccountsSeatGapReportApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/schemas/ManagerAccountsSeatGapReportApiSchema.ts#L43-L59) vs [admin-accounting-seat-gap-report.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-repositories/admin-accounting-seat-gap-report.repository.ts#L31-L100) | **Complete Backend–Frontend Contract Mismatch (`vacantSeats` shown as `GAP DAYS`, `4` shifts shown as `SEAT NO`):** Admin's backend queries physical `admin_seats` (`FREE/MAINTENANCE/BROKEN`) and computes real `gapDays`. Manager's backend instead queries `4` `admin_shifts` summary rows (`shiftId`, `vacantSeats`, `revenueGapMinor`). Frontend `normalizeGapRow` stuffs `Morning Shift (06:00 - 12:00)` into `SEAT NO`, `3/150 (2%)` into `LAST OCCUPIED`, and `vacantSeats` (`147, 99, 149, 100`) into `gapDays` — displaying `147 days` per row and `AVG GAP DAYS: 124 days` (`(147+99+149+100)/4`). Meanwhile live `admin_seats` has `1` `MAINTENANCE` seat and `6` `FREE` seats, yet KPIs show `TOTAL GAP SEATS: 4` and `UNDER MAINTENANCE: 0`. |
| **MGR-28.2** | **CRITICAL** | [manager-accounting-seat-gap-report.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.ts#L31-L55) & [ManagerAccountsSeatGapReportPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportPage.tsx#L43-L50) | **Clicking `Service` ("Toggle Seat Maintenance") disables the ENTIRE Shift across the library:** Because each table row's `id` is `shiftId` (`483c2022-...`), clicking `Service` sends `PATCH .../:id/status` with `status: 'maintenance'`, which hits `existingShift` in `ManagerAccountingSeatGapReportRepository.updateStatus` and executes `UPDATE public.admin_shifts SET active = false` — turning off the whole `Morning Shift` / `Afternoon Shift` branch-wide instead of setting any seat to `MAINTENANCE`. |
| **MGR-28.3** | **CRITICAL** | [ManagerAccountsSeatGapReportKpis.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_sections/ManagerAccountsSeatGapReportKpis.tsx#L37-L44) & [ManagerAccountsSeatGapReportTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportTable.tsx) | **KPI Card Layout Overflow (`[₹]` icon collides outside border into `AVG GAP DAYS`):** `REVENUE LOSS` (`₹633,200.00`) lacks `min-w-0` / `break-all` / responsive font scaling inside its flex container, pushing the `[₹]` icon box out of the card border right into `AVG GAP DAYS` (seen directly in [media_1798312628758_3e119a79.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798312628758_3e119a79.png)). Opportunity loss itself (`₹6,33,200`) is inflated by summing 500 shift capacity slots vs 12 real seats. Also the desktop table clips `ACTION` horizontally. |
| **MGR-28.4** | **HIGH** | [ManagerAccountsSeatGapReportToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportToolbar.tsx#L39-L43) / [ManagerAccountsSeatGapReportHelpers.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers.ts#L63-L84) / [ManagerAccountsSeatGapReportRetargetModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportRetargetModal.tsx#L47) | **Missing `Evening` & `Full Day` shift tabs, dead Date Horizon filter, & empty `All Floors` select:** Toolbar only renders `All Shifts (4)`, `Morning (1)`, `Afternoon (1)`, `Night (0)` (while `Evening Shift` & `Full Day Shift` have no tabs, and `Night` doesn't exist in `admin_shifts`; `RetargetModal` repeats the same `night`-instead-of-`evening/full day` check). `filterGapRowsByTimeHorizon` parses `"3/150 (2%)"` as a date -> `NaN` -> always `true`, so `Today / This Week / This Month / Custom Range` filter nothing. `floor` is `""`, leaving `All Floors` empty. |
| **MGR-28.5** | **HIGH** | [ManagerAccountsSeatGapReportRetargetModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportRetargetModal.tsx#L73-L100) | **`Retarget` WhatsApp & `Broadcast All` are client-only mocks with zero DB persistence:** `Send WhatsApp` opens `https://wa.me/...` directly and `Broadcast` copies one lead's draft to the clipboard + triggers a toast without saving any record to `admin_whatsapp_logs` or enquiry follow-up history. |
| **MGR-28.6** | **MEDIUM** | [ManagerAccountsSeatGapReportHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportHeader.tsx#L53-L81) / [ManagerAccountsSeatGapReportCsv.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportCsv.ts#L39-L49) / [manager-accounting-seat-gap-report.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-services/manager-accounting-seat-gap-report.service.ts#L136-L157) | **Duplicate CSV buttons exporting mismatched schemas & units:** `Export CSV` downloads per-seat columns (`Seat No, Floor, Gap Days, Revenue Loss (INR)` in rupees), whereas `Server CSV` downloads per-shift columns (`Shift, Timing, Capacity, Occupied, Vacant, Occupancy %, Actual/Potential/Gap Revenue (Paise)` in paise). |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 28.Ran locate Seat Gap Report files
Ran check VPS seat-gap API and seat tables
Analyzed ManagerAccountsSeatGapReportApiSchema.ts:L1-100
Analyzed ManagerAccountsSeatGapReportPage.tsx:L1-100
Analyzing useManagerAccountsSeatGapReportMutations.ts:L1-100
Analyzing ManagerAccountsSeatGapReportKpiCards.tsx:L1-100
Analyzed manager-accounting-seat-gap-report.repository.ts:L1-100
Ran list backend seat-gap files and inspect VPS seats/shifts/branches · Exited with code 1
Analyzed manager-accounting-seat-gap-report-read.repository.ts:L1-100
Analyzed ManagerAccountsSeatGapReportPage.tsx:L101-227
Analyzed ManagerAccountsSeatGapReportKpis.tsx:L1-77
Analyzed ManagerAccountsSeatGapReportToolbar.tsx:L1-100
Analyzed ManagerAccountsSeatGapReportHelpers.ts:L1-100
Ran inspect VPS admin_shifts, branches, and admin_seats
Analyzed ManagerAccountsSeatGapReportRetargetModal.tsx:L1-100
Analyzed ManagerAccountsSeatGapReportHeader.tsx:L1-85
Analyzed ManagerAccountsSeatGapReportFormatting.ts:L1-14
Analyzed manager-accounting-seat-gap-report.service.ts:L1-100
Analyzed admin-accounting-seat-gap-report.repository.ts:L1-100
Analyzed ManagerAccountsSeatGapReportCsv.ts:L1-50
Analyzed manager-accounting-seat-gap-report.service.ts:L101-185
Analyzed ManagerAccountsSeatGapReportTable.tsx:L1-100
Analyzed ManagerAccountsSeatGapReportRetargetModal.tsx:L101-197
Editing MANAGER_TESTING_BUGS_TRACKER.md
Editing MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L40-75
Editing MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L835-845
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 28: `28 Seat Gap Report` (`manager_accounts_assets/accounts_seat_gap_report`)

**Verdict:** **6 bugs found (`3 Critical`, `2 High`, `1 Medium / UI Complexity`)** — including a severe **backend–frontend data model mismatch** (`vacantSeats` displayed as `GAP DAYS`) and a **dangerous `Service` mutation** that turns off an entire branch shift instead of marking a physical seat under maintenance.  
**UI Complexity / Merge Decision:** **Review / Merge → `M6` (`Seat Matrix` Vacancy & Retarget Tab)** OR keep `manager:accounting-seat-gap-report` standalone **only after** replacing Manager's shift-level backend query with Admin's physical `admin_seats` gap SQL and removing the duplicate CSV buttons / broken filters.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798312628758_3e119a79.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798312628758_3e119a79.png) (`/manager/accounts-assets/seat-gap-report` → `TOTAL GAP SEATS: 4`, `REVENUE LOSS: ₹633,200.00` overflowing card border, `AVG GAP DAYS: 124 days`, `UNDER MAINTENANCE: 0`)
- **Live API (`GET /api/v1/manager/accounts/seat-gap-report?limit=100`):** `200 OK`, returns **`4` shift summary objects** (not seats):
  1. `Morning Shift` (`06:00 - 12:00`, `totalCapacity: 150`, `occupiedSeats: 3`, `vacantSeats: 147`, `occupancyPct: 2`, `revenueGapMinor: 17640000`)
  2. `Full Day Shift` (`06:00 - 22:00`, `totalCapacity: 100`, `occupiedSeats: 1`, `vacantSeats: 99`, `occupancyPct: 1`, `revenueGapMinor: 21780000`)
  3. `Afternoon Shift` (`12:00 - 18:00`, `totalCapacity: 150`, `occupiedSeats: 1`, `vacantSeats: 149`, `occupancyPct: 1`, `revenueGapMinor: 14900000`)
  4. `Evening Shift` (`18:00 - 22:00`, `totalCapacity: 100`, `occupiedSeats: 0`, `vacantSeats: 100`, `occupancyPct: 0`, `revenueGapMinor: 9000000`)
- **Live DB Verification (`public.admin_seats` vs `public.admin_shifts`):**
  - `public.admin_seats`: **`12` physical seats** total (`6` `FREE`, `5` `OCCUPIED`, **`1` `MAINTENANCE`**) with `zone_label = 'First Floor - Silent Zone'`.
  - `public.admin_shifts`: `4` active shifts (`500` combined capacity across shifts).

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-28.1** | **CRITICAL** | [manager-accounting-seat-gap-report-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report-read.repository.ts#L41-L60) & [ManagerAccountsSeatGapReportApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/schemas/ManagerAccountsSeatGapReportApiSchema.ts#L43-L59) vs [admin-accounting-seat-gap-report.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-accounting/accounting-seat-gap-report/seat-gap-report-repositories/admin-accounting-seat-gap-report.repository.ts#L31-L100) | **Complete Backend–Frontend Contract Mismatch (`vacantSeats` shown as `GAP DAYS`, `4` shifts shown as `SEAT NO`):** Admin's backend queries physical `admin_seats` (`FREE/MAINTENANCE/BROKEN`) and computes real `gapDays`. Manager's backend instead queries `4` `admin_shifts` summary rows (`shiftId`, `vacantSeats`, `revenueGapMinor`). Frontend `normalizeGapRow` stuffs `Morning Shift (06:00 - 12:00)` into `SEAT NO`, `3/150 (2%)` into `LAST OCCUPIED`, and `vacantSeats` (`147, 99, 149, 100`) into `gapDays` — displaying `147 days` per row and `AVG GAP DAYS: 124 days` (`(147+99+149+100)/4`). Meanwhile live `admin_seats` has `1` `MAINTENANCE` seat and `6` `FREE` seats, yet KPIs show `TOTAL GAP SEATS: 4` and `UNDER MAINTENANCE: 0`. |
| **MGR-28.2** | **CRITICAL** | [manager-accounting-seat-gap-report.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-repositories/manager-accounting-seat-gap-report.repository.ts#L31-L55) & [ManagerAccountsSeatGapReportPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportPage.tsx#L43-L50) | **Clicking `Service` ("Toggle Seat Maintenance") disables the ENTIRE Shift across the library:** Because each table row's `id` is `shiftId` (`483c2022-...`), clicking `Service` sends `PATCH .../:id/status` with `status: 'maintenance'`, which hits `existingShift` in `ManagerAccountingSeatGapReportRepository.updateStatus` and executes `UPDATE public.admin_shifts SET active = false` — turning off the whole `Morning Shift` / `Afternoon Shift` branch-wide instead of setting any seat to `MAINTENANCE`. |
| **MGR-28.3** | **CRITICAL** | [ManagerAccountsSeatGapReportKpis.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_sections/ManagerAccountsSeatGapReportKpis.tsx#L37-L44) & [ManagerAccountsSeatGapReportTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportTable.tsx) | **KPI Card Layout Overflow (`[₹]` icon collides outside border into `AVG GAP DAYS`):** `REVENUE LOSS` (`₹633,200.00`) lacks `min-w-0` / `break-all` / responsive font scaling inside its flex container, pushing the `[₹]` icon box out of the card border right into `AVG GAP DAYS` (seen directly in [media_1798312628758_3e119a79.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798312628758_3e119a79.png)). Opportunity loss itself (`₹6,33,200`) is inflated by summing 500 shift capacity slots vs 12 real seats. Also the desktop table clips `ACTION` horizontally. |
| **MGR-28.4** | **HIGH** | [ManagerAccountsSeatGapReportToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportToolbar.tsx#L39-L43) / [ManagerAccountsSeatGapReportHelpers.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportHelpers.ts#L63-L84) / [ManagerAccountsSeatGapReportRetargetModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportRetargetModal.tsx#L47) | **Missing `Evening` & `Full Day` shift tabs, dead Date Horizon filter, & empty `All Floors` select:** Toolbar only renders `All Shifts (4)`, `Morning (1)`, `Afternoon (1)`, `Night (0)` (while `Evening Shift` & `Full Day Shift` have no tabs, and `Night` doesn't exist in `admin_shifts`; `RetargetModal` repeats the same `night`-instead-of-`evening/full day` check). `filterGapRowsByTimeHorizon` parses `"3/150 (2%)"` as a date -> `NaN` -> always `true`, so `Today / This Week / This Month / Custom Range` filter nothing. `floor` is `""`, leaving `All Floors` empty. |
| **MGR-28.5** | **HIGH** | [ManagerAccountsSeatGapReportRetargetModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportRetargetModal.tsx#L73-L100) | **`Retarget` WhatsApp & `Broadcast All` are client-only mocks with zero DB persistence:** `Send WhatsApp` opens `https://wa.me/...` directly and `Broadcast` copies one lead's draft to the clipboard + triggers a toast without saving any record to `admin_whatsapp_logs` or enquiry follow-up history. |
| **MGR-28.6** | **MEDIUM** | [ManagerAccountsSeatGapReportHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/components/manager_accounts_seat_gap_report_views/ManagerAccountsSeatGapReportHeader.tsx#L53-L81) / [ManagerAccountsSeatGapReportCsv.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/utils/ManagerAccountsSeatGapReportCsv.ts#L39-L49) / [manager-accounting-seat-gap-report.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-accounting/accounting-seat-gap-report/seat-gap-report-services/manager-accounting-seat-gap-report.service.ts#L136-L157) | **Duplicate CSV buttons exporting mismatched schemas & units:** `Export CSV` downloads per-seat columns (`Seat No, Floor, Gap Days, Revenue Loss (INR)` in rupees), whereas `Server CSV` downloads per-shift columns (`Shift, Timing, Capacity, Occupied, Vacant, Occupancy %, Actual/Potential/Gap Revenue (Paise)` in paise). |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 28.Ran locate Manager Asset Register files
Ran check VPS asset tables and live API
Analyzed manager_assets_register.url_config.ts:L1-12
Analyzed ManagerAssetsRegisterApiSchema.ts:L1-100
Analyzed ManagerAssetsRegisterAssetFormSchema.ts:L1-61
Analyzed ManagerAssetsRegisterPage.tsx:L1-100
Ran find Manager and Admin asset register backend files
Ran curl live Manager asset register APIs
Analyzed ManagerAssetsRegisterConstants.ts:L1-50
Analyzed useManagerAssetsRegisterMutations.ts:L1-100
Analyzed ManagerAssetsRegisterAddModal.tsx:L1-100
Analyzed manager-assets-register.repository.ts:L1-100
Analyzed manager-assets-register-read.repository.ts:L1-100
Analyzed manager-assets-register-command.controller.ts:L1-100
Analyzed ManagerAssetsRegisterAddModal.tsx:L101-200
Analyzed ManagerAssetsRegisterFormatting.ts:L1-14
Analyzed ManagerAssetsRegisterHeader.tsx:L1-80
Analyzed manager-assets-register.repository.ts:L101-170
Analyzed manager-assets-register.dto.ts:L1-100
Analyzed manager-assets-register.service.ts:L1-100
Analyzed ManagerAssetsRegisterPage.tsx:L101-200
Analyzed ManagerAssetsRegisterTableRow.tsx:L1-100
Analyzed ManagerAssetsRegisterDetailsModal.tsx:L1-100
Analyzed manager-assets-register.service.ts:L101-200
Analyzed manager-assets-register.constants.ts:L1-100
Analyzed admin-assets-register-command.controller.ts:L1-100
Analyzed ManagerAssetsRegisterPage.tsx:L201-278
Analyzed ManagerAssetsRegisterTableRow.tsx:L101-159
Analyzed ManagerAssetsRegisterDetailsModal.tsx:L101-225
Analyzed useManagerAssetsRegisterData.ts:L1-59
Analyzed ManagerAssetsRegisterOptionSelectors.tsx:L1-100
Analyzed admin-assets-register.dto.ts:L1-100
Analyzed admin-assets-register.constants.ts:L1-70
Analyzed ManagerAssetsRegisterExportHelpers.ts:L1-60
Edited MANAGER_TESTING_BUGS_TRACKER.md
Editing MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L850-869
Editing MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L62-72
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L866-869
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 29: `29 Assets Register` (`manager_accounts_assets/assets_register`)

**Verdict:** **6 bugs found (`3 Critical`, `2 High`, `1 Medium / UI Complexity`)** across status lifecycle round-tripping, Admin–Manager enum compatibility, unrestricted deletion, asset tag generation, pagination/KPI limits, and duplicate CSV exports.  
**UI Complexity / Merge Decision:** **Merge Hub (`M7`)** — primary physical-asset workspace (`manager:assets-register`) to absorb `30 Asset Maintenance` (`manager:assets-maintenance`) as Tab 2 (`Maintenance & AMC Logs`), eliminating context switching and duplicate `Export CSV` / `Server CSV` actions.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798312944224_1087d13d.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798312944224_1087d13d.png) (`/manager/accounts-assets/assets` → `Asset Register`, `TOTAL ASSETS: 0`, `TOTAL BOOK VALUE: ₹0.00`, `No assets found.`)
- **Live API (`GET /api/v1/manager/assets/register?limit=100`):** `200 OK`, `data: []`, `meta.total: 0` (`GET /api/v1/manager/assets/register/kpis` returns `404`).
- **Live DB (`public.admin_assets`):** `0` rows (`27` columns including `asset_code, category, purchase_cost_minor, current_book_value_minor, vendor_name, warranty_expiry_date, amc_status, status`).

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-29.1** | **CRITICAL** | [ManagerAssetsRegisterApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/schemas/ManagerAssetsRegisterApiSchema.ts#L42-L50) & [manager-assets-register.constants.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-register/register-constants/manager-assets-register.constants.ts#L50-L60) | **Status Toggle Dead-Loop (`UNDER_REPAIR` / `MAINTENANCE_REQUIRED` silently normalized back to `'active'`):** Clicking `Service` sends `'MAINTENANCE'`, which Manager backend stores as `'UNDER_REPAIR'` in `admin_assets` (and Admin uses `'UNDER_REPAIR'` / `'MAINTENANCE_REQUIRED'`). Frontend `normalizeStatus` checks only `'maintenance' \| 'under_maintenance' \| 'needs-repair'` and falls back to `'active'`. Any asset put into repair immediately snaps back to `Active & Operational`, `UNDER MAINTENANCE` stays `0`, and Managers can never click `Restore` to return it to `OPERATIONAL`. |
| **MGR-29.2** | **CRITICAL** | [ManagerAssetsRegisterConstants.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/constants/ManagerAssetsRegisterConstants.ts#L5-L10) vs [admin-assets-register.constants.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-assets/assets-register/register-constants/admin-assets-register.constants.ts#L7-L29) & [useManagerAssetsRegisterMutations.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/hooks/useManagerAssetsRegisterMutations.ts#L50-L60) / [manager-assets-register.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register.repository.ts#L57-L70) | **Cross-Portal Category & AMC Enum Drift + Dropped Initial Status:** Admin DTO strictly requires `ADMIN_ASSET_CATEGORY_VALUES` (`AC_HVAC`, `INVERTER_POWER`, `FURNITURE`, `WATER_PURIFIER`, `CCTV_SECURITY`, `NETWORK_HARDWARE`, `ELECTRONICS`, `OTHER`), while Manager's Add Modal submits `['Appliance', 'Electronics', 'Furniture', 'Security']`. Manager `createAsset` also inserts `'NONE'::public.admin_assets_amc_status_enum` (absent from Admin's `ADMIN_ASSET_AMC_STATUS_VALUES`: `ACTIVE_AMC..NOT_APPLICABLE`) and hardcodes `OPERATIONAL`, ignoring whatever initial `status` (`active/maintenance/disposed`) the user selects in [ManagerAssetsRegisterAddModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterAddModal.tsx#L67-L128). |
| **MGR-29.3** | **CRITICAL** | [manager-assets-register.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register.repository.ts#L145-L169) & [ManagerAssetsRegisterTableRow.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterTableRow.tsx#L105-L155) / [ManagerAssetsRegisterDetailsModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterDetailsModal.tsx#L202-L215) | **Unrestricted Soft-Delete & Missing Edit / Retire / Maintenance-Ticket Link:** Any Manager can soft-delete active `OPERATIONAL` or Admin-created assets without Admin approval or `DISPOSED` guard. UI has no `Edit Asset` or `Dispose/Retire` workflow, and clicking `Send to Maintenance` only toggles `status` to `UNDER_REPAIR` without logging a service record in `manager_asset_maintenance_logs`. |
| **MGR-29.4** | **HIGH** | [ManagerAssetsRegisterApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/schemas/ManagerAssetsRegisterApiSchema.ts#L52-L55) / [ManagerAssetsRegisterTableRow.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterTableRow.tsx#L51-L54) / [ManagerAssetsRegisterDetailsModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_dialogs/ManagerAssetsRegisterDetailsModal.tsx#L173-L186) | **`assetCode` (`AST-XXXXXXXX`) dropped in favor of mangled UUID digits & static QR icon:** `normalizeAsset` strips non-digits from the Postgres UUID into `id`, displays `String(a.id).slice(-4)` in rows and `LIB-AST-00000x` in Details instead of `assetCode`, and renders a static decorative `<QrCode />` icon rather than encoding real asset tag data. |
| **MGR-29.5** | **HIGH** | [manager-assets-register-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-register/register-repositories/manager-assets-register-read.repository.ts#L76-L97) / [ManagerAssetsRegisterPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterPage.tsx#L149-L157) | **No `/kpis` endpoint & client-only filters on `?limit=100` cap:** Backend lacks search/category query params and hard-caps `limit <= 100`, causing branches with `>100` assets to show truncated KPIs (`TOTAL ASSETS`, `TOTAL BOOK VALUE`, health percentages) and incomplete client CSVs. |
| **MGR-29.6** | **MEDIUM** | [ManagerAssetsRegisterHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/components/manager_assets_register_views/ManagerAssetsRegisterHeader.tsx#L43-L68) / [manager-assets-register.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-register/register-services/manager-assets-register.service.ts#L143) / [ManagerAssetsRegisterExportHelpers.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/utils/ManagerAssetsRegisterExportHelpers.ts) | **Duplicate CSV buttons exporting mismatched schemas & units:** Header exposes `Export CSV` (client INR with `Purchase Value`, `Book Value`, `Purchase Date`) alongside `Server CSV` (raw `Cost (Paise)` with `Vendor`, omitting `Book Value` and `Purchase Date`). |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 29.Ran locate Manager and Admin maintenance files
Ran check VPS maintenance tables and live API
Ran list Asset Maintenance component and backend files
Analyzed ManagerAssetsMaintenanceApiSchema.ts:L1-100
Analyzed ManagerAssetsMaintenanceSchema.ts:L1-44
Analyzed useManagerAssetsMaintenanceMutations.ts:L1-100
Analyzed manager-assets-maintenance.dto.ts:L1-100
Analyzed manager-assets-maintenance.constants.ts:L1-99
Analyzed manager-assets-maintenance.repository.ts:L1-100
Analyzed manager-assets-maintenance.repository.ts:L101-188
Analyzed ManagerAssetsMaintenanceAddModal.tsx:L1-100
Analyzed ManagerAssetsMaintenancePage.tsx:L1-100
Analyzed ManagerAssetsMaintenanceTableRow.tsx:L1-95
Analyzed ManagerAssetsMaintenanceAutoExpenseCard.tsx:L1-62
Analyzed ManagerAssetsMaintenanceAddModal.tsx:L101-190
Analyzed ManagerAssetsMaintenanceHeader.tsx:L1-51
Analyzed manager-assets-maintenance.service.ts:L80-170
Ran check admin_expenses.requested_by column type in Postgres
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 30: `30 Asset Maintenance` (`manager_accounts_assets/assets_maintenance`)

**Verdict:** **6 bugs found (`2 Critical`, `3 High`, `1 Medium / UI Complexity`)** across the Add Maintenance form, auto-expense posting flow, missing Priority/Type DB columns, cross-screen cache sync, and Admin/Manager asset visibility.  
**UI Complexity / Merge Decision:** **Merge → `M7` (`29 Assets Register` Tab 2: `Maintenance & AMC Logs`)** — `AddModal` already sources its asset picker from `/api/v1/manager/assets/register`, and Screen 29's Details dialog (`Send to Maintenance`) bypasses `manager_asset_maintenance_logs`. Merging removes stale cross-page caches and duplicate CSV/Header chrome.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798313047385_cb459f81.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798313047385_cb459f81.png) (`/manager/accounts-assets/asset-maintenance` → `Asset Maintenance`, `TOTAL WORK ORDERS: 0`, `COMPLETED (0): ₹0.00`, `No maintenance records found.`)
- **Live API (`GET /api/v1/manager/assets/maintenance?limit=100`):** `200 OK`, `data: []`, `meta.total: 0`.
- **Live DB (`public.manager_asset_maintenance_logs`):** `0` rows (`id, library_id, branch_id, asset_id, expense_id, issue, reported_date, scheduled_date, completed_date, vendor_name, cost_minor, currency, status, revision, created_at, updated_at, deleted_at`). Note Admin's `backend-admin/admin-modules/admin-assets` has **no** `assets-maintenance` module.

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-30.1** | **CRITICAL** | [useManagerAssetsMaintenanceMutations.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceMutations.ts#L45-L88) / [ManagerAssetsMaintenanceAutoExpenseCard.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceAutoExpenseCard.tsx#L14-L59) / [manager-assets-maintenance.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.ts#L105-L124) | **`Auto-Post to Expenses` & fund source (`Petty Cash` vs `Bank / Owner`) ignored; false creation toast & hardcoded expense metadata on completion:** `AddModal` sets `autoPostToExpenses` & `expensePaymentSource`, yet `createMutation` drops both fields and fires `toast_created_with_expense` immediately on creation even though **0** rows are added to `admin_expenses`. On `COMPLETED`, backend unconditionally inserts a `PENDING_APPROVAL` row into `admin_expenses` ignoring `autoPostToExpenses = false`, while `statusMutation` never sends `costMinor` or `expenseMode` — forcing `mode = 'CASH'`, `is_petty_cash_request = false` (reproducing **MGR-26.1** `CASH • Bank / Owner`), and storing username string `'anand'` in `requested_by`. |
| **MGR-30.2** | **CRITICAL** | [ManagerAssetsMaintenanceAddModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceAddModal.tsx#L41-L48) / [ManagerAssetsMaintenanceTableRow.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceTableRow.tsx#L29-L42) / [manager-assets-maintenance.dto.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-dto/manager-assets-maintenance.dto.ts#L50-L79) | **`Priority` (`Routine/Urgent/Emergency`) & `Service Type` (`Preventive/Breakdown/Inspection`) never persisted:** Form selectors, table badges, and toolbar filters (`All Priorities`, `All Service Types`) rely on `priority` and `type`/`maintenanceType`, yet neither `CreateManagerAssetMaintenanceDto` nor `public.manager_asset_maintenance_logs` has columns for them — selections vanish after save and priority/type filters exclude every persisted record. |
| **MGR-30.3** | **HIGH** | [manager-assets-maintenance.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.ts#L69-L74) vs [ManagerAssetsRegisterApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_register/schemas/ManagerAssetsRegisterApiSchema.ts#L42-L50) | **Cross-Screen & Cross-Portal Maintenance Blindness:** Creating a ticket moves `admin_assets.status` to `UNDER_REPAIR`, which Screen 29 (**MGR-29.1**) misclassifies back as `'active'`. Additionally, Admin `admin-assets` has no `assets-maintenance` endpoint or viewer for `manager_asset_maintenance_logs`. |
| **MGR-30.4** | **HIGH** | [manager-assets-maintenance.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-repositories/manager-assets-maintenance.repository.ts#L160-L185) / [ManagerAssetsMaintenancePage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenancePage.tsx#L39-L44) | **Unrestricted delete of `COMPLETED` logs leaves orphan `admin_expenses` (`expense_id`) & no completion cost prompt:** `softDeleteLog` deletes `COMPLETED` tickets without checking `status <> 'COMPLETED'` or voiding linked `admin_expenses`, and transitioning to `COMPLETED` offers no input to confirm/update final invoice amount or payment mode. |
| **MGR-30.5** | **HIGH** | [useManagerAssetsMaintenanceMutations.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_maintenance/hooks/useManagerAssetsMaintenanceMutations.ts#L39-L40) / [ManagerAssetsMaintenancePage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenancePage.tsx#L73-L96) | **Stale cross-module caches & `?limit=100` client KPI truncation:** Mutations invalidate only maintenance query keys — leaving `assets_register` (`UNDER_REPAIR` / `OPERATIONAL`) and `accounts_expenses` (`PENDING_APPROVAL` auto-expense) caches stale. Backend caps `limit <= 100` with no `/kpis` endpoint or search/priority filters. |
| **MGR-30.6** | **MEDIUM** | [ManagerAssetsMaintenanceHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_accounts_assets/assets_maintenance/components/ManagerAssetsMaintenanceHeader.tsx#L38-L49) / [manager-assets-maintenance.service.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-assets/assets-maintenance/maintenance-services/manager-assets-maintenance.service.ts#L139) | **Duplicate CSV export buttons (`Export CSV` INR vs `Server CSV` Paise missing dates):** `Server CSV` outputs raw `Cost (Paise)` omitting `scheduledDate` and `completedDate`, duplicating header chrome (`M7` merge cleanup target). |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 30.Ran locate Manager and Admin complaints files
Ran check VPS complaints table and live API
Ran list Manager Complaints backend and component files
Analyzed ManagerCommunicationComplaintsPage.tsx:L1-100
Analyzed ManagerCommunicationComplaintsTableRow.tsx:L1-100
Analyzed ManagerCommunicationComplaintsToolbar.tsx:L1-100
Analyzed ManagerCommunicationComplaintsSchema.ts:L1-39
Analyzed ManagerCommunicationComplaintsExport.ts:L1-74
Analyzed ManagerCommunicationComplaintsAddModal.tsx:L1-100
Analyzed useManagerCommunicationComplaintsComplaints.ts:L1-100
Analyzed ManagerCommunicationComplaintsHelpers.ts:L1-66
Analyzed ManagerCommunicationComplaintsViewModal.tsx:L1-100
Analyzed manager-communication-complaints-read.repository.ts:L1-100
Analyzed manager-communication-complaints.repository.ts:L1-100
Analyzed ManagerCommunicationComplaintsAddModal.tsx:L101-200
Analyzed manager-communication-complaints.repository.ts:L101-184
Analyzed manager_communication_complaints.api.ts:L1-100
Analyzed ManagerCommunicationComplaintsHeader.tsx:L1-81
Analyzed admin-communication-complaints-read.repository.ts:L1-100
Used tool: read_file
Analyzed ManagerCommunicationComplaintsPage.tsx:L101-210
Analyzed ManagerCommunicationComplaintsTableRow.tsx:L101-167
Analyzed ManagerCommunicationComplaintsResolveModal.tsx:L1-100
Analyzed manager_communication_complaints.api.ts:L101-170
Analyzed ManagerCommunicationComplaintsComplaintConstants.ts:L1-70
Editing MANAGER_TESTING_BUGS_TRACKER.md
Editing MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L904-907
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 31: `31 Complaints` (`manager_communication/communication_complaints`)

**Verdict:** **6 bugs found (`2 Critical`, `2 High`, `1 Medium`, `1 Low / UI Complexity`)** across the live Complaints table, Lodge Complaint / Resolve modals, Manager read/write repositories, and Admin–Manager parity.  
**UI Complexity / Merge Decision:** **Keep** (`manager:communication-complaints` — dedicated student grievance & ticket-resolution workflow under `COMMUNICATION`), while removing the duplicate `Print` button in the Toolbar and fixing `resolvedBy`, `category` filtering, and `Escalate to HQ`.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798313418497_5e6c1948.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798313418497_5e6c1948.png) (`/manager/communication/complaints` → `TOTAL LODGED: 1`, `100% RESOLVED: 1`, `RESOLVED BY: 02338f80-12cd-410e-a9e7-81b8daa1f880`)
- **Live API (`GET /api/v1/manager/communication/complaints?limit=100`):** `200 OK`, `1` row (`02a744f0-c0d7-44dc-96ab-abbc682602c6`, `studentName: 'Ananya Mishra'`, `seatNumber: 'A-01'`, `priority: 'HIGH'`, `category: 'Facilities'`, `status: 'RESOLVED'`, `resolvedBy: '02338f80-12cd-410e-a9e7-81b8daa1f880'`, `studentPhone: '9876543212'`).
- **Live DB (`public.admin_complaints`):** `1` row matching the API response. Cross-portal check: `Ananya Mishra`'s actual assigned seat on Screens 18/21/23 is `A-02` (`A-01` is `Rohan Verma`).

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-31.1** | **CRITICAL** | [manager-communication-complaints-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints-read.repository.ts#L22) vs [admin-communication-complaints-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-communication/communication-complaints/complaints-repositories/admin-communication-complaints-read.repository.ts#L14-L21) | **Raw `resolvedBy` User UUID (`02338f80-12cd-410e-a9e7-81b8daa1f880`) leaked in UI, CSV & Excel exports:** Admin's read repository already resolves `c.resolved_by` UUIDs via `RESOLVED_BY_EXPR` (`admin_staff.name` / `users.display_name`), whereas Manager selects raw `c.resolved_by` directly — exposing internal UUIDs in the table ([media_1798313418497_5e6c1948.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798313418497_5e6c1948.png)) and [ManagerCommunicationComplaintsExport.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsExport.ts#L42-L63). |
| **MGR-31.2** | **CRITICAL** | [ManagerCommunicationComplaintsAddModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsAddModal.tsx#L121-L130) & [manager-communication-complaints.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints.repository.ts#L86) | **Walk-in / free-text `studentName` dropped (`Anonymous` stored) & missing `Anonymous` checkbox:** When lodging a complaint by typing a student name without picking a UUID member, `AddModal` prepends `studentName` to `description`, while backend `createComplaint` saves `resolvedName = resolved.memberName` (`NULL`) — causing the complaint to display as `"Anonymous"`. UI also omits an `Anonymous` toggle despite backend `dto.anonymous` privacy support. |
| **MGR-31.3** | **HIGH** | [manager_communication_complaints.api.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api.ts#L145-L162) / [ManagerCommunicationComplaintsHelpers.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsHelpers.ts#L25-L28) / [ManagerCommunicationComplaintsTableRow.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsTableRow.tsx#L130) | **Broken `All Categories` filter, dropped `isEscalatedToHq`, & missing `Escalate to HQ` / `Reopen` actions:** Frontend discards `category` and `isEscalatedToHq` from the API payload, and `filterComplaintsList` matches dropdown values (`AC, WiFi, Noise, Cleanliness, Facility, Lighting`) against `title`/`description` substrings instead of `category` (`'Facilities'`) — returning `0` matches on valid categories. Once `RESOLVED`, all status action buttons disappear (no `Reopen` or `Escalate to HQ` UI trigger). |
| **MGR-31.4** | **HIGH** | [manager_communication_complaints.api.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/api/manager_communication_complaints.api.ts#L105-L160) & [manager-communication-complaints-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints-read.repository.ts#L76) | **Client `?limit=100` cap truncates KPIs/CSV & UTC-to-local date shift:** Backend lacks search/category filters and caps `limit <= 100` with no `/kpis` route, and `toValidatedCalendarDate(new Date(createdAt).toISOString())` formats UTC timestamps (`22:14:59+00`) in browser local timezone (`2026-12-25` vs `2026-12-24`). |
| **MGR-31.5** | **MEDIUM** | [manager-communication-complaints-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-complaints/complaints-repositories/manager-communication-complaints-read.repository.ts#L21) / [ManagerCommunicationComplaintsResolveModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsResolveModal.tsx#L84-L97) | **Unmasked `studentPhone` returned in JSON & WhatsApp dispatch doesn't log to `admin_whatsapp_logs`:** Non-anonymous `studentPhone` (`9876543212`) is returned unmasked in API JSON, and `Resolve` / Table WhatsApp buttons open `https://wa.me/...` directly without persisting any message log. |
| **MGR-31.6** | **LOW** | [ManagerCommunicationComplaintsHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsHeader.tsx#L39-L46) / [ManagerCommunicationComplaintsToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsToolbar.tsx) / [ManagerCommunicationComplaintsTableRow.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_complaints/components/manager_communication_complaints_views/ManagerCommunicationComplaintsTableRow.tsx#L91-L101) | **Duplicate `Print` buttons & clipped description text:** Header renders `Print Report` and Toolbar renders `Print` below it (both invoke `window.print()`). Fixed `h-12` table row clips wrapped multi-line `description` lines ([media_1798313418497_5e6c1948.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798313418497_5e6c1948.png)). |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 31.Ran locate Manager and Admin notification files
Ran check VPS notification tables and live APIs
Ran list Notification Center backend and components
Analyzed manager_communication_notification_center.url_config.ts:L1-12
Analyzed ManagerCommunicationNotificationCenterPage.tsx:L1-100
Analyzed ManagerCommunicationNotificationCenterApiSchema.ts:L1-86
Analyzed useManagerCommunicationNotificationCenterData.ts:L1-100
Ran check VPS admin_notices and superadmin notices · Exited with code 1
Ran list Manager and Admin Notification backend files
Analyzed ManagerCommunicationNotificationCenterNotificationDraftForm.tsx:L1-100
Analyzed ManagerCommunicationNotificationCenterNotificationHistorySection.tsx:L1-100
Analyzed ManagerCommunicationNotificationCenterMyNotificationsSection.tsx:L1-100
Analyzed ManagerCommunicationNotificationCenterFlyerModal.tsx:L1-100
Ran check VPS notices, reads, and fraud alerts · Exited with code 1
Analyzed manager-communication-notification-center-read.repository.ts:L1-100
Analyzed manager-communication-notification-center.repository.ts:L1-100
Analyzed manager-communication-notification-center.service.ts:L1-100
Analyzed useManagerCommunicationNotificationCenterQueries.ts:L1-100
Analyzed ManagerCommunicationNotificationCenterNotificationDraftForm.tsx:L101-200
Analyzed ManagerCommunicationNotificationCenterNotificationDraftForm.tsx:L201-297
Analyzed manager-communication-notification-center-read.repository.ts:L101-179
Analyzed manager-communication-notification-center-audit.helper.ts:L1-100
Analyzed ManagerCommunicationNotificationCenterHelpers.ts:L1-100
Editing MANAGER_TESTING_BUGS_TRACKER.md
Editing MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L920-926
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 32: `32 Notification Center` (`manager_communication/communication_notification_center`)

**Verdict:** **6 bugs found (`3 Critical`, `1 High`, `2 Medium`)** — including an active Admin/HQ notice (`target_roles = ["ADMIN", "MANAGER"]`) completely invisible to Managers, and fake Compose delivery where sending Email/SMS/WhatsApp only inserts an unread alert back into the Manager's own inbox!  
**UI Complexity / Merge Decision:** **Keep (`manager:communication-notification-center`)** as the Manager Inbox (`My Notifications` + `admin_notices` + A4 Noticeboard Flyers), while decoupling outbound delivery logs into **`M8` (`33 WhatsApp Logs`)** instead of reading `admin_notifications` for both Inbox and History.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798313508286_e32cd5d6.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798313508286_e32cd5d6.png) (`/manager/communication/notification-center` → `My Notifications (0)` | `Member Notifications (Compose)` | `Notification History (Logs)`, `No notifications found`)
- **Live API (`GET /api/v1/manager/communication/notifications?limit=100`):** `200 OK`, `data: []`, `meta.total: 0` (`GET /api/v1/manager/communication/notifications/history` returns `404`).
- **Live DB (`library_os_master`):**
  - `public.admin_notifications`: `0` rows; `public.admin_notification_reads`: `0` rows.
  - `public.admin_notices`: **`1` active published notice** (`37302afa-d9e4-42c9-913b-467f8c358440`, `"Winter Exam Extended Study Hours"`, `target_roles = ["ADMIN", "MANAGER"]`, `channels = ["IN_APP"]`, `status = 'PUBLISHED'`, `valid_till = '2027-03-31'`), **missing from Manager Notification Center**.

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-32.1** | **CRITICAL** | [manager-communication-notification-center-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-read.repository.ts#L78-L90) vs `public.admin_notices` | **Published `admin_notices` (`target_roles = ["ADMIN", "MANAGER"]`) invisible in Manager Portal:** Live DB contains published notice `"Winter Exam Extended Study Hours"` targeting `["ADMIN", "MANAGER"]` (`channels: ["IN_APP"]`), yet `listNotifications` queries ONLY `public.admin_notifications`, leaving Manager `My Notifications` empty (`0` alerts). |
| **MGR-32.2** | **CRITICAL** | [manager-communication-notification-center.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center.repository.ts#L38-L58) / [useManagerCommunicationNotificationCenterQueries.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterQueries.ts#L74-L86) | **Fake Email/SMS/WhatsApp dispatch, `ALL_STUDENTS` not fanned out, & Tab 1 / Tab 3 table collision:** `sendNotification` only inserts 1 row into `admin_notifications` (`title = recipient`, `icon = channel`) with zero WhatsApp/SMS/Email delivery and zero `admin_whatsapp_logs` write. Because Tab 1 (`useManagerMyNotificationsData`) and Tab 3 (`useManagerNotificationHistoryData`) query the exact same `GET /notifications` cache, sending a member alert creates an unread notification for the Manager in Tab 1, dismissing an alert in Tab 1 erases Tab 3 History, and Tab 3 hardcodes `status: 'Delivered'` ([ManagerCommunicationNotificationCenterApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_notification_center/schemas/ManagerCommunicationNotificationCenterApiSchema.ts#L19)). |
| **MGR-32.3** | **CRITICAL** | [useManagerCommunicationNotificationCenterData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_notification_center/hooks/useManagerCommunicationNotificationCenterData.ts#L59-L60) / [ManagerCommunicationNotificationCenterHelpers.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_notification_center/utils/ManagerCommunicationNotificationCenterHelpers.ts#L68-L78) | **Unknown categories misbucketed into `'admissions'` & alerts mislabelled `'WhatsApp'`:** `useManagerMyNotificationsData` maps any category outside `admissions \| maintenance \| security` (e.g., `'Due reminder'`, `'General'`, `'Manual member notification'`) to `'admissions'`, while `normalizeNotificationChannel(row.icon)` defaults any alert icon to `'WhatsApp'` in History. |
| **MGR-32.4** | **HIGH** | [ManagerCommunicationNotificationCenterNotificationDraftForm.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_forms/ManagerCommunicationNotificationCenterNotificationDraftForm.tsx#L172-L174) / [ManagerCommunicationNotificationCenterFlyerModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_modals/ManagerCommunicationNotificationCenterFlyerModal.tsx#L39-L43) | **Compose stores formatted label instead of `memberId`/phone & Flyer ignores live typed message:** Selecting a student calls `setValue('recipient', matched.label)` (`"Name (Code)"`), breaking Resend and real routing. Meanwhile `FlyerModal` only reads `customDraftBody` in initial `useState`, so typing in Compose doesn't update `Print as Noticeboard Flyer` (which also duplicates Header `Print Noticeboard Flyer (A4)`). |
| **MGR-32.5** | **MEDIUM** | [manager-communication-notification-center-read.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-notification-center/notification-center-repositories/manager-communication-notification-center-read.repository.ts#L76-L148) | **`?limit=100` truncation without pagination & combobox includes inactive members:** `listNotifications` caps at 100 rows without page controls, and `listMemberOptions` omits `m.status = 'ACTIVE'` while `ALL_STUDENTS` advertises `"Broadcast to All Active Students"`. |
| **MGR-32.6** | **MEDIUM** | [ManagerCommunicationNotificationCenterPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_notification_center/components/manager_communication_notification_center_views/ManagerCommunicationNotificationCenterPage.tsx#L39-L64) | **`Notification History` duplicates `WhatsApp Logs` (`Screen 33`) (`M8`):** Outbound delivery logs belong in `WhatsApp Logs` / a dedicated outbound log table rather than sharing `admin_notifications` with the Manager's personal alert inbox. |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 32.Ran locate Manager and Admin WhatsApp Logs files
Ran check VPS WhatsApp tables and live API
Ran locate Manager and Admin WhatsApp Logs backend files
Analyzed ManagerCommunicationWhatsappLogsPage.tsx:L1-100
Analyzed ManagerCommunicationWhatsappLogsApiSchema.ts:L1-71
Analyzed ManagerCommunicationWhatsappLogsFilterBar.tsx:L1-100
Analyzed ManagerCommunicationWhatsappLogsUtilities.ts:L1-100
Analyzed useManagerCommunicationWhatsappLogsData.ts:L1-100
Analyzed manager-communication-whatsapp-logs-read.repository.ts:L1-100
Analyzed manager-communication-whatsapp-logs.repository.ts:L1-100
Analyzed manager-communication-whatsapp-logs.service.ts:L1-100
Analyzed manager-communication-whatsapp-logs-command.controller.ts:L1-75
Analyzed ManagerCommunicationWhatsappLogsTableColumns.tsx:L1-100
Analyzed ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialog.tsx:L1-100
Analyzed ManagerCommunicationWhatsappLogsPage.tsx:L101-180
Analyzed ManagerCommunicationWhatsappLogsFilterBar.tsx:L101-152
Analyzed ManagerCommunicationWhatsappLogsTableColumns.tsx:L101-165
Analyzed manager-communication-whatsapp-logs-audit.helper.ts:L1-60
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 33: `33 WhatsApp Logs` (`manager_communication/communication_whatsapp_logs`)

**Verdict:** **5 bugs found (`2 Critical`, `2 High`, `1 Low / UI Complexity`)** across empty producer pipelines, Cost Protection bypass on `Resend`, missing live template types (`absentee`, `ptp`), and client-only `?limit=100` filtering.  
**UI Complexity / Merge Decision:** **Merge Hub (`M8`)** — keep `WhatsApp Logs` (`manager:communication-whatsapp-logs`) as the unified Messaging Logs & Templates hub (`Delivery Logs` Tab 1 | `Message Templates` #34 Tab 2) and absorb `32 Notification Center`'s fake `Notification History` tab.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798313905250_03c69c34.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798313905250_03c69c34.png) (`/manager/communication/whatsapp-logs` → `Provider Cost Protection Active`, `TOTAL MESSAGES: 0`, `DELIVERED: 0`, `SENT: 0`, `FAILED: 0`, `No WhatsApp messages found.`)
- **Live API (`GET /api/v1/manager/communication/whatsapp-logs?limit=100`):** `200 OK`, `data: []`, `meta.total: 0`.
- **Live DB (`library_os_master`):**
  - `public.admin_whatsapp_logs`: **`0` rows** (despite live admissions, `7` paid fee receipts, `1` complaint, `1` auto-suspend, and `1` payment promise in Postgres).
  - `public.admin_whatsapp_templates`: **`7` templates** (`welcome`, `fee_reminder`, `renewal`, `receipt`, `notice`, `absentee`, `ptp` — with `welcome` & `receipt` configured `AUTO_API_SINGLE` and the rest `MANUAL_FREE_WEB`).

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-33.1** | **CRITICAL** | `public.admin_whatsapp_logs` vs Manager Screens `05, 13, 16, 19, 20, 28, 31, 32` | **Zero Producer Wiring Across App (`admin_whatsapp_logs` stays empty):** Neither automatic trigger events (`welcome` / `receipt` `AUTO_API_SINGLE`) nor any manual `wa.me` dispatches (`Enquiries`, `Payment Promises`, `Auto-Suspend`, `Seat Gap Retarget`, `Complaints`, `Notification Center`) write rows into `admin_whatsapp_logs`, nor does `ManagerCommunicationWhatsappLogsCommandController` expose a `POST` log-creation endpoint for client-side dispatches. |
| **MGR-33.2** | **CRITICAL** | [ManagerCommunicationWhatsappLogsTableColumns.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsTableColumns.tsx#L148-L158) & [manager-communication-whatsapp-logs.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs.repository.ts#L58-L72) | **Provider Cost Protection Bypass & Fake `Resend` Re-Queue:** The `Resend` action button is rendered on every row (`Delivered`, `Sent`, `Pending`, `Failed`) with no `Failed`-only or `MANUAL_FREE_WEB` guard, contradicting the `"1x Server API"` protection badge. Meanwhile `resendMessage` merely inserts a `'QUEUED'` row without executing any provider dispatch or opening `wa.me`, and `Queued/Pending` messages lack a KPI card (`TOTAL / DELIVERED / SENT / FAILED`). |
| **MGR-33.3** | **HIGH** | [ManagerCommunicationWhatsappLogsApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_logs/schemas/ManagerCommunicationWhatsappLogsApiSchema.ts#L22-L26) / [ManagerCommunicationWhatsappLogsFilterBar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsFilterBar.tsx#L87-L95) / [manager-communication-whatsapp-logs-audit.helper.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-logs/whatsapp-logs-repositories/manager-communication-whatsapp-logs-audit.helper.ts#L19) | **Missing Live Template Types (`absentee`, `ptp`) & Unmasked Phone in `GET` JSON:** Zod normalization and FilterBar omit live DB template keys `absentee` and `ptp` (coercing them to `'notice'`), while `WHATSAPP_LOG_SELECT_COLUMNS` returns raw `recipient_phone` in API JSON (only masked client-side on render/export). |
| **MGR-33.4** | **HIGH** | [useManagerCommunicationWhatsappLogsData.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_logs/hooks/useManagerCommunicationWhatsappLogsData.ts#L45-L64) & [ManagerCommunicationWhatsappLogsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsPage.tsx#L53) | **Client-only Type/Dispatch/Date filtering on `?limit=100`, unused `/export-csv`, & hardcoded `isApi` guess:** Frontend fetches `?limit=100` without forwarding `type`, `dispatchMode`, `dateFrom`, `dateTo`, or `page` to backend, bypasses the backend `/export-csv` endpoint, and assumes `type === 'receipt' \|\| type === 'welcome'` means `Server API (1x Auto)` when `dispatchMode` is missing. |
| **MGR-33.5** | **LOW** | [ManagerCommunicationWhatsappLogsPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_logs/components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsPage.tsx) | **Fragmented Messaging UX (`M8` Merge Hub):** Keeping `WhatsApp Logs` (#33), `Templates` (#34), and `Notification Center`'s `Notification History` tab separate duplicates table/export/filter UI (`M8` consolidation target). |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 33.Ran locate Manager and Admin templates files
Ran curl live Manager templates API
Ran list manager communication directories
Ran list Manager communication_whatsapp_templates files
Analyzed ManagerCommunicationWhatsappTemplatesPreviewConstants.ts:L1-94
Analyzed ManagerCommunicationWhatsappTemplatesTestModal.tsx:L1-100
Analyzed ManagerCommunicationWhatsappTemplatesPage.tsx:L1-100
Analyzed manager-communication-whatsapp-templates-command.controller.ts:L1-100
Analyzed manager-communication-whatsapp-templates.repository.ts:L1-100
Ran curl live Manager whatsapp-templates API
Analyzed manager-communication-whatsapp-templates.repository.ts:L101-170
Analyzed ManagerCommunicationWhatsappTemplatesPage.tsx:L101-218
Analyzed ManagerCommunicationWhatsappTemplatesPreviewHelpers.ts:L1-71
Editing MANAGER_TESTING_BUGS_TRACKER.md
Editing MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Analyzed MANAGER_TESTING_BUGS_TRACKER.md:L73-85
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 34: `34 WhatsApp Templates` (`manager_communication/communication_whatsapp_templates`)

**Verdict:** **5 bugs found (`2 Critical`, `2 High`, `1 Low / UI Complexity`)** across library-wide template mutation without branch isolation, fake `Send Test` queueing, hardcoded sample personas (`Rahul Sharma`, `Central Study Hub - Branch 1`), and duplicate header/editor buttons.  
**UI Complexity / Merge Decision:** **Merge → `M8` (`33 WhatsApp Logs` Tab 2: `Message Templates`)** — consolidates delivery audit logs and message templates into one Messaging Hub while eliminating the duplicate `Send Test` / `Save Template` controls.

---

### Live Screenshot, API & Database Verification (`library_os_master`)
- **Screenshot:** [media_1798314110539_1c28132d.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798314110539_1c28132d.png) (`/manager/communication/templates` → `TRIGGER CONDITIONS (7)`, duplicate `Send Test` & `Save Template`, preview renders `Rahul Sharma` / `Central Study Hub - Branch 1`)
- **Live API (`GET /api/v1/manager/communication/whatsapp-templates?limit=100`):** `200 OK`, returns all `7` templates (`absentee`, `fee_reminder`, `notice`, `receipt`, `ptp`, `renewal`, `welcome`, each `revision: 0`).
- **Live DB (`public.admin_whatsapp_templates`):** Keyed strictly by `library_id` (no `branch_id` column).

---

### Detailed Findings

| ID | Severity | Component / File | Finding & Evidence |
| :--- | :--- | :--- | :--- |
| **MGR-34.1** | **CRITICAL** | [manager-communication-whatsapp-templates.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.ts#L41-L68) / [manager-communication-whatsapp-templates-command.controller.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-controllers/manager-communication-whatsapp-templates-command.controller.ts#L60-L82) / [ManagerCommunicationWhatsappTemplatesPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesPage.tsx#L101-L106) | **Single-branch Manager overwrites Library-Wide Admin templates & `expectedRevision` omitted:** `admin_whatsapp_templates` has no `branch_id` column, yet `BRANCH_MANAGER` can `PATCH /:id` and overwrite `AUTO_API_SINGLE` (`welcome`, `receipt`) and reminder templates globally for Admin and all branches. Meanwhile `handleSave` omits `expectedRevision`, bypassing optimistic locking (`repository.ts#L53`), and backend saves broken/unknown `{tokens}` without validating required placeholders. |
| **MGR-34.2** | **CRITICAL** | [manager-communication-whatsapp-templates.repository.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-communication/communication-whatsapp-templates/whatsapp-templates-repositories/manager-communication-whatsapp-templates.repository.ts#L129-L145) vs [ManagerCommunicationWhatsappLogsApiSchema.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_logs/schemas/ManagerCommunicationWhatsappLogsApiSchema.ts#L22-L26) | **Fake `Send Test` queueing (`TEST_TEMPLATE` coerced to `'notice'` in WhatsApp Logs):** `sendTestMessage` inserts a `'QUEUED'` / `'TEST_TEMPLATE'` row into `admin_whatsapp_logs` without executing any actual WhatsApp or `wa.me` send (while [ManagerCommunicationWhatsappTemplatesPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesPage.tsx#L132) toasts success). Screen 33 (`WhatsApp Logs`) doesn't recognize `'TEST_TEMPLATE'` and coerces it into `'notice'` (`Notice Broadcast`) with no `QUEUED` KPI card. |
| **MGR-34.3** | **HIGH** | [ManagerCommunicationWhatsappTemplatesPreviewConstants.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_templates/constants/ManagerCommunicationWhatsappTemplatesPreviewConstants.ts#L9-L55) & [ManagerCommunicationWhatsappTemplatesPreviewHelpers.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_templates/utils/ManagerCommunicationWhatsappTemplatesPreviewHelpers.ts#L59-L67) | **Hardcoded fake personas (`Rahul Sharma`, `Central Study Hub - Branch 1`) in Variable Preview & `Send Test`:** Both Live Variable Preview (`Rahul Sharma ₹1,000`, `Priya Patel ₹1,500`, `Vikramaditya C. Rao ₹2,400`, `Seat S-03 (Hall A)`) and `renderDefaultTemplatePreview` (sent in `Send Test`!) use hardcoded placeholder names instead of logged-in library/branch metadata (`Central Library — lahartara branch`). |
| **MGR-34.4** | **HIGH** | [ManagerCommunicationWhatsappTemplatesPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesPage.tsx#L101-L135) | **No `Reset to Default`, stale cross-module caches (`Notification Center` & `WhatsApp Logs`), & no placeholder save guard:** Users cannot revert edited templates to Admin defaults, and saving/testing does not invalidate Screen 32 (`quick-templates`) or Screen 33 (`whatsapp-logs`) caches. |
| **MGR-34.5** | **LOW** | [ManagerCommunicationWhatsappTemplatesPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_communication/communication_whatsapp_templates/components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesPage.tsx#L162-L193) | **Duplicate `Send Test` & `Save Template` buttons + `M8` fragmentation:** Both the Page Header and the Message Editor card display identical `Send Test` and `Save Template` buttons simultaneously ([media_1798314110539_1c28132d.png](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/.user_uploaded/media_1798314110539_1c28132d.png)). |

---

Both [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md) and the artifact [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md) are updated with Screen 34.Ran find help and support files
Ran inspect support tables and outbox events
Ran list help support source files
Ran inspect support and notices DB tables
Ran list manager help support source files
Ran inspect records table and admin notices · Exited with code 1
Ran list api components and services
Analyzed manager_settings_help_support.url_config.ts:L1-12
Analyzed manager-settings-help-support-query.controller.ts:L1-100
Analyzed manager-settings-help-support-command.controller.ts:L1-83
Analyzed manager-settings-help-support-queries.helper.ts:L1-90
Analyzed manager-settings-help-support-query.controller.ts:L90-124
Analyzed manager-settings-help-support.service.ts:L1-100
Analyzed manager-settings-help-support.repository.ts:L1-100
Analyzed manager-settings-help-support-sync.helper.ts:L1-72
Analyzed manager-settings-help-support.dto.ts:L1-71
Analyzed manager-settings-help-support.repository.ts:L101-137
Analyzed manager-settings-help-support.service.ts:L101-238
Analyzed ManagerSettingsHelpSupportPage.tsx:L1-100
Analyzed ManagerSettingsHelpSupportTabs.tsx:L1-44
Analyzed ManagerSettingsHelpSupportAnnouncements.tsx:L1-100
Analyzed ManagerSettingsHelpSupportPage.tsx:L101-291
Analyzed ManagerSettingsHelpSupportTicketForm.tsx:L1-100
Analyzed ManagerSettingsHelpSupportTicketDetailModal.tsx:L1-100
Analyzed useManagerSettingsHelpSupportPageState.ts:L1-100
Analyzed manager_settings_help_support.api.ts:L1-100
Analyzed ManagerSettingsHelpSupportTicketForm.tsx:L101-211
Analyzed useManagerSettingsHelpSupportTicketSubmit.ts:L1-100
Analyzed ManagerSettingsHelpSupportApiSchema.ts:L1-100
Analyzed ManagerSettingsHelpSupportConstants.ts:L1-8
Analyzed ManagerSettingsHelpSupportTicketsTable.tsx:L1-100
Analyzed ManagerSettingsHelpSupportApiSchema.ts:L100-124
Analyzed ManagerSettingsHelpSupportTicketDraftSchema.ts:L1-11
Analyzed ManagerSettingsHelpSupportTicketsToolbar.tsx:L1-100
Analyzed ManagerSettingsHelpSupportTicketsTable.tsx:L170-269
Ran search support table and probe usage
Analyzed ManagerSettingsHelpSupportTicketsToolbar.tsx:L101-188
Analyzed ManagerSettingsHelpSupportAnnouncements.tsx:L101-134
Analyzed manager-core.module.ts:L1-55
Analyzed admin-settings-support-read.repository.ts:L1-100
Ran curl live manager help support endpoints
Ran check probe wiring and two-way sync
Analyzed ManagerSettingsHelpSupportAttachmentField.tsx:L1-100
Analyzed ManagerSettingsHelpSupportTicketDetailModal.tsx:L90-100
Analyzed useManagerSettingsHelpSupportPageState.ts:L90-100
Analyzed admin-settings-support-write.repository.ts:L1-100
Analyzed main.ts:L105-145
Analyzed ManagerSettingsHelpSupportTicketDetailModal.tsx:L95-119
Analyzed ManagerSettingsHelpSupportFormatting.ts:L1-52
Analyzed manager_settings_help_support_domain_en.json:L1-100
Ran check superadmin ticket sync and notices
Ran check outbox workers and superadmin sync
Ran check VPS outbox env setting
Analyzed admin-settings-support-read.repository.ts:L100
Analyzed ManagerSettingsHelpSupportTicketsTable.tsx:L90-120
Ran check outbox env and superadmin sync
Analyzed ManagerSettingsHelpSupportTypes.ts:L1-41
Analyzing superadmin-support-tickets-sync.helper.ts:L1-100
Analyzing AdminSettingsSupportTicketForm.tsx:L1-100
Analyzed admin_settings_support.url_config.ts:L1-13
Ran check outbox default and superadmin repos · Exited with code 1
Ran check superadmin sync to admin_support_tickets
Analyzed ManagerSettingsHelpSupportDateFormatting.ts:L1-13
Analyzed superadmin-support-tickets-tenant-sync.helpers.ts:L1-74
Ran check outbox config and navigation gating
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 35: `35 Help & Support`

Updated both trackers:
- [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- [Artifact MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md)

---

### Live VPS & DB Verification (`89.251.29.42` / `library_os_master`)
- `GET /api/v1/manager/settings/help-support/tickets` → **`200 OK`** (`data: []`, `meta.total: 0`, `limit: 50`; matches `public.admin_support_tickets` = `0` rows, `public.superadmin_support_tickets_records` = `0` rows).
- `GET /api/v1/manager/settings/help-support/announcements` → **`200 OK`** (`meta.total: 1`), returned local branch notice **`"Winter Exam Extended Study Hours"`** from `public.admin_notices` (while `public.superadmin_communication_notices_records` = `0` rows).
- `GET /api/v1/manager/settings/help-support/system-status` → **`200 OK`**, `databaseConnected: true`, `Redis Cache & Distributed Lock: OPERATIONAL`, **`Outbox Relay Workers: DEGRADED`** (matches live screenshot; `public.outbox_events` holds **`410` `PENDING`** rows because `OUTBOX_ENABLED` is not set in `/var/www/temp_test/backend/.env`).

---

### Bugs & Cross-Portal Conflicts Found (6 Bugs: 2 Critical, 2 High, 1 Medium, 1 Low)

1. **[Critical] `MGR-35-01` — `Software Announcements` queries local `admin_notices` instead of Superadmin broadcasts (duplicating Screen 32)**
   - **Code & Live Proof:** [listManagerAnnouncementsHelper](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-queries.helper.ts#L19-L41) reads `public.admin_notices` (where `superadmin_notice_id IS NULL OR channels @> '["IN_APP"]'`), returning `"Winter Exam Extended Study Hours"` (branch notice already belonging in Screen 32 `Notification Center`).
   - **Cross-Portal Conflict:** Admin's equivalent [AdminSettingsSupportReadRepository.listAnnouncements](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-read.repository.ts#L78-L99) reads `public.superadmin_communication_notices_records`. Unless mirrored into `admin_notices`, Superadmin software announcements never show here, while local branch notices falsely render under `"Software Announcements"`.

2. **[Critical] `MGR-35-02` — No Manager reply, close/reopen status action, `Urgent` priority, or attachment view/download**
   - **Admin vs Manager Gap:** Admin's [admin_settings_support.url_config.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_admin/admin_settings/settings_support/config/admin_settings_support.url_config.ts#L4-L13) provides `REPLY` (`/reply`), `STATUS` (`/status`), and `DOWNLOAD_ATTACHMENT`. Manager's [ManagerSettingsHelpSupportCommandController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-controllers/manager-settings-help-support-command.controller.ts#L50-L82) has **no** reply or status endpoints, and [sanitizeManagerTicketRow](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-sync.helper.ts#L10-L71) only keeps `'tenant_admin' | 'support_agent' | 'system'` messages.
   - **Attachment Orphaned on Read:** Backend exposes `GET /tickets/:id/attachment` ([ManagerSettingsHelpSupportQueryController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-controllers/manager-settings-help-support-query.controller.ts#L78-L97)), yet [ManagerSettingsHelpSupportTicketsListSchema](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/schemas/ManagerSettingsHelpSupportApiSchema.ts#L71-L86) drops `attachmentName`/`attachmentMime`/`attachmentSizeBytes`, and [ManagerSettingsHelpSupportTicketDetailModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTicketDetailModal.tsx#L1-L119) is read-only with no download link, no reply box, and no close/reopen button.
   - **Missing `Urgent` Option:** [ManagerSettingsHelpSupportTicketForm.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_forms/ManagerSettingsHelpSupportTicketForm.tsx#L105-L108) only allows `Low | Medium | High`, even though `admin_support_tickets_priority_enum` and Superadmin both support `URGENT`/`Urgent`.

3. **[High] `MGR-35-03` — Live VPS `Outbox Relay Workers: DEGRADED` (`410 PENDING` events) & misleading green banner**
   - [main.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/main.ts#L124) computes `outboxWorkersActive: Boolean(c.outbox.enabled && worker && adminWorker && authWorker)`. Because `OUTBOX_ENABLED` is unset in `/var/www/temp_test/backend/.env`, no outbox relay workers run and **`410` `PENDING` rows** sit undispatched in `public.outbox_events`.
   - Meanwhile, [ManagerSettingsHelpSupportPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportPage.tsx#L168-L174) shows `Platform Status: OPERATIONAL` in green based solely on `systemStatus.databaseConnected`, even while `Outbox Relay Workers` is `DEGRADED`.

4. **[High] `MGR-35-04` — Ticket create vs filter/Admin-sync mismatches, `limit=50` cap, & `libraryId`→`branchId` bug**
   - [ManagerSettingsHelpSupportRepository.createTicket](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support.repository.ts#L110-L113) writes `ticketCode` (`TKT-...`) into `superadmin_support_tickets_records.contact` instead of library email/phone like [AdminSettingsSupportWriteRepository](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-write.repository.ts#L51-L65) (`SUP-...`, `contact_email/contact_phone`), and [attachManagerTicketFileHelper](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-queries.helper.ts#L66-L70) overwrites `attachments_list` rather than appending.
   - [ManagerSettingsHelpSupportTicketsToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTicketsToolbar.tsx#L131-L143) mixes form values (`billing`, `technical`, `feature`, `account`, `general`) with `Finance`, `Facility`, `Hardware`, which exact `.toLowerCase()` filtering fails to match against Superadmin-normalized or Admin-created categories (`Technical issue`, `Billing issue`, `GENERAL`, `OTHER`).
   - [manager_settings_help_support.api.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api.ts#L28-L50) fetches tickets & announcements without pagination params (capped at backend default `50`).
   - [useManagerSettingsHelpSupportTicketSubmit.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/hooks/useManagerSettingsHelpSupportTicketSubmit.ts#L28) sends `...(libraryId ? { branchId: libraryId } : {})` (passing `libraryId` as `branchId`).

5. **[Medium] `MGR-35-05` — False `"Submission is disabled"` subtitle, missing loading indicator, & dead tab state**
   - [ManagerSettingsHelpSupportPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportPage.tsx#L254) renders `draft_the_issue_details_below_submission_is_disabled_unt_ab6ecc` from [manager_settings_help_support_domain_en.json](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/locales/manager_settings_help_support_domain_en.json#L34): `"Draft the issue details below. Submission is disabled until the host support-ticket contract is supplied."`
   - `isLoading` from [useManagerHelpSupportPageState](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/hooks/useManagerSettingsHelpSupportPageState.ts#L85-L95) is never rendered (`0 Tickets` flashes while loading), and dead tab types/state for `'Help Center'`, `'Documentation'`, `'System Status'` remain in [ManagerSettingsHelpSupportTypes.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes.ts#L3-L5).

6. **[Low] `MGR-35-06` — Raw lowercase category values & incomplete CSV export**
   - [ManagerSettingsHelpSupportTicketsTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTicketsTable.tsx#L204-L209) only maps `'Finance'`/`'General'`, leaving `billing`, `technical`, `feature` displayed in raw lowercase; `handleExportCsv` omits `Description`, `Replies Count`, `Resolution Notes`, and `Attachment Name`.

---

### UI Complexity / Merge Verdict
- **Keep (`Help & Support`) — Clean up Announcement Source & Dead State:** Support tickets + SaaS health telemetry belong here, while branch `admin_notices` already belong strictly to Screen 32 `Notification Center`. Switch `/announcements` to read `superadmin_communication_notices_records` (matching Admin), add Manager reply + attachment preview/download to match Admin, and strip the leftover dead Documentation/Help Center state.Ran find help and support files
Ran inspect support tables and outbox events
Ran list help support source files
Ran inspect support and notices DB tables
Ran list manager help support source files
Ran inspect records table and admin notices · Exited with code 1
Ran list api components and services
Analyzed manager_settings_help_support.url_config.ts:L1-12
Analyzed manager-settings-help-support-query.controller.ts:L1-100
Analyzed manager-settings-help-support-command.controller.ts:L1-83
Analyzed manager-settings-help-support-queries.helper.ts:L1-90
Analyzed manager-settings-help-support-query.controller.ts:L90-124
Analyzed manager-settings-help-support.service.ts:L1-100
Analyzed manager-settings-help-support.repository.ts:L1-100
Analyzed manager-settings-help-support-sync.helper.ts:L1-72
Analyzed manager-settings-help-support.dto.ts:L1-71
Analyzed manager-settings-help-support.repository.ts:L101-137
Analyzed manager-settings-help-support.service.ts:L101-238
Analyzed ManagerSettingsHelpSupportPage.tsx:L1-100
Analyzed ManagerSettingsHelpSupportTabs.tsx:L1-44
Analyzed ManagerSettingsHelpSupportAnnouncements.tsx:L1-100
Analyzed ManagerSettingsHelpSupportPage.tsx:L101-291
Analyzed ManagerSettingsHelpSupportTicketForm.tsx:L1-100
Analyzed ManagerSettingsHelpSupportTicketDetailModal.tsx:L1-100
Analyzed useManagerSettingsHelpSupportPageState.ts:L1-100
Analyzed manager_settings_help_support.api.ts:L1-100
Analyzed ManagerSettingsHelpSupportTicketForm.tsx:L101-211
Analyzed useManagerSettingsHelpSupportTicketSubmit.ts:L1-100
Analyzed ManagerSettingsHelpSupportApiSchema.ts:L1-100
Analyzed ManagerSettingsHelpSupportConstants.ts:L1-8
Analyzed ManagerSettingsHelpSupportTicketsTable.tsx:L1-100
Analyzed ManagerSettingsHelpSupportApiSchema.ts:L100-124
Analyzed ManagerSettingsHelpSupportTicketDraftSchema.ts:L1-11
Analyzed ManagerSettingsHelpSupportTicketsToolbar.tsx:L1-100
Analyzed ManagerSettingsHelpSupportTicketsTable.tsx:L170-269
Ran search support table and probe usage
Analyzed ManagerSettingsHelpSupportTicketsToolbar.tsx:L101-188
Analyzed ManagerSettingsHelpSupportAnnouncements.tsx:L101-134
Analyzed manager-core.module.ts:L1-55
Analyzed admin-settings-support-read.repository.ts:L1-100
Ran curl live manager help support endpoints
Ran check probe wiring and two-way sync
Analyzed ManagerSettingsHelpSupportAttachmentField.tsx:L1-100
Analyzed ManagerSettingsHelpSupportTicketDetailModal.tsx:L90-100
Analyzed useManagerSettingsHelpSupportPageState.ts:L90-100
Analyzed admin-settings-support-write.repository.ts:L1-100
Analyzed main.ts:L105-145
Analyzed ManagerSettingsHelpSupportTicketDetailModal.tsx:L95-119
Analyzed ManagerSettingsHelpSupportFormatting.ts:L1-52
Analyzed manager_settings_help_support_domain_en.json:L1-100
Ran check superadmin ticket sync and notices
Ran check outbox workers and superadmin sync
Ran check VPS outbox env setting
Analyzed admin-settings-support-read.repository.ts:L100
Analyzed ManagerSettingsHelpSupportTicketsTable.tsx:L90-120
Ran check outbox env and superadmin sync
Analyzed ManagerSettingsHelpSupportTypes.ts:L1-41
Analyzing superadmin-support-tickets-sync.helper.ts:L1-100
Analyzing AdminSettingsSupportTicketForm.tsx:L1-100
Analyzed admin_settings_support.url_config.ts:L1-13
Ran check outbox default and superadmin repos · Exited with code 1
Ran check superadmin sync to admin_support_tickets
Analyzed ManagerSettingsHelpSupportDateFormatting.ts:L1-13
Analyzed superadmin-support-tickets-tenant-sync.helpers.ts:L1-74
Ran check outbox config and navigation gating
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 35: `35 Help & Support`

Updated both trackers:
- [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- [Artifact MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md)

---

### Live VPS & DB Verification (`89.251.29.42` / `library_os_master`)
- `GET /api/v1/manager/settings/help-support/tickets` → **`200 OK`** (`data: []`, `meta.total: 0`, `limit: 50`; matches `public.admin_support_tickets` = `0` rows, `public.superadmin_support_tickets_records` = `0` rows).
- `GET /api/v1/manager/settings/help-support/announcements` → **`200 OK`** (`meta.total: 1`), returned local branch notice **`"Winter Exam Extended Study Hours"`** from `public.admin_notices` (while `public.superadmin_communication_notices_records` = `0` rows).
- `GET /api/v1/manager/settings/help-support/system-status` → **`200 OK`**, `databaseConnected: true`, `Redis Cache & Distributed Lock: OPERATIONAL`, **`Outbox Relay Workers: DEGRADED`** (matches live screenshot; `public.outbox_events` holds **`410` `PENDING`** rows because `OUTBOX_ENABLED` is not set in `/var/www/temp_test/backend/.env`).

---

### Bugs & Cross-Portal Conflicts Found (6 Bugs: 2 Critical, 2 High, 1 Medium, 1 Low)

1. **[Critical] `MGR-35-01` — `Software Announcements` queries local `admin_notices` instead of Superadmin broadcasts (duplicating Screen 32)**
   - **Code & Live Proof:** [listManagerAnnouncementsHelper](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-queries.helper.ts#L19-L41) reads `public.admin_notices` (where `superadmin_notice_id IS NULL OR channels @> '["IN_APP"]'`), returning `"Winter Exam Extended Study Hours"` (branch notice already belonging in Screen 32 `Notification Center`).
   - **Cross-Portal Conflict:** Admin's equivalent [AdminSettingsSupportReadRepository.listAnnouncements](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-read.repository.ts#L78-L99) reads `public.superadmin_communication_notices_records`. Unless mirrored into `admin_notices`, Superadmin software announcements never show here, while local branch notices falsely render under `"Software Announcements"`.

2. **[Critical] `MGR-35-02` — No Manager reply, close/reopen status action, `Urgent` priority, or attachment view/download**
   - **Admin vs Manager Gap:** Admin's [admin_settings_support.url_config.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_admin/admin_settings/settings_support/config/admin_settings_support.url_config.ts#L4-L13) provides `REPLY` (`/reply`), `STATUS` (`/status`), and `DOWNLOAD_ATTACHMENT`. Manager's [ManagerSettingsHelpSupportCommandController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-controllers/manager-settings-help-support-command.controller.ts#L50-L82) has **no** reply or status endpoints, and [sanitizeManagerTicketRow](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-sync.helper.ts#L10-L71) only keeps `'tenant_admin' | 'support_agent' | 'system'` messages.
   - **Attachment Orphaned on Read:** Backend exposes `GET /tickets/:id/attachment` ([ManagerSettingsHelpSupportQueryController](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-controllers/manager-settings-help-support-query.controller.ts#L78-L97)), yet [ManagerSettingsHelpSupportTicketsListSchema](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/schemas/ManagerSettingsHelpSupportApiSchema.ts#L71-L86) drops `attachmentName`/`attachmentMime`/`attachmentSizeBytes`, and [ManagerSettingsHelpSupportTicketDetailModal.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTicketDetailModal.tsx#L1-L119) is read-only with no download link, no reply box, and no close/reopen button.
   - **Missing `Urgent` Option:** [ManagerSettingsHelpSupportTicketForm.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_forms/ManagerSettingsHelpSupportTicketForm.tsx#L105-L108) only allows `Low | Medium | High`, even though `admin_support_tickets_priority_enum` and Superadmin both support `URGENT`/`Urgent`.

3. **[High] `MGR-35-03` — Live VPS `Outbox Relay Workers: DEGRADED` (`410 PENDING` events) & misleading green banner**
   - [main.ts](file:///home/pawan/Desktop/library_software/temp_test/backend/src/main.ts#L124) computes `outboxWorkersActive: Boolean(c.outbox.enabled && worker && adminWorker && authWorker)`. Because `OUTBOX_ENABLED` is unset in `/var/www/temp_test/backend/.env`, no outbox relay workers run and **`410` `PENDING` rows** sit undispatched in `public.outbox_events`.
   - Meanwhile, [ManagerSettingsHelpSupportPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportPage.tsx#L168-L174) shows `Platform Status: OPERATIONAL` in green based solely on `systemStatus.databaseConnected`, even while `Outbox Relay Workers` is `DEGRADED`.

4. **[High] `MGR-35-04` — Ticket create vs filter/Admin-sync mismatches, `limit=50` cap, & `libraryId`→`branchId` bug**
   - [ManagerSettingsHelpSupportRepository.createTicket](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support.repository.ts#L110-L113) writes `ticketCode` (`TKT-...`) into `superadmin_support_tickets_records.contact` instead of library email/phone like [AdminSettingsSupportWriteRepository](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-admin/admin-modules/admin-settings/settings-support/support-repositories/admin-settings-support-write.repository.ts#L51-L65) (`SUP-...`, `contact_email/contact_phone`), and [attachManagerTicketFileHelper](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-help-support/help-support-repositories/manager-settings-help-support-queries.helper.ts#L66-L70) overwrites `attachments_list` rather than appending.
   - [ManagerSettingsHelpSupportTicketsToolbar.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTicketsToolbar.tsx#L131-L143) mixes form values (`billing`, `technical`, `feature`, `account`, `general`) with `Finance`, `Facility`, `Hardware`, which exact `.toLowerCase()` filtering fails to match against Superadmin-normalized or Admin-created categories (`Technical issue`, `Billing issue`, `GENERAL`, `OTHER`).
   - [manager_settings_help_support.api.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/api/manager_settings_help_support.api.ts#L28-L50) fetches tickets & announcements without pagination params (capped at backend default `50`).
   - [useManagerSettingsHelpSupportTicketSubmit.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/hooks/useManagerSettingsHelpSupportTicketSubmit.ts#L28) sends `...(libraryId ? { branchId: libraryId } : {})` (passing `libraryId` as `branchId`).

5. **[Medium] `MGR-35-05` — False `"Submission is disabled"` subtitle, missing loading indicator, & dead tab state**
   - [ManagerSettingsHelpSupportPage.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportPage.tsx#L254) renders `draft_the_issue_details_below_submission_is_disabled_unt_ab6ecc` from [manager_settings_help_support_domain_en.json](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/locales/manager_settings_help_support_domain_en.json#L34): `"Draft the issue details below. Submission is disabled until the host support-ticket contract is supplied."`
   - `isLoading` from [useManagerHelpSupportPageState](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/hooks/useManagerSettingsHelpSupportPageState.ts#L85-L95) is never rendered (`0 Tickets` flashes while loading), and dead tab types/state for `'Help Center'`, `'Documentation'`, `'System Status'` remain in [ManagerSettingsHelpSupportTypes.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/types/ManagerSettingsHelpSupportTypes.ts#L3-L5).

6. **[Low] `MGR-35-06` — Raw lowercase category values & incomplete CSV export**
   - [ManagerSettingsHelpSupportTicketsTable.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_help_support/components/manager_settings_help_support_views/ManagerSettingsHelpSupportTicketsTable.tsx#L204-L209) only maps `'Finance'`/`'General'`, leaving `billing`, `technical`, `feature` displayed in raw lowercase; `handleExportCsv` omits `Description`, `Replies Count`, `Resolution Notes`, and `Attachment Name`.

---

### UI Complexity / Merge Verdict
- **Keep (`Help & Support`) — Clean up Announcement Source & Dead State:** Support tickets + SaaS health telemetry belong here, while branch `admin_notices` already belong strictly to Screen 32 `Notification Center`. Switch `/announcements` to read `superadmin_communication_notices_records` (matching Admin), add Manager reply + attachment preview/download to match Admin, and strip the leftover dead Documentation/Help Center state.Ran list security settings source files
Ran inspect security tables and tokens · Exited with code 1
Ran list backend security files
Ran inspect security DB and endpoints
Analyzed manager_settings_security.url_config.ts:L1-17
Analyzed useManagerSettingsSecurityData.ts:L1-100
Analyzed ManagerSettingsSecurityMain.tsx:L1-100
Analyzed manager-settings-security-query.controller.ts:L1-63
Analyzed manager-settings-security-command.controller.ts:L1-100
Analyzed manager-settings-security.service.ts:L1-120
Analyzed manager-settings-security-read.repository.ts:L1-120
Analyzed manager-settings-security.repository.ts:L1-120
Analyzed manager_settings_security.api.ts:L1-100
Analyzed useManagerSettingsSecurityMutations.ts:L1-97
Analyzed manager-settings-security-read.repository.ts:L121-182
Analyzed ManagerSettingsSecurityTwoFactorPanel.tsx:L1-100
Analyzed admin_settings_security.url_config.ts:L1-20
Analyzed ManagerSettingsSecurityTwoFactorPanel.tsx:L101-265
Analyzed ManagerSettingsSecurityTwoFactorSetup.tsx:L1-100
Analyzed ManagerSettingsSecurityActiveSessionsPanel.tsx:L1-100
Analyzed ManagerSettingsSecurityLoginHistoryPanel.tsx:L1-100
Analyzed manager-settings-security-mfa.helper.ts:L1-68
Analyzed ManagerSettingsSecurityPasswordForm.tsx:L1-120
Analyzed useManagerSettingsSecurityPassword.ts:L1-70
Analyzed ManagerSettingsSecurityApiSchema.ts:L1-22
Analyzed ManagerSettingsSecurityHeader.tsx:L1-80
Analyzed manager-settings-security.repository.ts:L121-172
Analyzed manager-settings-security.service.ts:L115-142
Analyzed ManagerSettingsSecuritySchema.ts:L1-32
Analyzed ManagerSettingsSecurityActiveSessionsPanel.tsx:L101-221
Analyzed ManagerSettingsSecurityLoginHistoryPanel.tsx:L101-241
Ran check login attempts and security policy DB
Analyzed ManagerSettingsSecurityPasswordForm.tsx:L121-220
Analyzed manager-settings-security-guard.helper.ts:L1-90
Analyzed useManagerSettingsSecurityData.ts:L90-100
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md
Edited MANAGER_TESTING_BUGS_TRACKER.md

### Deep Audit — Manager Screen 37: `37 Security Settings`

Updated both trackers:
- [MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/Desktop/library_software/MANAGER_TESTING_BUGS_TRACKER.md)
- [Artifact MANAGER_TESTING_BUGS_TRACKER.md](file:///home/pawan/.gemini/antigravity/brain/98250c2d-ab30-4915-b178-63352b55f5d0/MANAGER_TESTING_BUGS_TRACKER.md)

---

### Live VPS & DB Verification (`89.251.29.42` / `library_os_master`)
- `GET /api/v1/manager/settings/security` → **`200 OK`**:
  - `policy`: `{ mfaRequired: false, sessionTimeoutMinutes: 60, maxFailedAttempts: 5, ipAllowlist: [] }`, `recentAlerts: []`
  - `profile`: `{ name: "anand", role: "manager", email: "admin@anand.com", branchName: "lahartara branch", branchCode: "BR-LAH-AA7D", accountCreated: "24 Dec 2026", lastPasswordChanged: "26 Dec 2026" }`
  - `twoFactor`: `{ enabled: false, secretKey: "", qrPayload: "", backupCodesRemaining: 0 }`
  - `activeSessions`: **`50`** items (with `ip: "127.0.0.1"`, `device: "web-public-auth"`, `browser: "Web Browser"`, `os: "Web Client"`, `location: "—"`)
- Separate endpoints `/sessions`, `/login-history`, `/2fa/status` return `404` because all read data comes from `GET /api/v1/manager/settings/security`.
- **PostgreSQL Cross-Check (`admin@anand.com`):**
  - `public.user_sessions`: **`52` total (`50` active & unexpired, `2` revoked, `0` expired)**
  - `public.user_login_attempts`: **`56` rows (`53` `SUCCESS`, `3` `FAILED`)**
  - `public.user_mfa_enrollments`: **`0` rows**; `public.admin_security_policies`: **`0` rows**

---

### Bugs & Cross-Portal Conflicts Found (6 Bugs: 2 Critical, 2 High, 2 Medium)

1. **[Critical] `MGR-37-01` — Two-Factor Authentication (2FA) completely broken (`403 Forbidden`, empty secret/QR, unverified 6-digit code, & fake backup codes)**
   - Live `GET /api/v1/manager/settings/security` returns `twoFactor.secretKey = ""` and `qrPayload = ""` (Manager has no `/mfa/setup`, `/mfa/verify`, or `/mfa/disable` routes — unlike Admin's [admin_settings_security.url_config.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_admin/admin_settings/settings_security/config/admin_settings_security.url_config.ts#L16-L19)).
   - [ManagerSettingsSecurityTwoFactorPanel.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityTwoFactorPanel.tsx#L76-L125) accepts any 6 digits with zero server-side TOTP verification, generates client-only `backupCodes` never saved to Postgres, and triggers [useManagerSettingsSecurityMutations.ts](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_security/hooks/useManagerSettingsSecurityMutations.ts#L28-L41) → `PATCH /api/v1/manager/settings/security` (`{ mfaRequired: enabled }`).
   - [ManagerSettingsSecurityCommandController.updateSecurityPolicy](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-security/security-controllers/manager-settings-security-command.controller.ts#L50-L60) enforces **`@Roles(ManagerRole.ADMIN)`**, so Managers receive **`403 FORBIDDEN`** trying to enable or disable 2FA (and Admin calls mutate the library-wide `admin_security_policies.mfa_required` row!).

2. **[Critical] `MGR-37-02` — `changePassword` leaves all 50 active sessions alive + `mfaRequired` shadows library policy**
   - [ManagerSettingsSecurityService.changePassword](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security.service.ts#L117-L141) updates `public.users.password_hash` and clears auth cache (`invalidateUserAfterCommit`), but **never revokes existing sessions in `public.user_sessions`** (`50` active sessions survive password reset).
   - [readSecurityOverview](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-read.repository.ts#L176) returns `mfaRequired: twoFactor ? twoFactor.enabled : policy.mfaRequired`, overwriting the Admin library-wide policy flag with the user's personal 2FA status, while the Manager UI ignores `policy` and `recentAlerts`.

3. **[High] `MGR-37-03` — `50 Devices Online` & `Login Activity` truncated at `LIMIT 50` + proxy IP/device metadata lost (`127.0.0.1`)**
   - [readSecurityOverview](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-read.repository.ts#L130-L165) hardcodes `LIMIT 50` on `user_sessions` (hiding any sessions > 50 and omitting total count) and [fetchManagerSecuritySettings](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_security/api/manager_settings_security.api.ts#L22-L29) requests `/security` without pagination params, silently truncating live `user_login_attempts` (`56` rows → only `50` returned).
   - Every session and login entry records `ip: "127.0.0.1"`, `device: "web-public-auth"`, `browser: "Web Browser"`, `os: "Web Client"`, `location: "—"`, and [ManagerSettingsSecurityActiveSessionsPanel.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityActiveSessionsPanel.tsx#L105-L185) renders all 50 session cards with no search, filter, or pagination.

4. **[High] `MGR-37-04` — Inaccurate `"Pass changed"` date (`users.updated_at`) & frontend/backend password policy mismatch**
   - Because `public.users` has no `password_changed_at` column, [readSecurityOverview](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-security/security-repositories/manager-settings-security-read.repository.ts#L67-L86) maps `u.updated_at` as `lastPasswordChanged` (`"Pass changed 26 Dec 2026"`), so any `users` row update shifts `"Pass changed"`.
   - Frontend [changePasswordSchema](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_security/schemas/ManagerSettingsSecuritySchema.ts#L5-L12) requires lowercase `[a-z]` and special char `[^A-Za-z0-9]`, while backend [ManagerChangePasswordSchema](file:///home/pawan/Desktop/library_software/temp_test/backend/src/backend-manager/manager-modules/manager-settings/settings-security/security-services/manager-settings-security-guard.helper.ts#L22-L33) skips lowercase and special characters (and ignores `superadmin_password_policies`).

5. **[Medium] `MGR-37-05` — Duplicate `<h1>` WCAG heading violation & missing loading/modal-a11y handling**
   - [ManagerSettingsSecurityMain.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityMain.tsx#L73) renders `<h1>Security & Authentication</h1>` and child [ManagerSettingsSecurityHeader.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityHeader.tsx#L31) renders a second `<h1>`.
   - Confirmation modals in `TwoFactorPanel` (`showDisableModal`) and `ActiveSessionsPanel` (`showLogoutAllModal`) lack `Escape` key dismissal and scroll locking; `useManagerSettingsSecurityData` also does not expose `query.isPending` (`0 Devices Online` flashes before fetch resolves).

6. **[Medium] `MGR-37-06` — `?forcePasswordReset=1` redirects to `/manager` & client-side pagination over capped login history**
   - [ManagerSettingsSecurityPasswordForm.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityPasswordForm.tsx#L91) navigates via `router.replace('/manager')` rather than `/frontend_manager/...`, and [ManagerSettingsSecurityLoginHistoryPanel.tsx](file:///home/pawan/Desktop/library_software/temp_test/frontend/src/app/frontend_manager/manager_settings/settings_security/components/ManagerSettingsSecurityLoginHistoryPanel.tsx#L22-L42) paginates purely on the client over a backend-capped `50`-row snapshot.

---

### UI Complexity / Merge Verdict
- **Keep (`Security Settings`) — Fix 2FA Endpoints, Session Revocation on Password Change, & Pagination:** Clean 4-tab account security module distinct from Admin's tenant-wide policy & fraud-alert controls (`admin_settings/settings_security`). Add proper per-user `/mfa/*` endpoints matching Admin, revoke other sessions on password change, paginate sessions/history cleanly, and fix the duplicate `<h1>`.

---