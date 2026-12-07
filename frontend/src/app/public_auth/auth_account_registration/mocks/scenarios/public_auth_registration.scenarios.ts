export const PUBLIC_AUTH_REGISTRATION_SCENARIOS = {
  ACTIVE_RECORDS: {
    status: 201,
    envelope: {
      success: true,
      message: 'AUTH.REGISTRATION_CREATED',
      requestId: '11111111-1111-4111-8111-111111111201',
      statusCode: 201,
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
    status: 201,
    envelope: {
      success: true,
      message: 'AUTH.REGISTRATION_REPLAYED',
      requestId: '11111111-1111-4111-8111-111111111202',
      statusCode: 201,
      data: null,
    },
  },
  SERVER_500_ERROR: {
    status: 500,
    envelope: {
      success: false,
      message: 'Internal server error',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'AUTH.REGISTRATION.INTERNAL_ERROR',
      statusCode: 500,
      requestId: '11111111-1111-4111-8111-111111111203',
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
      errorCode: 'AUTH.REGISTRATION.TIMEOUT',
      statusCode: 504,
      requestId: '11111111-1111-4111-8111-111111111204',
    },
  },
  UNAUTHORIZED_401: {
    status: 409,
    envelope: {
      success: false,
      message: 'AUTH.EMAIL_ALREADY_REGISTERED',
      data: null,
      error: 'CONFLICT',
      errorCode: 'AUTH.REGISTRATION.EMAIL_ALREADY_REGISTERED',
      statusCode: 409,
      requestId: '11111111-1111-4111-8111-111111111205',
    },
  },
} as const;
