// RESPONSIBILITY: Superadmin module artifact for superadmin-users-directory-constants.ts.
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
