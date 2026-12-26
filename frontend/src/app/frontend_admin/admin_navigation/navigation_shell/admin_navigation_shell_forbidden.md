# Admin Navigation — Shell (`navigation_shell`) Forbidden Rules

1. **No Mismatched `apiFetch` Ambient Types**: `apiFetch<T>` returns `Promise<T>`; always type shell API helpers as `apiFetch<ApiResponse<unknown>>`.
2. **No Stale Cache on Branch Switch or Logout**: Always invoke `queryClient?.clear()` on branch change and sign-out.
3. **No Undefined Tailwind v3 Tokens or Raw Hex Colors**: Never use `text-primary`, `text-micro`, `text-caption`, `text-body`, or `focus-visible:ring-primary`; use verified `focus-visible:ring-focus-ring`.
4. **No Detached Focus Restoration**: Guard `previousFocusRef.current?.focus()` with `.isConnected` in `AdminShellLogoutModal`.
5. **No Line-Limit Violations**: Keep `.tsx <= 300` (`AdminShellHeader.tsx` compacted cleanly below 300 lines).
6. **No Test Weakening or Backend Edits**: Preserve all existing shell/brand/locale tests and keep `backend/` read-only.
