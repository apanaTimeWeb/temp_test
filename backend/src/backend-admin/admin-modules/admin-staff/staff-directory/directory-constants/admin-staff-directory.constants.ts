// RESPONSIBILITY: Constants, enums, events, and error codes for staff directory.
// FLOW: AdminStaffDirectoryCommandController | AdminStaffDirectoryCreateDto | AdminStaffDirectoryQueryController | AdminStaffDirectoryUpdateDto | +1 more -> admin-staff-directory.constants.ts

export const ADMIN_STAFF_DIRECTORY_RATE_TIER = 'ADMIN_STAFF_STANDARD' as const;

export const ADMIN_STAFF_STATUS_VALUES = ['ACTIVE', 'SUSPENDED', 'DEACTIVATED'] as const;

export const ADMIN_STAFF_DIRECTORY_EVENTS = {
  CREATED: 'admin.staff.created',
  UPDATED: 'admin.staff.updated',
  STATUS_CHANGED: 'admin.staff.status_changed',
  DELETED: 'admin.staff.deleted',
} as const;

export const ADMIN_STAFF_DIRECTORY_ERRORS = {
  VALIDATION_FAILED: { error: 'BAD_REQUEST', errorCode: 'ADMIN_STAFF_VALIDATION_FAILED', messageKey: 'ADMIN.STAFF.VALIDATION_FAILED' },
  NOT_FOUND: { error: 'NOT_FOUND', errorCode: 'ADMIN_STAFF_NOT_FOUND', messageKey: 'ADMIN.STAFF.NOT_FOUND' },
  CONFLICT: { error: 'CONFLICT', errorCode: 'ADMIN_STAFF_CONFLICT', messageKey: 'ADMIN.STAFF.CONFLICT' },
  DATABASE_UNAVAILABLE: { error: 'SERVICE_UNAVAILABLE', errorCode: 'ADMIN_STAFF_DB_UNAVAILABLE', messageKey: 'ADMIN.STAFF.DATABASE_UNAVAILABLE' },
  TRANSACTION_FAILED: { error: 'INTERNAL_SERVER_ERROR', errorCode: 'ADMIN_STAFF_TX_FAILED', messageKey: 'ADMIN.STAFF.TRANSACTION_FAILED' },
} as const;
