// RESPONSIBILITY: Conditional owner-local notice metadata; not a cross-role notice authority.
import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity('superadmin_communication_notices')
@Check('CHK_sa_notice_title', 'length(btrim(title)) BETWEEN 3 AND 120')
@Check('CHK_sa_notice_message', 'length(btrim(message)) BETWEEN 5 AND 4000')
@Check('CHK_sa_notice_valid_date', "valid_till IS NULL OR valid_till BETWEEN DATE '0001-01-01' AND DATE '9999-12-31'")
@Check('CHK_sa_notice_revision', 'revision >= 0')
@Check('CHK_sa_notice_times', 'updated_at >= created_at AND (deleted_at IS NULL OR deleted_at >= created_at)')
@Index('IDX_sa_notice_created', ['createdAt'])
@Index('IDX_sa_notice_actor', ['postedById'])
export class SuperadminCommunicationNoticesNoticeEntity extends BaseMasterEntity {
  @Column({name:'title',type:'text'}) declare title: string;
  @Column({name:'message',type:'text'}) declare message: string;
  // Calendar date, not an invented UTC end-of-day instant.
  @Column({name:'valid_till',type:'date',nullable:true}) declare validTill: string|null;
  @Column({name:'posted_by_id',type:'uuid',nullable:true}) declare postedById: string|null;
  @Column({name:'revision',type:'integer',default:0}) declare revision: number;
  @ManyToOne('CoreUsersEntity',{nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'posted_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_notice_actor'})
  declare postedBy: unknown;
}
