# Admin Navigation — Sidebar (`admin_navigation_sidebar`) Features

## Ownership & Architecture
- Pure UI navigation submodule under `admin_navigation/` (zero backend API calls; `ADMIN_ADMIN_NAVIGATION_SIDEBAR_API.CONTRACT_MISSING = null`).
- Consumes canonical role routes from `navigation_shell/constants/AdminApplicationRoutes.ts` (`ADMIN_ROUTES`) and owns `ADMIN_SIDEBAR_NAV` (11 domains) + `ADMIN_NAVIGATION_GROUPS` (34 unique business submodules).
- Owned locale namespace: `ADMIN_NAVIGATION` (`admin_navigation_sidebar_{en,hi}.json`, `136/136` keys, synced into `admin_merged_{en,hi}.json`).

## Core Features
1. **11 Domain Accordions & 34 Submodules**: Auto-expands active parent domain group on route change; remembers collapsed/expanded toggles. All `45/45` route paths (`11` domains + `34` submodules) verified present on disk.
2. **Module Search**: Real-time localized client-side filtering (0 API calls; no network debounce needed) across group labels, submodule labels, and hrefs with Escape-to-clear, clear button, and empty-state reset.
3. **Collapsed Rail Mode**: Icon-only primary domain links with accessible `title` / `aria-label` tooltips, `LOCKED_SUFFIX` badge, and active-link highlighting.
4. **Accessible Mobile Drawer**: Focus trap (`Tab` / `Shift+Tab`), `Escape` close, body scroll lock, backdrop close button, and `isConnected`-guarded focus restoration.
5. **Path Matching Utilities (`AdminNavigationSidebarPathUtils.ts`)**: Normalizes `/frontend_admin` prefix, strips query/hash/trailing slash (`noUncheckedIndexedAccess`-safe), and accurately computes active submodule, group, and primary link states.

## Unit 24 Audit Updates (2026-12-26)
- Converted all physical RTL classes (`ml-0.5`, `right-1`, `ml-auto`) to logical CSS (`ms-0.5`, `end-1`, `ms-auto`).
- Standardized focus rings to verified Tailwind v3.4 `focus-visible:ring-focus-ring` (including search input, clear button, and empty-state clear button).
- Verified `45/45` route paths exist on disk and `136/136` EN/HI locale parity.

## Known Deferred Items
- Runtime browser checks, multi-viewport visual/zoom checks, and Web Vitals are deferred (`DEFERRED_TO_HOST_RUNTIME`).
- Pre-existing brand text `"LibraryOS"` in `AdminNavigationSidebar.tsx` is preserved per branding protection rule.
