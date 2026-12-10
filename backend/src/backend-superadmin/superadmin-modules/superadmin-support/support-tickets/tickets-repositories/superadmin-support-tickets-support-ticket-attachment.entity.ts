// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
// FLOW: repositories -> SuperadminSupportTicketsSupportTicketAttachmentEntity -> table superadmin_support_ticket_attachments

import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional owner-local persistence; no registration or operational authority.
 * Maps persistence table `superadmin_support_ticket_attachments`.
 */
@Entity("superadmin_support_ticket_attachments")
@Index("IDX_sa_st_attachment_0",["ticketId"])
@Index("IDX_sa_st_attachment_1",["messageId","ticketId"])
@Check("CHK_sa_st_attachment_custody","storage_ref IS NULL AND uploaded_at IS NULL")
@Check("CHK_sa_st_attachment_size","size_bytes >= 0")
@Check("CHK_sa_st_attachment_mime","length(mime_type) BETWEEN 3 AND 127 AND mime_type ~ '^[a-z0-9.+-]+/[a-z0-9.+-]+$'")
@Check("CHK_sa_st_attachment_name","display_name IS NULL OR length(display_name) BETWEEN 1 AND 255")
@Check("CHK_sa_st_attachment_retired","deleted_at IS NULL")
export class SuperadminSupportTicketsSupportTicketAttachmentEntity extends BaseMasterEntity {
  @Column({"name":"ticket_id","type":"uuid","comment":"Persisted ticket id value for superadmin_support_ticket_attachments records."}) declare ticketId: string;
  @Column({"name":"message_id","type":"uuid","nullable":true,"comment":"Persisted message id value for superadmin_support_ticket_attachments records."}) declare messageId: string | null;
  @Column({"name":"storage_ref","type":"text","nullable":true,"select":false,"comment":"Persisted storage ref value for superadmin_support_ticket_attachments records (excluded from default projections)."}) declare storageRef: string | null;
  @Column({"name":"display_name","type":"text","nullable":true,"select":false,"comment":"Persisted display name value for superadmin_support_ticket_attachments records (excluded from default projections)."}) declare displayName: string | null;
  @Column({"name":"mime_type","type":"text","comment":"Persisted mime type value for superadmin_support_ticket_attachments records."}) declare mimeType: string;
  @Column({"name":"size_bytes","type":"bigint","comment":"Persisted size bytes value for superadmin_support_ticket_attachments records."}) declare sizeBytes: string;
  @Column({"name":"uploaded_at","type":"timestamptz","nullable":true,"comment":"Persisted uploaded at value for superadmin_support_ticket_attachments records."}) declare uploadedAt: Date | null;
  @ManyToOne("SuperadminSupportTicketsSupportTicketEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"ticket_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_attachment_0"})
  declare relation0: unknown;
  @ManyToOne("SuperadminSupportTicketsSupportTicketMessageEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn([{"name":"message_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_attachment_1"},{"name":"ticket_id","referencedColumnName":"ticketId","foreignKeyConstraintName":"FK_sa_st_attachment_1"}])
  declare relation1: unknown;
}
