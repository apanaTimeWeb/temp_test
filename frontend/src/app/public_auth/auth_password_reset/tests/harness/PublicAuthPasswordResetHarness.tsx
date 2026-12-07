// RESPONSIBILITY: Standalone harness mounting PublicAuthResetPasswordPage with QueryClientProvider and scenario switcher.
'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import PublicAuthResetPasswordPage from '@/app/public_auth/auth_password_reset/components/PublicAuthResetPasswordPage';
import type { PublicAuthPasswordResetScenarioKey } from '@/app/public_auth/auth_password_reset/mocks/handlers/public_auth_password_reset.handlers';
import { bootstrapPublicAuthPasswordResetMocks } from '@/app/public_auth/auth_password_reset/tests/harness/bootstrap';

export default function PublicAuthPasswordResetHarness() {
  const [queryClient] = useState(() => new QueryClient());
  const [scenario, setScenario] = useState<PublicAuthPasswordResetScenarioKey>('ACTIVE_RECORDS');

  const handleScenarioChange = (next: PublicAuthPasswordResetScenarioKey) => {
    setScenario(next);
    bootstrapPublicAuthPasswordResetMocks(next);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <div className="p-2 text-xs">
        <label htmlFor="reset-harness-scenario">Scenario: </label>
        <select
          id="reset-harness-scenario"
          value={scenario}
          onChange={(e) => handleScenarioChange(e.target.value as PublicAuthPasswordResetScenarioKey)}
        >
          <option value="ACTIVE_RECORDS">ACTIVE_RECORDS</option>
          <option value="EMPTY_DATA">EMPTY_DATA</option>
          <option value="SERVER_500_ERROR">SERVER_500_ERROR</option>
          <option value="NETWORK_TIMEOUT">NETWORK_TIMEOUT</option>
          <option value="UNAUTHORIZED_401">UNAUTHORIZED_401</option>
        </select>
      </div>
      <PublicAuthResetPasswordPage />
    </QueryClientProvider>
  );
}
