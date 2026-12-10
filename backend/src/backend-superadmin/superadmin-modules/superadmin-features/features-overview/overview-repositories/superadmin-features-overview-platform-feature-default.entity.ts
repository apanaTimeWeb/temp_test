// RESPONSIBILITY: Conditional MASTER_DB feature governance schema; not a live authorization grant.
// FLOW: repositories -> SuperadminFeaturesOverviewPlatformFeatureDefaultEntity -> table superadmin_platform_feature_defaults

import {Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn} from 'typeorm';

import {BaseMasterEntity} from '@/core/entities/base-master.entity.js';

/**
 * Conditional MASTER_DB feature governance schema; not a live authorization grant.
 * Maps persistence table `superadmin_platform_feature_defaults`.
 */
@Entity('superadmin_platform_feature_defaults')
@Check('CHK_superadmin_platform_feature_defaults_revision', "revision >= 0")
@Unique('UQ_superadmin_platform_feature_defaults_feature', ["featureId"])


export class SuperadminFeaturesOverviewPlatformFeatureDefaultEntity extends BaseMasterEntity {
  @Column({"name":"feature_id","type":"uuid","nullable":false,"comment":"Persisted feature id value for superadmin_platform_feature_defaults records."})
  declare featureId: string;

  @Column({"name":"platform_default","type":"boolean","nullable":false,"comment":"Persisted platform default value for superadmin_platform_feature_defaults records."})
  declare platformDefault: boolean;

  @Column({"name":"starter_plan_allowed","type":"boolean","nullable":false,"comment":"Persisted starter plan allowed value for superadmin_platform_feature_defaults records."})
  declare starterPlanAllowed: boolean;

  @Column({"name":"professional_plan_allowed","type":"boolean","nullable":false,"comment":"Persisted professional plan allowed value for superadmin_platform_feature_defaults records."})
  declare professionalPlanAllowed: boolean;

  @Column({"name":"enterprise_plan_allowed","type":"boolean","nullable":false,"comment":"Persisted enterprise plan allowed value for superadmin_platform_feature_defaults records."})
  declare enterprisePlanAllowed: boolean;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for superadmin_platform_feature_defaults records."})
  declare revision: number;
  @ManyToOne('CoreFeatureDefinitionsEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'feature_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_platform_feature_defaults_feature'})
  declare featureRelation: unknown;
}
