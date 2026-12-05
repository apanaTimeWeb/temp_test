// RESPONSIBILITY: Conditional MASTER_DB feature governance schema; not a live authorization grant.
import {Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn} from 'typeorm';
import {BaseMasterEntity} from '../../entities/base-master.entity.js';
@Entity('feature_definitions')
@Check('CHK_feature_definitions_key', "feature_key ~ '^[A-Za-z][A-Za-z0-9_.-]{0,127}$'")
@Check('CHK_feature_definitions_name', "length(btrim(name)) BETWEEN 1 AND 200")
@Check('CHK_feature_definitions_description', "length(btrim(description)) BETWEEN 1 AND 4000")
@Check('CHK_feature_definitions_category', "category IN ('core','operations','finance','engagement','developer')")
@Check('CHK_feature_definitions_tier', "minimum_plan_tier IS NULL OR minimum_plan_tier IN ('STARTER','PROFESSIONAL','ENTERPRISE')")
@Check('CHK_feature_definitions_patterns', "endpoint_patterns IS NULL OR jsonb_typeof(endpoint_patterns) = 'array'")
@Check('CHK_feature_definitions_revision', "revision >= 0")
@Unique('UQ_feature_definitions_key', ["featureKey"])
@Index('IDX_feature_definitions_category', ["category"])

export class CoreFeatureDefinitionsEntity extends BaseMasterEntity {
  @Column({"name":"feature_key","type":"text","nullable":false})
  declare featureKey: string;

  @Column({"name":"name","type":"text","nullable":false})
  declare name: string;

  @Column({"name":"description","type":"text","nullable":false})
  declare description: string;

  @Column({"name":"category","type":"text","nullable":false})
  declare category: string;

  @Column({"name":"minimum_plan_tier","type":"text","nullable":true})
  declare minimumPlanTier: string | null;

  @Column({"name":"icon_name","type":"text","nullable":true})
  declare iconName: string | null;

  @Column({"name":"endpoint_patterns","type":"jsonb","nullable":true})
  declare endpointPatterns: string[] | null;

  @Column({"name":"revision","type":"int","nullable":false})
  declare revision: number;

}
