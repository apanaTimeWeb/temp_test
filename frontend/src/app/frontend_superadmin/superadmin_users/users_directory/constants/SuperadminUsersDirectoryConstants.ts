// RESPONSIBILITY: Define stable module-owned constants for users directory; it does not perform I/O or mutate feature state.
// FLOW: Feature consumers -> superadmin_users/users_directory/constants/SuperadminUsersDirectoryConstants.ts -> typed constants -> component/hook/config behavior.
import type { SuperadminRolePermissionRow } from '@/app/frontend_superadmin/superadmin_users/users_directory/types/SuperadminUsersDirectoryTypes';
import { Shield, ShieldCheck } from 'lucide-react';

/** Canonical role and status vocabulary for the Superadmin user-access feature. */
export const SUPERADMIN_USERS_ROLE_VALUES = ['SuperAdmin', 'Admin', 'Manager'] as const;
/**
 * Defines the public SuperadminUsersRole contract for users directory. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 */
export type SuperadminUsersRole = (typeof SUPERADMIN_USERS_ROLE_VALUES)[number];

export const SUPERADMIN_USERS_ROLE_OPTIONS = [
  { value: 'SuperAdmin', labelKey: 'COPY.ROLE_SUPERADMIN_SYSTEM' },
  { value: 'Admin', labelKey: 'COPY.ROLE_ADMIN_TENANT_OWNER' },
  { value: 'Manager', labelKey: 'COPY.ROLE_MANAGER_STAFF' },
] as const satisfies ReadonlyArray<{ value: SuperadminUsersRole; labelKey: string }>;

/** Superadmin only provisions Tenant Owner (Admin) accounts; Managers are created inside the Admin Portal. */
export const SUPERADMIN_USERS_CREATE_ROLE_OPTIONS = [
  { value: 'Admin', labelKey: 'COPY.ROLE_ADMIN_TENANT_OWNER' },
] as const satisfies ReadonlyArray<{ value: SuperadminUsersRole; labelKey: string }>;

export const SUPERADMIN_USERS_STATUS_VALUES = ['Active', 'Suspended'] as const;
/**
 * Defines the public SuperadminUsersStatus contract for users directory. Optionality and nullability follow the declared fields; no additional backend guarantees are implied.
 */
export type SuperadminUsersStatus = (typeof SUPERADMIN_USERS_STATUS_VALUES)[number];

export const SUPERADMIN_USERS_DEFAULT_FORM_VALUES = {
  name: '',
  username: '',
  email: '',
  role: 'Admin',
  libraryId: '',
  branch: '',
  twoFactor: false,
} as const;

/** Stable module-owned options/configuration; user-visible labels must be resolved through locale keys in the consumer. */
export const SUPERADMIN_USERS_TABS = [
  { name: 'All Users', labelKey: 'COPY.TAB_ALL_USERS', icon: Shield },
  { name: 'Roles & Permissions', labelKey: 'COPY.TAB_ROLES_PERMISSIONS', icon: ShieldCheck },
];

export const SUPERADMIN_USERS_ROLE_PERMISSIONS: SuperadminRolePermissionRow[] = [
  { module: 'Dashboard & Analytics', superadmin: true, admin: true, manager: true },
  { module: 'Library Management', superadmin: true, admin: true, manager: false },
  { module: 'Seat & Shift Allocations', superadmin: true, admin: true, manager: true },
  { module: 'Billing & Subscriptions', superadmin: true, admin: true, manager: false },
  { module: 'User Access Control', superadmin: true, admin: true, manager: false },
  { module: 'Student CRM', superadmin: true, admin: true, manager: true },
];
