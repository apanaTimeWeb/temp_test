// RESPONSIBILITY: 8-State Mock Catalog for standalone verification of libraries-onboarding-setup (Rule 113).
// FLOW: unit/harness tests -> ONBOARDING_SETUP_MOCK_SCENARIOS (never imported into production code)

import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';

export type OnboardingMockScenarioState =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export const ONBOARDING_SETUP_MOCK_LIBRARY_ID = '33333333-3333-4333-8333-333333333301';

export const ONBOARDING_SETUP_MOCK_RECORD: OnboardingSetupDomainRecord = Object.freeze({
  id: '44444444-4444-4444-8444-444444444401',
  libraryId: ONBOARDING_SETUP_MOCK_LIBRARY_ID,
  currentStep: 2,
  completedSteps: Object.freeze([1, 2]),
  skipped: false,
  completed: false,
  revision: 1,
  branch: Object.freeze({
    name: 'Vidya Reading Hub',
    address: '14 Civil Lines',
    city: 'Lucknow',
  }),
  shifts: Object.freeze({
    shifts: Object.freeze([Object.freeze({ name: 'Morning', start: '06:00', end: '12:00' })]),
  }),
});

export const ONBOARDING_SETUP_MOCK_SCENARIOS: Readonly<
  Record<OnboardingMockScenarioState, { readonly statusCode: number; readonly errorCode: string | null; readonly data: OnboardingSetupDomainRecord | null }>
> = Object.freeze({
  ACTIVE: Object.freeze({ statusCode: 200, errorCode: null, data: ONBOARDING_SETUP_MOCK_RECORD }),
  EMPTY: Object.freeze({ statusCode: 200, errorCode: null, data: null }),
  UNAUTHORIZED: Object.freeze({ statusCode: 401, errorCode: 'AUTH.TOKEN.INVALID', data: null }),
  FORBIDDEN: Object.freeze({ statusCode: 403, errorCode: 'AUTH.ROLE.FORBIDDEN', data: null }),
  NOT_FOUND: Object.freeze({ statusCode: 404, errorCode: 'ONBOARDING.DRAFT.NOT_FOUND', data: null }),
  VALIDATION_ERROR: Object.freeze({ statusCode: 400, errorCode: 'VALIDATION.DTO.FAILED', data: null }),
  SERVER_500: Object.freeze({ statusCode: 500, errorCode: 'ONBOARDING.PERSISTENCE.FAILED', data: null }),
  TIMEOUT: Object.freeze({ statusCode: 504, errorCode: 'ONBOARDING.PERSISTENCE.FAILED', data: null }),
});
