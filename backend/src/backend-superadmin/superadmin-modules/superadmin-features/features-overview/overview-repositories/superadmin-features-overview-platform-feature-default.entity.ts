// RESPONSIBILITY: Conditional MASTER_DB feature governance schema; not a live authorization grant.
import {Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn} from 'typeorm';
import {BaseMasterEntity} from '../../../../../core/entities/base-master.entity.js';
@Entity('superadmin_platform_feature_defaults')
@Check('CHK_superadmin_platform_feature_defaults_revision', "revision >= 0")
@Unique('UQ_superadmin_platform_feature_defaults_feature', ["featureId"])


export class SuperadminFeaturesOverviewPlatformFeatureDefaultEntity extends BaseMasterEntity {
  @Column({"name":"feature_id","type":"uuid","nullable":false})
  declare featureId: string;

  @Column({"name":"platform_default","type":"boolean","nullable":false})
  declare platformDefault: boolean;

  @Column({"name":"starter_plan_allowed","type":"boolean","nullable":false})
  declare starterPlanAllowed: boolean;

  @Column({"name":"professional_plan_allowed","type":"boolean","nullable":false})
  declare professionalPlanAllowed: boolean;

  @Column({"name":"enterprise_plan_allowed","type":"boolean","nullable":false})
  declare enterprisePlanAllowed: boolean;

  @Column({"name":"revision","type":"int","nullable":false})
  declare revision: number;
  @ManyToOne('CoreFeatureDefinitionsEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'feature_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_superadmin_platform_feature_defaults_feature'})
  declare featureRelation: unknown;
}
