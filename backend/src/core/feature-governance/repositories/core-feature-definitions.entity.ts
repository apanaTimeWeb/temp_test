// RESPONSIBILITY: Conditional MASTER_DB feature governance schema; not a live authorization grant.
import {Entity, Column, Check, Unique, Index, ManyToOne, JoinColumn} from 'typeorm';
import {BaseMasterEntity} from '@/core/entities/base-master.entity.js';
/**
 * Conditional MASTER_DB feature governance schema; not a live authorization grant.
 * Maps persistence table `feature_definitions`.
 */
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
@Index('IDX_feature_defs_active_cat', ["category","minimumPlanTier"], { where: "deleted_at IS NULL" })

export class CoreFeatureDefinitionsEntity extends BaseMasterEntity {
  @Column({"name":"feature_key","type":"text","nullable":false,"comment":"Persisted feature key value for feature_definitions records."})
  declare featureKey: string;

  @Column({"name":"name","type":"text","nullable":false,"comment":"Persisted name value for feature_definitions records."})
  declare name: string;

  @Column({"name":"description","type":"text","nullable":false,"comment":"Persisted description value for feature_definitions records."})
  declare description: string;

  @Column({"name":"category","type":"text","nullable":false,"comment":"Persisted category value for feature_definitions records."})
  declare category: string;

  @Column({"name":"minimum_plan_tier","type":"text","nullable":true,"comment":"Persisted minimum plan tier value for feature_definitions records."})
  declare minimumPlanTier: string | null;

  @Column({"name":"icon_name","type":"text","nullable":true,"comment":"Persisted icon name value for feature_definitions records."})
  declare iconName: string | null;

  @Column({"name":"endpoint_patterns","type":"jsonb","nullable":true,"comment":"Persisted endpoint patterns value for feature_definitions records."})
  declare endpointPatterns: string[] | null;

  @Column({"name":"revision","type":"int","nullable":false,"comment":"Persisted revision value for feature_definitions records."})
  declare revision: number;

}
