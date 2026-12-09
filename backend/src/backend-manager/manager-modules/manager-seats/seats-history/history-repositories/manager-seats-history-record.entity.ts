// RESPONSIBILITY: TENANT_DB entity for historical seat & locker allocation records (Rule 39A).
// FLOW: ManagerSeatsHistoryRepository -> ManagerSeatsHistoryRecordEntity -> PostgreSQL (manager_seat_allocation_history).
import { Check, Column, Entity, Index } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

export enum ManagerSeatAllocationStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  RELEASED = 'RELEASED',
}

/**
 * TENANT_DB schema for historical seat occupancy & swap audit logs.
 */
@Entity('manager_seat_allocation_history')
@Index('IDX_mgr_seat_hist_gym_br_seat', ['libraryId', 'branchId', 'seatId'])
@Index('IDX_mgr_seat_hist_member', ['libraryId', 'memberId'])
@Check('CHK_mgr_seat_hist_dur_nonneg', 'duration_days >= 0')
export class ManagerSeatsHistoryRecordEntity extends BaseBranchScopedEntity {

  @Column({ name: 'seat_id', type: 'uuid', comment: 'Allocated physical seat FK (admin_seats.id).' })
  declare seatId: string;


  @Column({ name: 'member_id', type: 'uuid', comment: 'Occupying member FK (admin_members.id).' })
  declare memberId: string;


  @Column({ name: 'shift_id', type: 'uuid', nullable: true, comment: 'Assigned shift FK (admin_shifts.id).' })
  declare shiftId: string | null;


  @Column({ name: 'locker_id', type: 'uuid', nullable: true, comment: 'Optional paired locker FK (admin_lockers.id).' })
  declare lockerId: string | null;


  @Column({ name: 'custom_slots', type: 'varchar', length: 80, nullable: true, comment: 'Custom slot timing string (e.g., 06:00-12:00).' })
  declare customSlots: string | null;

  @Column({ name: 'occupied_from', type: 'date', comment: 'YYYY-MM-DD occupancy start date (Rule 71).' })
  declare occupiedFrom: string;

  @Column({ name: 'occupied_till', type: 'date', nullable: true, comment: 'YYYY-MM-DD occupancy end date (Rule 71).' })
  declare occupiedTill: string | null;

  @Column({ name: 'duration_days', type: 'integer', default: 0, comment: 'Total occupancy duration in days.' })
  declare durationDays: number;

  @Column({ name: 'reason', type: 'varchar', length: 120, default: 'Admission', comment: 'Allocation/release reason (Admission, Seat Swap, Expiry).' })
  declare reason: string;

  @Column({ name: 'status', type: 'enum', enum: ManagerSeatAllocationStatus, default: ManagerSeatAllocationStatus.ACTIVE, comment: 'Allocation lifecycle status.' })
  declare status: ManagerSeatAllocationStatus;
}
