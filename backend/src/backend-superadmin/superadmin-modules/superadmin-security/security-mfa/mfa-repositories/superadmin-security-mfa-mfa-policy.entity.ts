// RESPONSIBILITY: Conditional MASTER_DB security persistence; not live enforcement.
// One platform singleton, proposed canonical method codes (frontend display labels require mapping). Nullable admin/step-up flags are unresolved, not false. No MFA disable, enrollment, recovery codes, secrets, challenge, grace or step-up enforcement; identity remains owner.
import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity('superadmin_security_mfa_policies')
@Check('CHK_superadmin_security_mfa_policies_scope', "scope_key = 'PLATFORM'")
@Check('CHK_superadmin_security_mfa_policies_method', "method IN ('TOTP','WEBAUTHN','EMAIL_OTP','SMS_OTP')")
@Check('CHK_superadmin_security_mfa_policies_grace', "grace_period_days >= 0")
@Check('CHK_superadmin_security_mfa_policies_revision', "revision >= 0")
@Check('CHK_superadmin_security_mfa_policies_not_deleted', "deleted_at IS NULL")
@Unique('UQ_superadmin_security_mfa_policies_scope', ["scopeKey"])
@Index('IDX_superadmin_security_mfa_policies_actor', ["updatedById"])

export class SuperadminSecurityMfaMfaPolicyEntity extends BaseMasterEntity {
  @Column({"name":"scope_key","type":"text","nullable":false})
  declare scopeKey: string;

  @Column({"name":"enabled","type":"boolean","nullable":false})
  declare enabled: boolean;

  @Column({"name":"method","type":"text","nullable":false})
  declare method: string;

  @Column({"name":"enforce_superadmins_only","type":"boolean","nullable":false})
  declare enforceSuperadminsOnly: boolean;

  @Column({"name":"grace_period_days","type":"integer","nullable":false})
  declare gracePeriodDays: number;

  @Column({"name":"require_for_admins","type":"boolean","nullable":true})
  declare requireForAdmins: boolean | null;

  @Column({"name":"step_up_auth","type":"boolean","nullable":true})
  declare stepUpAuth: boolean | null;

  @Column({"name":"updated_by_id","type":"uuid","nullable":false})
  declare updatedById: string;

  @Column({"name":"revision","type":"integer","nullable":false})
  declare revision: number;

  @ManyToOne('CoreUsersEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'updated_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_security_mfa_policies_actor'})
  declare actorRelation: unknown;
}
