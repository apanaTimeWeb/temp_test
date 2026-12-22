# Admin Navigation — Sidebar (`admin_navigation_sidebar`) Forbidden Rules

1. **No Business Logic or Backend API Calls**: This submodule is navigation-only; do not add API fetches, business stores, or sibling business imports.
2. **No Removed Domains or Submodules**: Keep all 11 canonical domains and all 34 unique business submodule entries intact.
3. **No Undefined Tailwind v3 Tokens or Raw Hex Colors**: Never use `focus-visible:ring-primary`, `focus-visible:ring-focus-ring`, or `text-micro`; use `focus-visible:ring-border-focus` and `text-xs`.
4. **No Unsafe Unchecked Indexing**: Guard `split()` results under `noUncheckedIndexedAccess: true` in `AdminNavigationSidebarPathUtils.ts`.
5. **No Detached Focus Restoration**: Guard `previouslyFocusedRef.current?.focus()` with `.isConnected`.
6. **No Test Weakening or Backend Edits**: Keep all existing route/locale/component tests intact and `backend/` read-only.
