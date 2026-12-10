// RESPONSIBILITY: Validate an explicit retry of a failed deterministic provisioning attempt.
import {invariant,uuid} from '@/core/database/database-policy.js';
import type {TenantRecord} from '@/core/database/tenant-registry.js';
export const RETRY_CONFLICT='TENANT.PROVISIONING.RETRY_CONFLICT';
export function prepareProvisioningRetry(record:Readonly<TenantRecord>,libraryId:string,expected:number,master:string):Readonly<TenantRecord>{
 invariant(uuid(libraryId)&&libraryId===libraryId.toLowerCase()&&Number.isInteger(expected)&&expected>=0&&expected<2147483647,RETRY_CONFLICT);
 invariant(record.libraryId===libraryId&&record.revision===expected&&uuid(record.attemptId)&&record.databaseIdentifier==='tenant_'+libraryId.replace(/-/g,'')&&record.databaseIdentifier!==master&&record.schemaVersion===null&&record.verifiedAt===null,RETRY_CONFLICT);
 invariant(record.status==='PROVISIONING_FAILED'||record.status==='MIGRATION_FAILED',RETRY_CONFLICT);
 return Object.freeze({...record,revision:expected+1,status:record.status==='PROVISIONING_FAILED'?'PROVISIONING':'MIGRATING'});
}
