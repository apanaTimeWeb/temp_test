// FLOW: Feature source -> superadmin_security/security_login_security/types/SuperadminSecurityLoginSecurityTypes.ts -> shared local type contract -> component/API/hook consumers.
/** Responsibility: Superadmin Security Types; defines module-owned type contracts for the named data boundary. */
import type { z } from 'zod';
import type {
  LockedAccountRecordSchema,
  LockedAccountsPaginationMetaSchema,
  SUPERADMIN_SECURITY_LOGIN_SCHEMA,
} from '@/app/frontend_superadmin/superadmin_security/security_login_security/schemas/SuperadminSecurityLoginSecurityPolicySchema';

export type SuperadminSecurityLoginRules = z.infer<typeof SUPERADMIN_SECURITY_LOGIN_SCHEMA>;
export type LockedAccountRecord = z.infer<typeof LockedAccountRecordSchema>;
export type LockedAccountsPaginationMeta = z.infer<typeof LockedAccountsPaginationMetaSchema>;
