// RESPONSIBILITY: Standalone harness mounting PublicAuthPasswordRecoveryPage with QueryClientProvider, EN/HI switcher, and MSW scenarios.
'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import PublicAuthPasswordRecoveryPage from '@/app/frontend_public_auth/auth_password_recovery/components/PublicAuthPasswordRecoveryPage';
import enMessages from '@/app/frontend_public_auth/auth_password_recovery/locales/public_auth_en.json';
import hiMessages from '@/app/frontend_public_auth/auth_password_recovery/locales/public_auth_hi.json';
import type { PublicAuthPasswordRecoveryScenarioKey } from '@/app/frontend_public_auth/auth_password_recovery/mocks/handlers/public_auth_password_recovery.handlers';
import { bootstrapPublicAuthPasswordRecoveryMocks } from '@/app/frontend_public_auth/auth_password_recovery/tests/harness/bootstrap';

const HARNESS_SCENARIOS: readonly PublicAuthPasswordRecoveryScenarioKey[] = [
  'ACTIVE_RECORDS',
  'EMPTY_DATA',
  'VALIDATION_400',
  'UNAUTHORIZED_401',
  'CONFLICT_409',
  'RATE_LIMITED_429',
  'SERVER_500_ERROR',
  'DATABASE_UNAVAILABLE_503',
  'NETWORK_TIMEOUT',
];

export default function PublicAuthPasswordRecoveryHarness() {
  const [queryClient] = useState(() => new QueryClient());
  const [scenario, setScenario] = useState<PublicAuthPasswordRecoveryScenarioKey>('ACTIVE_RECORDS');
  const [locale, setLocale] = useState<'en' | 'hi'>('en');

  const handleScenarioChange = (next: PublicAuthPasswordRecoveryScenarioKey) => {
    setScenario(next);
    bootstrapPublicAuthPasswordRecoveryMocks(next);
  };

  return (
    <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
      <QueryClientProvider client={queryClient}>
        <div className="flex flex-wrap items-center gap-3 border-b border-border bg-card p-2 text-xs text-text-primary">
          <label htmlFor="recovery-harness-scenario">Scenario: </label>
          <select
            id="recovery-harness-scenario"
            value={scenario}
            onChange={(e) => handleScenarioChange(e.target.value as PublicAuthPasswordRecoveryScenarioKey)}
            className="min-h-11 rounded border border-border-input bg-input px-2 text-text-primary"
          >
            {HARNESS_SCENARIOS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <label htmlFor="recovery-harness-locale">Locale: </label>
          <select
            id="recovery-harness-locale"
            value={locale}
            onChange={(e) => setLocale(e.target.value as 'en' | 'hi')}
            className="min-h-11 rounded border border-border-input bg-input px-2 text-text-primary"
          >
            <option value="en">EN</option>
            <option value="hi">HI</option>
          </select>
        </div>
        <PublicAuthPasswordRecoveryPage />
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
}
