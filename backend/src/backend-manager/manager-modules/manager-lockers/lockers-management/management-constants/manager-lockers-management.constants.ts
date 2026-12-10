// RESPONSIBILITY: Constants, events, and error codes for manager lockers management.
// FLOW: ManagerLockersManagementCommandController | ManagerLockersManagementQueryController | ManagerLockersManagementValidationException -> manager-lockers-management.constants.ts

export const MANAGER_LOCKERS_RATE_TIERS = {
  READ: 'MANAGER_LOCKERS_READ',
  WRITE: 'MANAGER_LOCKERS_WRITE',
} as const;

export const MANAGER_LOCKERS_EVENTS = {
  ALLOTTED: 'manager.lockers.allotted',
  RELEASED: 'manager.lockers.released',
  LOST_KEY_REPORTED: 'manager.lockers.lost_key_reported',
} as const;

export const MANAGER_LOCKERS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_LOCKERS_VALIDATION_FAILED',
    messageKey: 'MANAGER.LOCKERS.VALIDATION_FAILED',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER_LOCKERS_CONFLICT',
    messageKey: 'MANAGER.LOCKERS.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_LOCKERS_NOT_FOUND',
    messageKey: 'MANAGER.LOCKERS.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_LOCKERS_DB_UNAVAILABLE',
    messageKey: 'MANAGER.LOCKERS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_LOCKERS_TX_FAILED',
    messageKey: 'MANAGER.LOCKERS.TRANSACTION_FAILED',
  },
} as const;
