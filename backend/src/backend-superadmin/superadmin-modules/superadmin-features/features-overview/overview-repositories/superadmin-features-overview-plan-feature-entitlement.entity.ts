// RESPONSIBILITY: Conditional plan-specific feature entitlement, owned by features-overview.
// FLOW: repositories -> SuperadminFeaturesOverviewPlanFeatureEntitlementEntity -> table superadmin_plan_feature_entitlements

// This is not an active grant; the candidate schema is deliberately not registered.

import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';

import { BaseMasterEntity } from '@/core/entities/base-master.entity.js';

/**
 * Conditional plan-specific feature entitlement, owned by features-overview.
 * Maps persistence table `superadmin_plan_feature_entitlements`.
 */
@Entity('superadmin_plan_feature_entitlements')
@Unique('UQ_superadmin_plan_feature_entitlements_plan_feature', ['planId','featureId'])
@Check('CHK_superadmin_plan_feature_entitlements_revision', 'revision >= 0 AND plan_revision >= 0 AND feature_revision >= 0')
@Index('IDX_superadmin_plan_feature_entitlements_feature', ['featureId'])
@Index('IDX_superadmin_plan_feature_entitlements_actor', ['updatedById'])
@Index('IDX_sa_plan_entitlements_plan_active', ['planId', 'allowed'], { where: 'deleted_at IS NULL' })
export class SuperadminFeaturesOverviewPlanFeatureEntitlementEntity extends BaseMasterEntity {
  @Column({name:'plan_id',type:'uuid',nullable:false,comment:"Persisted plan id value for superadmin_plan_feature_entitlements records."})
  declare planId:string;
  @Column({name:'feature_id',type:'uuid',nullable:false,comment:"Persisted feature id value for superadmin_plan_feature_entitlements records."})
  declare featureId:string;
  @Column({name:'allowed',type:'boolean',nullable:false,comment:"Persisted allowed value for superadmin_plan_feature_entitlements records."})
  declare allowed:boolean;
  @Column({name:'plan_revision',type:'integer',nullable:false,comment:"Persisted plan revision value for superadmin_plan_feature_entitlements records."})
  declare planRevision:number;
  @Column({name:'feature_revision',type:'integer',nullable:false,comment:"Persisted feature revision value for superadmin_plan_feature_entitlements records."})
  declare featureRevision:number;
  @Column({name:'revision',type:'integer',nullable:false,comment:"Persisted revision value for superadmin_plan_feature_entitlements records."})
  declare revision:number;
  @Column({name:'updated_by_id',type:'uuid',nullable:false,comment:"Persisted updated by id value for superadmin_plan_feature_entitlements records."})
  declare updatedById:string;

  @ManyToOne('SuperadminPlansPricingCatalogPricingPlanEntity',{nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'plan_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_plan_feature_entitlements_plan'})
  declare planRelation:unknown;
  @ManyToOne('CoreFeatureDefinitionsEntity',{nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'feature_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_plan_feature_entitlements_feature'})
  declare featureRelation:unknown;
  @ManyToOne('CoreUsersEntity',{nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'updated_by_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_plan_feature_entitlements_actor'})
  declare actorRelation:unknown;
}
