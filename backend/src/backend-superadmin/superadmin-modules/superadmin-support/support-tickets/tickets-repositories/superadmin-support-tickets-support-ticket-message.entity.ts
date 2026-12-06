// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';
@Entity("superadmin_support_ticket_messages")
@Index("IDX_sa_st_msg_0",["ticketId","sentAt"])
@Index("IDX_sa_st_msg_1",["senderId"])
@Unique("UQ_sa_st_msg_0",["id","ticketId"])
@Check("CHK_sa_st_msg_sender","(sender_role = 'system' AND sender_id IS NULL) OR (sender_role IN ('tenant_admin','support_agent') AND sender_id IS NOT NULL)")
@Check("CHK_sa_st_msg_internal","NOT is_internal_note OR sender_role IN ('support_agent','system')")
@Check("CHK_sa_st_msg_body","length(btrim(body)) BETWEEN 1 AND 20000")
@Check("CHK_sa_st_msg_time","sent_at <= created_at")
@Check("CHK_sa_st_msg_retired","deleted_at IS NULL")
export class SuperadminSupportTicketsSupportTicketMessageEntity extends BaseMasterEntity {
  @Column({"name":"ticket_id","type":"uuid"}) declare ticketId: string;
  @Column({"name":"sender_id","type":"uuid","nullable":true}) declare senderId: string | null;
  @Column({"name":"sender_role","type":"text"}) declare senderRole: string;
  @Column({"name":"body","type":"text","select":false}) declare body: string;
  @Column({"name":"is_internal_note","type":"boolean"}) declare isInternalNote: boolean;
  @Column({"name":"sent_at","type":"timestamptz"}) declare sentAt: Date;
  @ManyToOne("SuperadminSupportTicketsSupportTicketEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"ticket_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_msg_0"})
  declare relation0: unknown;
  @ManyToOne("CoreUsersEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"sender_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_msg_1"})
  declare relation1: unknown;
}
