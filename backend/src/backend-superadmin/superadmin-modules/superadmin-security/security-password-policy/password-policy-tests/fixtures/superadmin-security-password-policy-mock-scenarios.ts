// RESPONSIBILITY: 8-state offline mock scenario catalog for security-password-policy tests.
// FLOW: password-policy-tests/unit/superadmin-security-password-policy-use-cases.test.ts -> mock-scenarios

import type {
  PasswordPolicyActorContext,
  SuperadminSecurityPasswordPolicyRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-types/superadmin-security-password-policy-types.js';

export type PasswordPolicyScenarioState =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'not_found'
  | 'conflict'
  | 'server_error';

export const PASSWORD_POLICY_MOCK_ACTOR: PasswordPolicyActorContext = {
  actorId: '00000000-0000-4000-8000-000000000032',
  roleId: 'SUPERADMIN',
  permissions: [
    'superadmin.security.password_policy.view',
    'superadmin.security.password_policy.update',
  ],
  requestId: '00000000-0000-4000-8000-000000000033',
  ipAddress: '127.0.0.1',
};

export const PASSWORD_POLICY_MOCK_RECORD: SuperadminSecurityPasswordPolicyRecord = {
  upper: true,
  symbol: true,
  length: 14,
  expiry: 60,
  requireNumbers: true,
  requireLowercase: true,
  preventHistoryCount: 8,
  hashingAlgorithm: 'Argon2id',
  updatedAt: '2026-12-20T00:00:00.000Z',
};

export const PASSWORD_POLICY_MOCK_SCENARIOS: Readonly<
  Record<PasswordPolicyScenarioState, { description: string; expectedStatus: number }>
> = {
  ideal: { description: 'Configured password policy returned.', expectedStatus: 200 },
  empty: { description: 'No password policy configured yet (strict 404).', expectedStatus: 404 },
  loading: { description: 'Pending async fetch against repository port.', expectedStatus: 200 },
  validation_error: { description: 'Invalid complexity/length/expiry bounds rejected.', expectedStatus: 400 },
  unauthorized: { description: 'Actor missing password policy permission.', expectedStatus: 403 },
  not_found: { description: 'GET policy returns 404 without auto-write.', expectedStatus: 404 },
  conflict: { description: 'PostgreSQL 23505 unique conflict mapped cleanly.', expectedStatus: 409 },
  server_error: { description: 'Uninitialized DataSource or DB error fails closed.', expectedStatus: 500 },
};
