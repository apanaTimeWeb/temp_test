// RESPONSIBILITY: Standalone harness mounting PublicAuthResetPasswordPage with QueryClientProvider, EN/HI switcher, and MSW scenarios.
'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import PublicAuthResetPasswordPage from '@/app/frontend_public_auth/auth_password_reset/components/PublicAuthResetPasswordPage';
import enMessages from '@/app/frontend_public_auth/auth_password_reset/locales/public_auth_en.json';
import hiMessages from '@/app/frontend_public_auth/auth_password_reset/locales/public_auth_hi.json';
import type { PublicAuthPasswordResetScenarioKey } from '@/app/frontend_public_auth/auth_password_reset/mocks/handlers/public_auth_password_reset.handlers';
import { bootstrapPublicAuthPasswordResetMocks } from '@/app/frontend_public_auth/auth_password_reset/tests/harness/bootstrap';

const HARNESS_SCENARIOS: readonly PublicAuthPasswordResetScenarioKey[] = [
  'ACTIVE_RECORDS',
  'EMPTY_DATA',
  'VALIDATION_400',
  'UNAUTHORIZED_401',
  'OTP_ATTEMPTS_EXCEEDED_401',
  'CONFLICT_409',
  'RATE_LIMITED_429',
  'SERVER_500_ERROR',
  'DATABASE_UNAVAILABLE_503',
  'NETWORK_TIMEOUT',
];

export default function PublicAuthPasswordResetHarness() {
  const [queryClient] = useState(() => new QueryClient());
  const [scenario, setScenario] = useState<PublicAuthPasswordResetScenarioKey>('ACTIVE_RECORDS');
  const [locale, setLocale] = useState<'en' | 'hi'>('en');

  const handleScenarioChange = (next: PublicAuthPasswordResetScenarioKey) => {
    setScenario(next);
    bootstrapPublicAuthPasswordResetMocks(next);
  };

  return (
    <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
      <QueryClientProvider client={queryClient}>
        <div className="flex flex-wrap items-center gap-3 border-b border-border bg-card p-2 text-xs text-text-primary">
          <label htmlFor="reset-harness-scenario">Scenario: </label>
          <select
            id="reset-harness-scenario"
            value={scenario}
            onChange={(e) => handleScenarioChange(e.target.value as PublicAuthPasswordResetScenarioKey)}
            className="min-h-11 rounded border border-border-input bg-input px-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {HARNESS_SCENARIOS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <label htmlFor="reset-harness-locale">Locale: </label>
          <select
            id="reset-harness-locale"
            value={locale}
            onChange={(e) => setLocale(e.target.value as 'en' | 'hi')}
            className="min-h-11 rounded border border-border-input bg-input px-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <option value="en">EN</option>
            <option value="hi">HI</option>
          </select>
        </div>
        <PublicAuthResetPasswordPage />
      </QueryClientProvider>
    </NextIntlClientProvider>
  );
}
