// RESPONSIBILITY: Constants, events, and error codes for manager group member admission.
// FLOW: ManagerGroupAdmissionValidationException | ManagerMembersGroupAdmissionCommandController | ManagerMembersGroupAdmissionQueryController -> manager-members-group-admission.constants.ts

export const MANAGER_GROUP_ADMISSION_RATE_TIERS = {
  READ: 'MANAGER_MEMBERS_READ',
  WRITE: 'MANAGER_MEMBERS_WRITE',
} as const;

export const MANAGER_GROUP_ADMISSION_EVENTS = {
  CREATED: 'manager.members.group_admission.created',
} as const;

export const MANAGER_GROUP_ADMISSION_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_GROUP_ADMISSION_VALIDATION_FAILED',
    messageKey: 'MANAGER.GROUP_ADMISSION.VALIDATION_FAILED',
  },
  CONFLICT: {
    error: 'CONFLICT',
    errorCode: 'MANAGER_GROUP_ADMISSION_CONFLICT',
    messageKey: 'MANAGER.GROUP_ADMISSION.CONFLICT',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_GROUP_ADMISSION_NOT_FOUND',
    messageKey: 'MANAGER.GROUP_ADMISSION.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_GROUP_ADMISSION_DB_UNAVAILABLE',
    messageKey: 'MANAGER.GROUP_ADMISSION.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_GROUP_ADMISSION_TX_FAILED',
    messageKey: 'MANAGER.GROUP_ADMISSION.TRANSACTION_FAILED',
  },
} as const;
