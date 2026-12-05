// RESPONSIBILITY: Conditional plan-specific feature entitlement, owned by features-overview.
// This is not an active grant; the candidate schema is deliberately not registered.
import { Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity('superadmin_plan_feature_entitlements')
@Unique('UQ_superadmin_plan_feature_entitlements_plan_feature', ['planId','featureId'])
@Check('CHK_superadmin_plan_feature_entitlements_revision', 'revision >= 0 AND plan_revision >= 0 AND feature_revision >= 0')
@Index('IDX_superadmin_plan_feature_entitlements_feature', ['featureId'])
@Index('IDX_superadmin_plan_feature_entitlements_actor', ['updatedById'])
export class SuperadminFeaturesOverviewPlanFeatureEntitlementEntity extends BaseMasterEntity {
  @Column({name:'plan_id',type:'uuid',nullable:false})
  declare planId:string;
  @Column({name:'feature_id',type:'uuid',nullable:false})
  declare featureId:string;
  @Column({name:'allowed',type:'boolean',nullable:false})
  declare allowed:boolean;
  @Column({name:'plan_revision',type:'integer',nullable:false})
  declare planRevision:number;
  @Column({name:'feature_revision',type:'integer',nullable:false})
  declare featureRevision:number;
  @Column({name:'revision',type:'integer',nullable:false})
  declare revision:number;
  @Column({name:'updated_by_id',type:'uuid',nullable:false})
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
