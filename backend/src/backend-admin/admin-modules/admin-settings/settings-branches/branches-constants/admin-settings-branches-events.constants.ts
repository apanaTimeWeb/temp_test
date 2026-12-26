// RESPONSIBILITY: Dedicated domain events for admin branch settings (Rule 50).
// FLOW: controllers/services -> admin-settings-branches-events.constants.ts

export const ADMIN_SETTINGS_BRANCHES_EVENTS = {
  CREATED: 'ADMIN.SETTINGS_BRANCHES.CREATED',
  UPDATED: 'ADMIN.SETTINGS_BRANCHES.UPDATED',
} as const;
