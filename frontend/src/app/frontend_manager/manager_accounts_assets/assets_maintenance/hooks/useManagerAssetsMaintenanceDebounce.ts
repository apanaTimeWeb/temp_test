'use client';
// RESPONSIBILITY: Debounce text input values (>=300ms) for maintenance search filtering.
import { MANAGER_MAINTENANCE_LIMITS } from '@/app/frontend_manager/manager_accounts_assets/assets_maintenance/constants/ManagerAssetsMaintenanceConstants';
import { useEffect, useState } from 'react';

export function useManagerAssetsMaintenanceDebounce<T>(
  value: T,
  delayMs: number = MANAGER_MAINTENANCE_LIMITS.SEARCH_DEBOUNCE_MS,
): T {
  const [debounced, setDebounced] = useState<T>(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}
