// RESPONSIBILITY: Constants, events, and error codes for manager new member admission.
// FLOW: ManagerMembersNewAdmissionCommandController | ManagerMembersNewAdmissionQueryController | ManagerNewAdmissionValidationException -> manager-members-new-admission.constants.ts

export const MANAGER_NEW_ADMISSION_RATE_TIERS = {
  READ: 'MANAGER_MEMBERS_READ',
  WRITE: 'MANAGER_MEMBERS_WRITE',
} as const;

export const MANAGER_NEW_ADMISSION_EVENTS = {
  ADMITTED: 'manager.members.new_admission.created',
} as const;

export const MANAGER_NEW_ADMISSION_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_NEW_ADMISSION_VALIDATION_FAILED',
    messageKey: 'MANAGER.NEW_ADMISSION.VALIDATION_FAILED',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER_NEW_ADMISSION_CONFLICT',
    messageKey: 'MANAGER.NEW_ADMISSION.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_NEW_ADMISSION_NOT_FOUND',
    messageKey: 'MANAGER.NEW_ADMISSION.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_NEW_ADMISSION_DB_UNAVAILABLE',
    messageKey: 'MANAGER.NEW_ADMISSION.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_NEW_ADMISSION_TX_FAILED',
    messageKey: 'MANAGER.NEW_ADMISSION.TRANSACTION_FAILED',
  },
} as const;
