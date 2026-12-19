# Admin Navigation Shell — Forbidden Patterns

- Do not import business modules, stores, hooks, or `_API` exports from feature submodules inside `navigation_shell`.
- Do not persist auth tokens, passwords, or business entities in `localStorage`, `sessionStorage`, or non-HttpOnly cookies.
- Do not remove `queryClient.clear()` from `AdminBranchProvider.setSelectedBranchId` or `AdminShellHeader.handleSignOut`.
- Do not use rogue `z-[99999]` or arbitrary z-index values outside the approved scale (`z-10`–`z-50`).
- Do not pass empty no-op `onMouseEnter={() => {}}` / `onMouseLeave={() => {}}` handlers.
- Do not generate a fresh `Idempotency-Key` inside retry loops.
