// RESPONSIBILITY: Module-owned 8-state mock scenario catalog for plans-promotions (Section 20 & Rule 81).
// FLOW: unit tests + harness -> superadmin-plans-promotions-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

export const SUPERADMIN_PLANS_PROMOTIONS_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'OK',
    data: [
      {
        id: '22222222-2222-4222-8222-222222222201',
        code: 'LAUNCH20',
        description: 'Launch 20% off',
        active: true,
        discountKind: 'PERCENT',
        discountAmountMinor: null,
        currency: null,
        discountPercent: 20,
        expiresAt: '2027-12-31T23:59:59.000Z',
        maxUses: 100,
        usesCount: 12,
        status: 'Active',
        revision: 0,
      },
    ],
    meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'OK',
    data: [],
    meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication required.',
    data: null,
    error: 'UNAUTHORIZED',
    errorCode: 'AUTH.TOKEN.INVALID',
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'Superadmin role required.',
    data: null,
    error: 'FORBIDDEN',
    errorCode: 'AUTH.ROLE.FORBIDDEN',
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Promotion not found.',
    data: null,
    error: 'NOT_FOUND',
    errorCode: 'PROMOTIONS.RESOURCE.NOT_FOUND',
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'Validation failed.',
    data: null,
    error: 'VALIDATION_ERROR',
    errorCode: 'VALIDATION.DTO.FAILED',
    validationErrors: [{ field: 'code', message: 'Promo code must be 3-32 uppercase characters.' }],
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Unexpected server error.',
    data: null,
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'SYSTEM.INTERNAL.ERROR',
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Upstream timeout.',
    data: null,
    error: 'GATEWAY_TIMEOUT',
    errorCode: 'SYSTEM.TIMEOUT.EXCEEDED',
  },
});
