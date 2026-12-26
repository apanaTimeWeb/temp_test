# Admin staff-payroll Frozen API & Event Contract

Base paths: `/api/v1/admin/staff_payroll` and `/api/v1/admin/staff/payroll` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:staff-payroll')`) • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (5 routes)
1. `GET /` — `listPayrolls` (optional `x-library-id`, `branchId`, `payrollMonth` `YYYY-MM`, `status`, pagination, `?format=json|rag` envelope-preserving RAG, PG enum cast, ordered `payroll_month DESC, created_at DESC, id DESC`).
2. `GET /:id/slip` — `getSlip` (optional `x-library-id`, UUID param, PG enum projection, joins branch/staff read-only).
3. `POST /` — `createPayroll` (`Idempotency-Key` required, verified actor `401`, BigInt minor-unit calculation `net = gross + allowances - deductions - advance >= 0`, staff-branch ownership check, active duplicate check `deleted_at IS NULL` matching partial `UQ_adm_stf_pay_staff_mo_active` `409`, `audit_logs` + `outbox_events`).
4. `POST /disburse` — `disbursePayroll` (`Idempotency-Key` required, verified actor `401`, maker-checker & self-disbursal `403`, `FOR UPDATE` lock, `PENDING` transition only `409`, balanced immutable double-entry `public.ledger_entries` `DEBIT STAFF_PAYROLL_EXPENSE` / channel-specific `CREDIT` (`CASH_RECEIPTS`/`UPI_CLEARING`/`BANK_SETTLEMENT`/`CARD_SETTLEMENT`), `audit_logs` + `outbox_events`).
5. `PATCH /:id/status` — `updateStatus` (`Idempotency-Key` required, verified actor `401`, `FOR UPDATE` lock, body `{ status: 'ON_HOLD' | 'PENDING', reason?: string }`, strictly `PENDING <-> ON_HOLD`, `409` on `DISBURSED`/`PAID` or no-op same status, `404` if missing, increments `revision`, emits `audit_logs` + `outbox_events` `ADMIN.STAFF_PAYROLL.UPDATED`).

## Emitted Domain Events (`public.outbox_events`, Rule 50)
- `ADMIN.STAFF_PAYROLL.CREATED`
- `ADMIN.STAFF_PAYROLL.DISBURSED`
- `ADMIN.STAFF_PAYROLL.UPDATED`
