# Superadmin Billing Revenue Reports (`billing_revenue_reports`)

## 1. Purpose
Outstanding receivables, overdue aging buckets, automated dunning reminders, and CSV aging export for Superadmin billing operations.

## 2. Route & API Endpoints
- Route: `/superadmin/superadmin_billing/billing_revenue_reports`
- `GET /api/v1/superadmin/billing/outstanding-revenue-reports`

## 3. RBAC & Security
- Server-enforced Superadmin authorization via `@/lib/api` session cookies + CSRF + tenant headers.
- Zero hardcoded mock fallback in live mode; `!res.success` and network failures surface via `toast.error`.

## 4. Verification
- `npx vitest run src/app/frontend_superadmin/superadmin_billing/billing_revenue_reports/tests`
