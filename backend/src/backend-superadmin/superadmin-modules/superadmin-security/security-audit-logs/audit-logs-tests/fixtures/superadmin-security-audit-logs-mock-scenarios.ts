// RESPONSIBILITY: Standard 8-state mock scenario catalog for security-audit-logs (Rule 20/Gate 9).
// FLOW: unit tests -> SUPERADMIN_SECURITY_AUDIT_LOGS_MOCK_SCENARIOS

export const SUPERADMIN_SECURITY_AUDIT_LOGS_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: Object.freeze({
    statusCode: 200,
    total: 1,
    items: [
      {
        id: 'audit-fixture-001',
        actorId: 'superadmin-fixture-1',
        operation: 'SECURITY.MFA.UPDATED',
        resourceType: 'MFA_POLICY',
        resourceId: 'global',
        occurredAt: '2026-06-01T00:00:00.000Z',
      },
    ],
  }),
  EMPTY: Object.freeze({ statusCode: 200, total: 0, items: [] }),
  UNAUTHORIZED: Object.freeze({ statusCode: 401, errorCode: 'AUTH.TOKEN.INVALID' }),
  FORBIDDEN: Object.freeze({ statusCode: 403, errorCode: 'SECURITY.AUDIT_LOGS.FORBIDDEN' }),
  NOT_FOUND: Object.freeze({ statusCode: 404, errorCode: 'SECURITY.AUDIT_LOGS.NOT_FOUND' }),
  VALIDATION_ERROR: Object.freeze({ statusCode: 400, errorCode: 'SECURITY.AUDIT_LOGS.VALIDATION_FAILED' }),
  SERVER_500: Object.freeze({ statusCode: 500, errorCode: 'SECURITY.AUDIT_LOGS.QUERY_FAILED' }),
  TIMEOUT: Object.freeze({ statusCode: 504, errorCode: 'SYSTEM.REQUEST.TIMEOUT' }),
});
