# AI Repair Scope & Boundary Contract: finance-refunds

## 1. Allowed Writable Scope
- This sub-module directory ONLY: `backend/src/backend-admin/admin-modules/admin-finance/finance-refunds/**`
- Strictly prohibited from creating or modifying files outside this folder.

## 2. Consumed Core Contracts (Budget <= 7)
- Declared in `contracts/required-core-contracts.json` (`7/7` host contracts):
  `JwtAuthGuard`, `RolesGuard`, `AdminTenantScope`, `IdempotencyInterceptor`, `ApiSuccess`, `buildPaginationMeta`, `extractReturningRows`.

## 3. Emitted Outbox Events (Rule 50)
- `FINANCE.REFUND.CREATED`
- `FINANCE.REFUND.STATUS_UPDATED`

## 4. Verification Notes
- Unit tests run compiled via `node --test` against `refunds-tests/unit/admin-finance-refunds.spec.ts`.
- Live PostgreSQL rollback verification exercises `public.admin_refunds`, `public.ledger_entries`, `public.audit_logs`, and `public.outbox_events`.
- Applied migration `1796500000012-AdminFinanceRefunds-CreateTable.ts` is kept untouched (Rule 24).
- Host-level follow-up: register `FINANCE.REFUND.*` in `core/event-registry.constants.ts` and review duplicate live PG index (`IDX_adm_ref_gym_status` / `idx_adm_ref_gym_status`).
