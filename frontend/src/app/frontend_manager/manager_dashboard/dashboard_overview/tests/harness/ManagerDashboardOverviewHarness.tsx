'use client';
// RESPONSIBILITY: Standalone harness mounting ManagerDashboardOverviewMain with QueryClientProvider and NextIntlClientProvider.

import { ManagerDashboardOverviewMain } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/components/ManagerDashboardOverviewMain';
import messagesEn from '@/app/frontend_manager/manager_dashboard/dashboard_overview/locales/manager_dashboard_overview_domain_en.json';
import { createManagerDashboardOverviewTestQueryClient } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/tests/harness/bootstrap';
import type { ManagerDashboardOverviewScenarioId } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/ManagerDashboardOverviewTypes';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState } from 'react';

interface ManagerDashboardOverviewHarnessProps {
  initialScenario?: ManagerDashboardOverviewScenarioId;
}

export function ManagerDashboardOverviewHarness({
  initialScenario = 'ACTIVE_RECORDS',
}: ManagerDashboardOverviewHarnessProps) {
  const [scenario, setScenario] = useState<ManagerDashboardOverviewScenarioId>(initialScenario);
  const [queryClient] = useState(() => createManagerDashboardOverviewTestQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messagesEn}>
        <div data-testid="manager-dashboard-overview-harness" data-scenario={scenario}>
          <select
            aria-label="Mock Scenario"
            value={scenario}
            onChange={(e) => setScenario(e.target.value as ManagerDashboardOverviewScenarioId)}
            className="sr-only"
          >
            <option value="ACTIVE_RECORDS">ACTIVE_RECORDS</option>
            <option value="EMPTY_DATA">EMPTY_DATA</option>
            <option value="SERVER_500_ERROR">SERVER_500_ERROR</option>
            <option value="NETWORK_TIMEOUT">NETWORK_TIMEOUT</option>
            <option value="UNAUTHORIZED_401">UNAUTHORIZED_401</option>
          </select>
          <ManagerDashboardOverviewMain />
        </div>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
