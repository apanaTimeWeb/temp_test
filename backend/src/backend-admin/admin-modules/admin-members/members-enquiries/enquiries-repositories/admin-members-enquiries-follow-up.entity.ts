// RESPONSIBILITY: TENANT_DB entity for enquiry follow-up logs.
// FLOW: AdminMembersEnquiriesEnquiryEntity -> AdminMembersEnquiriesFollowUpEntity -> table admin_enquiry_follow_ups

import { Column, Entity, Index, JoinColumn, ManyToOne, type Relation } from 'typeorm';

import { BaseBranchScopedEntity } from '@/core/entities/base-branch-scoped.entity.js';

import type { AdminMembersEnquiriesEnquiryEntity } from '@/backend-admin/admin-modules/admin-members/members-enquiries/enquiries-repositories/admin-members-enquiries-enquiry.entity.js';

/**
 * TENANT_DB schema for follow-up remarks linked to an enquiry.
 */
@Entity('admin_enquiry_follow_ups')
@Index('IDX_adm_enq_fu_enquiry_id', ['enquiryId'])
export class AdminMembersEnquiriesFollowUpEntity extends BaseBranchScopedEntity {
  @Column({ name: 'enquiry_id', type: 'uuid', comment: 'Parent enquiry ID.' })
  declare enquiryId: string;

  @ManyToOne('AdminMembersEnquiriesEnquiryEntity', (enq: AdminMembersEnquiriesEnquiryEntity) => enq.followUps, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'enquiry_id', referencedColumnName: 'id', foreignKeyConstraintName: 'FK_adm_enq_fu_enquiry_id' })
  declare enquiry?: Relation<AdminMembersEnquiriesEnquiryEntity>;

  @Column({ name: 'follow_up_date', type: 'date', comment: 'YYYY-MM-DD follow-up date (Rule 71).' })
  declare followUpDate: string;

  @Column({ name: 'by_staff_name', type: 'varchar', length: 120, comment: 'Staff member recording follow-up.' })
  declare byStaffName: string;

  @Column({ name: 'remark', type: 'text', comment: 'Follow-up remark.' })
  declare remark: string;
}
