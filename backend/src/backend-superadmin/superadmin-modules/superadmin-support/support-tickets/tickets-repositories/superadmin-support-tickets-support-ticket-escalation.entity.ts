// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
// FLOW: repositories -> SuperadminSupportTicketsSupportTicketEscalationEntity -> table superadmin_support_ticket_escalations

import { Entity, Column, Check, Index, ManyToOne, JoinColumn } from 'typeorm';

import { ImmutableBaseEntity } from '@/core/entities/immutable-base.entity.js';

/**
 * Conditional owner-local persistence; no registration or operational authority.
 * Maps persistence table `superadmin_support_ticket_escalations`.
 */
@Entity("superadmin_support_ticket_escalations")
@Index("IDX_sa_st_escalation_0",["ticketId","escalatedAt"])
@Index("IDX_sa_st_escalation_1",["actorId"])
@Check("CHK_sa_st_escalation_target","escalated_to IN ('Tier-2 Technical Specialist','Lead Cloud Architect','Security Incident Response Team','Billing Operations Lead')")
@Check("CHK_sa_st_escalation_time","escalated_at <= created_at")
@Check("CHK_sa_st_escalation_reason","reason IS NULL OR length(btrim(reason)) BETWEEN 1 AND 4000")
export class SuperadminSupportTicketsSupportTicketEscalationEntity extends ImmutableBaseEntity {
  @Column({"name":"ticket_id","type":"uuid","comment":"Persisted ticket id value for superadmin_support_ticket_escalations records."}) declare ticketId: string;
  @Column({"name":"escalated_to","type":"text","comment":"Persisted escalated to value for superadmin_support_ticket_escalations records."}) declare escalatedTo: string;
  @Column({"name":"actor_id","type":"uuid","comment":"Persisted actor id value for superadmin_support_ticket_escalations records."}) declare actorId: string;
  @Column({"name":"escalated_at","type":"timestamptz","comment":"Persisted escalated at value for superadmin_support_ticket_escalations records."}) declare escalatedAt: Date;
  @Column({"name":"reason","type":"text","nullable":true,"select":false,"comment":"Persisted reason value for superadmin_support_ticket_escalations records (excluded from default projections)."}) declare reason: string | null;
  @ManyToOne("SuperadminSupportTicketsSupportTicketEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"ticket_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_escalation_0"})
  declare relation0: unknown;
  @ManyToOne("CoreUsersEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"actor_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_st_escalation_1"})
  declare relation1: unknown;
}
