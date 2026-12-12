'use client';

import { fetchManagerRenewals } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import { MANAGER_FINANCE_SAMPLE_RENEWALS } from '@/app/frontend_manager/manager_finance/finance_renewals/hooks/ManagerFinanceRenewalsDemoRepository';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export type RenewalListRecord = (typeof MANAGER_FINANCE_SAMPLE_RENEWALS)[number];

function parseRenewalsPayload(data: unknown): RenewalListRecord[] {
  if (Array.isArray(data)) {
    return data as RenewalListRecord[];
  }
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as RenewalListRecord[];
  }
  return [];
}

/** Manages live renewals list fetching and demo-vs-live data separation. */
export function useManagerFinanceRenewalsData() {
  const isDemoMode = isFrontendDemoModeEnabled();
  const [renewalsList, setRenewalsList] = useState<RenewalListRecord[]>(() =>
    isDemoMode ? MANAGER_FINANCE_SAMPLE_RENEWALS : [],
  );

  const refreshRenewals = useCallback(async (isActive?: () => boolean) => {
    try {
      const res = await fetchManagerRenewals();
      if (isActive && !isActive()) return;
      if (!res.success) {
        toast.error(res.message || 'Failed to load renewals', { id: 'renewals-load-error' });
        return;
      }
      setRenewalsList(parseRenewalsPayload(res.data));
    } catch (err) {
      if (isActive && !isActive()) return;
      setRenewalsList([]);
      toast.error(err instanceof Error ? err.message : 'Failed to load renewals', { id: 'renewals-load-error' });
    }
  }, []);

  useEffect(() => {
    if (isDemoMode) return;
    let active = true;
    void refreshRenewals(() => active);
    return () => {
      active = false;
    };
  }, [isDemoMode, refreshRenewals]);

  return {
    isDemoMode,
    renewalsList,
    setRenewalsList,
    refreshRenewals,
  };
}
