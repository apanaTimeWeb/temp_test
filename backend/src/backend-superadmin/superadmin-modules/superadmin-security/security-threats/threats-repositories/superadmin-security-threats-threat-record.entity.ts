// RESPONSIBILITY: Conditional MASTER_DB security persistence; not live enforcement.
// Candidate incident record, distinct from immutable core audit and login evidence; reporting actor not a verified detector. Category/severity/status vocabulary and transitions remain unfrozen, no automatic threat claims or destructive actions.
import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity('superadmin_security_threat_records')
@Check('CHK_superadmin_security_threat_records_category', "length(btrim(category)) BETWEEN 1 AND 128")
@Check('CHK_superadmin_security_threat_records_severity', "length(btrim(severity)) BETWEEN 1 AND 64")
@Check('CHK_superadmin_security_threat_records_status', "length(btrim(status)) BETWEEN 1 AND 64")
@Check('CHK_superadmin_security_threat_records_revision', "revision >= 0")
@Check('CHK_superadmin_security_threat_records_not_deleted', "deleted_at IS NULL")

@Index('IDX_superadmin_security_threat_records_actor', ["reportedById"])
@Index('IDX_superadmin_security_threat_records_status_time', ["status","detectedAt"])
@Index('IDX_superadmin_security_threat_records_detected', ["detectedAt"])

export class SuperadminSecurityThreatsThreatRecordEntity extends BaseMasterEntity {
  @Column({"name":"category","type":"text","nullable":false})
  declare category: string;

  @Column({"name":"severity","type":"text","nullable":false})
  declare severity: string;

  @Column({"name":"detected_at","type":"timestamptz","nullable":false})
  declare detectedAt: Date;

  @Column({"name":"status","type":"text","nullable":false})
  declare status: string;

  @Column({"name":"reported_by_id","type":"uuid","nullable":false})
  declare reportedById: string;

  @Column({"name":"revision","type":"integer","nullable":false})
  declare revision: number;

  @ManyToOne('CoreUsersEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'reported_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_security_threat_records_actor'})
  declare actorRelation: unknown;
}
