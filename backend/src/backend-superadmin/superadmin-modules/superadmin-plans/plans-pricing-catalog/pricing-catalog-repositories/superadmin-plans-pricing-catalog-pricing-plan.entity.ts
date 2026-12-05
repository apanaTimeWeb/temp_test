// RESPONSIBILITY: Authoritative superadmin_saas_plans MASTER_DB persistence; no public API.
import { Entity, Column, Check, Index } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity("superadmin_saas_plans")
@Check("CHK_superadmin_saas_plans_name", "length(btrim(name)) BETWEEN 1 AND 200")
@Check("CHK_superadmin_saas_plans_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_saas_plans_money", "monthly_minor >= 0 AND (yearly_minor IS NULL OR yearly_minor >= 0) AND (half_yearly_minor IS NULL OR half_yearly_minor >= 0)")
@Check("CHK_superadmin_saas_plans_limits", "(branch_limit IS NULL OR branch_limit >= 0) AND (member_limit IS NULL OR member_limit >= 0) AND (admin_limit IS NULL OR admin_limit >= 0) AND (staff_limit IS NULL OR staff_limit >= 0) AND (sms_credits IS NULL OR sms_credits >= 0) AND (whatsapp_credits IS NULL OR whatsapp_credits >= 0) AND (storage_limit_bytes IS NULL OR storage_limit_bytes >= 0)")
@Check("CHK_superadmin_saas_plans_trial", "(free_trial IS TRUE AND trial_days IS NOT NULL AND trial_days > 0) OR (free_trial IS NOT TRUE AND trial_days IS NULL)")
@Check("CHK_superadmin_saas_plans_backup", "backup_policy IS NULL OR backup_policy IN ('DAILY','WEEKLY','REALTIME')")
@Check("CHK_superadmin_saas_plans_support", "support_level IS NULL OR support_level IN ('STANDARD','PRIORITY','DEDICATED')")
@Check("CHK_superadmin_saas_plans_tier", "tier_type IS NULL OR tier_type IN ('STARTER','PROFESSIONAL','ENTERPRISE','CUSTOM')")
@Check("CHK_superadmin_saas_plans_revision", "revision >= 0")
@Check("CHK_superadmin_saas_plans_retire", "deleted_at IS NULL OR active = false")
@Index("IDX_superadmin_saas_plans_active", ["active"])
@Index("IDX_superadmin_saas_plans_created_at", ["createdAt"])
export class SuperadminPlansPricingCatalogPricingPlanEntity extends BaseMasterEntity {
  @Column({"name":"name","type":"text","nullable":false})
  declare name: string;

  @Column({"name":"currency","type":"char","nullable":false,"length":3})
  declare currency: string;

  @Column({"name":"monthly_minor","type":"bigint","nullable":false})
  declare monthlyMinor: string;

  @Column({"name":"yearly_minor","type":"bigint","nullable":true})
  declare yearlyMinor: string | null;

  @Column({"name":"half_yearly_minor","type":"bigint","nullable":true})
  declare halfYearlyMinor: string | null;

  @Column({"name":"branch_limit","type":"integer","nullable":true})
  declare branchLimit: number | null;

  @Column({"name":"member_limit","type":"integer","nullable":true})
  declare memberLimit: number | null;

  @Column({"name":"admin_limit","type":"integer","nullable":true})
  declare adminLimit: number | null;

  @Column({"name":"staff_limit","type":"integer","nullable":true})
  declare staffLimit: number | null;

  @Column({"name":"sms_credits","type":"integer","nullable":true})
  declare smsCredits: number | null;

  @Column({"name":"whatsapp_credits","type":"integer","nullable":true})
  declare whatsappCredits: number | null;

  @Column({"name":"trial_days","type":"integer","nullable":true})
  declare trialDays: number | null;

  @Column({"name":"storage_limit_bytes","type":"bigint","nullable":true})
  declare storageLimitBytes: string | null;

  @Column({"name":"api_access","type":"boolean","nullable":true})
  declare apiAccess: boolean | null;

  @Column({"name":"export_access","type":"boolean","nullable":true})
  declare exportAccess: boolean | null;

  @Column({"name":"advanced_reports","type":"boolean","nullable":true})
  declare advancedReports: boolean | null;

  @Column({"name":"free_trial","type":"boolean","nullable":true})
  declare freeTrial: boolean | null;

  @Column({"name":"backup_policy","type":"text","nullable":true})
  declare backupPolicy: string | null;

  @Column({"name":"support_level","type":"text","nullable":true})
  declare supportLevel: string | null;

  @Column({"name":"tier_type","type":"text","nullable":true})
  declare tierType: string | null;

  @Column({"name":"is_popular","type":"boolean","nullable":false})
  declare isPopular: boolean;

  @Column({"name":"active","type":"boolean","nullable":false})
  declare active: boolean;

  @Column({"name":"revision","type":"integer","nullable":false})
  declare revision: number;
}
