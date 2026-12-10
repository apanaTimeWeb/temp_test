// RESPONSIBILITY: Route prefix, permission codes, limits and event names for users-directory.
// FLOW: SuperadminUsersDirectoryUserCreateService -> superadmin-users-directory-events.constants.ts

export const SUPERADMIN_USERS_DIRECTORY_EVENTS = {
  USER_CREATED: 'USERS.DIRECTORY.USER_CREATED',
  USER_UPDATED: 'USERS.DIRECTORY.USER_UPDATED',
  WHATSAPP_DISPATCHED: 'USERS.DIRECTORY.WHATSAPP_DISPATCHED',
} as const;
