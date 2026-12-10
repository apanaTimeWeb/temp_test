// RESPONSIBILITY: Constants, events, and error codes for manager seats matrix.
// FLOW: ManagerSeatsMatrixCommandController | ManagerSeatsMatrixQueryController | ManagerSeatsMatrixValidationException -> manager-seats-matrix.constants.ts

export const MANAGER_SEATS_MATRIX_RATE_TIERS = {
  READ: 'MANAGER_SEATS_READ',
  WRITE: 'MANAGER_SEATS_WRITE',
} as const;

export const MANAGER_SEATS_MATRIX_EVENTS = {
  ALLOCATED: 'manager.seats.matrix.allocated',
  RELEASED: 'manager.seats.matrix.released',
} as const;

export const MANAGER_SEATS_MATRIX_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_SEATS_MATRIX_VALIDATION_FAILED',
    messageKey: 'MANAGER.SEATS_MATRIX.VALIDATION_FAILED',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER_SEATS_MATRIX_CONFLICT',
    messageKey: 'MANAGER.SEATS_MATRIX.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_SEATS_MATRIX_NOT_FOUND',
    messageKey: 'MANAGER.SEATS_MATRIX.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_SEATS_MATRIX_DB_UNAVAILABLE',
    messageKey: 'MANAGER.SEATS_MATRIX.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_SEATS_MATRIX_TX_FAILED',
    messageKey: 'MANAGER.SEATS_MATRIX.TRANSACTION_FAILED',
  },
} as const;
