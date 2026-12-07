// RESPONSIBILITY: Standalone harness mounting PublicAuthRegistrationPage with QueryClientProvider and scenario switcher.
'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PublicAuthRegistrationPage from '@/app/public_auth/auth_account_registration/components/PublicAuthRegistrationPage';
import type { PublicAuthRegistrationScenarioKey } from '@/app/public_auth/auth_account_registration/mocks/handlers/public_auth_registration.handlers';
import { bootstrapPublicAuthRegistrationMocks } from '@/app/public_auth/auth_account_registration/tests/harness/bootstrap';

export default function PublicAuthRegistrationHarness() {
  const [queryClient] = useState(() => new QueryClient());
  const [scenario, setScenario] = useState<PublicAuthRegistrationScenarioKey>('ACTIVE_RECORDS');

  const handleScenarioChange = (next: PublicAuthRegistrationScenarioKey) => {
    setScenario(next);
    bootstrapPublicAuthRegistrationMocks(next);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <div className="p-2 text-xs">
        <label htmlFor="registration-harness-scenario">Scenario: </label>
        <select
          id="registration-harness-scenario"
          value={scenario}
          onChange={(e) => handleScenarioChange(e.target.value as PublicAuthRegistrationScenarioKey)}
        >
          <option value="ACTIVE_RECORDS">ACTIVE_RECORDS</option>
          <option value="EMPTY_DATA">EMPTY_DATA</option>
          <option value="SERVER_500_ERROR">SERVER_500_ERROR</option>
          <option value="NETWORK_TIMEOUT">NETWORK_TIMEOUT</option>
          <option value="UNAUTHORIZED_401">UNAUTHORIZED_401</option>
        </select>
      </div>
      <PublicAuthRegistrationPage />
    </QueryClientProvider>
  );
}
