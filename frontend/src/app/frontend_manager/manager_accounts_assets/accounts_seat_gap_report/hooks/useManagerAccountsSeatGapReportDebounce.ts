'use client';
// RESPONSIBILITY: Debounce text input values (>=300ms) for seat gap report search filtering.
import { MANAGER_SEAT_GAP_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/accounts_seat_gap_report/constants/ManagerAccountsSeatGapReportConstants';
import { useEffect, useState } from 'react';

export function useManagerAccountsSeatGapReportDebounce<T>(
  value: T,
  delayMs: number = MANAGER_SEAT_GAP_LIMITS.SEARCH_DEBOUNCE_MS,
): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
