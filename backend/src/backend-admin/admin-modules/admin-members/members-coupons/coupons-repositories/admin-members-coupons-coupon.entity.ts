// RESPONSIBILITY: TENANT_DB entity for discount coupons.
// FLOW: repositories -> AdminMembersCouponsCouponEntity -> table admin_coupons

import { Check, Column, Entity, Index } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity.js';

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
@Index('UQ_adm_coupons_gym_code_active', ['libraryId', 'code'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('IDX_adm_coupons_gym_status', ['libraryId', 'status'])
@Check('CHK_adm_coupons_val_pos', 'discount_value > 0')
@Check('CHK_adm_coupons_uses_nonneg', 'used_count >= 0 AND max_uses > 0')
@Check('CHK_adm_coupons_valid_range', 'valid_from IS NULL OR valid_from <= valid_until')
export class AdminMembersCouponsCouponEntity extends BaseTenantEntity {
  @Column({ name: 'code', type: 'varchar', length: 40, comment: 'Uppercase coupon code.' })
  declare code: string;

  @Column({ name: 'discount_type', type: 'enum', enum: AdminCouponDiscountType, comment: 'FLAT or PERCENT.' })
  declare discountType: AdminCouponDiscountType;

  @Column({ name: 'discount_value', type: 'integer', comment: 'Major currency units when FLAT, or integer percent (1-100) when PERCENT.' })
  declare discountValue: number;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currency: string;

  @Column({ name: 'used_count', type: 'integer', default: 0, comment: 'Number of redemptions.' })
  declare usedCount: number;

  @Column({ name: 'max_uses', type: 'integer', default: 100, comment: 'Maximum allowed redemptions.' })
  declare maxUses: number;

  @Column({ name: 'valid_from', type: 'date', nullable: true, comment: 'Optional YYYY-MM-DD start validity date.' })
  declare validFrom: string | null;

  @Column({ name: 'valid_until', type: 'date', comment: 'YYYY-MM-DD expiry date (Rule 71).' })
  declare validUntil: string;

  @Column({ name: 'branch_applicability', type: 'varchar', length: 120, nullable: true, comment: 'Optional branch restriction.' })
  declare branchApplicability: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminCouponStatus, default: AdminCouponStatus.ACTIVE, comment: 'Coupon status.' })
  declare status: AdminCouponStatus;
}
