// RESPONSIBILITY: Standalone harness mounting PublicAuthPasswordRecoveryPage with QueryClientProvider and scenario switcher.
'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PublicAuthPasswordRecoveryPage from '@/app/public_auth/auth_password_recovery/components/PublicAuthPasswordRecoveryPage';
import type { PublicAuthPasswordRecoveryScenarioKey } from '@/app/public_auth/auth_password_recovery/mocks/handlers/public_auth_password_recovery.handlers';
import { bootstrapPublicAuthPasswordRecoveryMocks } from '@/app/public_auth/auth_password_recovery/tests/harness/bootstrap';

export default function PublicAuthPasswordRecoveryHarness() {
  const [queryClient] = useState(() => new QueryClient());
  const [scenario, setScenario] = useState<PublicAuthPasswordRecoveryScenarioKey>('ACTIVE_RECORDS');

  const handleScenarioChange = (next: PublicAuthPasswordRecoveryScenarioKey) => {
    setScenario(next);
    bootstrapPublicAuthPasswordRecoveryMocks(next);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <div className="p-2 text-xs">
        <label htmlFor="recovery-harness-scenario">Scenario: </label>
        <select
          id="recovery-harness-scenario"
          value={scenario}
          onChange={(e) => handleScenarioChange(e.target.value as PublicAuthPasswordRecoveryScenarioKey)}
        >
          <option value="ACTIVE_RECORDS">ACTIVE_RECORDS</option>
          <option value="EMPTY_DATA">EMPTY_DATA</option>
          <option value="SERVER_500_ERROR">SERVER_500_ERROR</option>
          <option value="NETWORK_TIMEOUT">NETWORK_TIMEOUT</option>
          <option value="UNAUTHORIZED_401">UNAUTHORIZED_401</option>
        </select>
      </div>
      <PublicAuthPasswordRecoveryPage />
    </QueryClientProvider>
  );
}
