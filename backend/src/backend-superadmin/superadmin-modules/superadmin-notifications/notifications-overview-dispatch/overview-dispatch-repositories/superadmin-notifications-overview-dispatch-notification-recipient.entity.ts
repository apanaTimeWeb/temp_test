// RESPONSIBILITY: Unregistered persistence candidate only; no audience, dispatch, logging or access authority.
import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMutableEntity } from '../../../../../core/entities/base-mutable.entity.js';

@Entity("superadmin_notifications_notification_recipients")
@Check("CHK_sa_notification_recipient_time", "updated_at >= created_at AND (read_at IS NULL OR (read_at >= created_at AND read_at <= updated_at))")
@Index("IDX_sa_notification_recipient_library", ["libraryId"])
@Index("IDX_sa_notification_recipient_recipient", ["recipientUserId"])
@Unique("UQ_sa_notification_recipient_recipient", ["notificationId", "recipientUserId"])
export class SuperadminNotificationsOverviewDispatchNotificationRecipientEntity extends BaseMutableEntity {
  @Column({"name":"notification_id","type":"uuid","nullable":false}) declare notificationId: string;
  @ManyToOne("SuperadminNotificationsOverviewDispatchNotificationEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"notification_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notification_recipient_notification_id"})
  declare notificationIdRelation: unknown;
  @Column({"name":"library_id","type":"uuid","nullable":true}) declare libraryId: string | null;
  @ManyToOne("CoreLibrariesEntity", {nullable:true,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"library_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notification_recipient_library_id"})
  declare libraryIdRelation: unknown;
  @Column({"name":"recipient_user_id","type":"uuid","nullable":false}) declare recipientUserId: string;
  @ManyToOne("CoreUsersEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"recipient_user_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notification_recipient_recipient_user_id"})
  declare recipientUserIdRelation: unknown;
  @Column({"name":"read_at","type":"timestamptz","nullable":true}) declare readAt: Date | null;
}
