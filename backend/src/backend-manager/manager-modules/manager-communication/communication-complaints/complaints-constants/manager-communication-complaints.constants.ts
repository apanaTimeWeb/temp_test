// RESPONSIBILITY: Constants, events, and error codes for manager complaints.
// FLOW: ManagerCommunicationComplaintsCommandController | ManagerCommunicationComplaintsQueryController | ManagerCommunicationComplaintsValidationException | ManagerComplaintsQueryDto -> manager-communication-complaints.constants.ts

export const MANAGER_COMPLAINTS_RATE_TIERS = {
  READ: 'MANAGER_COMMUNICATION_READ',
  WRITE: 'MANAGER_COMMUNICATION_WRITE',
} as const;

export const MANAGER_COMPLAINT_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED'] as const;

export const MANAGER_COMPLAINTS_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_COMPLAINTS_VALIDATION_FAILED',
    messageKey: 'MANAGER.COMPLAINTS.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_COMPLAINTS_NOT_FOUND',
    messageKey: 'MANAGER.COMPLAINTS.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_COMPLAINTS_DB_UNAVAILABLE',
    messageKey: 'MANAGER.COMPLAINTS.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_COMPLAINTS_TX_FAILED',
    messageKey: 'MANAGER.COMPLAINTS.TRANSACTION_FAILED',
  },
} as const;
