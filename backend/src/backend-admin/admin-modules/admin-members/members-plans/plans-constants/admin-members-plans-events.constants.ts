// RESPONSIBILITY: Dedicated domain events for admin membership plans (Rule 50).
// FLOW: services | outbox -> admin-members-plans-events.constants.ts

export const ADMIN_MEMBERS_PLANS_EVENTS = {
  CREATED: 'ADMIN.MEMBERS_PLANS.CREATED',
  UPDATED: 'ADMIN.MEMBERS_PLANS.UPDATED',
  DELETED: 'ADMIN.MEMBERS_PLANS.DELETED',
  PRICING_RULES_UPDATED: 'ADMIN.MEMBERS_PLANS.PRICING_RULES_UPDATED',
} as const;
