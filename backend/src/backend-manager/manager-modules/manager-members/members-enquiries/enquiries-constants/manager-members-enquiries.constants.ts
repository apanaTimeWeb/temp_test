// RESPONSIBILITY: Constants, events, and error codes for manager members enquiries.
// FLOW: ManagerEnquiriesListQueryDto | ManagerMembersEnquiriesCommandController | ManagerMembersEnquiriesQueryController | ManagerMembersEnquiriesValidationException -> manager-members-enquiries.constants.ts

export const MANAGER_MEMBERS_ENQUIRIES_RATE_TIERS = {
  READ: 'MANAGER_MEMBERS_READ',
  WRITE: 'MANAGER_MEMBERS_WRITE',
} as const;

export const MANAGER_MEMBERS_ENQUIRY_STATUSES = [
  'NEW',
  'FOLLOW_UP',
  'VISITED',
  'CONVERTED',
  'LOST',
] as const;

export const MANAGER_MEMBERS_ENQUIRIES_EVENTS = {
  CREATED: 'manager.members.enquiries.created',
  FOLLOW_UP_ADDED: 'manager.members.enquiries.follow_up_added',
  STATUS_UPDATED: 'manager.members.enquiries.status_updated',
} as const;

export const MANAGER_MEMBERS_ENQUIRIES_ERRORS = {
  VALIDATION_FAILED: {
    error: 'BAD_REQUEST',
    errorCode: 'MANAGER_ENQUIRIES_VALIDATION_FAILED',
    messageKey: 'MANAGER.ENQUIRIES.VALIDATION_FAILED',
  },
  NOT_FOUND: {
    error: 'NOT_FOUND',
    errorCode: 'MANAGER_ENQUIRIES_NOT_FOUND',
    messageKey: 'MANAGER.ENQUIRIES.NOT_FOUND',
  },
  DATABASE_UNAVAILABLE: {
    error: 'SERVICE_UNAVAILABLE',
    errorCode: 'MANAGER_ENQUIRIES_DB_UNAVAILABLE',
    messageKey: 'MANAGER.ENQUIRIES.DATABASE_UNAVAILABLE',
  },
  TRANSACTION_FAILED: {
    error: 'INTERNAL_SERVER_ERROR',
    errorCode: 'MANAGER_ENQUIRIES_TX_FAILED',
    messageKey: 'MANAGER.ENQUIRIES.TRANSACTION_FAILED',
  },
} as const;
