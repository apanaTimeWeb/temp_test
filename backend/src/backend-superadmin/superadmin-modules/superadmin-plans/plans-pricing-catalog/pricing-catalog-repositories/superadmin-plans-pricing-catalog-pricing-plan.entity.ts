// RESPONSIBILITY: Authoritative superadmin_saas_plans MASTER_DB persistence; no public API.
// FLOW: repositories -> SuperadminPlansPricingCatalogPricingPlanEntity -> table superadmin_saas_plans

import { Entity, Column, Check, Index } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Authoritative superadmin_saas_plans MASTER_DB persistence; no public API.
 * Maps persistence table `superadmin_saas_plans`.
 */
@Entity("superadmin_saas_plans")
@Check("CHK_superadmin_saas_plans_name", "length(btrim(name)) BETWEEN 1 AND 200")
@Check("CHK_superadmin_saas_plans_currency", "currency ~ '^[A-Z]{3}$'")
@Check("CHK_superadmin_saas_plans_money", "monthly_minor >= 0 AND (yearly_minor IS NULL OR yearly_minor >= 0) AND (half_yearly_minor IS NULL OR half_yearly_minor >= 0)")
@Check("CHK_superadmin_saas_plans_limits", "(branch_limit IS NULL OR branch_limit >= 0) AND (member_limit IS NULL OR member_limit >= 0) AND (admin_limit IS NULL OR admin_limit >= 0) AND (staff_limit IS NULL OR staff_limit >= 0) AND (seat_limit IS NULL OR seat_limit >= 0) AND (locker_limit IS NULL OR locker_limit >= 0) AND (sms_credits IS NULL OR sms_credits >= 0) AND (whatsapp_credits IS NULL OR whatsapp_credits >= 0) AND (storage_limit_bytes IS NULL OR storage_limit_bytes >= 0)")
@Check("CHK_superadmin_saas_plans_trial", "(free_trial IS TRUE AND trial_days IS NOT NULL AND trial_days > 0) OR (free_trial IS NOT TRUE AND trial_days IS NULL)")
@Check("CHK_superadmin_saas_plans_backup", "backup_policy IS NULL OR backup_policy IN ('DAILY','WEEKLY','REALTIME')")
@Check("CHK_superadmin_saas_plans_support", "support_level IS NULL OR support_level IN ('STANDARD','PRIORITY','DEDICATED')")
@Check("CHK_superadmin_saas_plans_tier", "tier_type IS NULL OR tier_type IN ('STARTER','PROFESSIONAL','ENTERPRISE','CUSTOM')")
@Check("CHK_superadmin_saas_plans_revision", "revision >= 0")
@Check("CHK_superadmin_saas_plans_retire", "deleted_at IS NULL OR active = false")
@Index("IDX_superadmin_saas_plans_active", ["active"])
@Index("IDX_superadmin_saas_plans_created_at", ["createdAt"])
@Index("IDX_sa_plans_tier_active", ["tierType", "active"], { where: "deleted_at IS NULL" })
@Index("IDX_sa_plans_popular_active", ["isPopular", "active"], { where: "deleted_at IS NULL" })
export class SuperadminPlansPricingCatalogPricingPlanEntity extends BaseMasterEntity {
  @Column({"name":"name","type":"text","nullable":false,"comment":"Persisted name value for superadmin_saas_plans records."})
  declare name: string;

  @Column({"name":"currency","type":"char","nullable":false,"length":3,"comment":"Persisted currency value for superadmin_saas_plans records."})
  declare currency: string;

  @Column({"name":"monthly_minor","type":"bigint","nullable":false,"comment":"Persisted monthly minor value for superadmin_saas_plans records."})
  declare monthlyMinor: string;

  @Column({"name":"yearly_minor","type":"bigint","nullable":true,"comment":"Persisted yearly minor value for superadmin_saas_plans records."})
  declare yearlyMinor: string | null;

  @Column({"name":"half_yearly_minor","type":"bigint","nullable":true,"comment":"Persisted half yearly minor value for superadmin_saas_plans records."})
  declare halfYearlyMinor: string | null;

  @Column({"name":"branch_limit","type":"integer","nullable":true,"comment":"Persisted branch limit value for superadmin_saas_plans records."})
  declare branchLimit: number | null;

  @Column({"name":"member_limit","type":"integer","nullable":true,"comment":"Persisted member limit value for superadmin_saas_plans records."})
  declare memberLimit: number | null;

  @Column({"name":"admin_limit","type":"integer","nullable":true,"comment":"Persisted admin limit value for superadmin_saas_plans records."})
  declare adminLimit: number | null;

  @Column({"name":"staff_limit","type":"integer","nullable":true,"comment":"Persisted staff limit value for superadmin_saas_plans records."})
  declare staffLimit: number | null;

  @Column({"name":"seat_limit","type":"integer","nullable":true,"comment":"Persisted seat limit value for superadmin_saas_plans records."})
  declare seatLimit: number | null;

  @Column({"name":"locker_limit","type":"integer","nullable":true,"comment":"Persisted locker limit value for superadmin_saas_plans records."})
  declare lockerLimit: number | null;

  @Column({"name":"sms_credits","type":"integer","nullable":true,"comment":"Persisted sms credits value for superadmin_saas_plans records."})
  declare smsCredits: number | null;

  @Column({"name":"whatsapp_credits","type":"integer","nullable":true,"comment":"Persisted whatsapp credits value for superadmin_saas_plans records."})
  declare whatsappCredits: number | null;

  @Column({"name":"trial_days","type":"integer","nullable":true,"comment":"Persisted trial days value for superadmin_saas_plans records."})
  declare trialDays: number | null;

  @Column({"name":"storage_limit_bytes","type":"bigint","nullable":true,"comment":"Persisted storage limit bytes value for superadmin_saas_plans records."})
  declare storageLimitBytes: string | null;

  @Column({"name":"api_access","type":"boolean","nullable":true,"comment":"Persisted api access value for superadmin_saas_plans records."})
  declare apiAccess: boolean | null;

  @Column({"name":"export_access","type":"boolean","nullable":true,"comment":"Persisted export access value for superadmin_saas_plans records."})
  declare exportAccess: boolean | null;

  @Column({"name":"advanced_reports","type":"boolean","nullable":true,"comment":"Persisted advanced reports value for superadmin_saas_plans records."})
  declare advancedReports: boolean | null;

  @Column({"name":"free_trial","type":"boolean","nullable":true,"comment":"Persisted free trial value for superadmin_saas_plans records."})
  declare freeTrial: boolean | null;

  @Column({"name":"backup_policy","type":"text","nullable":true,"comment":"Persisted backup policy value for superadmin_saas_plans records."})
  declare backupPolicy: string | null;

  @Column({"name":"support_level","type":"text","nullable":true,"comment":"Persisted support level value for superadmin_saas_plans records."})
  declare supportLevel: string | null;

  @Column({"name":"tier_type","type":"text","nullable":true,"comment":"Persisted tier type value for superadmin_saas_plans records."})
  declare tierType: string | null;

  @Column({"name":"is_popular","type":"boolean","nullable":false,"comment":"Persisted is popular value for superadmin_saas_plans records."})
  declare isPopular: boolean;

  @Column({"name":"active","type":"boolean","nullable":false,"comment":"Persisted active value for superadmin_saas_plans records."})
  declare active: boolean;

  @Column({"name":"revision","type":"integer","nullable":false,"comment":"Persisted revision value for superadmin_saas_plans records."})
  declare revision: number;
}
