// RESPONSIBILITY: TENANT_DB entity for blacklisted / banned members.
// FLOW: AdminMembersBlacklistRepository -> AdminMembersBlacklistEntryEntity -> PostgreSQL (admin_blacklist_entries).
import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseTenantEntity } from '@/core/entities/base-tenant.entity.js';
import { SuperadminBranchesOverviewBranchEntity } from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-branch.entity.js';
import { AdminMembersDirectoryMemberEntity } from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-member.entity.js';

export enum AdminBlacklistCategory {
  THEFT_STOLEN_PROPERTY = 'THEFT_STOLEN_PROPERTY',
  INDISCIPLINE_MISCONDUCT = 'INDISCIPLINE_MISCONDUCT',
  PHYSICAL_ALTERCATION = 'PHYSICAL_ALTERCATION',
  PROPERTY_VANDALISM = 'PROPERTY_VANDALISM',
  UNAUTHORIZED_OCCUPANCY = 'UNAUTHORIZED_OCCUPANCY',
  FEE_DEFAULT_FRAUD = 'FEE_DEFAULT_FRAUD',
  OTHER = 'OTHER',
}

export enum AdminBlacklistBanScope {
  NETWORK_WIDE = 'NETWORK_WIDE',
  BRANCH_SPECIFIC = 'BRANCH_SPECIFIC',
}

export enum AdminBlacklistBanDuration {
  PERMANENT = 'PERMANENT',
  TEMPORARY_30_DAYS = 'TEMPORARY_30_DAYS',
  TEMPORARY_90_DAYS = 'TEMPORARY_90_DAYS',
  TEMPORARY_180_DAYS = 'TEMPORARY_180_DAYS',
  TEMPORARY_1_YEAR = 'TEMPORARY_1_YEAR',
}

export enum AdminBlacklistStatus {
  BLACKLISTED = 'BLACKLISTED',
  REVOKED = 'REVOKED',
  EXPIRED = 'EXPIRED',
}

/**
 * TENANT_DB schema for member blacklist & security ban records.
 */
@Entity('admin_blacklist_entries')
@Index('IDX_adm_blk_gym_phone', ['gymId', 'phone'])
export class AdminMembersBlacklistEntryEntity extends BaseTenantEntity {
  @Column({ name: 'member_id', type: 'uuid', nullable: true, comment: 'Optional linked member FK.' })
  declare memberId: string | null;

  @ManyToOne(() => AdminMembersDirectoryMemberEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'member_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_blk_member_id' })
  declare member?: AdminMembersDirectoryMemberEntity | null;

  @Column({ name: 'branch_id', type: 'uuid', nullable: true, comment: 'Optional originating branch.' })
  declare branchId: string | null;

  @ManyToOne(() => SuperadminBranchesOverviewBranchEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'branch_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_blk_branch_id' })
  declare branch?: SuperadminBranchesOverviewBranchEntity | null;

  @Column({ name: 'student_name', type: 'varchar', length: 120, comment: 'Student display name.' })
  declare studentName: string;

  @Column({ name: 'phone', type: 'varchar', length: 32, comment: 'Normalized phone number.' })
  declare phone: string;

  @Column({ name: 'reason', type: 'text', comment: 'Blacklist reason.' })
  declare reason: string;

  @Column({ name: 'category', type: 'enum', enum: AdminBlacklistCategory, default: AdminBlacklistCategory.OTHER, comment: 'Incident category.' })
  declare category: AdminBlacklistCategory;

  @Column({ name: 'ban_scope', type: 'enum', enum: AdminBlacklistBanScope, default: AdminBlacklistBanScope.BRANCH_SPECIFIC, comment: 'Scope of ban.' })
  declare banScope: AdminBlacklistBanScope;

  @Column({ name: 'ban_duration', type: 'enum', enum: AdminBlacklistBanDuration, default: AdminBlacklistBanDuration.PERMANENT, comment: 'Duration policy.' })
  declare banDuration: AdminBlacklistBanDuration;

  @Column({ name: 'blacklisted_by', type: 'varchar', length: 120, comment: 'Actor who applied the ban.' })
  declare blacklistedBy: string;

  @Column({ name: 'blacklisted_on', type: 'date', nullable: true, comment: 'YYYY-MM-DD blacklist date (Rule 71).' })
  declare blacklistedOn: string | null;

  @Column({ name: 'previous_seat', type: 'varchar', length: 32, nullable: true, comment: 'Seat code occupied prior to ban.' })
  declare previousSeat: string | null;

  @Column({ name: 'status', type: 'enum', enum: AdminBlacklistStatus, default: AdminBlacklistStatus.BLACKLISTED, comment: 'Current blacklist status.' })
  declare status: AdminBlacklistStatus;

  @Column({ name: 'ban_valid_until', type: 'date', nullable: true, comment: 'YYYY-MM-DD expiry date for temporary bans (Rule 71).' })
  declare banValidUntil: string | null;

  @Column({ name: 'incident_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD incident date.' })
  declare incidentDate: string | null;

  @Column({ name: 'incident_location', type: 'varchar', length: 160, nullable: true, comment: 'Physical location of the incident.' })
  declare incidentLocation: string | null;

  @Column({ name: 'fir_ref_no', type: 'varchar', length: 80, nullable: true, comment: 'Optional FIR reference number.' })
  declare firRefNo: string | null;

  @Column({ name: 'revoked_seat', type: 'boolean', default: false, comment: 'Whether seat allocation was revoked.' })
  declare revokedSeat: boolean;

  @Column({ name: 'revoked_locker', type: 'boolean', default: false, comment: 'Whether locker allocation was revoked.' })
  declare revokedLocker: boolean;

  @Column({ name: 'blocked_biometric', type: 'boolean', default: false, comment: 'Whether biometric gate access was blocked.' })
  declare blockedBiometric: boolean;

  @Column({ name: 'confiscated_deposit', type: 'boolean', default: false, comment: 'Whether caution deposit was confiscated.' })
  declare confiscatedDeposit: boolean;

  @Column({ name: 'incident_notes', type: 'text', nullable: true, comment: 'Detailed security incident notes.' })
  declare incidentNotes: string | null;
}
