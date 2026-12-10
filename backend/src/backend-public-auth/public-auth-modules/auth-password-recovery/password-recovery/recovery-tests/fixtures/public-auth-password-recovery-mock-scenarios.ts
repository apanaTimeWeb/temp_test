// RESPONSIBILITY: 8-state mock scenario catalog for public auth password recovery (Gate 9).
// FLOW: Unit / Harness Tests -> PUBLIC_AUTH_PASSWORD_RECOVERY_MOCK_SCENARIOS

import { HttpStatus } from '@nestjs/common';

export const PUBLIC_AUTH_PASSWORD_RECOVERY_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      requestId: '11111111-1111-4111-8111-111111111301',
      statusCode: HttpStatus.OK,
      data: { accepted: true, idempotencyKey: '44444444-4444-4444-8444-444444444301' },
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      requestId: '11111111-1111-4111-8111-111111111302',
      statusCode: HttpStatus.OK,
      data: { accepted: true, idempotencyKey: null },
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Unauthorized',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.PASSWORD_RECOVERY.UNAUTHORIZED',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111303',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.TOO_MANY_REQUESTS,
    body: {
      success: false,
      message: 'Too many requests',
      data: null,
      error: 'TOO_MANY_REQUESTS',
      errorCode: 'AUTH.PASSWORD_RECOVERY.RATE_LIMITED',
      statusCode: HttpStatus.TOO_MANY_REQUESTS,
      requestId: '11111111-1111-4111-8111-111111111304',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: 'AUTH.PASSWORD_RECOVERY_ACCEPTED',
      requestId: '11111111-1111-4111-8111-111111111305',
      statusCode: HttpStatus.OK,
      data: { accepted: true, idempotencyKey: null },
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Validation failed',
      data: null,
      error: 'VALIDATION_ERROR',
      errorCode: 'VALIDATION.DTO.FAILED',
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: '11111111-1111-4111-8111-111111111306',
      validationErrors: [{ field: 'identity', message: 'identity should not be empty' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.PASSWORD_RECOVERY.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: '11111111-1111-4111-8111-111111111307',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    body: {
      success: false,
      message: 'AUTH.DATABASE_UNAVAILABLE',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'AUTH.PASSWORD_RECOVERY.DATABASE_UNAVAILABLE',
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      requestId: '11111111-1111-4111-8111-111111111308',
    },
  },
} as const;
