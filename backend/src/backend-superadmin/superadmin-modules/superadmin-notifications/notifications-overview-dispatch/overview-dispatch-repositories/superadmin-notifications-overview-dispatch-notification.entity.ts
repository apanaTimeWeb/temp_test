// RESPONSIBILITY: Conditional owner-local persistence; no registration or operational authority.
// FLOW: repositories -> SuperadminNotificationsOverviewDispatchNotificationEntity -> table superadmin_notifications_notifications

import { Entity, Column, Check, Index, Unique, ManyToOne, OneToMany, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional owner-local persistence; no registration or operational authority.
 * Maps persistence table `superadmin_notifications_notifications`.
 */
@Entity("superadmin_notifications_notifications")
@Index("IDX_sa_nt_dispatch_0",["targetLibraryId"])
@Index("IDX_sa_nt_dispatch_1",["targetUserId"])
@Index("IDX_sa_nt_dispatch_2",["status","createdAt"])
@Unique("UQ_sa_nt_dispatch_0",["requestedById","idempotencyKey"])
@Check("CHK_sa_nt_dispatch_category","category IN ('ADMIN_INVITATION','WELCOME_MESSAGE','SUBSCRIPTION_EXPIRY_REMINDER','PAYMENT_REMINDER','FAILED_PAYMENT_NOTIFICATION','BRANCH_CREATION_CONFIRMATION','MAINTENANCE_ALERT','SYSTEM_OUTAGE_NOTIFICATION','SECURITY_ALERT','PRODUCT_ANNOUNCEMENT')")
@Check("CHK_sa_nt_dispatch_priority","priority IN ('LOW','NORMAL','HIGH','URGENT')")
@Check("CHK_sa_nt_dispatch_status","status IN ('DELIVERED','SENT','PENDING','FAILED','BOUNCED')")
@Check("CHK_sa_nt_dispatch_channels","cardinality(channels) BETWEEN 1 AND 3 AND array_position(channels,NULL) IS NULL AND channels <@ ARRAY['EMAIL','SMS','WHATSAPP']::text[] AND cardinality(channels) = (CASE WHEN 'EMAIL' = ANY(channels) THEN 1 ELSE 0 END) + (CASE WHEN 'SMS' = ANY(channels) THEN 1 ELSE 0 END) + (CASE WHEN 'WHATSAPP' = ANY(channels) THEN 1 ELSE 0 END)")
@Check("CHK_sa_nt_dispatch_title","length(btrim(title)) BETWEEN 1 AND 300")
@Check("CHK_sa_nt_dispatch_message","length(btrim(message)) BETWEEN 1 AND 20000")
@Check("CHK_sa_nt_dispatch_target","target_user_id IS NULL AND (target_role IS NULL OR target_role IN ('SUPERADMIN','LIBRARY_ADMIN','BRANCH_MANAGER','STAFF','MEMBER','ALL_ROLES')) AND ((target_scope = 'GLOBAL' AND target_library_id IS NULL AND target_branch_ref_id IS NULL AND target_role IS NULL) OR (target_scope = 'ACCOUNT_SPECIFIC' AND target_library_id IS NOT NULL AND target_branch_ref_id IS NULL) OR (target_scope = 'BRANCH_SPECIFIC' AND target_library_id IS NOT NULL AND target_branch_ref_id IS NOT NULL) OR (target_scope = 'ROLE_SPECIFIC' AND target_library_id IS NULL AND target_branch_ref_id IS NULL AND target_role IS NOT NULL))")
@Check("CHK_sa_nt_dispatch_idempotency","length(btrim(idempotency_key)) BETWEEN 1 AND 200")
@Check("CHK_sa_nt_dispatch_retries","max_retries >= 0 AND retry_count BETWEEN 0 AND max_retries")
@Check("CHK_sa_nt_dispatch_unactivated","status = 'PENDING' AND sent_at IS NULL AND delivered_at IS NULL AND read_at IS NULL AND failure_code IS NULL AND retry_count = 0 AND last_retry_at IS NULL")
@Check("CHK_sa_nt_dispatch_revision","revision >= 0")
@Check("CHK_sa_nt_dispatch_retired","deleted_at IS NULL")
export class SuperadminNotificationsOverviewDispatchNotificationEntity extends BaseMasterEntity {
  @Column({"name":"category","type":"text","comment":"Persisted category value for superadmin_notifications_notifications records."}) declare category: string;
  @Column({"name":"title","type":"text","comment":"Persisted title value for superadmin_notifications_notifications records."}) declare title: string;
  @Column({"name":"message","type":"text","select":false,"comment":"Persisted message value for superadmin_notifications_notifications records (excluded from default projections)."}) declare message: string;
  @Column({"name":"target_scope","type":"text","comment":"Persisted target scope value for superadmin_notifications_notifications records."}) declare targetScope: string;
  @Column({"name":"target_library_id","type":"uuid","nullable":true,"comment":"Persisted target library id value for superadmin_notifications_notifications records."}) declare targetLibraryId: string | null;
  @Column({"name":"target_branch_ref_id","type":"uuid","nullable":true,"comment":"Persisted target branch ref id value for superadmin_notifications_notifications records."}) declare targetBranchRefId: string | null;
  @Column({"name":"target_user_id","type":"uuid","nullable":true,"comment":"Persisted target user id value for superadmin_notifications_notifications records."}) declare targetUserId: string | null;
  @Column({"name":"target_role","type":"text","nullable":true,"comment":"Persisted target role value for superadmin_notifications_notifications records."}) declare targetRole: string | null;
  @Column({"name":"channels","type":"text","array":true,"comment":"Persisted channels value for superadmin_notifications_notifications records."}) declare channels: string[];
  @Column({"name":"priority","type":"text","comment":"Persisted priority value for superadmin_notifications_notifications records."}) declare priority: string;
  @Column({"name":"status","type":"text","comment":"Persisted status value for superadmin_notifications_notifications records."}) declare status: string;
  @Column({"name":"requested_by_id","type":"uuid","comment":"Persisted requested by id value for superadmin_notifications_notifications records."}) declare requestedById: string;
  @Column({"name":"idempotency_key","type":"text","select":false,"comment":"Persisted idempotency key value for superadmin_notifications_notifications records (excluded from default projections)."}) declare idempotencyKey: string;
  @Column({"name":"sent_at","type":"timestamptz","nullable":true,"comment":"Persisted sent at value for superadmin_notifications_notifications records."}) declare sentAt: Date | null;
  @Column({"name":"delivered_at","type":"timestamptz","nullable":true,"comment":"Persisted delivered at value for superadmin_notifications_notifications records."}) declare deliveredAt: Date | null;
  @Column({"name":"read_at","type":"timestamptz","nullable":true,"comment":"Persisted read at value for superadmin_notifications_notifications records."}) declare readAt: Date | null;
  @Column({"name":"failure_code","type":"text","nullable":true,"comment":"Persisted failure code value for superadmin_notifications_notifications records."}) declare failureCode: string | null;
  @Column({"name":"retry_count","type":"integer","default":0,"comment":"Persisted retry count value for superadmin_notifications_notifications records."}) declare retryCount: number;
  @Column({"name":"max_retries","type":"integer","comment":"Persisted max retries value for superadmin_notifications_notifications records."}) declare maxRetries: number;
  @Column({"name":"last_retry_at","type":"timestamptz","nullable":true,"comment":"Persisted last retry at value for superadmin_notifications_notifications records."}) declare lastRetryAt: Date | null;
  @Column({"name":"metadata","type":"jsonb","nullable":true,"comment":"Persisted metadata value for superadmin_notifications_notifications records."}) declare metadata: Record<string, unknown> | null;
  @Column({"name":"revision","type":"integer","default":0,"comment":"Persisted revision value for superadmin_notifications_notifications records."}) declare revision: number;
  @ManyToOne("CoreLibrariesEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"target_library_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_dispatch_0"})
  declare relation0: unknown;
  @ManyToOne("CoreUsersEntity",{"nullable":true,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"target_user_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_dispatch_1"})
  declare relation1: unknown;
  @ManyToOne("CoreUsersEntity",{"nullable":false,"onDelete":"RESTRICT","cascade":false})
  @JoinColumn({"name":"requested_by_id","referencedColumnName":"id","foreignKeyConstraintName":"FK_sa_nt_dispatch_2"})
  declare relation2: unknown;

  @OneToMany("SuperadminNotificationsOverviewDispatchNotificationRecipientEntity", "notificationIdRelation")
  declare recipients: unknown[];
}
