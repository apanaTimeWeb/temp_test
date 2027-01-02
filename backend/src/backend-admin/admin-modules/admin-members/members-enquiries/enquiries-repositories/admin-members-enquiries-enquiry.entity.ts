// RESPONSIBILITY: TENANT_DB entity for prospective student enquiries / leads.
// FLOW: AdminMembersEnquiriesFollowUpEntity -> AdminMembersEnquiriesEnquiryEntity -> table admin_enquiries

import { Check, Column, Entity, Index, OneToMany } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

import { AdminMembersEnquiriesFollowUpEntity } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries-follow-up.entity.js';

export enum AdminEnquiryStatus {
  NEW = 'NEW',
  FOLLOW_UP = 'FOLLOW_UP',
  VISITED = 'VISITED',
  CONVERTED = 'CONVERTED',
  LOST = 'LOST',
}

/**
 * TENANT_DB schema for walk-in / phone / referral enquiries.
 */
@Entity('admin_enquiries')
@Index('IDX_adm_enq_gym_branch_status', ['libraryId', 'branchId', 'status'])
@Check('CHK_adm_enq_status', "status IN ('NEW', 'FOLLOW_UP', 'VISITED', 'CONVERTED', 'LOST')")
export class AdminMembersEnquiriesEnquiryEntity extends BaseBranchScopedEntity {

  @Column({ name: 'name', type: 'varchar', length: 120, comment: 'Prospective member full name.' })
  declare name: string;

  @Column({ name: 'phone', type: 'varchar', length: 32, comment: 'Normalized contact phone number.' })
  declare phone: string;

  @Column({ name: 'preferred_shift', type: 'varchar', length: 255, nullable: true, comment: 'Preferred shift name(s), comma-separated for multiple.' })
  declare preferredShift: string | null;

  @Column({ name: 'source', type: 'varchar', length: 64, nullable: true, comment: 'Acquisition source (Walk-In, Referral, Instagram, Google).' })
  declare source: string | null;

  @Column({ name: 'handled_by', type: 'varchar', length: 120, nullable: true, comment: 'Staff member handling the enquiry.' })
  declare handledBy: string | null;

  @Column({ name: 'status', type: 'varchar', length: 24, default: AdminEnquiryStatus.NEW, comment: 'Enquiry funnel status (matches CHK_adm_enq_status).' })
  declare status: AdminEnquiryStatus;

  @Column({ name: 'lost_reason', type: 'varchar', length: 255, nullable: true, comment: 'Reason when marked LOST.' })
  declare lostReason: string | null;

  @Column({ name: 'notes', type: 'text', nullable: true, comment: 'General enquiry notes.' })
  declare notes: string | null;

  @Column({ name: 'enquiry_date', type: 'date', nullable: true, comment: 'YYYY-MM-DD walk-in/enquiry date (Rule 71).' })
  declare enquiryDate: string | null;

  @Column({ name: 'converted_member_id', type: 'uuid', nullable: true, comment: 'Resulting member ID when CONVERTED.' })
  declare convertedMemberId: string | null;

  @OneToMany(() => AdminMembersEnquiriesFollowUpEntity, (fu) => fu.enquiry)
  declare followUps?: AdminMembersEnquiriesFollowUpEntity[];
}
