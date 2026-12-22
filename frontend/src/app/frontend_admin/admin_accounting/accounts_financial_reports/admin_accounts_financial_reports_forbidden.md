# Admin Accounts Financial Reports — Forbidden Practices

- **No Cross-Domain / Hardcoded API URLs:** Every API request must use `ADMIN_ACCOUNTS_FINANCIAL_REPORTS_API.FINANCIAL` via `@/lib/api` `apiFetch<T>`. No sibling `url_config` imports or host route constants (`ADMIN_ROUTES.*`).
- **No Unescaped Export / Print Values:** All CSV cells must pass through `escapeFinancialCsvCell`, all Excel metadata/header/label cells through `escapeFinancialExcelCell` (formula neutralization + 5-entity HTML escape), and all print HTML dynamic fields through `escapeFinancialHtml`.
- **No Raw Internal Error Leaks:** Never surface raw `error.message` directly from failed API/network calls without passing through `resolveAdminAccountsFinancialReportsErrorMessage`.
- **No Cross-Scope Stale Data Flash:** Never use unconditional `keepPreviousData`; always gate `placeholderData` by `prevScopeRef` matching `role | libraryId | branchId | userId`.
- **No Mock/Demo Fallbacks in Production:** Production fetches must always hit the verified backend endpoint; fixtures stay isolated under `mocks/` and `tests/`.
- **No Invalid Tailwind v3 Tokens:** Avoid `text-badge`, `text-caption`, `text-body`, `text-section-title`, `border-border-input`, `focus-visible:ring-focus-ring`, `focus-visible:ring-primary`, `bg-surface-elevated`, and `text-muted`.
- **No Wildcard Ambient Stubs:** `contracts/host-stubs.d.ts` must declare exact 1:1 module signatures only.
- **No Line-Limit Violations:** `.tsx` components ≤ 300 lines, hooks ≤ 150 lines, utils ≤ 120 lines, api/types ≤ 200 lines.
