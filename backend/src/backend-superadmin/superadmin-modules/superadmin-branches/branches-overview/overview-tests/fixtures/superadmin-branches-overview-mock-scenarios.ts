// RESPONSIBILITY: Module-owned 8-state mock scenario catalog for branches-overview (Section 20 & Rule 81).
// FLOW: unit tests + harness -> superadmin-branches-overview-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

export const SUPERADMIN_BRANCHES_OVERVIEW_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'OK',
    data: [
      {
        id: '66666666-6666-4666-8666-666666666601',
        libraryId: '33333333-3333-4333-8333-333333333301',
        code: 'BR-DEL-01',
        name: 'Connaught Place Reading Hall',
        city: 'New Delhi',
        address: 'Block A, Connaught Place',
        capacity: 250,
        shiftsCount: 3,
        managerName: 'Vikram Mehta',
        managerEmail: 'vikram@libraryos.example',
        managerPhone: '+91 9876543210',
        status: 'active',
        allowedModules: { catalog: true, circulation: true, seats: true, fees: true },
        outstandingBooks: 0,
        memberDuesMinor: '0',
        revision: 0,
      },
    ],
    meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
  },
  EMPTY: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Superadmin role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Branch not found.', data: null, error: 'NOT_FOUND', errorCode: 'BRANCHES.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'code', message: 'Branch code must be uppercase.' }] },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED' },
});
