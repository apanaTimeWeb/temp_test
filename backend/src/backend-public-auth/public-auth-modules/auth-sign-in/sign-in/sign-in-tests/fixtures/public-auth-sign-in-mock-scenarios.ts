// RESPONSIBILITY: 8-state mock scenario catalog for public auth sign-in (Gate 9).
// FLOW: Unit / Harness Tests -> PUBLIC_AUTH_SIGN_IN_MOCK_SCENARIOS

import { HttpStatus } from '@nestjs/common';

export const PUBLIC_AUTH_SIGN_IN_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: 'AUTH.SIGN_IN_SUCCESS',
      requestId: '11111111-1111-4111-8111-111111111111',
      statusCode: HttpStatus.OK,
      data: {
        sessionId: '22222222-2222-4222-8222-222222222222',
        accessToken: 'mock-access-token.payload.signature',
        refreshToken: 'mock-refresh-token.payload.signature',
        userId: '33333333-3333-4333-8333-333333333333',
        email: 'owner@takshila.org',
        displayName: 'Aarav Mehta',
        role: 'superadmin',
        expiresAt: '2026-12-08T00:15:00.000Z',
        refreshExpiresAt: '2026-12-15T00:00:00.000Z',
        idempotencyKey: '44444444-4444-4444-8444-444444444444',
        mustChangePassword: false,
      },
    },
  },
  EMPTY: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'AUTH.INVALID_CREDENTIALS',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.SIGN_IN.INVALID_CREDENTIALS',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111112',
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'AUTH.INVALID_CREDENTIALS',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.SIGN_IN.INVALID_CREDENTIALS',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111113',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: 'AUTH.ROLE_NOT_ASSIGNED',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.SIGN_IN.ROLE_NOT_ASSIGNED',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: '11111111-1111-4111-8111-111111111114',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'AUTH.INVALID_CREDENTIALS',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.SIGN_IN.INVALID_CREDENTIALS',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111115',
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
      requestId: '11111111-1111-4111-8111-111111111116',
      validationErrors: [{ field: 'email', message: 'email should not be empty' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'AUTH.SIGN_IN_TRANSACTION_FAILED',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.SIGN_IN.TRANSACTION_FAILED',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: '11111111-1111-4111-8111-111111111117',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    body: {
      success: false,
      message: 'AUTH.DATABASE_UNAVAILABLE',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'AUTH.SIGN_IN.DATABASE_UNAVAILABLE',
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      requestId: '11111111-1111-4111-8111-111111111118',
    },
  },
} as const;
