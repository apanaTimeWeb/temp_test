// RESPONSIBILITY: Owner-local conditional metadata; not operational authority.
import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';
import { ImmutableBaseEntity } from '../../../../../core/entities/immutable-base.entity.js';
@Entity("superadmin_plans_promotion_redemptions")
@Unique("UQ_sa_promo_redemption_0",["libraryId","idempotencyKey"])
@Index("IDX_sa_promo_redemption_0",["promotionId"])
@Index("IDX_sa_promo_redemption_1",["subscriptionId","libraryId"])
@Check("CHK_sa_promo_redemption_redeemed_at","redeemed_at <= created_at")
export class SuperadminPlansPromotionsPromotionRedemptionEntity extends ImmutableBaseEntity {
  @Column({"name":"promotion_id","type":"uuid"}) declare promotionId: string;
  @Column({"name":"library_id","type":"uuid"}) declare libraryId: string;
  @Column({"name":"subscription_id","type":"uuid","nullable":true}) declare subscriptionId: string | null;
  @Column({"name":"redeemed_at","type":"timestamptz"}) declare redeemedAt: Date;
  @Column({"name":"idempotency_key","type":"uuid","select":false}) declare idempotencyKey: string;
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
