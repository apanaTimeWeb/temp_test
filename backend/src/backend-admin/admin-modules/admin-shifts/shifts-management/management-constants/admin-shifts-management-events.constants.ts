// RESPONSIBILITY: Dedicated domain events for admin shifts management (Rule 50).
// FLOW: controllers/services -> admin-shifts-management-events.constants.ts

export const ADMIN_SHIFTS_MANAGEMENT_EVENTS = {
  CREATED: 'ADMIN.SHIFTS_MANAGEMENT.CREATED',
  UPDATED: 'ADMIN.SHIFTS_MANAGEMENT.UPDATED',
  DELETED: 'ADMIN.SHIFTS_MANAGEMENT.DELETED',
} as const;
