// RESPONSIBILITY: Dedicated domain events for admin seats management (Rule 50).
// FLOW: controllers/services -> admin-seats-management-events.constants.ts

export const ADMIN_SEATS_MANAGEMENT_EVENTS = {
  CREATED: 'ADMIN.SEATS_MANAGEMENT.CREATED',
  UPDATED: 'ADMIN.SEATS_MANAGEMENT.UPDATED',
  DELETED: 'ADMIN.SEATS_MANAGEMENT.DELETED',
} as const;
