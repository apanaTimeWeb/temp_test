// RESPONSIBILITY: Conditional MASTER_DB feature governance schema; not a live authorization grant.
// FLOW: repositories -> SuperadminFeaturesTenantOverridesTenantFeatureOverrideEntity -> table superadmin_tenant_feature_overrides

import {Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn} from 'typeorm';

import {BaseMasterEntity} from '@/core/entities/base-master.entity.js';

/**
 * Conditional MASTER_DB feature governance schema; not a live authorization grant.
 * Maps persistence table `superadmin_tenant_feature_overrides`.
 */
@Entity('superadmin_tenant_feature_overrides')
@Check('CHK_superadmin_tenant_feature_overrides_status', "override_status IN ('Force_Enabled','Force_Disabled')")
@Check('CHK_superadmin_tenant_feature_overrides_reason', "length(btrim(reason)) BETWEEN 1 AND 4000")
@Check('CHK_superadmin_tenant_feature_overrides_revision', "revision >= 0")
@Check('CHK_sa_tfo_expires_after_created', "expires_at IS NULL OR expires_at > created_at")

@Index('IDX_superadmin_tenant_feature_overrides_library_feature', ["libraryId","featureId"])
@Index('IDX_superadmin_tenant_feature_overrides_branch', ["branchRefId"])
@Index('IDX_superadmin_tenant_feature_overrides_feature', ["featureId"])
@Index('IDX_superadmin_tenant_feature_overrides_actor', ["updatedById"])
@Index('IDX_superadmin_tenant_feature_overrides_expiry', ["expiresAt"])
@Index('UQ_superadmin_tenant_feature_overrides_tenant_active', ["libraryId","featureId"], {unique:true,where:"branch_ref_id IS NULL AND deleted_at IS NULL"})
@Index('UQ_superadmin_tenant_feature_overrides_branch_active', ["libraryId","branchRefId","featureId"], {unique:true,where:"branch_ref_id IS NOT NULL AND deleted_at IS NULL"})
export class SuperadminFeaturesTenantOverridesTenantFeatureOverrideEntity extends BaseMasterEntity {
  @Column({"name":"library_id","type":"uuid","nullable":false,"comment":"Persisted library id value for superadmin_tenant_feature_overrides records."})
  declare libraryId: string;

  @Column({"name":"branch_ref_id","type":"uuid","nullable":true,"comment":"Persisted branch ref id value for superadmin_tenant_feature_overrides records."})
  declare branchRefId: string | null;

  @Column({"name":"feature_id","type":"uuid","nullable":false,"comment":"Persisted feature id value for superadmin_tenant_feature_overrides records."})
  declare featureId: string;

  @Column({"name":"override_status","type":"text","nullable":false,"comment":"Persisted override status value for superadmin_tenant_feature_overrides records."})
  declare overrideStatus: string;

  @Column({"name":"reason","type":"text","nullable":false,"comment":"Persisted reason value for superadmin_tenant_feature_overrides records."})
  declare reason: string;

  @Column({"name":"updated_by_id","type":"uuid","nullable":false,"comment":"Persisted updated by id value for superadmin_tenant_feature_overrides records."})
  declare updatedById: string;

  @Column({"name":"expires_at","type":"timestamptz","nullable":true,"comment":"Persisted expires at value for superadmin_tenant_feature_overrides records."})
  declare expiresAt: Date | null;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for superadmin_tenant_feature_overrides records."})
  declare revision: number;
  @ManyToOne('CoreLibrariesEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'library_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_tenant_feature_overrides_library'})
  declare libraryRelation: unknown;

  @ManyToOne('CoreFeatureDefinitionsEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'feature_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_tenant_feature_overrides_feature'})
  declare featureRelation: unknown;

  @ManyToOne('CoreUsersEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'updated_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_tenant_feature_overrides_actor'})
  declare actorRelation: unknown;
}
