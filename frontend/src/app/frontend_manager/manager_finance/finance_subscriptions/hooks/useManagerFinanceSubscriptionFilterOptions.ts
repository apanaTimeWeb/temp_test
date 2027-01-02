'use client';
// RESPONSIBILITY: Fetch tenant-scoped subscription plan and shift names for filter dropdowns.
// DATA FLOW: manager_finance_subscriptions.api -> useManagerFinanceSubscriptionFilterOptions -> ManagerFinanceSubscriptionsPage.

import { fetchManagerSubscriptionOptions } from '@/app/frontend_manager/manager_finance/finance_subscriptions/api/manager_finance_subscriptions.api';
import { logger } from '@/lib/logger';
import { useEffect, useState } from 'react';

export function useManagerFinanceSubscriptionFilterOptions(): { apiPlans: string[]; apiShifts: string[] } {
  const [apiPlans, setApiPlans] = useState<string[]>([]);
  const [apiShifts, setApiShifts] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    void fetchManagerSubscriptionOptions()
      .then((res) => {
        if (!active) return;
        if (!res.success) {
          logger.warn('Failed to load subscription filter options', { statusCode: res.statusCode, errorCode: res.errorCode, requestId: res.requestId });
          return;
        }
        setApiPlans(res.data.plans.map((p) => p.name.trim()).filter(Boolean));
        setApiShifts(res.data.shifts.map((s) => s.name.trim()).filter(Boolean));
      })
      .catch((err) => {
        if (!active) return;
        logger.warn('Failed to load subscription filter options', { error: err instanceof Error ? err.message : String(err) });
      });
    return () => {
      active = false;
    };
  }, []);

  return { apiPlans, apiShifts };
}
