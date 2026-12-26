// RESPONSIBILITY: Dedicated domain events for admin support tickets (Rule 50).
// FLOW: controllers/services -> admin-settings-support-events.constants.ts

export const ADMIN_SETTINGS_SUPPORT_EVENTS = {
  TICKET_CREATED: 'ADMIN.SETTINGS_SUPPORT.TICKET_CREATED',
  TICKET_REPLIED: 'ADMIN.SETTINGS_SUPPORT.TICKET_REPLIED',
  TICKET_STATUS_UPDATED: 'ADMIN.SETTINGS_SUPPORT.TICKET_STATUS_UPDATED',
} as const;
