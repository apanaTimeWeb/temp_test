// RESPONSIBILITY: Standalone harness mounting PublicAuthSignInPage with QueryClientProvider and scenario switcher.
'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PublicAuthSignInPage from '@/app/public_auth/auth_sign_in/components/PublicAuthSignInPage';
import type { PublicAuthSignInScenarioKey } from '@/app/public_auth/auth_sign_in/mocks/handlers/public_auth_sign_in.handlers';
import { bootstrapPublicAuthSignInMocks } from '@/app/public_auth/auth_sign_in/tests/harness/bootstrap';

export default function PublicAuthSignInHarness() {
  const [queryClient] = useState(() => new QueryClient());
  const [scenario, setScenario] = useState<PublicAuthSignInScenarioKey>('ACTIVE_RECORDS');

  const handleScenarioChange = (next: PublicAuthSignInScenarioKey) => {
    setScenario(next);
    bootstrapPublicAuthSignInMocks(next);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <div className="p-2 text-xs">
        <label htmlFor="sign-in-harness-scenario">Scenario: </label>
        <select
          id="sign-in-harness-scenario"
          value={scenario}
          onChange={(e) => handleScenarioChange(e.target.value as PublicAuthSignInScenarioKey)}
        >
          <option value="ACTIVE_RECORDS">ACTIVE_RECORDS</option>
          <option value="EMPTY_DATA">EMPTY_DATA</option>
          <option value="SERVER_500_ERROR">SERVER_500_ERROR</option>
          <option value="NETWORK_TIMEOUT">NETWORK_TIMEOUT</option>
          <option value="UNAUTHORIZED_401">UNAUTHORIZED_401</option>
        </select>
      </div>
      <PublicAuthSignInPage />
    </QueryClientProvider>
  );
}
