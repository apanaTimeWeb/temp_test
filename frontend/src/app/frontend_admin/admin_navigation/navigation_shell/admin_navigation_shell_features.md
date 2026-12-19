---
feature: "admin_navigation_shell"
owner_role: "admin"
module_version: 1
api_contract_source: "verified-api-contract"
last_verified_date: "2026-12-19"
last_verified_commit: "host-unavailable"
documentation_status: "current"
portability_score: "8/8"
---

# Admin Navigation Shell — Feature Map (ALL 22 CANONICAL SECTIONS)

## 1. Scope and Non-Scope (Module Purpose, System Context & Dependencies)
Owns the authenticated Admin application shell: `ThemeProvider`, `AdminQueryProvider` (`QueryClient`), `AdminBranchProvider` (branch scope selection + cache reset on switch), fixed top `AdminShellHeader`, notifications dropdown, profile menu, and `AdminShellLogoutModal`. It does not own business pages or sibling feature logic.

### Feature Ownership & System Context
- **Feature / Role Owner:** Admin Role Shell (`frontend_admin/admin_navigation/navigation_shell`)
- **Backend Controller:** `api/v1/admin/navigation` (`admin-navigation-shell.controller.ts`)
- **Authoritative Endpoints:** `GET branches`, `GET notifications`, `PATCH notifications/mark-all-read`, `PATCH notifications/:id/read`
- **Background / Queued Jobs:** None

### Dependency Manifest
- **State Pattern:** React Context (theme, branch shell) + `QueryClient` cache reset on branch switch and logout
- **UI Primitives:** `lucide-react`, `@/components/ui/*`, `sonner`

### Approved External Dependencies & Expected Host Contract
- `@/lib/api` — `apiFetch<T>`, `createIdempotencyKey`
- `@/lib/auth` — `clearAuthState`, `getCurrentUser`, `revokeSessionBestEffort`
- `@/lib/browserStorage` — `readBrowserStorageItem`, `writeBrowserStorageItem`
- `@/components/ui/*` — zero-business primitives (`Button`, `Select`)

## 2. Screen Inventory & Component Responsibility Map
| Component File | Responsibility |
|---|---|
| `AdminShellRoute.tsx` | Role shell wrapper mounting `ThemeProvider`, `AdminQueryProvider`, `AdminBranchProvider`, sidebar, and header |
| `AdminQueryProvider.tsx` | Creates and owns stable `QueryClient` instance for Admin role |
| `AdminBranchProvider.tsx` | Fetches live branches, persists selected branch preference, clears `QueryClient` on branch switch |
| `AdminShellHeader.tsx` | Top bar with mobile menu button, branch selector, theme toggle, notifications menu, profile menu, logout |
| `AdminShellNotificationsMenu.tsx` | Bell dropdown for unread notifications with mark-read / mark-all-read |
| `AdminShellProfileMenu.tsx` | Profile dropdown linking to profile settings and logout modal |
| `AdminShellLogoutModal.tsx` | Double-confirmation portal modal (`z-30`) for admin sign-out |
| `AdminShellThemeToggle.tsx` | Dark/light theme switch via `next-themes` |

## 3. Navigation Contract & User Flows
- Branch selector updates `AdminBranchContext`, syncs `?branch=`, and executes `queryClient.clear()` before refetching branch-scoped views.
- Sign-out executes `revokeSessionBestEffort('admin')`, `clearAuthState('admin')`, `queryClient.clear()`, and routes to `/public_auth/auth_sign_in`.

## 4. API Contract & UI Data Requirements
| Function | Method | Endpoint | Response |
|---|---|---|---|
| `fetchAdminNavigationBranches` | GET | `/api/v1/admin/navigation/branches` | `ApiResponse<Branch[]>` |
| `fetchAdminNavigationNotifications` | GET | `/api/v1/admin/navigation/notifications` | `ApiResponse<Notification[]>` |
| `markAllAdminNavigationNotificationsRead` | PATCH | `/api/v1/admin/navigation/notifications/mark-all-read` | `ApiResponse<unknown>` |
| `markAdminNavigationNotificationRead` | PATCH | `/api/v1/admin/navigation/notifications/:id/read` | `ApiResponse<unknown>` |

## 5. Query Key Registry & Server State
Uses shell-level `QueryClient` reset (`queryClient.clear()`) on branch switch and sign-out. Dedicated submodule `query_keys.ts` is queued if notifications move to TanStack Query.

## 6. Mutation Inventory & Lifecycle Operations
- `markAllAdminNavigationNotificationsRead(branchId, idempotencyKey)` — `PATCH`, intent-scoped `useRef` UUIDv4 key.
- `markAdminNavigationNotificationRead(id, idempotencyKey)` — `PATCH`, intent-scoped `Map` UUIDv4 key per notification ID.

## 7. Permissions and Role Rules
- Requires authenticated `ADMIN` session; server-side enforcement at `api/v1/admin/navigation`.

## 8. State Ownership & Architecture Flow
`AdminShellRoute` → `AdminQueryProvider` → `AdminBranchProvider` → `AdminShellHeader` / child routes.

## 9. Offline, Loading, Empty, and Error States
Notifications menu shows empty state when list is empty and rolls back optimistic read state with toast error on failure.

## 10. Security and PII Rules (Data Masking & Guards)
Logout clears auth storage and `QueryClient` cache immediately. No tokens persisted in component state.

## 11. Accessibility Requirements (A11y)
Keyboard `Escape` closes menus and logout modal; branch selector uses `min-h-11` and visible `focus-visible:ring-focus-ring`.

## 12. Background Tasks & Realtime Events
None in shell; notifications fetched on mount and branch change.

## 13. Feature Flags & Tenant Settings
Theme persisted via `next-themes`.

## 14. Cache Invalidation & Consistency
`queryClient.clear()` runs on every branch switch and logout event.

## 15. Migration, Rollback & Edge Cases (AI Warnings)
- Never use `z-[99999]` on `AdminShellLogoutModal`; use `z-30`.
- Always pass caller-generated `idempotencyKey` on retry to avoid double mutations.

## 16. Test Coverage Map & Quality Gates
- `tests/AdminShellLocaleContracts.test.tsx`
- `tests/AdminBrandConfig.test.ts`

## 17. Architecture Exceptions (ADRs)
`AdminBranchProvider` uses React Context strictly for stable cross-tree branch shell selection (Rule 5).

## 18. Known Contract Gaps & Bug Log
- `application_infrastructure.css` still contains legacy hex colors and `!important` overrides scheduled for token migration.
- `AdminBranchProvider` reads/writes non-sensitive branch cookie directly (`document.cookie`) for SSR hydration parity; keep free of tokens/PII.

## 19. Rule Compliance Checklist
- [x] `queryClient.clear()` on branch switch (`AdminBranchProvider`) and sign-out (`AdminShellHeader`)
- [x] `z-30` modal scale (`AdminShellLogoutModal`)
- [x] Intent-scoped `idempotencyKey` refs on notification read mutations
- [x] Zero empty handlers on `AdminShellProfileMenu`

## 20. Standalone Run, Mock & Test Harness
- `npm test -- src/app/frontend_admin/admin_navigation/navigation_shell`

## 21. Module Portability & Host Integration Guide
Copy `admin_navigation/navigation_shell`, wire `AdminShellRoute` in role `layout.tsx`, and satisfy `contracts/host-stubs.d.ts`.

## 22. Deliverables & Version History (8/8 Portability Score)
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0.0 | 2026-12-19 | Antigravity | Added canonical doc trio, `contracts/host-stubs.d.ts`, cache clear on logout/branch switch, `z-30` logout modal, intent-scoped idempotency keys |
