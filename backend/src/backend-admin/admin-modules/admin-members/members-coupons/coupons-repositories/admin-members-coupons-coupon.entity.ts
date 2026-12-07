// RESPONSIBILITY: TENANT_DB entity for discount coupons.
// FLOW: AdminMembersCouponsRepository -> AdminMembersCouponsCouponEntity -> PostgreSQL (admin_coupons).
import { Check, Column, Entity, Index, Unique } from 'typeorm';
import { BaseTenantEntity } from '../../../../../core/entities/base-tenant.entity.js';

export enum AdminCouponDiscountType {
  FLAT = 'FLAT',
  PERCENT = 'PERCENT',
}

export enum AdminCouponStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  DISABLED = 'DISABLED',
}

/**
 * TENANT_DB schema for member fee discount coupons.
 */
@Entity('admin_coupons')
@Unique('UQ_adm_coupons_gym_code', ['gymId', 'code'])
@Index('IDX_adm_coupons_gym_status', ['gymId', 'status'])
@Check('CHK_adm_coupons_val_pos', 'discount_value > 0')
@Check('CHK_adm_coupons_uses_nonneg', 'used_count >= 0 AND max_uses > 0')
export class AdminMembersCouponsCouponEntity extends BaseTenantEntity {
  @Column({ name: 'code', type: 'varchar', length: 40, comment: 'Uppercase coupon code.' })
  declare code: string;

  @Column({ name: 'discount_type', type: 'enum', enum: AdminCouponDiscountType, comment: 'FLAT or PERCENT.' })
  declare discountType: AdminCouponDiscountType;

  @Column({ name: 'discount_value', type: 'integer', comment: 'Minor units when FLAT, or integer percent (1-100) when PERCENT.' })
  declare discountValue: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currency: string;

  @Column({ name: 'used_count', type: 'integer', default: 0, comment: 'Number of redemptions.' })
  declare usedCount: number;

  @Column({ name: 'max_uses', type: 'integer', default: 100, comment: 'Maximum allowed redemptions.' })
  declare maxUses: number;

  @Column({ name: 'valid_until', type: 'date', comment: 'YYYY-MM-DD expiry date (Rule 71).' })
  declare validUntil: string;

  @Column({ name: 'branch_applicability', type: 'varchar', length: 120, nullable: true, comment: 'Optional branch restriction.' })
  declare branchApplicability: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminCouponStatus, default: AdminCouponStatus.ACTIVE, comment: 'Coupon status.' })
  declare status: AdminCouponStatus;
}
