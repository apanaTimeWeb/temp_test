'use client';
// RESPONSIBILITY: Standalone harness mounting ManagerDashboardReportsMain with QueryClientProvider and NextIntlClientProvider.

import { ManagerDashboardReportsMain } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/components/ManagerDashboardReportsMain';
import messagesEn from '@/app/frontend_manager/manager_dashboard/dashboard_reports/locales/manager_dashboard_reports_domain_en.json';
import { createManagerDashboardReportsTestQueryClient } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/tests/harness/bootstrap';
import type { ManagerDashboardReportsScenarioId } from '@/app/frontend_manager/manager_dashboard/dashboard_reports/types/ManagerDashboardReportsTypes';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { useState } from 'react';

interface ManagerDashboardReportsHarnessProps {
  initialScenario?: ManagerDashboardReportsScenarioId;
}

export function ManagerDashboardReportsHarness({
  initialScenario = 'ACTIVE_RECORDS',
}: ManagerDashboardReportsHarnessProps) {
  const [scenario, setScenario] = useState<ManagerDashboardReportsScenarioId>(initialScenario);
  const [queryClient] = useState(() => createManagerDashboardReportsTestQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messagesEn}>
        <div data-testid="manager-dashboard-reports-harness" data-scenario={scenario}>
          <select
            aria-label="Mock Scenario"
            value={scenario}
            onChange={(e) => setScenario(e.target.value as ManagerDashboardReportsScenarioId)}
            className="sr-only"
          >
            <option value="ACTIVE_RECORDS">ACTIVE_RECORDS</option>
            <option value="EMPTY_DATA">EMPTY_DATA</option>
            <option value="SERVER_500_ERROR">SERVER_500_ERROR</option>
            <option value="NETWORK_TIMEOUT">NETWORK_TIMEOUT</option>
            <option value="UNAUTHORIZED_401">UNAUTHORIZED_401</option>
          </select>
          <ManagerDashboardReportsMain />
        </div>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
