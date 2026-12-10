// RESPONSIBILITY: Owner-local conditional metadata; not operational authority.
// FLOW: repositories -> SuperadminPlansPromotionsPromotionRedemptionEntity -> table superadmin_plans_promotion_redemptions

import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';

import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

/**
 * Owner-local conditional metadata; not operational authority.
 * Maps persistence table `superadmin_plans_promotion_redemptions`.
 */
@Entity("superadmin_plans_promotion_redemptions")
@Unique("UQ_sa_promo_redemption_0",["libraryId","idempotencyKey"])
@Index("IDX_sa_promo_redemption_0",["promotionId"])
@Index("IDX_sa_promo_redemption_1",["subscriptionId","libraryId"])
@Index("IDX_sa_promo_redemption_promo_lib",["promotionId","libraryId"])
@Check("CHK_sa_promo_redemption_redeemed_at","redeemed_at <= created_at")
export class SuperadminPlansPromotionsPromotionRedemptionEntity extends ImmutableBaseEntity {
  @Column({"name":"promotion_id","type":"uuid","comment":"Persisted promotion id value for superadmin_plans_promotion_redemptions records."}) declare promotionId: string;
  @Column({"name":"library_id","type":"uuid","comment":"Persisted library id value for superadmin_plans_promotion_redemptions records."}) declare libraryId: string;
  @Column({"name":"subscription_id","type":"uuid","nullable":true,"comment":"Persisted subscription id value for superadmin_plans_promotion_redemptions records."}) declare subscriptionId: string | null;
  @Column({"name":"redeemed_at","type":"timestamptz","comment":"Persisted redeemed at value for superadmin_plans_promotion_redemptions records."}) declare redeemedAt: Date;
  @Column({"name":"idempotency_key","type":"uuid","select":false,"comment":"Persisted idempotency key value for superadmin_plans_promotion_redemptions records (excluded from default projections)."}) declare idempotencyKey: string;
  @ManyToOne("SuperadminPlansPromotionsPromotionEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"promotion_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_promo_redemption_0"})
  declare relation0: unknown;
  @ManyToOne("CoreLibrariesEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_promo_redemption_1"})
  declare relation1: unknown;
  @ManyToOne("SuperadminSubscriptionsOverviewSubscriptionEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn([{"name":"subscription_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_promo_redemption_2"},{"name":"library_id","referencedColumnName":"libraryId","foreignKeyConstraintName":"FK_sa_promo_redemption_2"}])
  declare relation2: unknown;
}
