// RESPONSIBILITY: Authoritative superadmin_saas_subscriptions MASTER_DB persistence; no public API.
import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity("superadmin_saas_subscriptions")
@Check("CHK_superadmin_saas_subscriptions_cycle", "billing_cycle IN ('MONTHLY','HALF_YEARLY','YEARLY')")
@Check("CHK_superadmin_saas_subscriptions_status", "status IN ('DRAFT','TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED','CANCELLED','EXPIRED')")
@Check("CHK_superadmin_saas_subscriptions_dates", "expires_at IS NULL OR expires_at > starts_at")
@Check("CHK_superadmin_saas_subscriptions_money", "(recurring_amount_minor IS NULL AND currency IS NULL AND status IN ('DRAFT','TRIAL')) OR (recurring_amount_minor IS NOT NULL AND recurring_amount_minor >= 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$')")
@Check("CHK_superadmin_saas_subscriptions_grace", "grace_period_days IS NULL OR grace_period_days >= 0")
@Check("CHK_superadmin_saas_subscriptions_discount", "discount_percent IS NULL OR (discount_percent >= 0 AND discount_percent <= 100)")
@Check("CHK_superadmin_saas_subscriptions_revision", "revision >= 0")
@Check("CHK_superadmin_saas_subscriptions_retire", "deleted_at IS NULL OR status IN ('CANCELLED','EXPIRED')")
@Index("IDX_superadmin_saas_subscriptions_library_id", ["libraryId"])
@Index("IDX_superadmin_saas_subscriptions_plan_id", ["planId"])
@Index("IDX_superadmin_saas_subscriptions_status", ["status"])
@Index("IDX_superadmin_saas_subscriptions_expires_at", ["expiresAt"])
@Index("UQ_superadmin_saas_subscriptions_current_library", ["libraryId"], {"unique":true,"where":"deleted_at IS NULL AND status IN ('TRIAL','ACTIVE','PAST_DUE','GRACE_PERIOD','SUSPENDED')"})
@Unique("UQ_superadmin_saas_subscriptions_id_library_id", ["id","libraryId"])
export class SuperadminSubscriptionsOverviewSubscriptionEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false})
  declare libraryId: string;

  @Column({"name":"plan_id","type":"uuid","nullable":false})
  declare planId: string;

  @Column({"name":"billing_cycle","type":"text","nullable":false})
  declare billingCycle: string;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"starts_at","type":"timestamptz","nullable":false})
  declare startsAt: Date;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true})
  declare expiresAt: Date | null;

  @Column({"name":"renewal_date","type":"date","nullable":true})
  declare renewalDate: string | null;

  @Column({"name":"recurring_amount_minor","type":"bigint","nullable":true})
  declare recurringAmountMinor: string | null;

  @Column({"name":"currency","type":"char","nullable":true,"length":3})
  declare currency: string | null;

  @Column({"name":"grace_period_days","type":"integer","nullable":true})
  declare gracePeriodDays: number | null;

  @Column({"name":"auto_renewal","type":"boolean","nullable":true})
  declare autoRenewal: boolean | null;

  @Column({"name":"discount_percent","type":"numeric","nullable":true,"precision":7,"scale":4})
  declare discountPercent: string | null;

  @Column({"name":"revision","type":"integer","nullable":false})
  declare revision: number;

  @ManyToOne("CoreLibrariesEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({name:"library_id", referencedColumnName:'id', foreignKeyConstraintName:"FK_superadmin_saas_subscriptions_libraries_library_id"})
  declare libraryRelation: unknown;

  @ManyToOne("SuperadminPlansPricingCatalogPricingPlanEntity", { nullable: false, onDelete: 'RESTRICT', cascade: false })
  @JoinColumn({name:"plan_id", referencedColumnName:'id', foreignKeyConstraintName:"FK_superadmin_saas_subscriptions_plans_plan_id"})
  declare planRelation: unknown;
}
