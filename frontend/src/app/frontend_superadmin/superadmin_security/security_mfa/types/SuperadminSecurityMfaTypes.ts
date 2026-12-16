// FLOW: Feature source -> superadmin_security/security_mfa/types/SuperadminSecurityMfaTypes.ts -> shared local type contract -> component/API/hook consumers.
/** Responsibility: Superadmin Security MFA Types; defines module-owned type contracts. */
import type { z } from 'zod';
import type {
  MfaEnrollmentRecordSchema,
  MfaEnrollmentsPaginationMetaSchema,
  MfaMethodCodeSchema,
  MfaPolicyPayloadSchema,
  MfaPolicyResponseSchema,
  MfaRecoveryCodesResponseSchema,
} from '@/app/frontend_superadmin/superadmin_security/security_mfa/schemas/SuperadminSecurityMfaPolicySchema';

export type MfaMethodCode = z.infer<typeof MfaMethodCodeSchema>;
export type MfaPolicyPayloadDto = z.infer<typeof MfaPolicyPayloadSchema>;
export type MfaPolicyResponseDto = z.infer<typeof MfaPolicyResponseSchema>;
export type MfaRecoveryCodesResponseDto = z.infer<typeof MfaRecoveryCodesResponseSchema>;
export type MfaEnrollmentAccount = z.infer<typeof MfaEnrollmentRecordSchema>;
export type MfaEnrollmentsPaginationMeta = z.infer<typeof MfaEnrollmentsPaginationMetaSchema>;
