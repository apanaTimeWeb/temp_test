// RESPONSIBILITY: Constants, events, and error codes for manager members alumni records.
// FLOW: ManagerMembersAlumniCommandController | ManagerMembersAlumniQueryController | ManagerMembersAlumniValidationException -> manager-members-alumni.constants.ts

export const MANAGER_MEMBERS_ALUMNI_RATE_TIERS = {
  READ: 'MANAGER_MEMBERS_READ',
  WRITE: 'MANAGER_MEMBERS_WRITE',
} as const;

export const MANAGER_MEMBERS_ALUMNI_EVENTS = {
  RECORDED: 'manager.members.alumni.recorded',
} as const;

export const MANAGER_MEMBERS_ALUMNI_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_ALUMNI_VALIDATION_FAILED',
    messageKey: 'MANAGER.ALUMNI.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_ALUMNI_NOT_FOUND',
    messageKey: 'MANAGER.ALUMNI.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_ALUMNI_DB_UNAVAILABLE',
    messageKey: 'MANAGER.ALUMNI.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_ALUMNI_TX_FAILED',
    messageKey: 'MANAGER.ALUMNI.TRANSACTION_FAILED',
  },
} as const;
