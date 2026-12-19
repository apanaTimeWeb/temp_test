# Admin Assets Register — Forbidden Practices

- **No Cross-Domain / Hardcoded API URLs:** Every API request must use `ADMIN_ASSETS_REGISTER_API` via `@/lib/api` `apiFetch<T>`. No sibling `url_config` imports or host route constants (`ADMIN_ROUTES.*`).
- **No Missing Idempotency Keys / Double Submits:** All `POST`/`PATCH` mutations must forward per-intent UUIDv4 `Idempotency-Key` and guard against `isPending` re-entry.
- **No Unescaped Export / Print Values:** CSV cells must use `escapeAssetsCsvCell`, Excel headers/cells must use `escapeAssetsExcelCell` (formula neutralization + 5-entity HTML escape), and print HTML must use `escapeAssetHtml`.
- **No Raw Internal Error Leaks:** Never surface raw `err.message`/`error.message` directly; always pass errors through `resolveAdminAssetsRegisterErrorMessage`.
- **No Cross-Scope Stale Data Flash:** Never use unconditional `keepPreviousData`; always gate `placeholderData` by `prevListScopeRef`/`prevKpisScopeRef` matching `role | libraryId | branchId | userId`.
- **No Invalid Tailwind v3 Tokens:** Avoid `border-border-input`, `focus-visible:ring-focus-ring`, `focus-visible:ring-primary`, `text-badge`, `text-body`, `text-section-title`, `bg-surface-elevated`, and `text-muted`.
- **No Wildcard Ambient Stubs:** `contracts/host-stubs.d.ts` must declare exact 1:1 module signatures only.
- **No Line-Limit Violations:** `.tsx` components ≤ 300 lines, hooks ≤ 150 lines, utils ≤ 120 lines, api/schemas/types ≤ 200 lines.
