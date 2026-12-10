// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
// FLOW: repositories -> SuperadminSupportTicketsSupportTicketEntity -> table superadmin_support_tickets

import { Entity, Column, Check, Index, Unique, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional owner-local persistence; no registration or operational authority.
 * Maps persistence table `superadmin_support_tickets`.
 */
@Entity("superadmin_support_tickets")
// Added by unregistered support grant candidate migration; never activate independently.
@Unique("UQ_sa_support_ticket_id_library_grant",["id","libraryId"])
@Index("IDX_sa_st_ticket_0",["libraryId","status"])
@Index("IDX_sa_st_ticket_1",["assigneeId"])
@Index("IDX_sa_st_ticket_2",["contactUserId"])
@Index("IDX_sa_st_ticket_3",["resolvedById"])
@Index("IDX_sa_st_ticket_4",["status","createdAt"])
@Index("IDX_sa_st_ticket_sla_due",["slaDueAt"])
@Index("IDX_sa_st_ticket_priority_status",["priority","status"])
@Check("CHK_sa_st_ticket_subject","length(btrim(subject)) BETWEEN 1 AND 300")
@Check("CHK_sa_st_ticket_description","length(btrim(description)) BETWEEN 1 AND 20000")
@Check("CHK_sa_st_ticket_priority","priority IN ('Urgent','High','Medium','Low')")
@Check("CHK_sa_st_ticket_status","status IS NULL OR status IN ('Open','In-Progress','Escalated','Resolved','Closed','Reopened')")
@Check("CHK_sa_st_ticket_category","category IS NULL OR category IN ('Technical issue','Billing issue','Branch creation request','Plan upgrade request','Account access issue','Data correction request','Feature request','Bug report','Security complaint','Billing','Bug','Account','Support')")
@Check("CHK_sa_st_ticket_times","(sla_due_at IS NULL OR sla_due_at >= created_at) AND (resolved_at IS NULL OR resolved_at >= created_at) AND (reopened_at IS NULL OR reopened_at >= created_at)")
@Check("CHK_sa_st_ticket_resolution","(resolved_by_id IS NULL OR resolved_at IS NOT NULL) AND (resolution_notes IS NULL OR length(resolution_notes) <= 20000) AND (root_cause IS NULL OR length(root_cause) <= 20000) AND (preventive_action IS NULL OR length(preventive_action) <= 20000) AND (reopen_reason IS NULL OR (reopened_at IS NOT NULL AND length(reopen_reason) <= 4000))")
@Check("CHK_sa_st_ticket_revision","revision >= 0")
@Check("CHK_sa_st_ticket_retired","deleted_at IS NULL")
export class SuperadminSupportTicketsSupportTicketEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":true,"comment":"Persisted library id value for superadmin_support_tickets records."}) declare libraryId: string | null;
  @Column({"name":"subject","type":"text","comment":"Persisted subject value for superadmin_support_tickets records."}) declare subject: string;
  @Column({"name":"description","type":"text","select":false,"comment":"Persisted description value for superadmin_support_tickets records (excluded from default projections)."}) declare description: string;
  @Column({"name":"priority","type":"text","comment":"Persisted priority value for superadmin_support_tickets records."}) declare priority: string;
  @Column({"name":"status","type":"text","nullable":true,"comment":"Persisted status value for superadmin_support_tickets records."}) declare status: string | null;
  @Column({"name":"category","type":"text","nullable":true,"comment":"Persisted category value for superadmin_support_tickets records."}) declare category: string | null;
  @Column({"name":"assignee_id","type":"uuid","nullable":true,"comment":"Persisted assignee id value for superadmin_support_tickets records."}) declare assigneeId: string | null;
  @Column({"name":"sla_target_hours","type":"integer","nullable":true,"comment":"Persisted sla target hours value for superadmin_support_tickets records."}) declare slaTargetHours: number | null;
  @Column({"name":"sla_due_at","type":"timestamptz","nullable":true,"comment":"Persisted sla due at value for superadmin_support_tickets records."}) declare slaDueAt: Date | null;
  @Column({"name":"contact_user_id","type":"uuid","nullable":true,"comment":"Persisted contact user id value for superadmin_support_tickets records."}) declare contactUserId: string | null;
  @Column({"name":"resolved_at","type":"timestamptz","nullable":true,"comment":"Persisted resolved at value for superadmin_support_tickets records."}) declare resolvedAt: Date | null;
  @Column({"name":"resolved_by_id","type":"uuid","nullable":true,"comment":"Persisted resolved by id value for superadmin_support_tickets records."}) declare resolvedById: string | null;
  @Column({"name":"resolution_notes","type":"text","nullable":true,"select":false,"comment":"Persisted resolution notes value for superadmin_support_tickets records (excluded from default projections)."}) declare resolutionNotes: string | null;
  @Column({"name":"root_cause","type":"text","nullable":true,"select":false,"comment":"Persisted root cause value for superadmin_support_tickets records (excluded from default projections)."}) declare rootCause: string | null;
  @Column({"name":"preventive_action","type":"text","nullable":true,"select":false,"comment":"Persisted preventive action value for superadmin_support_tickets records (excluded from default projections)."}) declare preventiveAction: string | null;
  @Column({"name":"reopened_at","type":"timestamptz","nullable":true,"comment":"Persisted reopened at value for superadmin_support_tickets records."}) declare reopenedAt: Date | null;
  @Column({"name":"reopen_reason","type":"text","nullable":true,"select":false,"comment":"Persisted reopen reason value for superadmin_support_tickets records (excluded from default projections)."}) declare reopenReason: string | null;
  @Column({"name":"revision","type":"integer","default":0,"comment":"Persisted revision value for superadmin_support_tickets records."}) declare revision: number;
  @ManyToOne("CoreLibrariesEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_ticket_0"})
  declare relation0: unknown;
  @ManyToOne("CoreUsersEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"assignee_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_ticket_1"})
  declare relation1: unknown;
  @ManyToOne("CoreUsersEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"contact_user_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_ticket_2"})
  declare relation2: unknown;
  @ManyToOne("CoreUsersEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"resolved_by_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_ticket_3"})
  declare relation3: unknown;

  @OneToMany("SuperadminSupportTicketsSupportTicketMessageEntity", "relation0")
  declare messages: unknown[];

  @OneToMany("SuperadminSupportTicketsSupportTicketAttachmentEntity", "relation0")
  declare attachments: unknown[];

  @OneToMany("SuperadminSupportTicketsSupportTicketEscalationEntity", "relation0")
  declare escalations: unknown[];
}
