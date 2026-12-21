import { StatusCodes } from 'http-status-codes';
import type {
  PublicAuthApiEnvelope,
  PublicAuthSignInResponseData,
} from '@/app/frontend_public_auth/auth_sign_in/types/public_auth_sign_in.types';

const ACTIVE_SIGN_IN_DATA: PublicAuthSignInResponseData = {
  sessionId: '22222222-2222-4222-8222-222222222222',
  userId: '33333333-3333-4333-8333-333333333333',
  email: 'person@example.invalid',
  displayName: 'Aarav Mehta',
  role: 'admin',
  expiresAt: '2026-12-08T00:00:00.000Z',
  idempotencyKey: '44444444-4444-4444-8444-444444444444',
  mustChangePassword: false,
};

/** Envelope-symmetric MSW v2 scenario fixtures matching backend PublicAuthSignInCommandController responses. */
export const PUBLIC_AUTH_SIGN_IN_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: StatusCodes.OK,
    envelope: {
      success: true,
      message: 'AUTH.SIGN_IN_SUCCESS',
      requestId: '11111111-1111-4111-8111-111111111111',
      statusCode: StatusCodes.OK,
      data: ACTIVE_SIGN_IN_DATA,
    } satisfies PublicAuthApiEnvelope,
  },
  EMPTY_DATA: {
    status: StatusCodes.OK,
    envelope: {
      success: true,
      message: 'AUTH.SIGN_IN_REPLAYED',
      requestId: '11111111-1111-4111-8111-111111111112',
      statusCode: StatusCodes.OK,
      data: null,
    } satisfies PublicAuthApiEnvelope,
  },
  VALIDATION_400: {
    status: StatusCodes.BAD_REQUEST,
    envelope: {
      success: false,
      message: 'Validation failed',
      data: null,
      error: 'BAD_REQUEST',
      errorCode: 'VALIDATION.DTO.FAILED',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: '11111111-1111-4111-8111-111111111113',
      validationErrors: [{ field: 'email', message: 'Email is required' }],
    } satisfies PublicAuthApiEnvelope,
  },
  UNAUTHORIZED_401: {
    status: StatusCodes.UNAUTHORIZED,
    envelope: {
      success: false,
      message: 'Invalid credentials',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.SIGN_IN.INVALID_CREDENTIALS',
      statusCode: StatusCodes.UNAUTHORIZED,
      requestId: '11111111-1111-4111-8111-111111111114',
    } satisfies PublicAuthApiEnvelope,
  },
  FORBIDDEN_ROLE_403: {
    status: StatusCodes.FORBIDDEN,
    envelope: {
      success: false,
      message: 'Role not assigned',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.SIGN_IN.ROLE_NOT_ASSIGNED',
      statusCode: StatusCodes.FORBIDDEN,
      requestId: '11111111-1111-4111-8111-111111111115',
    } satisfies PublicAuthApiEnvelope,
  },
  FORBIDDEN_INACTIVE_403: {
    status: StatusCodes.FORBIDDEN,
    envelope: {
      success: false,
      message: 'Account inactive',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.SIGN_IN.ACCOUNT_INACTIVE',
      statusCode: StatusCodes.FORBIDDEN,
      requestId: '11111111-1111-4111-8111-111111111116',
    } satisfies PublicAuthApiEnvelope,
  },
  CONFLICT_409: {
    status: StatusCodes.CONFLICT,
    envelope: {
      success: false,
      message: 'Idempotency conflict',
      data: null,
      error: 'CONFLICT',
      errorCode: 'AUTH.SIGN_IN.IDEMPOTENCY_CONFLICT',
      statusCode: StatusCodes.CONFLICT,
      requestId: '11111111-1111-4111-8111-111111111117',
    } satisfies PublicAuthApiEnvelope,
  },
  LOCKED_429: {
    status: StatusCodes.TOO_MANY_REQUESTS,
    envelope: {
      success: false,
      message: 'Account locked',
      data: null,
      error: 'TOO_MANY_REQUESTS',
      errorCode: 'AUTH.SIGN_IN.ACCOUNT_LOCKED',
      statusCode: StatusCodes.TOO_MANY_REQUESTS,
      requestId: '11111111-1111-4111-8111-111111111118',
    } satisfies PublicAuthApiEnvelope,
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
      requestId: '11111111-1111-4111-8111-111111111119',
    } satisfies PublicAuthApiEnvelope,
  },
  SERVER_500_ERROR: {
    status: StatusCodes.INTERNAL_SERVER_ERROR,
    envelope: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.SIGN_IN.TRANSACTION_FAILED',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: '11111111-1111-4111-8111-111111111120',
    } satisfies PublicAuthApiEnvelope,
  },
  DATABASE_UNAVAILABLE_503: {
    status: StatusCodes.SERVICE_UNAVAILABLE,
    envelope: {
      success: false,
      message: 'Service unavailable',
      data: null,
      error: 'SERVICE_UNAVAILABLE',
      errorCode: 'AUTH.SIGN_IN.DATABASE_UNAVAILABLE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: '11111111-1111-4111-8111-111111111121',
    } satisfies PublicAuthApiEnvelope,
  },
  NETWORK_TIMEOUT: {
    delayMs: 15000,
    status: StatusCodes.GATEWAY_TIMEOUT,
    envelope: {
      success: false,
      message: 'Gateway timeout',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'AUTH.SIGN_IN.TIMEOUT',
      statusCode: StatusCodes.GATEWAY_TIMEOUT,
      requestId: '11111111-1111-4111-8111-111111111122',
    } satisfies PublicAuthApiEnvelope,
  },
} as const;
