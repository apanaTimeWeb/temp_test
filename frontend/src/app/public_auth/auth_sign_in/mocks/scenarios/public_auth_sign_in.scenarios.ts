import type { PublicAuthApiEnvelope, PublicAuthSignInResponseData } from '@/app/public_auth/auth_sign_in/types/PublicAuthSignInApiTypes';

export const PUBLIC_AUTH_SIGN_IN_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: 200,
    envelope: {
      success: true,
      message: 'AUTH.SIGN_IN_SUCCESS',
      requestId: '11111111-1111-4111-8111-111111111111',
      statusCode: 200,
      data: {
        sessionId: '22222222-2222-4222-8222-222222222222',
        userId: '33333333-3333-4333-8333-333333333333',
        email: 'person@example.invalid',
        displayName: 'Aarav Mehta',
        role: 'admin',
        expiresAt: '2026-12-08T00:00:00.000Z',
        idempotencyKey: '44444444-4444-4444-8444-444444444444',
      } satisfies PublicAuthSignInResponseData,
    } satisfies PublicAuthApiEnvelope<PublicAuthSignInResponseData>,
  },
  EMPTY_DATA: {
    status: 401,
    envelope: {
      success: false,
      message: 'AUTH.INVALID_CREDENTIALS',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.SIGN_IN.INVALID_CREDENTIALS',
      statusCode: 401,
      requestId: '11111111-1111-4111-8111-111111111112',
    } satisfies PublicAuthApiEnvelope<null>,
  },
  SERVER_500_ERROR: {
    status: 500,
    envelope: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.SIGN_IN.INTERNAL_ERROR',
      statusCode: 500,
      requestId: '11111111-1111-4111-8111-111111111113',
    } satisfies PublicAuthApiEnvelope<null>,
  },
  NETWORK_TIMEOUT: {
    delayMs: 15000,
    status: 504,
    envelope: {
      success: false,
      message: 'Gateway timeout',
      data: null,
      error: 'GATEWAY_TIMEOUT',
      errorCode: 'AUTH.SIGN_IN.TIMEOUT',
      statusCode: 504,
      requestId: '11111111-1111-4111-8111-111111111114',
    } satisfies PublicAuthApiEnvelope<null>,
  },
  UNAUTHORIZED_401: {
    status: 401,
    envelope: {
      success: false,
      message: 'AUTH.INVALID_CREDENTIALS',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.SIGN_IN.INVALID_CREDENTIALS',
      statusCode: 401,
      requestId: '11111111-1111-4111-8111-111111111115',
    } satisfies PublicAuthApiEnvelope<null>,
  },
} as const;
