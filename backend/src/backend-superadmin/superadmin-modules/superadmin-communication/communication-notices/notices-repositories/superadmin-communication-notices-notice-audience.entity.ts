// RESPONSIBILITY: Unregistered persistence candidate only; no audience, dispatch, logging or access authority.
// FLOW: repositories -> SuperadminCommunicationNoticesNoticeAudienceEntity -> table superadmin_communication_notice_audiences

import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Unregistered persistence candidate only; no audience, dispatch, logging or access authority.
 * Maps persistence table `superadmin_communication_notice_audiences`.
 */
@Entity("superadmin_communication_notice_audiences")
@Check("CHK_sa_notice_audience_branch", "branch_ref_id IS NULL OR library_id IS NOT NULL")
@Check("CHK_sa_notice_audience_explicit", "library_id IS NOT NULL OR target_role_id IS NOT NULL")
@Check("CHK_sa_notice_audience_time", "updated_at >= created_at AND (deleted_at IS NULL OR deleted_at >= created_at)")
@Index("IDX_sa_notice_audience_notice", ["noticeId"])
@Index("IDX_sa_notice_audience_library", ["libraryId"])
@Index("IDX_sa_notice_audience_role", ["targetRoleId"])
export class SuperadminCommunicationNoticesNoticeAudienceEntity extends BaseMasterEntity {
  @Column({"name":"notice_id","type":"uuid","nullable":false,"comment":"Persisted notice id value for superadmin_communication_notice_audiences records."}) declare noticeId: string;
  @ManyToOne("SuperadminCommunicationNoticesNoticeEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"notice_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notice_audience_notice_id"})
  declare noticeIdRelation: unknown;
  @Column({"name":"library_id","type":"uuid","nullable":true,"comment":"Persisted library id value for superadmin_communication_notice_audiences records."}) declare libraryId: string | null;
  @ManyToOne("CoreLibrariesEntity", {nullable:true,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"library_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notice_audience_library_id"})
  declare libraryIdRelation: unknown;
  @Column({"name":"branch_ref_id","type":"uuid","nullable":true,"comment":"Persisted branch ref id value for superadmin_communication_notice_audiences records."}) declare branchRefId: string | null;
  @Column({"name":"target_role_id","type":"uuid","nullable":true,"comment":"Persisted target role id value for superadmin_communication_notice_audiences records."}) declare targetRoleId: string | null;
  @ManyToOne("CoreRolesEntity", {nullable:true,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"target_role_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notice_audience_target_role_id"})
  declare targetRoleIdRelation: unknown;
}
