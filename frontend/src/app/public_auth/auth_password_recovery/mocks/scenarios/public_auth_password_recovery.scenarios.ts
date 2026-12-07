export const PUBLIC_AUTH_PASSWORD_RECOVERY_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: 200,
    envelope: {
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      requestId: '11111111-1111-4111-8111-111111111301',
      statusCode: 200,
      data: { accepted: true, idempotencyKey: '44444444-4444-4444-8444-444444444301' },
    },
  },
  EMPTY_DATA: {
    status: 200,
    envelope: {
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      requestId: '11111111-1111-4111-8111-111111111302',
      statusCode: 200,
      data: { accepted: true, idempotencyKey: null },
    },
  },
  SERVER_500_ERROR: {
    status: 500,
    envelope: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.PASSWORD_RECOVERY.INTERNAL_ERROR',
      statusCode: 500,
      requestId: '11111111-1111-4111-8111-111111111303',
    },
  },
  NETWORK_TIMEOUT: {
    delayMs: 15000,
    status: 504,
    envelope: {
      success: false,
      message: 'Gateway timeout',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'AUTH.PASSWORD_RECOVERY.TIMEOUT',
      statusCode: 504,
      requestId: '11111111-1111-4111-8111-111111111304',
    },
  },
  UNAUTHORIZED_401: {
    status: 429,
    envelope: {
      success: false,
      message: 'Too many requests',
      data: null,
      error: 'TOO_MANY_REQUESTS',
      errorCode: 'AUTH.PASSWORD_RECOVERY.RATE_LIMITED',
      statusCode: 429,
      requestId: '11111111-1111-4111-8111-111111111305',
    },
  },
} as const;
