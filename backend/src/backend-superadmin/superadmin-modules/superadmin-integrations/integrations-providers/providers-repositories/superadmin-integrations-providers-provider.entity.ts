// Conditional MASTER_DB metadata; owner: integrations-providers. Do not register before host verification.
import { Entity, Column, Check, Index, Unique } from 'typeorm';
import { BaseMasterEntity } from '../../../../../core/entities/base-master.entity.js';

@Entity('superadmin_integrations_integration_providers')
@Unique('UQ_sa_integration_provider_key_env', ['providerKey', 'environment'])
@Index('IDX_sa_integration_provider_status', ['status'])
@Check('CHK_sa_integration_provider_name', 'length(btrim(name)) BETWEEN 1 AND 128')
@Check('CHK_sa_integration_provider_key', "provider_key ~ '^[a-z][a-z0-9_]{0,63}$'")
@Check('CHK_sa_integration_provider_category', "category IN ('payment','messaging','email','storage','hardware','biometric')")
@Check('CHK_sa_integration_provider_env', "environment IN ('Production','Sandbox')")
@Check('CHK_sa_integration_provider_status', "status IN ('connected','disconnected','test_mode','degraded')")
@Check('CHK_sa_integration_provider_secret', 'credential_ref IS NULL')
@Check('CHK_sa_integration_provider_notes', 'notes IS NULL OR length(notes) <= 4000')
export class SuperadminIntegrationsProvidersProviderEntity extends BaseMasterEntity {
  @Column({name:'name',type:'text'}) declare name: string;
  @Column({name:'category',type:'text'}) declare category: string;
  @Column({name:'provider_key',type:'text'}) declare providerKey: string;
  @Column({name:'environment',type:'text'}) declare environment: string;
  @Column({name:'status',type:'text'}) declare status: string;
  @Column({name:'is_enabled',type:'boolean',default:false}) declare isEnabled: boolean;
  @Column({name:'credential_ref',type:'text',nullable:true,select:false}) declare credentialRef: string | null;
  @Column({name:'notes',type:'text',nullable:true}) declare notes: string | null;
  @Column({name:'last_ping_at',type:'timestamptz',nullable:true}) declare lastPingAt: Date | null;
}
