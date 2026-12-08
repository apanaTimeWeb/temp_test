// RESPONSIBILITY: TENANT_DB entity for enrolled library members with plan, shift, seat, and locker relationships.
// FLOW: AdminMembersDirectoryRepository -> AdminMembersDirectoryMemberEntity -> PostgreSQL (admin_members).
import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminLockersMatrixLockerEntity } from '@/backend-admin/admin-modules/admin-lockers/lockers-matrix/matrix-repositories/admin-lockers-matrix-locker.entity.js';
import { AdminSeatsManagementSeatEntity } from '@/backend-admin/admin-modules/admin-seats/seats-management/management-repositories/admin-seats-management-seat.entity.js';
import { AdminShiftsManagementShiftEntity } from '@/backend-admin/admin-modules/admin-shifts/shifts-management/management-repositories/admin-shifts-management-shift.entity.js';
import { AdminMembersEnquiriesEnquiryEntity } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries-enquiry.entity.js';
import { AdminMembersPlansPlanEntity } from '@/backend-admin/admin-modules/admin-members/members-plans/plans-repositories/admin-members-plans-plan.entity.js';
import { ManagerMembersGroupAdmissionGroupEntity } from '@/backend-manager/manager-modules/manager-members/members-group-admission/group-admission-repositories/manager-members-group-admission-group.entity.js';

export enum AdminMemberStatus {
  ACTIVE = 'ACTIVE',
  EXPIRED = 'EXPIRED',
  SUSPENDED = 'SUSPENDED',
  BLOCKED = 'BLOCKED',
  PENDING = 'PENDING',
}

export enum AdminMemberFeeStatus {
  PAID = 'PAID',
  DUE = 'DUE',
}

/**
 * TENANT_DB schema for enrolled library members and resource allocations.
 */
@Entity('admin_members')
@Unique('UQ_adm_members_gym_email', ['gymId', 'email'])
@Index('IDX_adm_members_gym_branch_status', ['gymId', 'branchId', 'status'])
@Index('IDX_adm_members_master_user', ['masterUserId'])
@Check('CHK_adm_members_paid_nonneg', 'total_paid_minor >= 0 AND due_fee_minor >= 0')
export class AdminMembersDirectoryMemberEntity extends BaseBranchScopedEntity {
  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_members_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity;

  @Column({ name: 'master_user_id', type: 'uuid', nullable: true, comment: 'Logical cross-DB reference to MASTER_DB.users.id (Rule 39B).' })
  declare masterUserId: string | null;

  @Column({ name: 'member_code', type: 'varchar', length: 32, nullable: true, comment: 'Human-readable member code / Smart ID (e.g., MEM-001).' })
  declare memberCode: string | null;

  @Column({ name: 'name', type: 'varchar', length: 120, comment: 'Member full name.' })
  declare name: string;

  @Column({ name: 'email', type: 'varchar', length: 254, comment: 'Normalized lowercase email (Rule 46).' })
  declare email: string;

  @Column({ name: 'phone', type: 'varchar', length: 32, comment: 'Normalized phone number (Rule 46).' })
  declare phone: string;

  @Column({ name: 'plan_id', type: 'uuid', nullable: true, comment: 'Subscribed membership plan FK.' })
  declare planId: string | null;

  @ManyToOne(() => AdminMembersPlansPlanEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'plan_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_members_plan_id' })
  declare plan?: AdminMembersPlansPlanEntity | null;

  @Column({ name: 'shift_id', type: 'uuid', nullable: true, comment: 'Assigned shift FK.' })
  declare shiftId: string | null;

  @ManyToOne(() => AdminShiftsManagementShiftEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'shift_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_members_shift_id' })
  declare shift?: AdminShiftsManagementShiftEntity | null;

  @Column({ name: 'seat_id', type: 'uuid', nullable: true, comment: 'Allocated seat FK.' })
  declare seatId: string | null;

  @ManyToOne(() => AdminSeatsManagementSeatEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'seat_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_members_seat_id' })
  declare seat?: AdminSeatsManagementSeatEntity | null;

  @Column({ name: 'locker_id', type: 'uuid', nullable: true, comment: 'Allotted locker FK.' })
  declare lockerId: string | null;

  @ManyToOne(() => AdminLockersMatrixLockerEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'locker_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_members_locker_id' })
  declare locker?: AdminLockersMatrixLockerEntity | null;

  @Column({ name: 'status', type: 'enum', enum: AdminMemberStatus, default: AdminMemberStatus.ACTIVE, comment: 'Member lifecycle status.' })
  declare status: AdminMemberStatus;

  @Column({ name: 'fee_status', type: 'enum', enum: AdminMemberFeeStatus, default: AdminMemberFeeStatus.PAID, comment: 'Fee settlement badge.' })
  declare feeStatus: AdminMemberFeeStatus;

  @Column({ name: 'join_date', type: 'date', comment: 'YYYY-MM-DD join date (Rule 71).' })
  declare joinDate: string;

  @Column({ name: 'expiry_date', type: 'date', comment: 'YYYY-MM-DD membership expiry date (Rule 71).' })
  declare expiryDate: string;

  @Column({ name: 'total_paid_minor', type: 'bigint', default: '0', comment: 'Cached total paid minor units (Rule 109/119).' })
  declare totalPaidMinor: string;

  @Column({ name: 'due_fee_minor', type: 'bigint', default: '0', comment: 'Cached due fee minor units (Rule 109).' })
  declare dueFeeMinor: string;

  @Column({ name: 'currency', type: 'varchar', length: 3, default: 'INR', comment: 'ISO 4217 currency code (Rule 109).' })
  declare currency: string;

  @Column({ name: 'consecutive_absent_days', type: 'integer', default: 0, comment: 'Used by auto-suspend rules.' })
  declare consecutiveAbsentDays: number;

  @Column({ name: 'category', type: 'varchar', length: 64, nullable: true, comment: 'Member category (Student, Professional, VIP Member).' })
  declare category: string | null;

  @Column({ name: 'department', type: 'varchar', length: 80, nullable: true, comment: 'Academic or organizational department.' })
  declare department: string | null;

  @Column({ name: 'address', type: 'text', nullable: true, comment: 'Residential address.' })
  declare address: string | null;

  @Column({ name: 'dob', type: 'date', nullable: true, comment: 'YYYY-MM-DD date of birth (Rule 71).' })
  declare dob: string | null;

  @Column({ name: 'gender', type: 'varchar', length: 24, nullable: true, comment: 'Member gender label.' })
  declare gender: string | null;

  @Column({ name: 'parent_phone', type: 'varchar', length: 32, nullable: true, comment: 'Guardian/parent phone for absentee notifications.' })
  declare parentPhone: string | null;

  @Column({ name: 'parent_email', type: 'varchar', length: 254, nullable: true, comment: 'Guardian/parent email for absentee notifications.' })
  declare parentEmail: string | null;

  @Column({ name: 'referral_points', type: 'integer', default: 0, comment: 'Accumulated referral bonus points.' })
  declare referralPoints: number;

  @Column({ name: 'referred_by_member_id', type: 'uuid', nullable: true, comment: 'Optional referring member FK.' })
  declare referredByMemberId: string | null;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'referred_by_member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_members_referred_by' })
  declare referredByMember?: AdminMembersDirectoryMemberEntity | null;

  @Column({ name: 'admission_group_id', type: 'uuid', nullable: true, comment: 'Optional group admission batch FK (manager_admission_groups.id).' })
  declare admissionGroupId: string | null;

  @ManyToOne(() => ManagerMembersGroupAdmissionGroupEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'admission_group_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_members_adm_group_id' })
  declare admissionGroup?: ManagerMembersGroupAdmissionGroupEntity | null;

  @Column({ name: 'documents', type: 'jsonb', default: () => "'[]'", comment: 'KYC & photo document metadata snapshots.' })
  declare documents: Array<Record<string, string>>;

  @Column({ name: 'enquiry_id', type: 'uuid', nullable: true, comment: 'Optional originating enquiry FK when converted.' })
  declare enquiryId: string | null;

  @ManyToOne(() => AdminMembersEnquiriesEnquiryEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'enquiry_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_members_enquiry_id' })
  declare enquiry?: AdminMembersEnquiriesEnquiryEntity | null;
}
