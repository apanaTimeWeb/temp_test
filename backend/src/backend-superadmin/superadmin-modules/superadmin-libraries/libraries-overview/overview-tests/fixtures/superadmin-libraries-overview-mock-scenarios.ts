// RESPONSIBILITY: Module-owned 8-state mock scenario catalog for libraries-overview (Section 20 & Rule 81).
// FLOW: unit tests + harness -> superadmin-libraries-overview-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

export const SUPERADMIN_LIBRARIES_OVERVIEW_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: 'OK',
    data: [
      {
        id: '33333333-3333-4333-8333-333333333301',
        name: 'Central Study Hub',
        code: 'CENTRAL01',
        city: 'Jaipur',
        location: 'Jaipur, RJ',
        owner: 'Aarav Sharma',
        email: 'aarav@centralstudy.example',
        phone: '+91 9876543210',
        gstNumber: '08ABCDE1234F1Z5',
        status: 'Active',
        plan: 'Professional',
        branches: 2,
        students: 450,
        adminPanelEnabled: true,
        managerModules: { attendance: true, seats_matrix: true, fee_collection: true },
        revision: 0,
      },
    ],
    meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
  },
  EMPTY: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Superadmin role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Library not found.', data: null, error: 'NOT_FOUND', errorCode: 'LIBRARIES.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'email', message: 'Valid email is required.' }] },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED' },
});
