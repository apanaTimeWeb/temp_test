// RESPONSIBILITY: 8-state offline mock scenario catalog for security-mfa tests.
// FLOW: mfa-tests/unit/superadmin-security-mfa-use-cases.test.ts -> superadmin-security-mfa-mock-scenarios.ts

import type {
  MfaActorContext,
  MfaEnrollmentRecord,
  SuperadminSecurityMfaPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-types/superadmin-security-mfa-types.js';

export type MfaScenarioState =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'not_found'
  | 'conflict'
  | 'server_error';

export const MFA_MOCK_ACTOR: MfaActorContext = {
  actorId: '00000000-0000-4000-8000-000000000030',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.mfa.view', 'superadmin.security.mfa.update'],
  requestId: '00000000-0000-4000-8000-000000000031',
  ipAddress: '127.0.0.1',
};

export const MFA_MOCK_POLICY: SuperadminSecurityMfaPolicyRecord = {
  enabled: true,
  enforcedForSuperadmin: true,
  enforcedForLibraryAdmin: true,
  stepUpAuth: true,
  allowedMethods: ['TOTP', 'WEBAUTHN'],
  graceLogins: 1,
  updatedAt: '2026-12-20T00:00:00.000Z',
};

export const MFA_MOCK_ENROLLMENT: MfaEnrollmentRecord = {
  id: 'enr-1',
  name: 'Root Admin',
  email: 'root@libraryos.test',
  role: 'SuperAdmin',
  mfaEnabled: true,
  method: 'TOTP',
  enrolledAt: '2026-12-01',
  lastVerified: '2026-12-15',
  status: 'Enforced',
};

export const MFA_MOCK_SCENARIOS: Readonly<Record<MfaScenarioState, { description: string; expectedStatus: number }>> = {
  ideal: { description: 'Policy, recovery codes, and enrollments available.', expectedStatus: 200 },
  empty: { description: 'No recovery codes or enrollment rows configured yet.', expectedStatus: 200 },
  loading: { description: 'Pending async fetch against repository port.', expectedStatus: 200 },
  validation_error: { description: 'Invalid policy payload or page > 10000 rejected.', expectedStatus: 400 },
  unauthorized: { description: 'Actor missing superadmin MFA permission.', expectedStatus: 403 },
  not_found: { description: 'MFA policy or enrollment ID not configured.', expectedStatus: 404 },
  conflict: { description: 'PostgreSQL 23505 unique conflict mapped cleanly.', expectedStatus: 409 },
  server_error: { description: 'Uninitialized DataSource or DB failure fails closed.', expectedStatus: 500 },
};
