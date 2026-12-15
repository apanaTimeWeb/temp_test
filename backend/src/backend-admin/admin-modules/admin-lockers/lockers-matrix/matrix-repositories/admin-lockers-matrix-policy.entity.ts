// RESPONSIBILITY: TENANT_DB entity for branch/tenant locker pricing policy.
// FLOW: repositories -> AdminLockersMatrixPolicyEntity -> table admin_locker_policies

import { Check, Column, Entity } from 'typeorm';

import { BaseTenantEntity } from '@/core/entities/base-tenant.entity.js';

@Entity('admin_locker_policies')
@Check('CHK_adm_locker_policies_nonneg', 'monthly_rent_minor >= 0 AND security_deposit_minor >= 0 AND lost_key_fee_minor >= 0 AND late_fee_per_day_minor >= 0')
export class AdminLockersMatrixPolicyEntity extends BaseTenantEntity {
  @Column({ name: 'branch_id', type: 'uuid', nullable: true, comment: 'Optional branch override UUID; NULL is tenant-wide default.' })
  declare branchId: string | null;

  @Column({ name: 'monthly_rent_minor', type: 'bigint', default: '20000' })
  declare monthlyRentMinor: string;

  @Column({ name: 'security_deposit_minor', type: 'bigint', default: '50000' })
  declare securityDepositMinor: string;

  @Column({ name: 'lost_key_fee_minor', type: 'bigint', default: '15000' })
  declare lostKeyFeeMinor: string;

  @Column({ name: 'late_fee_per_day_minor', type: 'bigint', default: '2000' })
  declare lateFeePerDayMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR' })
  declare currency: string;
}
