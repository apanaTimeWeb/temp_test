import { StatusCodes } from 'http-status-codes';

/** Envelope-symmetric MSW scenarios mirrored from backend PublicAuthAccountRegistrationCommandController & PublicAuthHttpExceptionFilter. */
export const PUBLIC_AUTH_REGISTRATION_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: StatusCodes.CREATED,
    envelope: {
      success: true,
      message: 'AUTH.REGISTRATION_CREATED',
      requestId: '11111111-1111-4111-8111-111111111201',
      statusCode: StatusCodes.CREATED,
      data: {
        registrationId: '22222222-2222-4222-8222-222222222201',
        userId: '33333333-3333-4333-8333-333333333201',
        ownerName: 'Aarav Mehta',
        libraryName: 'Takshila Central Library',
        email: 'person@example.invalid',
        phone: '+919876543210',
        status: 'PENDING_WIZARD',
        idempotencyKey: '44444444-4444-4444-8444-444444444201',
        createdAt: '2026-12-07T00:00:00.000Z',
      },
    },
  },
  EMPTY_DATA: {
    status: StatusCodes.CREATED,
    envelope: {
      success: true,
      message: 'AUTH.REGISTRATION_REPLAYED',
      requestId: '11111111-1111-4111-8111-111111111202',
      statusCode: StatusCodes.CREATED,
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
      requestId: '11111111-1111-4111-8111-111111111206',
      validationErrors: [{ field: 'email', message: 'email must be an email' }],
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
      requestId: '11111111-1111-4111-8111-111111111207',
    },
  },
  CONFLICT_409: {
    status: StatusCodes.CONFLICT,
    envelope: {
      success: false,
      message: 'AUTH.EMAIL_ALREADY_REGISTERED',
      data: null,
      error: 'CONFLICT',
      errorCode: 'AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED',
      statusCode: StatusCodes.CONFLICT,
      requestId: '11111111-1111-4111-8111-111111111205',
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
      requestId: '11111111-1111-4111-8111-111111111208',
    },
  },
  SERVER_500_ERROR: {
    status: StatusCodes.INTERNAL_SERVER_ERROR,
    envelope: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.REGISTRATION.TRANSACTION_FAILED',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: '11111111-1111-4111-8111-111111111203',
    },
  },
  DATABASE_UNAVAILABLE_503: {
    status: StatusCodes.SERVICE_UNAVAILABLE,
    envelope: {
      success: false,
      message: 'AUTH.DATABASE_UNAVAILABLE',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'AUTH.REGISTRATION.DATABASE_UNAVAILABLE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: '11111111-1111-4111-8111-111111111209',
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
      errorCode: 'AUTH.REGISTRATION.TIMEOUT',
      statusCode: StatusCodes.GATEWAY_TIMEOUT,
      requestId: '11111111-1111-4111-8111-111111111204',
    },
  },
} as const;
