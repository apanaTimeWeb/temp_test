# Members Enquiries — Forbidden Patterns

- **Extra `url_config` exports:** `config/admin_members_enquiries.url_config.ts` must export strictly `ADMIN_MEMBERS_ENQUIRIES_ROUTES` and `ADMIN_MEMBERS_ENQUIRIES_API` only.
- **Sibling business imports:** Do not import business components, hooks, mocks, state, types, or utilities from sibling submodules.
- **Raw error leakage:** Never surface raw `err.message`, stack traces, or backend exception codes in mutation toasts; route through `resolveAdminMembersEnquiriesErrorMessage()`.
- **Cross-scope cache leaks:** Never use unconditional `keepPreviousData` or omit `libraryId`/`branchId`/`userId`/`role` from TanStack Query scopes.
- **Unescaped export/print HTML:** Never interpolate enquiry data into print HTML or Excel XML without full `escapeEnquiriesHtml`/`escapeExcelHtml` + formula-injection neutralization.
- **Missing Tailwind v3 tokens:** Do not use `admin-dynamic-width-*`, `text-micro`, `text-primary` (use `text-primary-text`), `text-section-title`, `text-body`, or `focus-visible:ring-primary`.
- **Evidence-based claims:** Do not claim live browser/Playwright/backend runtime verification when runtime checks are waived or unexecuted.
- **Feature preservation:** Do not remove Kanban/Table views, CSV import, WhatsApp queue, print/export, or existing tests.
