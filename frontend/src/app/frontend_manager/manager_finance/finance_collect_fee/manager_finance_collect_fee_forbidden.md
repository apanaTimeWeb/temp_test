# manager_finance_collect_fee — Forbidden Rules

- Keep all module files inside `frontend_manager/manager_finance/finance_collect_fee/`. No barrels, sibling imports, or parent `ManagerLoader` imports.
- Only call the 5 verified endpoints in `MANAGER_FINANCE_COLLECT_FEE_API` backed 1:1 by `manager-finance-collect-fee-*.controller.ts`.
- Always send UUIDv4 `Idempotency-Key` on `POST /api/v1/manager/finance/collect-fee`, reusing the same key on retries and clearing on success.
- Always require explicit confirmation (`useManagerFinanceCollectFeeConfirm`) before recording a financial payment.
- Always validate phone numbers (`normalizeCollectFeePhone`, `>= 10` digits) before opening `https://wa.me/` and always pass `noopener,noreferrer` + clear `popup.opener = null`.
- Never re-introduce `keepPreviousData` or raw `res.message`/`err.message` in UI errors/toasts.
- Never use Tailwind v4 syntax (`theme(--...)`, `color-mix()`), hex colors, `rgba()`, `z-50` modals, or `console.*`.
- Never claim live runtime verification executed when waived (`DEFERRED_TO_HOST_RUNTIME`).
