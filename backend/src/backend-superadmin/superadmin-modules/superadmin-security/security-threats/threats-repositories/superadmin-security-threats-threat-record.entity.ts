// RESPONSIBILITY: Conditional MASTER_DB security persistence; not live enforcement.
// FLOW: repositories -> SuperadminSecurityThreatsThreatRecordEntity -> table superadmin_security_threat_records

// Candidate incident record, distinct from immutable core audit and login evidence; reporting actor not a verified detector. Category/severity/status vocabulary and transitions remain unfrozen, no automatic threat claims or destructive actions.

import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional MASTER_DB security persistence; not live enforcement.
 * Maps persistence table `superadmin_security_threat_records`.
 */
@Entity('superadmin_security_threat_records')
@Check('CHK_superadmin_security_threat_records_category', "length(btrim(category)) BETWEEN 1 AND 128")
@Check('CHK_superadmin_security_threat_records_severity', "length(btrim(severity)) BETWEEN 1 AND 64")
@Check('CHK_superadmin_security_threat_records_status', "length(btrim(status)) BETWEEN 1 AND 64")
@Check('CHK_superadmin_security_threat_records_revision', "revision >= 0")
@Check('CHK_superadmin_security_threat_records_not_deleted', "deleted_at IS NULL")
@Check('CHK_sa_sec_threat_reason', "reason IS NULL OR length(btrim(reason)) BETWEEN 1 AND 1000")

@Index('IDX_superadmin_security_threat_records_actor', ["reportedById"])
@Index('IDX_superadmin_security_threat_records_status_time', ["status","detectedAt"])
@Index('IDX_superadmin_security_threat_records_detected', ["detectedAt"])
@Index('IDX_sa_sec_threat_severity_status', ["severity","status","detectedAt"])
@Index('IDX_sa_sec_threat_target_user', ["targetUserId"])

export class SuperadminSecurityThreatsThreatRecordEntity extends BaseMasterEntity {
  @Column({"name":"category","type":"text","nullable":false,"comment":"Persisted category value for superadmin_security_threat_records records."})
  declare category: string;

  @Column({"name":"severity","type":"text","nullable":false,"comment":"Persisted severity value for superadmin_security_threat_records records."})
  declare severity: string;

  @Column({"name":"detected_at","type":"timestamptz","nullable":false,"comment":"Persisted detected at value for superadmin_security_threat_records records."})
  declare detectedAt: Date;

  @Column({"name":"status","type":"text","nullable":false,"comment":"Persisted status value for superadmin_security_threat_records records."})
  declare status: string;

  @Column({"name":"reported_by_id","type":"uuid","nullable":false,"comment":"Persisted reported by id value for superadmin_security_threat_records records."})
  declare reportedById: string;

  @Column({"name":"source_ip","type":"inet","nullable":true,"comment":"Persisted originating source IP address for superadmin_security_threat_records records."})
  declare sourceIp: string | null;

  @Column({"name":"target_user_id","type":"uuid","nullable":true,"comment":"Persisted targeted user UUID (if resolved) for superadmin_security_threat_records records."})
  declare targetUserId: string | null;

  @Column({"name":"reason","type":"text","nullable":true,"comment":"Persisted threat trigger reason or anomaly summary for superadmin_security_threat_records records."})
  declare reason: string | null;

  @Column({"name":"revision","type":"integer","nullable":false,"comment":"Persisted revision value for superadmin_security_threat_records records."})
  declare revision: number;

  @ManyToOne('CoreUsersEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'reported_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_security_threat_records_actor'})
  declare actorRelation: unknown;

  @ManyToOne('CoreUsersEntity', {nullable:true,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'target_user_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_sec_threat_target_user'})
  declare targetUserRelation: unknown;
}
