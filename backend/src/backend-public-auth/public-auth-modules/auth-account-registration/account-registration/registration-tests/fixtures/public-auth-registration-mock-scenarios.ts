// RESPONSIBILITY: 8-state mock scenario catalog for public auth account registration (Gate 9).
// FLOW: Unit / Harness Tests -> PUBLIC_AUTH_REGISTRATION_MOCK_SCENARIOS

import { HttpStatus } from '@nestjs/common';

export const PUBLIC_AUTH_REGISTRATION_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.CREATED,
    body: {
      success: true,
      message: 'AUTH.REGISTRATION_CREATED',
      requestId: '11111111-1111-4111-8111-111111111201',
      statusCode: HttpStatus.CREATED,
      data: {
        registrationId: '22222222-2222-4222-8222-222222222201',
        userId: '33333333-3333-4333-8333-333333333201',
        ownerName: 'Aarav Mehta',
        libraryName: 'Takshila Central Library',
        email: 'owner@takshila.org',
        phone: '+919876543210',
        status: 'PENDING_WIZARD',
        idempotencyKey: '44444444-4444-4444-8444-444444444201',
        createdAt: '2026-12-07T00:00:00.000Z',
      },
    },
  },
  EMPTY: {
    statusCode: HttpStatus.CREATED,
    body: {
      success: true,
      message: 'AUTH.REGISTRATION_REPLAYED',
      requestId: '11111111-1111-4111-8111-111111111202',
      statusCode: HttpStatus.CREATED,
      data: null,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Unauthorized',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.REGISTRATION.UNAUTHORIZED',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111203',
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.CONFLICT,
    body: {
      success: false,
      message: 'AUTH.EMAIL_ALREADY_REGISTERED',
      data: null,
      error: 'CONFLICT',
      errorCode: 'AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED',
      statusCode: HttpStatus.CONFLICT,
      requestId: '11111111-1111-4111-8111-111111111204',
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: 'Role not found',
      data: null,
      error: 'NOT_FOUND',
      errorCode: 'AUTH.REGISTRATION.ROLE_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: '11111111-1111-4111-8111-111111111205',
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
      requestId: '11111111-1111-4111-8111-111111111206',
      validationErrors: [{ field: 'email', message: 'email must be an email' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.REGISTRATION.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: '11111111-1111-4111-8111-111111111207',
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    body: {
      success: false,
      message: 'AUTH.DATABASE_UNAVAILABLE',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'AUTH.REGISTRATION.DATABASE_UNAVAILABLE',
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      requestId: '11111111-1111-4111-8111-111111111208',
    },
  },
} as const;
