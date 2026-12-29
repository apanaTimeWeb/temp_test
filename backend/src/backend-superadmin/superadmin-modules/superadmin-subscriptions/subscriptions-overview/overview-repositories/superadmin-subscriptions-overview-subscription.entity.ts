// RESPONSIBILITY: Authoritative superadmin_saas_subscriptions MASTER_DB persistence; no public API.
// FLOW: repositories -> SuperadminSubscriptionsOverviewSubscriptionEntity -> table superadmin_saas_subscriptions

import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Authoritative superadmin_saas_subscriptions MASTER_DB persistence; no public API.
 * Maps persistence table `superadmin_saas_subscriptions`.
 */
@Entity("superadmin_saas_subscriptions")
@Check("CHK_superadmin_saas_subscriptions_cycle", "billing_cycle IN ('MONTHLY','HALF_YEARLY','YEARLY')")
@Check("CHK_superadmin_saas_subscriptions_status", "status IN ('DRAFT','TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED','CANCELLED','EXPIRED')")
@Check("CHK_superadmin_saas_subscriptions_dates", "expires_at IS NULL OR expires_at > starts_at")
@Check("CHK_superadmin_saas_subscriptions_money", "(recurring_amount_minor IS NULL AND currency IS NULL AND status IN ('DRAFT','TRIAL','EXPIRED','CANCELLED')) OR (recurring_amount_minor IS NOT NULL AND recurring_amount_minor >= 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$')")
@Check("CHK_superadmin_saas_subscriptions_grace", "grace_period_days IS NULL OR grace_period_days >= 0")
@Check("CHK_superadmin_saas_subscriptions_discount", "discount_percent IS NULL OR (discount_percent >= 0 AND discount_percent <= 100)")
@Check("CHK_superadmin_saas_subscriptions_revision", "revision >= 0")
@Check("CHK_superadmin_saas_subscriptions_retire", "deleted_at IS NULL OR status IN ('CANCELLED','EXPIRED')")
@Check("CHK_sa_subs_cancelled", "cancelled_at IS NULL OR status IN ('CANCELLED','EXPIRED')")
@Index("IDX_superadmin_saas_subscriptions_library_id", ["libraryId"])
@Index("IDX_superadmin_saas_subscriptions_plan_id", ["planId"])
@Index("IDX_superadmin_saas_subscriptions_status", ["status"])
@Index("IDX_superadmin_saas_subscriptions_expires_at", ["expiresAt"])
@Index("IDX_sa_subs_status_expires", ["status", "expiresAt"], { where: "deleted_at IS NULL" })
@Index("IDX_sa_subs_library_created", ["libraryId", "createdAt"], { where: "deleted_at IS NULL" })
@Index("IDX_sa_subs_renewal_date", ["renewalDate"], { where: "deleted_at IS NULL" })
@Index("UQ_superadmin_saas_subscriptions_current_library", ["libraryId"], {"unique":true,"where":"deleted_at IS NULL AND status IN ('TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED')"})
@Unique("UQ_superadmin_saas_subscriptions_id_library_id", ["id","libraryId"])
export class SuperadminSubscriptionsOverviewSubscriptionEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for superadmin_saas_subscriptions records."})
  declare libraryId: string;

  @Column({"name":"plan_id","type":"uuid","nullable":false,"comment":"Persisted plan id value for superadmin_saas_subscriptions records."})
  declare planId: string;

  @Column({"name":"billing_cycle","type":"text","nullable":false,"comment":"Persisted billing cycle value for superadmin_saas_subscriptions records."})
  declare billingCycle: string;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for superadmin_saas_subscriptions records."})
  declare status: string;

  @Column({"name":"starts_at","type":"timestamptz","nullable":false,"comment":"Persisted starts at value for superadmin_saas_subscriptions records."})
  declare startsAt: Date;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true,"comment":"Persisted expires at value for superadmin_saas_subscriptions records."})
  declare expiresAt: Date | null;

  @Column({"name":"renewal_date","type":"date","nullable":true,"comment":"Persisted renewal date value for superadmin_saas_subscriptions records."})
  declare renewalDate: string | null;

  @Column({"name":"recurring_amount_minor","type":"bigint","nullable":true,"comment":"Persisted recurring amount minor value for superadmin_saas_subscriptions records."})
  declare recurringAmountMinor: string | null;

  @Column({"name":"currency","type":"char","nullable":true,"length":3,"comment":"Persisted currency value for superadmin_saas_subscriptions records."})
  declare currency: string | null;

  @Column({"name":"grace_period_days","type":"integer","nullable":true,"comment":"Persisted grace period days value for superadmin_saas_subscriptions records."})
  declare gracePeriodDays: number | null;

  @Column({"name":"auto_renewal","type":"boolean","nullable":true,"comment":"Persisted auto renewal value for superadmin_saas_subscriptions records."})
  declare autoRenewal: boolean | null;

  @Column({"name":"discount_percent","type":"numeric","nullable":true,"precision":7,"scale":4,"comment":"Persisted discount percent value for superadmin_saas_subscriptions records."})
  declare discountPercent: string | null;

  @Column({"name":"cancelled_at","type":"timestamptz","nullable":true,"comment":"Persisted cancellation timestamp for superadmin_saas_subscriptions records."})
  declare cancelledAt: Date | null;

  @Column({"name":"cancellation_reason","type":"text","nullable":true,"comment":"Persisted cancellation or suspension audit reason for superadmin_saas_subscriptions records."})
  declare cancellationReason: string | null;

  @Column({"name":"revision","type":"integer","nullable":false,"comment":"Persisted revision value for superadmin_saas_subscriptions records."})
  declare revision: number;

  @ManyToOne("CoreLibrariesEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({name:"library_id", referencedColumnName:'id', foreignKeyConstraintName:"FK_superadmin_saas_subscriptions_libraries_library_id"})
  declare libraryRelation: unknown;

  @ManyToOne("SuperadminPlansPricingCatalogPricingPlanEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({name:"plan_id", referencedColumnName:'id', foreignKeyConstraintName:"FK_superadmin_saas_subscriptions_plans_plan_id"})
  declare planRelation: unknown;
}
