// RESPONSIBILITY: Standard 8-state mock scenario catalog for security-active-sessions (Rule 20/Gate 9).
// FLOW: unit tests / standalone harness -> SUPERADMIN_SECURITY_ACTIVE_SESSIONS_MOCK_SCENARIOS

export const SUPERADMIN_SECURITY_ACTIVE_SESSIONS_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: Object.freeze({
    statusCode: 200,
    items: [
      {
        sessionId: 'sess-fixture-001',
        actorId: 'superadmin-fixture-1',
        ipAddress: '127.0.0.1',
        userAgent: 'Chrome/130',
        status: 'ACTIVE' as const,
        createdAt: '2026-06-01T00:00:00.000Z',
        role: 'SUPERADMIN',
      },
    ],
  }),
  EMPTY: Object.freeze({ statusCode: 200, items: [] }),
  UNAUTHORIZED: Object.freeze({ statusCode: 401, errorCode: 'AUTH.TOKEN.INVALID' }),
  FORBIDDEN: Object.freeze({ statusCode: 403, errorCode: 'SECURITY.ACTIVE_SESSIONS.FORBIDDEN' }),
  NOT_FOUND: Object.freeze({ statusCode: 404, errorCode: 'SECURITY.ACTIVE_SESSIONS.NOT_FOUND' }),
  VALIDATION_ERROR: Object.freeze({ statusCode: 400, errorCode: 'SECURITY.ACTIVE_SESSIONS.INVALID_QUERY' }),
  SERVER_500: Object.freeze({ statusCode: 500, errorCode: 'SECURITY.ACTIVE_SESSIONS.QUERY_FAILED' }),
  TIMEOUT: Object.freeze({ statusCode: 504, errorCode: 'SYSTEM.REQUEST.TIMEOUT' }),
});
