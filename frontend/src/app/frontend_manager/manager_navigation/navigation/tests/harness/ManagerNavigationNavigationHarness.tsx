'use client';
// RESPONSIBILITY: Standalone harness mounting ManagerNavigationRoute with QueryClientProvider and NextIntlClientProvider for isolated testing.

import { ManagerNavigationRoute } from '@/app/frontend_manager/manager_navigation/navigation/components/ManagerNavigationNavigationRoute';
import messagesEn from '@/app/frontend_manager/manager_navigation/navigation/locales/manager_navigation_navigation_domain_en.json';
import { createManagerNavigationTestQueryClient } from '@/app/frontend_manager/manager_navigation/navigation/tests/harness/bootstrap';
import type { ManagerNavigationNavigationScenarioId } from '@/app/frontend_manager/manager_navigation/navigation/types/ManagerNavigationNavigationComponentTypes';
import { QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { useState } from 'react';

interface ManagerNavigationNavigationHarnessProps {
  children?: ReactNode;
  initialScenario?: ManagerNavigationNavigationScenarioId;
}

export function ManagerNavigationNavigationHarness({
  children,
  initialScenario = 'ACTIVE_RECORDS',
}: ManagerNavigationNavigationHarnessProps) {
  const [scenario, setScenario] = useState<ManagerNavigationNavigationScenarioId>(initialScenario);
  const [queryClient] = useState(() => createManagerNavigationTestQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale="en" messages={messagesEn}>
        <div data-testid="manager-navigation-harness" data-scenario={scenario}>
          <select
            aria-label="Mock Scenario"
            value={scenario}
            onChange={(e) => setScenario(e.target.value as ManagerNavigationNavigationScenarioId)}
            className="sr-only"
          >
            <option value="ACTIVE_RECORDS">ACTIVE_RECORDS</option>
            <option value="EMPTY_DATA">EMPTY_DATA</option>
            <option value="SERVER_500_ERROR">SERVER_500_ERROR</option>
            <option value="NETWORK_TIMEOUT">NETWORK_TIMEOUT</option>
            <option value="UNAUTHORIZED_401">UNAUTHORIZED_401</option>
          </select>
          <ManagerNavigationRoute>{children}</ManagerNavigationRoute>
        </div>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
