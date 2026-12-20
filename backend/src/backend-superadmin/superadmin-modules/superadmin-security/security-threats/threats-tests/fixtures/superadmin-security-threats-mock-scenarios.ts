// RESPONSIBILITY: 8-state offline mock scenario catalog for security-threats tests.
// FLOW: threats-tests/unit/superadmin-security-threats-use-cases.test.ts -> mock-scenarios

import type {
  SecurityThreatRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-types/superadmin-security-threats-record.types.js';

export type SecurityThreatsScenarioState =
  | 'ideal'
  | 'empty'
  | 'loading'
  | 'validation_error'
  | 'unauthorized'
  | 'not_found'
  | 'conflict'
  | 'server_error';

export const THREATS_MOCK_ACTOR = {
  actorId: '00000000-0000-4000-8000-000000000033',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.security.threats.view', 'superadmin.security.threats.create'],
  requestId: '00000000-0000-4000-8000-000000000034',
  ipAddress: '127.0.0.1',
} as const;

export const THREATS_MOCK_RECORD: SecurityThreatRecord = {
  id: '00000000-0000-4000-8000-000000000099',
  severity: 'HIGH',
  sourceIp: '203.0.113.42',
  description: 'Credential stuffing burst detected on login endpoint',
  status: 'OPEN',
  detectedAt: '2026-12-20T00:00:00.000Z',
  targetEmail: 'admin@libraryos.test',
  reason: 'Rate limit exceeded',
  mitigatedAt: null,
  mitigatedBy: null,
};

export const THREATS_MOCK_SCENARIOS: Readonly<
  Record<SecurityThreatsScenarioState, { description: string; expectedStatus: number }>
> = {
  ideal: { description: 'Filtered threats page and counts returned.', expectedStatus: 200 },
  empty: { description: 'Zero threat rows match filter.', expectedStatus: 200 },
  loading: { description: 'Pending async query against repository port.', expectedStatus: 200 },
  validation_error: { description: 'Invalid IP or query parameters rejected.', expectedStatus: 400 },
  unauthorized: { description: 'Actor missing superadmin threats permission.', expectedStatus: 403 },
  not_found: { description: 'Mitigate target threat ID not found.', expectedStatus: 404 },
  conflict: { description: 'Duplicate or soft-deleted threat ID returns 409.', expectedStatus: 409 },
  server_error: { description: 'Uninitialized DataSource or DB failure fails closed.', expectedStatus: 500 },
};
