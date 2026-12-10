// RESPONSIBILITY: Module-owned 8-state mock scenario catalog for communication-notification-center (Section 20 & Rule 81).
// FLOW: unit tests + harness -> manager-communication-notification-center-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

export const MANAGER_COMMUNICATION_NOTIFICATION_CENTER_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [{ id: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }], meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Manager role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Resource not found.', data: null, error: 'NOT_FOUND', errorCode: 'COMMUNICATION.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'id', message: 'id must be a UUID.' }] },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED' },
});
