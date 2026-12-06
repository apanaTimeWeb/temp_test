// Conditional MASTER_DB metadata; no effective entitlement or authorization authority.
import { Entity, Column, Check, Index, Unique, ManyToOne, JoinColumn } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity('superadmin_integration_entitlements_plan_provider_entitlements')
@Unique('UQ_sa_plan_provider_pair', ['planId','providerId'])
@Index('IDX_sa_plan_provider_provider', ['providerId'])
@Check('CHK_sa_plan_provider_revision', 'revision >= 0')
@Check('CHK_sa_plan_provider_retired', 'deleted_at IS NULL OR allowed = FALSE')
export class SuperadminIntegrationEntitlementsPlanAccessEntitlementEntity extends BaseMasterEntity {
  @Column({name:'plan_id',type:'uuid'}) declare planId: string;
  @Column({name:'provider_id',type:'uuid'}) declare providerId: string;
  @Column({name:'allowed',type:'boolean',default:false}) declare allowed: boolean;
  @Column({name:'revision',type:'integer',default:0}) declare revision: number;
  @ManyToOne('SuperadminPlansPricingCatalogPricingPlanEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'plan_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_plan_provider_plan'})
  declare planRelation: unknown;
  @ManyToOne('SuperadminIntegrationsProvidersProviderEntity', {nullable:false,onDelete:'RESTRICT',cascade:false})
  @JoinColumn({name:'provider_id',referencedColumnName:'id',foreignKeyConstraintName:'FK_sa_plan_provider_provider'})
  declare providerRelation: unknown;
}
