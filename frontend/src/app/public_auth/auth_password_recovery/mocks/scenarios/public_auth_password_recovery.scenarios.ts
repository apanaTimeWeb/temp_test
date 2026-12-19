import { StatusCodes } from 'http-status-codes';

/** Envelope-symmetric MSW scenarios mirrored from backend PublicAuthPasswordRecoveryCommandController & PublicAuthHttpExceptionFilter. */
export const PUBLIC_AUTH_PASSWORD_RECOVERY_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: StatusCodes.OK,
    envelope: {
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      requestId: '11111111-1111-4111-8111-111111111301',
      statusCode: StatusCodes.OK,
      data: { accepted: true, idempotencyKey: '44444444-4444-4444-8444-444444444301' },
    },
  },
  EMPTY_DATA: {
    status: StatusCodes.OK,
    envelope: {
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      requestId: '11111111-1111-4111-8111-111111111302',
      statusCode: StatusCodes.OK,
      data: { accepted: true, idempotencyKey: null },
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
      requestId: '11111111-1111-4111-8111-111111111306',
      validationErrors: [{ field: 'identity', message: 'identity must not be empty' }],
    },
  },
  UNAUTHORIZED_401: {
    status: StatusCodes.UNAUTHORIZED,
    envelope: {
      success: false,
      message: 'Unauthorized',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.TOKEN.INVALID',
      statusCode: StatusCodes.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111307',
    },
  },
  CONFLICT_409: {
    status: StatusCodes.CONFLICT,
    envelope: {
      success: false,
      message: 'AUTH.IDEMPOTENCY_CONFLICT',
      data: null,
      error: 'CONFLICT',
      errorCode: 'AUTH.PASSWORD_RECOVERY.IDEMPOTENCY_CONFLICT',
      statusCode: StatusCodes.CONFLICT,
      requestId: '11111111-1111-4111-8111-111111111308',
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
      requestId: '11111111-1111-4111-8111-111111111305',
    },
  },
  SERVER_500_ERROR: {
    status: StatusCodes.INTERNAL_SERVER_ERROR,
    envelope: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.PASSWORD_RECOVERY.TRANSACTION_FAILED',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: '11111111-1111-4111-8111-111111111303',
    },
  },
  DATABASE_UNAVAILABLE_503: {
    status: StatusCodes.SERVICE_UNAVAILABLE,
    envelope: {
      success: false,
      message: 'AUTH.DATABASE_UNAVAILABLE',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'AUTH.PASSWORD_RECOVERY.DATABASE_UNAVAILABLE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: '11111111-1111-4111-8111-111111111309',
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
      errorCode: 'AUTH.PASSWORD_RECOVERY.TIMEOUT',
      statusCode: StatusCodes.GATEWAY_TIMEOUT,
      requestId: '11111111-1111-4111-8111-111111111304',
    },
  },
} as const;
