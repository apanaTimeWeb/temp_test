// RESPONSIBILITY: Mock scenario catalog for users-directory tests (canonical 8 states).
// FLOW: unit tests + harness -> superadmin-users-directory-mock-scenarios.ts -> deterministic scenario payloads

import { HttpStatus } from '@nestjs/common';

import type { SuperadminDirectoryUserRecord } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-types/superadmin-users-directory-types.js';

export const USERS_DIRECTORY_MOCK_SCENARIOS: readonly SuperadminDirectoryUserRecord[] = [
  {
    id: 'usr-001',
    name: 'Aarav Mehta',
    username: 'aarav.mehta',
    email: 'aarav@libraryos.in',
    phone: '+919811111101',
    role: 'SuperAdmin',
    branch: 'HQ Platform',
    twoFactor: true,
    status: 'Active',
    updatedAt: '2026-06-01T00:00:00.000Z',
  },
  {
    id: 'usr-002',
    name: 'Priya Sharma',
    username: 'priya.sharma',
    email: 'priya@takshila.org',
    phone: '+919811111102',
    role: 'Admin',
    branch: 'Takshila Main',
    twoFactor: true,
    status: 'Active',
    updatedAt: '2026-06-02T00:00:00.000Z',
  },
  {
    id: 'usr-003',
    name: 'Rohan Verma',
    username: 'rohan.verma',
    email: 'rohan@nalanda.org',
    role: 'Manager',
    branch: 'Nalanda North',
    twoFactor: false,
    status: 'Locked',
    updatedAt: '2026-06-03T00:00:00.000Z',
  },
];

// Canonical backend 8-state mock scenario catalog (Rule 20 / Gate 9): ACTIVE, EMPTY, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, VALIDATION_ERROR, SERVER_500, TIMEOUT.
export const SUPERADMIN_USERS_DIRECTORY_MOCK_SCENARIOS = Object.freeze({
  ACTIVE: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [{ id: '00000000-0000-4000-8000-000000000001', status: 'ACTIVE' }], meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false } },
  EMPTY: { statusCode: HttpStatus.OK, success: true, message: 'OK', data: [], meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false } },
  UNAUTHORIZED: { statusCode: HttpStatus.UNAUTHORIZED, success: false, message: 'Authentication required.', data: null, error: 'UNAUTHORIZED', errorCode: 'AUTH.TOKEN.INVALID' },
  FORBIDDEN: { statusCode: HttpStatus.FORBIDDEN, success: false, message: 'Superadmin role required.', data: null, error: 'FORBIDDEN', errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { statusCode: HttpStatus.NOT_FOUND, success: false, message: 'Resource not found.', data: null, error: 'NOT_FOUND', errorCode: 'USERS.RESOURCE.NOT_FOUND' },
  VALIDATION_ERROR: { statusCode: HttpStatus.BAD_REQUEST, success: false, message: 'Validation failed.', data: null, error: 'VALIDATION_ERROR', errorCode: 'VALIDATION.DTO.FAILED', validationErrors: [{ field: 'id', message: 'id must be a UUID.' }] },
  SERVER_500: { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, success: false, message: 'Unexpected server error.', data: null, error: 'INTERNAL_SERVER_ERROR', errorCode: 'SYSTEM.INTERNAL.ERROR' },
  TIMEOUT: { statusCode: HttpStatus.GATEWAY_TIMEOUT, success: false, message: 'Upstream timeout.', data: null, error: 'GATEWAY_TIMEOUT', errorCode: 'SYSTEM.TIMEOUT.EXCEEDED' },
});
