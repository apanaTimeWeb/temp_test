// RESPONSIBILITY: Constants for api-access-keys: route prefixes, permissions, key statuses, and error codes.
// FLOW: Controllers / Services / Repositories -> superadmin-api-access-keys-constants

export const SUPERADMIN_API_ACCESS_KEYS_ROUTE_PREFIXES = [
  'superadmin/api-access/keys',
  'api/v1/superadmin/api-access/keys',
  'superadmin/integrations/api-keys',
  'api/v1/superadmin/integrations/api-keys',
] as const;

export const SUPERADMIN_API_ACCESS_KEYS_PERMISSIONS = {
  VIEW: 'superadmin.api_access.keys.view',
  CREATE: 'superadmin.api_access.keys.create',
  REVOKE: 'superadmin.api_access.keys.revoke',
} as const;

export const SUPERADMIN_API_ACCESS_KEYS_STATUSES = ['ACTIVE', 'REVOKED'] as const;
export type SuperadminApiAccessKeyStatus = (typeof SUPERADMIN_API_ACCESS_KEYS_STATUSES)[number];

export const SUPERADMIN_API_ACCESS_KEYS_ERRORS = {
  FORBIDDEN: 'API_ACCESS.KEYS.FORBIDDEN',
  VALIDATION: 'API_ACCESS.KEYS.VALIDATION_FAILED',
  NOT_FOUND: 'API_ACCESS.KEYS.NOT_FOUND',
  CONFLICT: 'API_ACCESS.KEYS.CONFLICT',
  INTERNAL: 'API_ACCESS.KEYS.INTERNAL_ERROR',
} as const;
