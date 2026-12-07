export const PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: 200,
    envelope: {
      success: true,
      message: 'AUTH.PASSWORD_RESET_SUCCESS',
      requestId: '11111111-1111-4111-8111-111111111401',
      statusCode: 200,
      data: {
        userId: '33333333-3333-4333-8333-333333333401',
        sessionsRevoked: true,
        idempotencyKey: '44444444-4444-4444-8444-444444444401',
      },
    },
  },
  EMPTY_DATA: {
    status: 401,
    envelope: {
      success: false,
      message: 'AUTH.OTP_INVALID_OR_EXPIRED',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED',
      statusCode: 401,
      requestId: '11111111-1111-4111-8111-111111111402',
    },
  },
  SERVER_500_ERROR: {
    status: 500,
    envelope: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.PASSWORD_RESET.INTERNAL_ERROR',
      statusCode: 500,
      requestId: '11111111-1111-4111-8111-111111111403',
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
      errorCode: 'AUTH.PASSWORD_RESET.TIMEOUT',
      statusCode: 504,
      requestId: '11111111-1111-4111-8111-111111111404',
    },
  },
  UNAUTHORIZED_401: {
    status: 401,
    envelope: {
      success: false,
      message: 'AUTH.OTP_ATTEMPTS_EXCEEDED',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED',
      statusCode: 401,
      requestId: '11111111-1111-4111-8111-111111111405',
    },
  },
} as const;
