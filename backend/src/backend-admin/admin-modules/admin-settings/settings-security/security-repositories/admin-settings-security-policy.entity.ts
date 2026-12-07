// RESPONSIBILITY: TENANT_DB entity for Admin security and session policies.
// FLOW: AdminSettingsSecurityRepository -> AdminSettingsSecurityPolicyEntity -> PostgreSQL (admin_security_policies).
import { Check, Column, Entity, Unique } from 'typeorm';
import { BaseTenantEntity } from '../../../../../core/entities/base-tenant.entity.js';

/**
 * TENANT_DB schema for Admin security rules (MFA, password rotation, session timeout).
 */
@Entity('admin_security_policies')
@Unique('UQ_adm_sec_pol_gym_id', ['gymId'])
@Check('CHK_adm_sec_pol_timeout', 'session_timeout_minutes BETWEEN 5 AND 1440')
export class AdminSettingsSecurityPolicyEntity extends BaseTenantEntity {
  @Column({ name: 'mfa_required', type: 'boolean', default: false, comment: 'Enforce 2FA for Admin/Manager logins.' })
  declare mfaRequired: boolean;

  @Column({ name: 'session_timeout_minutes', type: 'integer', default: 60, comment: 'Idle session expiry in minutes.' })
  declare sessionTimeoutMinutes: number;

  @Column({ name: 'max_failed_attempts', type: 'integer', default: 5, comment: 'Lockout threshold (Rule 54).' })
  declare maxFailedAttempts: number;

  @Column({ name: 'ip_allowlist', type: 'jsonb', default: () => "'[]'", comment: 'Optional CIDR allowlist.' })
  declare ipAllowlist: string[];
}
