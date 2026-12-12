# Superadmin Billing Transactions (`billing_transactions`)

## 1. Purpose
Real-time audit-logged payment transactions ledger for Superadmin billing operations (UPI, Card, Netbanking, Gateway UTRs, fees, net settled amounts, and CSV export).

## 2. Route & API Endpoints
- Route: `/superadmin/superadmin_billing/billing_transactions`
- `GET /api/v1/superadmin/billing/transactions-ledger`

## 3. RBAC & Security
- Server-enforced Superadmin authorization via `@/lib/api` session cookies + CSRF + tenant headers.
- Zero hardcoded mock fallback in live mode; `!res.success` and network failures surface via `toast.error`.

## 4. Verification
- `npx vitest run src/app/frontend_superadmin/superadmin_billing/billing_transactions/tests`
