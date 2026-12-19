'use client';
// DATA FLOW: Raw input value + delayMs -> debounced value (defaults to 300ms per Rule 15F.3).

import { SETTLEMENT_SEARCH_DEBOUNCE_MS } from '@/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/constants/ManagerAccountsDailySettlementConstants';
import { useEffect, useState } from 'react';

/**
 * @description Debounces a rapidly changing search or filter string before applying list filtering.
 * @dependencies None (module-local constant SETTLEMENT_SEARCH_DEBOUNCE_MS).
 * @edge-case Clears pending timer on unmount or value change to avoid stale updates.
 */
export function useManagerAccountsDailySettlementDebounce<T>(
  value: T,
  delayMs: number = SETTLEMENT_SEARCH_DEBOUNCE_MS,
): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    // Schedules state update after user pauses typing; cleanup cancels stale timer.
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
