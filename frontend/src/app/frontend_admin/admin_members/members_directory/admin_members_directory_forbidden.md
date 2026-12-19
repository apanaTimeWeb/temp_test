# Members Directory — Forbidden Patterns

- **Extra `url_config` exports:** `config/admin_members_directory.url_config.ts` must export strictly `ADMIN_MEMBERS_DIRECTORY_ROUTES` and `ADMIN_MEMBERS_DIRECTORY_API` only.
- **Sibling business imports:** Do not import business components, hooks, mocks, state, types, or utilities from sibling submodules.
- **Silent API error swallowing:** Never return empty arrays on `!res.success` (e.g., `fetchAdminMembersDirectoryOptions`); throw `ApiResponseError` with `errorCode`, `statusCode`, and `requestId`.
- **Raw error leakage:** Never display raw `err.message`, stack traces, or unlocalized backend error codes in toasts; route through `resolveAdminMembersDirectoryErrorMessage()`.
- **Cross-scope cache leaks:** Never use unconditional `keepPreviousData` or omit `libraryId`/`branchId`/`userId`/`role` from TanStack Query scopes.
- **Unescaped export/print HTML:** Never interpolate raw member data into print HTML or Excel XML without full `escapeHtml`/`escapeExcelHtml` + formula-injection neutralization.
- **Hardcoded `/ 100` currency math:** Derive minor-unit decimal precision from `Intl.NumberFormat` currency metadata.
- **Missing Tailwind v3 tokens:** Do not use `admin-dynamic-width-*`, `text-micro`, `text-purple`, `text-primary` (use `text-primary-text`), `text-section-title`, `text-body`, or `focus-visible:ring-primary`.
- **Evidence-based claims:** Do not claim live browser/Playwright/backend runtime verification when runtime checks are waived or unexecuted.
- **Feature preservation:** Do not remove controls, compatibility deep links (`?view=plans`, `?view=renewal`), or existing tests.
