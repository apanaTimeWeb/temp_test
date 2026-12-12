import { MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/config/manager_accounts_daily_settlement.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerDailySettlements(date: string) {
  return apiFetch<unknown>(`${MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.LIST}?date=${encodeURIComponent(date)}`, {
    method: 'GET',
  });
}

export async function settleManagerDailyShift(
  shift: string,
  body: { branchId: string; settlementDate: string; actualHandoverCashMinor: number },
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_ACCOUNTS_DAILY_SETTLEMENT_API.SETTLE(shift), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
