# Members Blacklist — Forbidden Patterns

- **Extra `url_config` exports:** `config/admin_members_blacklist.url_config.ts` must export strictly `ADMIN_MEMBERS_BLACKLIST_ROUTES` and `ADMIN_MEMBERS_BLACKLIST_API` only.
- **Sibling business imports:** Do not import business components, hooks, mocks, state, types, or utilities from sibling submodules.
- **Raw error leakage:** Never surface raw `err.message`, stack traces, or backend exception codes in mutation toasts; route through `resolveAdminMembersBlacklistErrorMessage()`.
- **Cross-scope cache leaks:** Never use unconditional `keepPreviousData` or omit `libraryId`/`branchId`/`userId`/`role` from TanStack Query scopes.
- **Unescaped export/print HTML:** Never interpolate record data into print HTML or Excel XML without full 5-entity `escapeBlacklistHtml()` + formula-injection neutralization.
- **Missing Tailwind v3 tokens:** Do not use `text-micro`, `text-purple`, `text-primary` (use `text-primary-text`), `text-section-title`, `text-body`, or `focus-visible:ring-primary`.
- **Evidence-based claims:** Do not claim live browser/Playwright/backend runtime verification when runtime checks are waived or unexecuted.
- **Feature preservation:** Do not remove disciplinary dossier, network-wide ban scope, pardon workflow, print/export, or existing tests.
