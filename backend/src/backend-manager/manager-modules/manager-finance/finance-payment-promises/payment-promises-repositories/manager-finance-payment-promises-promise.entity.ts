// RESPONSIBILITY: TENANT_DB entity for member Promises-to-Pay (PTP) tracking (Rule 39A).
// FLOW: ManagerFinancePaymentPromisesRepository -> ManagerFinancePaymentPromisesPromiseEntity -> PostgreSQL (manager_payment_promises).
import { Check, Column, Entity, Index } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

export enum ManagerPaymentPromiseStatus {
  PENDING = 'PENDING',
  OVERDUE = 'OVERDUE',
  FULFILLED = 'FULFILLED',
  BROKEN = 'BROKEN',
}

/**
 * TENANT_DB schema for member fee payment promise commitments & reschedules.
 */
@Entity('manager_payment_promises')
@Index('IDX_mgr_ptp_gym_br_status', ['libraryId', 'branchId', 'status'])
@Index('IDX_mgr_ptp_member', ['libraryId', 'memberId'])
@Check('CHK_mgr_ptp_amt_pos', 'promised_amount_minor > 0 AND times_changed >= 0')
export class ManagerFinancePaymentPromisesPromiseEntity extends BaseBranchScopedEntity {

  @Column({ name: 'member_id', type: 'uuid', comment: 'Promising member FK (admin_members.id).' })
  declare memberId: string;


  @Column({ name: 'promised_amount_minor', type: 'bigint', comment: 'Promised fee amount in minor units (Rule 109).' })
  declare promisedAmountMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code.' })
  declare currency: string;

  @Column({ name: 'expected_date', type: 'date', comment: 'YYYY-MM-DD committed payment date (Rule 71).' })
  declare expectedDate: string;

  @Column({ name: 'times_changed', type: 'integer', default: 0, comment: 'Count of promise date reschedules.' })
  declare timesChanged: number;

  @Column({ name: 'status', type: 'enum', enum: ManagerPaymentPromiseStatus, default: ManagerPaymentPromiseStatus.PENDING, comment: 'Promise lifecycle state.' })
  declare status: ManagerPaymentPromiseStatus;

  @Column({ name: 'fulfilled_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD actual fulfillment date (Rule 71).' })
  declare fulfilledDate: string | null;

  @Column({ name: 'notes', type: 'varchar', length: 255, nullable: true, comment: 'Manager remark.' })
  declare notes: string | null;
}
