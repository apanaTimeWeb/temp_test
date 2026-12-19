# Admin Navigation — Sidebar (`admin_navigation_sidebar`) Features

## Ownership & Architecture
- Pure UI navigation submodule under `admin_navigation/` (zero backend API calls; `ADMIN_ADMIN_NAVIGATION_SIDEBAR_API.CONTRACT_MISSING = null`).
- Consumes canonical role routes from `navigation_shell/constants/AdminApplicationRoutes.ts` (`ADMIN_ROUTES`) and owns `ADMIN_SIDEBAR_NAV` (11 domains) + `ADMIN_NAVIGATION_GROUPS` (34 unique business submodules).
- Owned locale namespace: `ADMIN_NAVIGATION` (`admin_navigation_sidebar_{en,hi}.json`, `132/132` keys, synced into `admin_merged_{en,hi}.json`).

## Core Features
1. **11 Domain Accordions & 34 Submodules**: Auto-expands active parent domain group on route change; remembers collapsed/expanded toggles.
2. **Module Search**: Real-time localized filtering across group labels, submodule labels, and hrefs with Escape-to-clear, clear button, and empty-state reset.
3. **Collapsed Rail Mode**: Icon-only primary domain links with accessible `title` / `aria-label` tooltips and active-link highlighting.
4. **Accessible Mobile Drawer**: Focus trap (`Tab` / `Shift+Tab`), `Escape` close, body scroll lock, backdrop close button, and `isConnected`-guarded focus restoration.
5. **Path Matching Utilities (`AdminNavigationSidebarPathUtils.ts`)**: Normalizes `/frontend_admin` prefix, strips query/hash/trailing slash (`noUncheckedIndexedAccess`-safe), and accurately computes active submodule, group, and primary link states.

## Known Deferred Items
- Runtime browser checks, multi-viewport visual/zoom checks, and Web Vitals are deferred (`DEFERRED_TO_HOST_RUNTIME`).
- Pre-existing brand text `"LibraryOS"` in `AdminNavigationSidebar.tsx` is preserved per branding protection rule.
