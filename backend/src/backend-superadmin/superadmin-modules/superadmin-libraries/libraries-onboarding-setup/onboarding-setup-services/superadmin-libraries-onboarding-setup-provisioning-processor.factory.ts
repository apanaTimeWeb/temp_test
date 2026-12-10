// RESPONSIBILITY: Bind the module-owned processor to the reviewed shared tenant recovery composition.
// FLOW: callers in libraries-onboarding-setup -> superadmin-libraries-onboarding-setup-provisioning-processor.factory.ts

import {bindTenantProvisioningRecoveryWorker,type TenantProvisioningHost} from '@/core/database/tenant-provisioning-composition.js';

import {SuperadminLibrariesOnboardingSetupTenantProvisioningProcessor,type ProcessorSignal} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-jobs/superadmin-libraries-onboarding-setup-tenant-provisioning.processor.js';

import type {DataSource} from 'typeorm';
import type {DatabasePolicy} from '@/core/database/database-policy.js';
import type {MasterConnectionSettings} from '@/core/database/typeorm-master-data-source.js';
import type {ProvisioningSignal} from '@/core/database/tenant-provisioning-recovery.worker.js';

// Binding does not start the processor. The deployment owner must start after readiness and drain before closing dependencies.
export async function bindOnboardingProvisioningProcessor(master:DataSource,policy:DatabasePolicy,connection:MasterConnectionSettings,host:TenantProvisioningHost,config:{batchSize:number;pollMs:number;errorMs:number},reportRecovery:(signal:ProvisioningSignal)=>void,reportProcessor:(signal:ProcessorSignal)=>void):Promise<SuperadminLibrariesOnboardingSetupTenantProvisioningProcessor>{
 const worker=await bindTenantProvisioningRecoveryWorker(master,policy,connection,host,config.batchSize,reportRecovery);
 return new SuperadminLibrariesOnboardingSetupTenantProvisioningProcessor(worker,{pollMs:config.pollMs,errorMs:config.errorMs},reportProcessor);
}
