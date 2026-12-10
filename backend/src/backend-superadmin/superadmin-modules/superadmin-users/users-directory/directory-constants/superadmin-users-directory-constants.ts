// RESPONSIBILITY: Route prefix, permission codes, limits and event names for users-directory.
// FLOW: SuperadminUsersDirectoryBulkWhatsappDispatchService | SuperadminUsersDirectoryCommandController | SuperadminUsersDirectoryFilterDto | SuperadminUsersDirectoryQueryController | +3 more -> superadmin-users-directory-constants.ts

export const SUPERADMIN_USERS_DIRECTORY_MODULE = 'superadmin-users-directory' as const;
export const SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX = 'superadmin/users/directory' as const;

export const SUPERADMIN_USERS_DIRECTORY_PERMISSIONS = {
  VIEW: 'superadmin.users.directory.view',
  DETAIL: 'superadmin.users.directory.detail',
  CREATE: 'superadmin.users.directory.create',
  UPDATE: 'superadmin.users.directory.update',
  WHATSAPP_DISPATCH: 'superadmin.users.directory.whatsapp_dispatch',
} as const;

export const SUPERADMIN_USERS_ROLE_VALUES = ['SuperAdmin', 'Admin', 'Manager'] as const;
