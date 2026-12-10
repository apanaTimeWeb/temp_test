// RESPONSIBILITY: Dedicated domain events for admin membership plans (Rule 50).
// FLOW: controllers/services -> admin-members-plans-events.constants.ts

export const ADMIN_MEMBERS_PLANS_EVENTS = {
  CREATED: 'ADMIN.MEMBERS_PLANS.CREATED',
  UPDATED: 'ADMIN.MEMBERS_PLANS.UPDATED',
  DELETED: 'ADMIN.MEMBERS_PLANS.DELETED',
} as const;
