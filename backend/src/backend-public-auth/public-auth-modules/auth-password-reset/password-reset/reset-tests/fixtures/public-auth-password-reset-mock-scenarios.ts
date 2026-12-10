// RESPONSIBILITY: 8-state mock scenario catalog for public auth password reset (Gate 9).
// FLOW: Unit / Harness Tests -> PUBLIC_AUTH_PASSWORD_RESET_MOCK_SCENARIOS

import { HttpStatus } from '@nestjs/common';

export const PUBLIC_AUTH_PASSWORD_RESET_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: 'AUTH.PASSWORD_RESET_SUCCESS',
      requestId: '11111111-1111-4111-8111-111111111401',
      statusCode: HttpStatus.OK,
      data: {
        userId: '33333333-3333-4333-8333-333333333401',
        sessionsRevoked: true,
        idempotencyKey: '44444444-4444-4444-8444-444444444401',
      },
    },
  },
  EMPTY: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'AUTH.OTP_INVALID_OR_EXPIRED',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111402',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'AUTH.OTP_INVALID_OR_EXPIRED',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111403',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'AUTH.OTP_ATTEMPTS_EXCEEDED',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.PASSWORD_RESET.OTP_ATTEMPTS_EXCEEDED',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111404',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'AUTH.OTP_INVALID_OR_EXPIRED',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.PASSWORD_RESET.OTP_INVALID_OR_EXPIRED',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111405',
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
      requestId: '11111111-1111-4111-8111-111111111406',
      validationErrors: [{ field: 'otp', message: 'otp must match /^\\d{6}$/ regular expression' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.PASSWORD_RESET.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: '11111111-1111-4111-8111-111111111407',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    body: {
      success: false,
      message: 'AUTH.DATABASE_UNAVAILABLE',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'AUTH.PASSWORD_RESET.DATABASE_UNAVAILABLE',
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      requestId: '11111111-1111-4111-8111-111111111408',
    },
  },
} as const;
