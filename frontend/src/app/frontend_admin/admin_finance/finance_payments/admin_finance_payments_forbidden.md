# admin_finance_payments — Forbidden Patterns

## Allowed dependency boundary
- This submodule may import only its own local files, approved zero-business host infrastructure, and documented host contracts.
- Sibling submodules must not be imported or runtime-coupled.

## Prohibitions
- Do not export anything other than `ADMIN_FINANCE_PAYMENTS_ROUTES` and `ADMIN_FINANCE_PAYMENTS_API` from `config/admin_finance_payments.url_config.ts`.
- Do not reintroduce nonexistent Tailwind v3 classes (`text-primary`, `text-micro`, `text-badge`, `text-body`, `text-section-title`, `focus:ring-primary`, `focus-visible:ring-primary`).
- Do not bypass `resolveAdminFinancePaymentsErrorMessage()` or expose raw `err.message`, SQL/Prisma errors, or stack traces.
- Do not bypass `escapeFinanceExcelCell()` or `escapeReceiptHtml()` / `escapeInvoiceHtml()` in Excel/print/receipt exports.
- Do not replace scope-gated `placeholderData` with unconditional `keepPreviousData`.
- Do not use wildcard ambient stubs in `contracts/host-stubs.d.ts`.
