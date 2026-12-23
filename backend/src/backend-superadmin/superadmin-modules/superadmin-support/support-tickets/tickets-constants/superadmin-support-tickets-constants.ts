// RESPONSIBILITY: Route prefix, limits, enums, and canonical Rule 50 event names for support-tickets.
// FLOW: Controllers | Services | DTOs | Repository -> superadmin-support-tickets-constants.ts

export const SUPERADMIN_SUPPORT_TICKETS_MODULE = 'superadmin-support-tickets' as const;
export const SUPERADMIN_SUPPORT_TICKETS_ROUTE_PREFIX = 'superadmin/support/tickets' as const;

export const SUPERADMIN_SUPPORT_TICKETS_EVENTS = {
  TICKET_CREATED: 'SUPPORT.TICKET.CREATED',
  TICKET_TRANSITIONED: 'SUPPORT.TICKET.TRANSITIONED',
} as const;

export const SUPERADMIN_SUPPORT_TICKET_STATUSES = [
  'Open',
  'In-Progress',
  'Escalated',
  'Resolved',
  'Closed',
  'Reopened',
] as const;

export const SUPERADMIN_SUPPORT_TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;

export const SUPERADMIN_SUPPORT_TICKET_SLA_HOURS = {
  Urgent: 4,
  High: 24,
  Medium: 48,
  Low: 72,
} as const;

export const SUPERADMIN_SUPPORT_TICKET_CATEGORIES = [
  'Technical issue',
  'Billing issue',
  'Branch creation request',
  'Plan upgrade request',
  'Account access issue',
  'Data correction request',
  'Feature request',
  'Bug report',
  'Security complaint',
  'Other',
] as const;

export const SUPERADMIN_SUPPORT_TICKETS_LIMITS = {
  DEFAULT_PAGE: 1,
  MAX_PAGE: 10000,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_LOOKUP_LIMIT: 100,
  MAX_SEARCH_LENGTH: 120,
  MIN_SUBJECT_LENGTH: 3,
  MAX_SUBJECT_LENGTH: 240,
} as const;
