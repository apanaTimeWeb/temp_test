// RESPONSIBILITY: Unregistered persistence candidate only; no audience, dispatch, logging or access authority.
// FLOW: repositories -> SuperadminNotificationsOverviewDispatchNotificationRecipientEntity -> table superadmin_notifications_notification_recipients

import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Unregistered persistence candidate only; no audience, dispatch, logging or access authority.
 * Maps persistence table `superadmin_notifications_notification_recipients`.
 */
@Entity("superadmin_notifications_notification_recipients")
@Check("CHK_sa_notification_recipient_time", "updated_at >= created_at AND (read_at IS NULL OR (read_at >= created_at AND read_at <= updated_at))")
@Index("IDX_sa_notification_recipient_library", ["libraryId"])
@Index("IDX_sa_notification_recipient_recipient", ["recipientUserId"])
@Unique("UQ_sa_notification_recipient_recipient", ["notificationId", "recipientUserId"])
export class SuperadminNotificationsOverviewDispatchNotificationRecipientEntity extends BaseMasterEntity {
  @Column({"name":"notification_id","type":"uuid","nullable":false,"comment":"Persisted notification id value for superadmin_notifications_notification_recipients records."}) declare notificationId: string;
  @ManyToOne("SuperadminNotificationsOverviewDispatchNotificationEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"notification_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notification_recipient_notification_id"})
  declare notificationIdRelation: unknown;
  @Column({"name":"library_id","type":"uuid","nullable":true,"comment":"Persisted library id value for superadmin_notifications_notification_recipients records."}) declare libraryId: string | null;
  @ManyToOne("CoreLibrariesEntity", {nullable:true,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"library_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notification_recipient_library_id"})
  declare libraryIdRelation: unknown;
  @Column({"name":"recipient_user_id","type":"uuid","nullable":false,"comment":"Persisted recipient user id value for superadmin_notifications_notification_recipients records."}) declare recipientUserId: string;
  @ManyToOne("CoreUsersEntity", {nullable:false,onDelete:"RESTRICT",cascade:false})
  @JoinColumn({name:"recipient_user_id",referencedColumnName:"id",foreignKeyConstraintName:"FK_sa_notification_recipient_recipient_user_id"})
  declare recipientUserIdRelation: unknown;
  @Column({"name":"read_at","type":"timestamptz","nullable":true,"comment":"Persisted read at value for superadmin_notifications_notification_recipients records."}) declare readAt: Date | null;
}
