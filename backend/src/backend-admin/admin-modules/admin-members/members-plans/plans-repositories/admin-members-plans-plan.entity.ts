// RESPONSIBILITY: TENANT_DB entity for library membership plans.
// FLOW: repositories -> AdminMembersPlansPlanEntity -> table admin_membership_plans

import { Check, Column, Entity, Index } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity.js';

export enum AdminMembershipPlanStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

/**
 * TENANT_DB schema for tenant membership plans and shift-specific rates.
 */
@Entity('admin_membership_plans')
@Index('UQ_adm_mem_plans_gym_name_active', ['libraryId', 'name'], { unique: true, where: '"deleted_at" IS NULL' })
@Index('IDX_adm_mem_plans_gym_status', ['libraryId', 'status'])
@Check('CHK_adm_mem_plans_price_nonneg', 'price_minor >= 0')
@Check('CHK_adm_mem_plans_days_pos', 'duration_days > 0')
export class AdminMembersPlansPlanEntity extends BaseTenantEntity {
  @Column({ name: 'name', type: 'varchar', length: 120, comment: 'Membership plan name.' })
  declare name: string;

  @Column({ name: 'price_minor', type: 'bigint', comment: 'Base price in minor units (Rule 109).' })
  declare priceMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currency: string;

  @Column({ name: 'duration_label', type: 'varchar', length: 40, comment: 'Human-readable duration (e.g., 1 Month).' })
  declare durationLabel: string;

  @Column({ name: 'duration_days', type: 'integer', comment: 'Validity length in days.' })
  declare durationDays: number;

  @Column({ name: 'features', type: 'jsonb', default: () => "'[]'", comment: 'Plan included features list.' })
  declare features: string[];

  @Column({ name: 'shift_rates_minor', type: 'jsonb', nullable: true, comment: 'Optional morning/afternoon/evening/night/fullDay minor-unit rates.' })
  declare shiftRatesMinor: Record<string, number> | null;

  @Column({ name: 'multi_shift_discount', type: 'varchar', length: 32, nullable: true, comment: 'Optional multi-shift bundle discount rule.' })
  declare multiShiftDiscount: string | null;

  @Column({ name: 'branch_applicability', type: 'varchar', length: 120, nullable: true, comment: 'ALL or specific branch IDs.' })
  declare branchApplicability: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminMembershipPlanStatus, default: AdminMembershipPlanStatus.ACTIVE, comment: 'Plan availability status.' })
  declare status: AdminMembershipPlanStatus;
}
