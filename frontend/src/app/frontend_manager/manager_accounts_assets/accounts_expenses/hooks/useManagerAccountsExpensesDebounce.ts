'use client';
// RESPONSIBILITY: Debounce text input values (default >=300ms) for expense search filtering.
import { MANAGER_EXPENSES_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/accounts_expenses/constants/ManagerAccountsExpensesConstants';
import { useEffect, useState } from 'react';

export function useManagerAccountsExpensesDebounce<T>(
  value: T,
  delayMs: number = MANAGER_EXPENSES_LIMITS.SEARCH_DEBOUNCE_MS,
): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
