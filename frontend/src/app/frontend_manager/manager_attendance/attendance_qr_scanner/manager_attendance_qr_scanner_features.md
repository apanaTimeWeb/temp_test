---
module_id: manager_attendance_qr_scanner
role: manager
domain: manager_attendance
submodule: attendance_qr_scanner
route: /frontend_manager/manager_attendance/attendance_qr_scanner
api_prefix: /api/v1/manager/attendance/qr-scanner
backend_controllers:
  - ManagerAttendanceQrScannerQueryController
  - ManagerAttendanceQrScannerCommandController
status: audited_live_runtime_waived
---

# manager_attendance_qr_scanner — Features & Architecture Spec

## 1. Identity & Ownership
- Owning Leaf: `src/app/frontend_manager/manager_attendance/attendance_qr_scanner/`
- Domain: `manager_attendance`
- Canonical Route: `/frontend_manager/manager_attendance/attendance_qr_scanner`

## 2. Purpose & User Flows
Reception desk & USB barcode attendance check-in/check-out console, persisted today's gate scan list, early-shift warning with manager override, honest camera-decoder unavailability panel, and locked kiosk mode with optional ephemeral session PIN.

## 3. Navigation & Deep Links
- Entry: `/frontend_manager/manager_attendance/attendance_qr_scanner`
- Supported query params: `?view=`, `?id=`, `?name=`, `?phone=`, `?smartId=`
- Breadcrumb back link: `MANAGER_ATTENDANCE_QR_SCANNER_ROUTES.attendance`

## 4. Strict API Contract (1:1 Backend Ownership)
- `GET /api/v1/manager/attendance/qr-scanner/recent` (`RECENT`, `limit<=100`, `branchId?`, `page?`)
- `POST /api/v1/manager/attendance/qr-scanner/scan` (`SCAN`, requires UUIDv4 `Idempotency-Key`)
- `POST /api/v1/manager/attendance/qr-scanner/verify` (`VERIFY`, requires UUIDv4 `Idempotency-Key`)

## 5. Five Structural Gates
- a. Independent URL: `/frontend_manager/manager_attendance/attendance_qr_scanner`
- b. Independent state/lifecycle: TanStack Query v5 (`recentScans`) + idempotent `scanMutation`.
- c. Counted business source files: 19 (target 5–20, cohesive single workflow).
- d. Independently testable: Isolated Vitest harness + 7-contract `host-stubs.d.ts` + standalone `tsc`.
- e. 1:1 backend lifecycle: Matches `ManagerAttendanceQrScannerQueryController` & `ManagerAttendanceQrScannerCommandController`.

## 6. Idempotency & Mutation Safety
- Every `POST /scan` and `POST /verify` sends `Idempotency-Key` generated via `createIdempotencyKey()`.
- `scanKeyRef` reuses the same key across retries for the same payload intent and rotates on a new intent or after success.
- Buttons disable while `scanMutation.isPending`. No optimistic success for check-in/out.

## 7. Security Fix — Removed Hardcoded Kiosk PIN
- Removed hardcoded `'1234'` unlock PIN check and placeholder leak (`Default: 1234`).
- Kiosk mode now supports an optional ephemeral in-memory session PIN (`min 4 chars`, password input, never persisted or shown). When no session PIN is set, the unlock modal honestly notes no backend PIN contract exists and requests exit confirmation.

## 8. Removed Demo Data & Misleading Labels
- Removed hardcoded `Quick Test: Rahul (LIB-001)` and `Vikas (LIB-005)` buttons from Desk & Kiosk UI.
- Replaced misleading `"Simulate QR Scan"` and `"Gate Hardware Decoder Connected"` labels with honest manual/USB barcode wording matching the camera-unavailable panel.
- Removed fake clock time (`new Date().toLocaleTimeString`) fallback from `mapQrScanToRecentLog`.

## 9. Server Data & Caching
- TanStack Query v5 scoped by `tenantId`, `branchId`, `userId` via `getCurrentUser('manager')`.
- Successful scan invalidates `MANAGER_ATTENDANCE_QR_SCANNER_QUERY_KEYS.all(tenantScope)`.

## 10. Error Handling & Resilience
- `apiFetch` wrapped in `try/catch` normalizing thrown `ApiResponseError`.
- `QrScannerRequestError` + `resolveQrScannerErrorKey` map HTTP status codes to localized EN/HI error keys; raw backend messages are never rendered to users.
- Route `error.tsx` logs via `logger.error` + `reportAdminError`; `SectionErrorBoundary` isolates desk/camera panels.

## 11. Responsive Design
- Mobile-first stacked layout (`grid-cols-1 lg:grid-cols-2`), `min-h-11` touch targets across inputs/buttons/icon triggers, scrollable kiosk overlay.

## 12. Accessibility (A11y)
- `role="dialog"`, `aria-modal="true"`, `useModalScrollLock`, Escape handling, Tab focus trap, and focus restoration on both kiosk overlay (`z-30`) and unlock modal (`z-40`).
- Fixed contrast on kiosk early-warning (`bg-danger-bg` / `text-danger-text`) and success (`bg-success-bg` / `text-success-text`) cards.
- Replaced `⛔` emoji with Lucide `ShieldAlert`.

## 13. Internationalization (EN/HI)
- Namespace `manager.manager_qr_scanner` updated with 100% EN/HI key parity and synced to `src/lib/locales/manager_merged_{en,hi}.json`.

## 14. Security & Privacy
- Zero hardcoded credentials/PINs, zero raw backend error exposure, zero `console.*`, zero `dangerouslySetInnerHTML`/`eval`.

## 15. Line Limits & Naming
- All components <= 300L, hooks <= 150L, utils <= 120L, schemas/types/API <= 200L.

## 16. Host Boundary & Infra Contracts
- `contracts/host-stubs.d.ts` declares exactly 7 approved zero-business host modules.

## 17. Read-Only Host Notes
- `src/lib/api.ts` (read-only) does not set `credentials: 'include'`, `X-CSRF-Token`, or auto `Accept-Language`.

## 18. Styling & Theme Tokens
- Standalone CSS removed completely (`components/manager_attendance_qr_scanner_styles/` deleted); `layout.tsx`, `ManagerAttendanceQrCameraPanel.tsx`, and `ManagerAttendanceQrScannerPage.tsx` migrated to native Tailwind v3 semantic token utilities with zero hardcoded color literals.

## 19. Verification Status
- **2026-12-21 re-audit:**
  - Deleted standalone `ManagerAttendanceQrScannerManager_qr_scanner.css` + dir; migrated layout, camera panel, and page header/breadcrumb to native Tailwind v3 semantic utilities.
  - Mapped `ATTENDANCE.QR_SCAN.*`, `IDEMPOTENCY.*`, `BAD_REQUEST (400)`, and `INVALID_RESPONSE_SCHEMA` in `ManagerAttendanceQrScannerErrorHelpers.ts`, wired `errorCode` from `useManagerAttendanceQrScanner.ts`.
  - Expanded `ManagerAttendanceQrScannerHelpers.test.ts` with domain & idempotency `errorCode` assertions.
- Source audit, forbidden scan, line-limit check, EN/HI parity, Vitest tests, and standalone `tsc` verified.
- Live backend/browser runtime verification: waived by user (`DEFERRED_TO_HOST_RUNTIME`).

## 20. Test Harness
- `tests/harness/bootstrap.ts` and `ManagerAttendanceQrScannerHarness.tsx` support `locale="en"|"hi"` with isolated `QueryClient`.

## 21. Portability
- Zero sibling business imports, zero relative imports, zero barrels. Uses `@/` absolute imports everywhere.

## 22. Deliverables
- Repaired source files, clean CSS, EN/HI locales, 5 canonical mock scenarios, 4 Vitest suites, 7-contract `host-stubs.d.ts`, and updated doc trio.
