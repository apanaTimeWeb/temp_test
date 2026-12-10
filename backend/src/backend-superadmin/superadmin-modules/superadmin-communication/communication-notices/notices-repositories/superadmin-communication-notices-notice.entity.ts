// RESPONSIBILITY: Conditional owner-local notice metadata; not a cross-role notice authority.
// FLOW: repositories -> SuperadminCommunicationNoticesNoticeEntity -> table superadmin_communication_notices

import { Entity, Column, Check, Index, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional owner-local notice metadata; not a cross-role notice authority.
 * Maps persistence table `superadmin_communication_notices`.
 */
@Entity('superadmin_communication_notices')
@Check('CHK_sa_notice_title', 'length(btrim(title)) BETWEEN 3 AND 120')
@Check('CHK_sa_notice_message', 'length(btrim(message)) BETWEEN 5 AND 4000')
@Check('CHK_sa_notice_valid_date', "valid_till IS NULL OR valid_till BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'")
@Check('CHK_sa_notice_revision', 'revision >= 0')
@Check('CHK_sa_notice_times', 'updated_at >= created_at AND (deleted_at IS NULL OR deleted_at >= created_at)')
@Index('IDX_sa_notice_created', ['createdAt'])
@Index('IDX_sa_notice_actor', ['postedById'])
@Index('IDX_sa_notice_valid_till', ['validTill'])
export class SuperadminCommunicationNoticesNoticeEntity extends BaseMasterEntity {
  @Column({name:'title',type:'text',comment:"Persisted title value for superadmin_communication_notices records."}) declare title: string;
  @Column({name:'message',type:'text',comment:"Persisted message value for superadmin_communication_notices records."}) declare message: string;
  // Calendar date, not an invented UTC end-of-day instant.
  @Column({name:'valid_till',type:'date',nullable:true,comment:"Persisted valid till value for superadmin_communication_notices records."}) declare validTill: string|null;
  @Column({name:'posted_by_id',type:'uuid',nullable:true,comment:"Persisted posted by id value for superadmin_communication_notices records."}) declare postedById: string|null;
  @Column({name:'revision',type:'integer',default:0,comment:"Persisted revision value for superadmin_communication_notices records."}) declare revision: number;
  @ManyToOne('CoreUsersEntity',{nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'posted_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_notice_actor'})
  declare postedBy: unknown;

  @OneToMany('SuperadminCommunicationNoticesNoticeAudienceEntity', 'noticeIdRelation')
  declare audiences: unknown[];
}
