// RESPONSIBILITY: 8-state offline mock scenario catalog for security-overview tests.
// FLOW: overview-tests/unit/superadmin-security-overview-use-cases.test.ts -> mock-scenarios

import type {
  SecurityOverviewActorContext,
  SecurityOverviewPosture,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-types/superadmin-security-overview-types.js';

export type SecurityOverviewScenarioState =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'not_found'
  | 'conflict'
  | 'server_error';

export const OVERVIEW_MOCK_ACTOR: SecurityOverviewActorContext = {
  actorId: '00000000-0000-4000-8000-000000000031',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.overview.view'],
  requestId: '00000000-0000-4000-8000-000000000032',
  ipAddress: '127.0.0.1',
};

export const OVERVIEW_MOCK_POSTURE: SecurityOverviewPosture = {
  securityScore: 90,
  activeSessionsCount: 12,
  blockedIpsCount: 3,
  activeThreatsCount: 1,
  failedLoginsCount: 4,
  threatEvents: [],
  mfaEnforcedRoles: ['SUPERADMIN', 'ADMIN'],
  generatedAt: '2026-12-20T00:00:00.000Z',
};

export const OVERVIEW_MOCK_SCENARIOS: Readonly<
  Record<SecurityOverviewScenarioState, { description: string; expectedStatus: number }>
> = {
  ideal: { description: 'Posture metrics, libraries, and admin directory loaded.', expectedStatus: 200 },
  empty: { description: 'Zero active sessions/threats/libraries returned.', expectedStatus: 200 },
  loading: { description: 'Pending async aggregation across security tables.', expectedStatus: 200 },
  validation_error: { description: 'Invalid probe UUID or short impersonation reason.', expectedStatus: 400 },
  unauthorized: { description: 'Actor missing superadmin role or overview permission.', expectedStatus: 403 },
  not_found: { description: 'Selected source/target library or target admin missing.', expectedStatus: 400 },
  conflict: { description: 'PostgreSQL 23505 unique conflict mapped cleanly.', expectedStatus: 409 },
  server_error: { description: 'Uninitialized DataSource or DB error fails closed.', expectedStatus: 500 },
};
