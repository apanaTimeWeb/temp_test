// RESPONSIBILITY: Compose the existing provisioning state machine and registered TypeORM tenant migrations.
// No privileged database creator, exclusive lease, ownership proof, runtime binding or production activation is fabricated.
import type {DataSource} from 'typeorm';
import {TenantPoolBudget,withProvisioningPool} from '@/core/database/tenant-pool-budget.js';
import {verifyBranchTenantIntegrity} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-migrations/superadmin-branches-overview-tenant-integrity.js';
import {TypeOrmMasterRegistryStore} from '@/core/tenant-registry/repositories/core-master-tenant-registry.repository.js';
import {TenantProvisioningRecoveryWorker,type ProvisioningSignal} from '@/core/database/tenant-provisioning-recovery.worker.js';
import {validatePolicy,invariant,type DatabasePolicy} from '@/core/database/database-policy.js';
import {MigrationOrchestrator,type MigrationPort} from '@/core/database/migration-orchestrator.js';
import {TenantRegistry,type TenantRecord} from '@/core/database/tenant-registry.js';
import {TenantSchemaMigrationRunner,type MigrationSource,type OwnedMigrationAccess} from '@/core/database/tenant-schema-migration-runner.js';
import {createTenantMigrationManifest} from '@/core/database/tenant-schema.registry.js';
import {createTenantDataSource} from '@/core/database/typeorm-tenant-data-source.js';
import type {MasterConnectionSettings} from '@/core/database/typeorm-master-data-source.js';
export interface TenantProvisioningHost extends Pick<MigrationPort,'withExclusive'|'createOrVerifyTenant'|'migrateMaster'|'verifyMaster'>{
 // Mandatory same-process ledger shared with DataSourceRouter; host additionally allocates cross-process capacity.
 readonly localPoolBudget:TenantPoolBudget;
 // Must independently establish database ownership, hold the provisioning lease and reserve the global connection budget.
 // A database name, connection option or tenant session GUC alone is not ownership evidence.
 withOwnedTenantBudget<T>(record:Readonly<TenantRecord>,work:()=>Promise<T>):Promise<T>;
 // Named catalog evidence is necessary but not sufficient: verify actual definition/data/tenant binding before registry activation.
 verifyTenantPhysicalSemantics(record:Readonly<TenantRecord>,source:MigrationSource):Promise<boolean>;
}
export function bindTenantProvisioningOrchestrator(registry:TenantRegistry,policyInput:DatabasePolicy,connection:MasterConnectionSettings,host:TenantProvisioningHost):MigrationOrchestrator{
 const policy=validatePolicy(policyInput),settings=Object.freeze({...connection});
 invariant(typeof host.withExclusive==='function'&&typeof host.createOrVerifyTenant==='function'&&typeof host.migrateMaster==='function'&&typeof host.verifyMaster==='function'&&typeof host.withOwnedTenantBudget==='function'&&typeof host.verifyTenantPhysicalSemantics==='function','TENANT.PROVISIONING.HOST_UNBOUND');
 invariant(host.localPoolBudget instanceof TenantPoolBudget,'TENANT.PROVISIONING.POOL_BUDGET_UNBOUND');host.localPoolBudget.assertCompatible(policy);
 const localPoolBudget=host.localPoolBudget;
 const access:OwnedMigrationAccess={async withOwnedSource<T>(record:Readonly<TenantRecord>,work:(source:MigrationSource)=>Promise<T>):Promise<T>{
  return host.withOwnedTenantBudget(record,async()=>{
   const source=createTenantDataSource(policy,record,settings);
   return withProvisioningPool(localPoolBudget,record.databaseIdentifier,source,async opened=>{const result=await work(opened);if(record.status==='VERIFYING'){await verifyBranchTenantIntegrity(opened,record.libraryId);invariant(await host.verifyTenantPhysicalSemantics(record,opened)===true,'TENANT.MIGRATION.PHYSICAL_SEMANTICS_UNVERIFIED');}return result;});
  });
 }};
 const runner=new TenantSchemaMigrationRunner(registry,access,policy.masterDatabase,createTenantMigrationManifest(policy.schemaVersion));
 return new MigrationOrchestrator(registry,{withExclusive:(key,work)=>host.withExclusive(key,work),createOrVerifyTenant:record=>host.createOrVerifyTenant(record),migrateTenant:(record,version)=>runner.migrateTenant(record,version),verifyTenant:(record,version)=>runner.verifyTenant(record,version),migrateMaster:(db,version)=>host.migrateMaster(db,version),verifyMaster:(db,version)=>host.verifyMaster(db,version)},policy);
}

// Explicit host factory: recovery reader and orchestration CAS share the same bound master registry.
// The caller owns scheduling, distributed lease implementation, shutdown and privileged infrastructure.
export async function bindTenantProvisioningRecoveryWorker(master:DataSource,policyInput:DatabasePolicy,connection:MasterConnectionSettings,host:TenantProvisioningHost,batchSize:number,report:(signal:ProvisioningSignal)=>void):Promise<TenantProvisioningRecoveryWorker>{
 const policy=validatePolicy(policyInput);
 invariant(Number.isInteger(batchSize)&&batchSize>=1&&batchSize<=100&&typeof report==='function','TENANT.RECOVERY.CONFIG_INVALID');
 const store=await TypeOrmMasterRegistryStore.bind(master,policy.masterDatabase);
 const registry=new TenantRegistry(store,policy);
 const orchestrator=bindTenantProvisioningOrchestrator(registry,policy,connection,host);
 return new TenantProvisioningRecoveryWorker(store,{resumeTenant:(id,attempt)=>orchestrator.resumePendingTenant(id,attempt)},batchSize,report);
}
