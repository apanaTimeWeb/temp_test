# Admin Communication Notices — Forbidden Practices

- **No Cross-Domain / Hardcoded API URLs:** Every API request must use `ADMIN_COMMUNICATION_NOTICES_API` via `@/app/frontend_admin/lib/api` `apiFetch<T>`. No sibling `url_config` imports or host route constants (`ADMIN_ROUTES.*`).
- **No Missing Idempotency Keys / Double Submits:** All `POST`/`PATCH`/`DELETE` mutations must forward per-intent UUIDv4 `Idempotency-Key` and guard against `isPending` re-entry.
- **No Raw Internal Error Leaks:** Never surface raw `err.message`/`error.message` directly; always pass errors through `resolveAdminCommunicationNoticesErrorMessage`.
- **No Cross-Scope Stale Data Flash:** Never use unconditional `keepPreviousData`; always gate `placeholderData` by `prevScopeRef` matching `role | libraryId | branchId | userId`.
- **No Invalid Tailwind v3 Tokens:** Avoid `border-border-input`, `focus-visible:ring-focus-ring`, `focus-visible:ring-primary`, `focus:ring-primary`, `text-badge`, `text-body`, `text-section-title`, `bg-surface-elevated`, and `text-muted`.
- **No Wildcard Ambient Stubs:** `contracts/host-stubs.d.ts` must declare exact 1:1 module signatures only.
- **No Line-Limit Violations:** `.tsx` components ≤ 300 lines, hooks ≤ 150 lines, utils ≤ 120 lines, api/schemas/types ≤ 200 lines.
