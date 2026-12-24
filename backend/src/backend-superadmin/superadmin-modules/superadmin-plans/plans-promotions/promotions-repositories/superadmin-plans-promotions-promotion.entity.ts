// RESPONSIBILITY: Authoritative superadmin_saas_promotions MASTER_DB persistence; no public API.
// FLOW: repositories -> SuperadminPlansPromotionsPromotionEntity -> table superadmin_saas_promotions

import { Entity, Column, Check, Index, Unique } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Authoritative superadmin_saas_promotions MASTER_DB persistence; no public API.
 * Maps persistence table `superadmin_saas_promotions`.
 */
@Entity("superadmin_saas_promotions")
@Unique("UQ_superadmin_saas_promotions_code", ["code"])
@Check("CHK_superadmin_saas_promotions_code", "code ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'")
@Check("CHK_superadmin_saas_promotions_discount", "(discount_kind = 'FIXED' AND discount_amount_minor IS NOT NULL AND discount_amount_minor > 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$' AND discount_percent IS NULL) OR (discount_kind = 'PERCENT' AND discount_percent IS NOT NULL AND discount_percent > 0 AND discount_percent <= 100 AND discount_amount_minor IS NULL AND currency IS NULL)")
@Check("CHK_superadmin_saas_promotions_max_uses", "max_uses IS NULL OR max_uses >= 0")
@Check("CHK_superadmin_saas_promotions_revision", "revision >= 0")
@Check("CHK_superadmin_saas_promotions_retire", "deleted_at IS NULL OR active = false")
@Index("IDX_superadmin_saas_promotions_expires_at", ["expiresAt"])
@Index("IDX_superadmin_saas_promotions_active", ["active"])
@Index("IDX_sa_promotions_active_expires", ["active", "expiresAt"], { where: "deleted_at IS NULL" })
export class SuperadminPlansPromotionsPromotionEntity extends BaseMasterEntity {
  @Column({"name":"code","type":"text","nullable":false,"comment":"Persisted code value for superadmin_saas_promotions records."})
  declare code: string;

  @Column({"name":"description","type":"text","nullable":true,"comment":"Persisted description value for superadmin_saas_promotions records."})
  declare description: string | null;

  @Column({"name":"active","type":"boolean","nullable":false,"comment":"Persisted active value for superadmin_saas_promotions records."})
  declare active: boolean;

  @Column({"name":"discount_kind","type":"text","nullable":false,"comment":"Persisted discount kind value for superadmin_saas_promotions records."})
  declare discountKind: string;

  @Column({"name":"discount_amount_minor","type":"bigint","nullable":true,"comment":"Persisted discount amount minor value for superadmin_saas_promotions records."})
  declare discountAmountMinor: string | null;

  @Column({"name":"currency","type":"char","nullable":true,"length":3,"comment":"Persisted currency value for superadmin_saas_promotions records."})
  declare currency: string | null;

  @Column({"name":"discount_percent","type":"numeric","nullable":true,"precision":7,"scale":4,"comment":"Persisted discount percent value for superadmin_saas_promotions records."})
  declare discountPercent: string | null;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true,"comment":"Persisted expires at value for superadmin_saas_promotions records."})
  declare expiresAt: Date | null;

  @Column({"name":"max_uses","type":"integer","nullable":true,"comment":"Persisted max uses value for superadmin_saas_promotions records."})
  declare maxUses: number | null;

  @Column({"name":"applicable_plan_ids","type":"uuid","array":true,"nullable":true,"comment":"Optional SaaS plan UUID restriction list; NULL or empty applies to all plans."})
  declare applicablePlanIds: string[] | null;

  @Column({"name":"revision","type":"integer","nullable":false,"comment":"Persisted revision value for superadmin_saas_promotions records."})
  declare revision: number;

}
