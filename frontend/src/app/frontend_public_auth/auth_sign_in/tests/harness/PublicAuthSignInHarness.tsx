// RESPONSIBILITY: Standalone harness mounting PublicAuthSignInPage with QueryClientProvider, NextIntlClientProvider, EN/HI switcher, and MSW scenario toggle.
'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import PublicAuthSignInPage from '@/app/frontend_public_auth/auth_sign_in/components/PublicAuthSignInPage';
import enMessages from '@/app/frontend_public_auth/auth_sign_in/locales/public_auth_en.json';
import hiMessages from '@/app/frontend_public_auth/auth_sign_in/locales/public_auth_hi.json';
import type { PublicAuthSignInScenarioKey } from '@/app/frontend_public_auth/auth_sign_in/mocks/handlers/public_auth_sign_in.handlers';
import { PUBLIC_AUTH_SIGN_IN_SCENARIOS } from '@/app/frontend_public_auth/auth_sign_in/mocks/scenarios/public_auth_sign_in.scenarios';
import { bootstrapPublicAuthSignInMocks } from '@/app/frontend_public_auth/auth_sign_in/tests/harness/bootstrap';

const SCENARIO_KEYS = Object.keys(PUBLIC_AUTH_SIGN_IN_SCENARIOS) as PublicAuthSignInScenarioKey[];

/** Mounts the sign-in submodule in isolation with locale and MSW scenario controls. */
export default function PublicAuthSignInHarness() {
  const [queryClient] = useState(() => new QueryClient());
  const [locale, setLocale] = useState<'en' | 'hi'>('en');
  const [scenario, setScenario] = useState<PublicAuthSignInScenarioKey>('ACTIVE_RECORDS');

  const handleScenarioChange = (next: PublicAuthSignInScenarioKey) => {
    setScenario(next);
    bootstrapPublicAuthSignInMocks(next);
  };

  return (
    <QueryClientProvider client={queryClient}>
      <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
        <div className="flex flex-wrap items-center gap-3 border-b border-border bg-card p-2 text-xs text-text-primary">
          <div className="flex items-center gap-1.5">
            <label htmlFor="sign-in-harness-scenario">Scenario:</label>
            <select
              id="sign-in-harness-scenario"
              value={scenario}
              onChange={(e) => handleScenarioChange(e.target.value as PublicAuthSignInScenarioKey)}
              className="min-h-11 rounded border border-border-input bg-input px-2 text-text-primary"
            >
              {SCENARIO_KEYS.map((key) => (
                <option key={key} value={key}>
                  {key}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="sign-in-harness-locale">Locale:</label>
            <select
              id="sign-in-harness-locale"
              value={locale}
              onChange={(e) => setLocale(e.target.value as 'en' | 'hi')}
              className="min-h-11 rounded border border-border-input bg-input px-2 text-text-primary"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
            </select>
          </div>
        </div>
        <PublicAuthSignInPage />
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
