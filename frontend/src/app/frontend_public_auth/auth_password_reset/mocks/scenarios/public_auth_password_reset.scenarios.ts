import { StatusCodes } from 'http-status-codes';

/** Envelope-symmetric MSW scenarios mirrored from backend PublicAuthPasswordResetCommandController & PublicAuthHttpExceptionFilter. */
export const PUBLIC_AUTH_PASSWORD_RESET_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: StatusCodes.OK,
    envelope: {
      success: true,
      message: 'AUTH.PASSWORD_RESET_SUCCESS',
      requestId: '11111111-1111-4111-8111-111111111401',
      statusCode: StatusCodes.OK,
      data: {
        userId: '33333333-3333-4333-8333-333333333401',
        sessionsRevoked: true,
        idempotencyKey: '44444444-4444-4444-8444-444444444401',
      },
    },
  },
  EMPTY_DATA: {
    status: StatusCodes.OK,
    envelope: {
      success: true,
      message: 'AUTH.PASSWORD_RESET_SUCCESS',
      requestId: '11111111-1111-4111-8111-111111111402',
      statusCode: StatusCodes.OK,
      data: null,
    },
  },
  VALIDATION_400: {
    status: StatusCodes.BAD_REQUEST,
    envelope: {
      success: false,
      message: 'Validation failed. Please check the highlighted fields.',
      data: null,
      error: 'VALIDATION_ERROR',
      errorCode: 'VALIDATION.DTO.FAILED',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: '11111111-1111-4111-8111-111111111406',
      validationErrors: [{ field: 'otp', message: 'otp must be 6 digits' }],
    },
  },
  UNAUTHORIZED_401: {
    status: StatusCodes.UNAUTHORIZED,
    envelope: {
      success: false,
      message: 'AUTH.OTP_INVALID_OR_EXPIRED',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED',
      statusCode: StatusCodes.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111407',
    },
  },
  OTP_ATTEMPTS_EXCEEDED_401: {
    status: StatusCodes.UNAUTHORIZED,
    envelope: {
      success: false,
      message: 'AUTH.OTP_ATTEMPTS_EXCEEDED',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED',
      statusCode: StatusCodes.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111405',
    },
  },
  CONFLICT_409: {
    status: StatusCodes.CONFLICT,
    envelope: {
      success: false,
      message: 'AUTH.IDEMPOTENCY_CONFLICT',
      data: null,
      error: 'CONFLICT',
      errorCode: 'AUTH.PASSWORD_RESET.IDEMPOTENCY_CONFLICT',
      statusCode: StatusCodes.CONFLICT,
      requestId: '11111111-1111-4111-8111-111111111408',
    },
  },
  RATE_LIMITED_429: {
    status: StatusCodes.TOO_MANY_REQUESTS,
    envelope: {
      success: false,
      message: 'Too many requests',
      data: null,
      error: 'TOO_MANY_REQUESTS',
      errorCode: 'RATE_LIMIT.REQUEST.EXCEEDED',
      statusCode: StatusCodes.TOO_MANY_REQUESTS,
      requestId: '11111111-1111-4111-8111-111111111409',
    },
  },
  SERVER_500_ERROR: {
    status: StatusCodes.INTERNAL_SERVER_ERROR,
    envelope: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.PASSWORD_RESET.TRANSACTION_FAILED',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: '11111111-1111-4111-8111-111111111403',
    },
  },
  DATABASE_UNAVAILABLE_503: {
    status: StatusCodes.SERVICE_UNAVAILABLE,
    envelope: {
      success: false,
      message: 'AUTH.DATABASE_UNAVAILABLE',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: '11111111-1111-4111-8111-111111111410',
    },
  },
  NETWORK_TIMEOUT: {
    delayMs: 15000,
    status: StatusCodes.GATEWAY_TIMEOUT,
    envelope: {
      success: false,
      message: 'Gateway timeout',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'AUTH.PASSWORD_RESET.TIMEOUT',
      statusCode: StatusCodes.GATEWAY_TIMEOUT,
      requestId: '11111111-1111-4111-8111-111111111404',
    },
  },
} as const;
