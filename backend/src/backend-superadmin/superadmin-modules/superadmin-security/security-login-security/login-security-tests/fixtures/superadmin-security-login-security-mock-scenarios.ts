// RESPONSIBILITY: Standard 8-state mock scenario catalog for security-login-security (Rule 20/Gate 9).
// FLOW: unit tests -> SUPERADMIN_SECURITY_LOGIN_SECURITY_MOCK_SCENARIOS

export const SUPERADMIN_SECURITY_LOGIN_SECURITY_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: Object.freeze({
    statusCode: 200,
    policy: {
      maxFailed: 5,
      lockDuration: 15,
      sessionTimeout: 60,
      forceLogout: false,
      progressiveDelay: true,
      ipAutoQuarantine: true,
      captchaTrigger: true,
      singleConcurrentSession: true,
      inviteExpiryHours: 24 as const,
      resetTokenExpiryMins: 15,
      suspiciousTravelAlert: true,
      updatedAt: '2026-06-01T00:00:00.000Z',
    },
  }),
  EMPTY: Object.freeze({ statusCode: 200, total: 0, items: [] }),
  UNAUTHORIZED: Object.freeze({ statusCode: 401, errorCode: 'AUTH.TOKEN.INVALID' }),
  FORBIDDEN: Object.freeze({ statusCode: 403, errorCode: 'SECURITY.LOGIN.FORBIDDEN' }),
  NOT_FOUND: Object.freeze({ statusCode: 404, errorCode: 'SECURITY.LOGIN.NOT_FOUND' }),
  VALIDATION_ERROR: Object.freeze({ statusCode: 400, errorCode: 'SECURITY.LOGIN.VALIDATION_FAILED' }),
  SERVER_500: Object.freeze({ statusCode: 500, errorCode: 'SECURITY.LOGIN.QUERY_FAILED' }),
  TIMEOUT: Object.freeze({ statusCode: 504, errorCode: 'SYSTEM.REQUEST.TIMEOUT' }),
});
