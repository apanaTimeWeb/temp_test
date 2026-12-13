'use client';

import { fetchManagerRenewals } from '@/app/frontend_manager/manager_finance/finance_renewals/api/manager_finance_renewals.api';
import type { RenewalListRecord } from '@/app/frontend_manager/manager_finance/finance_renewals/types/ManagerFinanceRenewalsTypes';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

export type { RenewalListRecord };

function parseRenewalsPayload(data: unknown): RenewalListRecord[] {
  if (Array.isArray(data)) {
    return data as RenewalListRecord[];
  }
  if (data && typeof data === 'object' && Array.isArray((data as { items?: unknown }).items)) {
    return (data as { items: unknown[] }).items as RenewalListRecord[];
  }
  return [];
}

/** Manages live renewals list fetching. */
export function useManagerFinanceRenewalsData() {
  const [renewalsList, setRenewalsList] = useState<RenewalListRecord[]>([]);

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
    let active = true;
    void refreshRenewals(() => active);
    return () => {
      active = false;
    };
  }, [refreshRenewals]);

  return {
    renewalsList,
    setRenewalsList,
    refreshRenewals,
  };
}
