// RESPONSIBILITY: Authoritative superadmin_saas_promotions MASTER_DB persistence; no public API.
import { Entity, Column, Check, Index, Unique } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity("superadmin_saas_promotions")
@Unique("UQ_superadmin_saas_promotions_code", ["code"])
@Check("CHK_superadmin_saas_promotions_code", "code ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'")
@Check("CHK_superadmin_saas_promotions_discount", "(discount_kind = 'FIXED' AND discount_amount_minor IS NOT NULL AND discount_amount_minor > 0 AND currency IS NOT NULL AND currency ~ '^[A-Z]{3}$' AND discount_percent IS NULL) OR (discount_kind = 'PERCENT' AND discount_percent IS NOT NULL AND discount_percent > 0 AND discount_percent <= 100 AND discount_amount_minor IS NULL AND currency IS NULL)")
@Check("CHK_superadmin_saas_promotions_max_uses", "max_uses IS NULL OR max_uses >= 0")
@Check("CHK_superadmin_saas_promotions_revision", "revision >= 0")
@Check("CHK_superadmin_saas_promotions_retire", "deleted_at IS NULL OR active = false")
@Index("IDX_superadmin_saas_promotions_expires_at", ["expiresAt"])
@Index("IDX_superadmin_saas_promotions_active", ["active"])
export class SuperadminPlansPromotionsPromotionEntity extends BaseMasterEntity {
  @Column({"name":"code","type":"text","nullable":false})
  declare code: string;

  @Column({"name":"description","type":"text","nullable":true})
  declare description: string | null;

  @Column({"name":"active","type":"boolean","nullable":false})
  declare active: boolean;

  @Column({"name":"discount_kind","type":"text","nullable":false})
  declare discountKind: string;

  @Column({"name":"discount_amount_minor","type":"bigint","nullable":true})
  declare discountAmountMinor: string | null;

  @Column({"name":"currency","type":"char","nullable":true,"length":3})
  declare currency: string | null;

  @Column({"name":"discount_percent","type":"numeric","nullable":true,"precision":7,"scale":4})
  declare discountPercent: string | null;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true})
  declare expiresAt: Date | null;

  @Column({"name":"max_uses","type":"integer","nullable":true})
  declare maxUses: number | null;

  @Column({"name":"revision","type":"integer","nullable":false})
  declare revision: number;
}
