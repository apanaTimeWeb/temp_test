// RESPONSIBILITY: TENANT_DB entity for member complaints & resolution tracking.
// FLOW: repositories -> AdminCommunicationComplaintsComplaintEntity -> table admin_complaints

import { Column, Entity, Index } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

export enum AdminComplaintStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
}

export enum AdminComplaintPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

/**
 * TENANT_DB schema for member complaints (including anonymous submissions).
 */
@Entity('admin_complaints')
@Index('IDX_adm_comp_gym_status', ['libraryId', 'branchId', 'status'])
export class AdminCommunicationComplaintsComplaintEntity extends BaseBranchScopedEntity {

  @Column({ name: 'member_id', type: 'uuid', nullable: true, comment: 'Optional member FK (null if anonymous).' })
  declare memberId: string | null;


  @Column({ name: 'anonymous', type: 'boolean', default: false, comment: 'Whether identity is hidden.' })
  declare anonymous: boolean;

  @Column({ name: 'subject', type: 'varchar', length: 160, comment: 'Complaint title/subject.' })
  declare subject: string;

  @Column({ name: 'description', type: 'text', comment: 'Complaint details.' })
  declare description: string;

  @Column({ name: 'status', type: 'enum', enum: AdminComplaintStatus, default: AdminComplaintStatus.OPEN, comment: 'Resolution status.' })
  declare status: AdminComplaintStatus;

  @Column({ name: 'priority', type: 'enum', enum: AdminComplaintPriority, default: AdminComplaintPriority.MEDIUM, comment: 'Urgency priority.' })
  declare priority: AdminComplaintPriority;

  @Column({ name: 'category', type: 'varchar', length: 64, nullable: true, comment: 'Complaint category (e.g., HVAC & Cooling, Network & Wi-Fi).' })
  declare category: string | null;

  @Column({ name: 'is_escalated_to_hq', type: 'boolean', default: false, comment: 'Whether escalated to Superadmin/HQ.' })
  declare isEscalatedToHq: boolean;

  @Column({ name: 'seat_number', type: 'varchar', length: 40, nullable: true, comment: 'Related seat or locker label.' })
  declare seatNumber: string | null;

  @Column({ name: 'student_name', type: 'varchar', length: 120, nullable: true, comment: 'Student display name snapshot.' })
  declare studentName: string | null;

  @Column({ name: 'student_phone', type: 'varchar', length: 32, nullable: true, comment: 'Contact phone snapshot.' })
  declare studentPhone: string | null;

  @Column({ name: 'resolved_by', type: 'varchar', length: 120, nullable: true, comment: 'Staff/admin who resolved the complaint.' })
  declare resolvedBy: string | null;

  @Column({ name: 'resolved_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD resolution date (Rule 71).' })
  declare resolvedDate: string | null;

  @Column({ name: 'resolved_note', type: 'text', nullable: true, comment: 'Resolution summary notes.' })
  declare resolvedNote: string | null;
}
