// RESPONSIBILITY: 8-State Mock Catalog for standalone verification of libraries-profile-configuration (Rule 113).
// FLOW: unit/harness tests -> PROFILE_CONFIG_MOCK_SCENARIOS (never imported into production code)

import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

export type ProfileMockScenarioState =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export const PROFILE_CONFIG_MOCK_RECORD: LibraryProfileConfigurationDomainRecord = Object.freeze({
  id: '55555555-5555-4555-8555-555555555501',
  fullName: 'Superadmin Lead',
  email: 'lead@libraryos.example',
  phone: '+91 9876543210',
  revision: 1,
  status: 'ACTIVE',
  mfaEnabled: true,
  mfaMethod: 'TOTP',
  activeSessions: Object.freeze([]),
});

export const PROFILE_CONFIG_MOCK_SCENARIOS: Readonly<
  Record<ProfileMockScenarioState, { readonly statusCode: number; readonly errorCode: string | null; readonly data: LibraryProfileConfigurationDomainRecord | null }>
> = Object.freeze({
  ACTIVE: Object.freeze({ statusCode: 200, errorCode: null, data: PROFILE_CONFIG_MOCK_RECORD }),
  EMPTY: Object.freeze({ statusCode: 200, errorCode: null, data: null }),
  UNAUTHORIZED: Object.freeze({ statusCode: 401, errorCode: 'AUTH.TOKEN.INVALID', data: null }),
  FORBIDDEN: Object.freeze({ statusCode: 403, errorCode: 'AUTH.ROLE.FORBIDDEN', data: null }),
  NOT_FOUND: Object.freeze({ statusCode: 404, errorCode: 'PROFILE.CONFIGURATION.NOT_FOUND', data: null }),
  VALIDATION_ERROR: Object.freeze({ statusCode: 400, errorCode: 'VALIDATION.DTO.FAILED', data: null }),
  SERVER_500: Object.freeze({ statusCode: 500, errorCode: 'PROFILE.CONFIGURATION.INTERNAL_ERROR', data: null }),
  TIMEOUT: Object.freeze({ statusCode: 504, errorCode: 'PROFILE.CONFIGURATION.INTERNAL_ERROR', data: null }),
});
