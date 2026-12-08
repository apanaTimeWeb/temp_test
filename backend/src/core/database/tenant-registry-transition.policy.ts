// RESPONSIBILITY: Shared tenant provisioning lifecycle and persisted integer revision contract.
// FLOW: Validate immutable identity, legal transition and verification evidence before owner CAS.
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import type {TenantRecord,TenantStatus} from '@/core/database/tenant-registry.js';
const transitions:Readonly<Record<TenantStatus,readonly TenantStatus[]>>=Object.freeze({
  REQUESTED:['PROVISIONING'],PROVISIONING:['MIGRATING','PROVISIONING_FAILED'],
  MIGRATING:['VERIFYING','MIGRATION_FAILED'],VERIFYING:['ACTIVE','MIGRATION_FAILED'],
  ACTIVE:['SUSPENDED','DELETION_PENDING'],PROVISIONING_FAILED:['PROVISIONING'],
  MIGRATION_FAILED:['MIGRATING'],SUSPENDED:['DELETION_PENDING'],DELETION_PENDING:[]
});
export const MAX_REGISTRY_REVISION=2147483647;
export function isTenantStatus(value:unknown):value is TenantStatus {
  return typeof value==='string'&&Object.hasOwn(transitions,value);
}
export function isRegistryRevision(value:unknown):value is number {
  return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<=MAX_REGISTRY_REVISION;
}
export function isAllowedTenantTransition(from:unknown,to:unknown):boolean {
  return isTenantStatus(from)&&isTenantStatus(to)&&transitions[from].includes(to);
}
export function isVerifiedRegistryTimestamp(value:unknown):value is string {
  return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)&&Number.isFinite(Date.parse(value));
}
export function assertRegistryTransition(previous:Readonly<TenantRecord>,next:Readonly<TenantRecord>):void {
  invariant(previous&&next&&uuid(previous.libraryId)&&uuid(previous.attemptId)&&databaseName(previous.databaseIdentifier),'TENANT.REGISTRY.INVALID');
  invariant(next.libraryId===previous.libraryId&&next.attemptId===previous.attemptId&&next.databaseIdentifier===previous.databaseIdentifier&&isRegistryRevision(previous.revision)&&isRegistryRevision(next.revision)&&next.revision===previous.revision+1,'TENANT.REGISTRY.CONFLICT');
  invariant(isAllowedTenantTransition(previous.status,next.status),'TENANT.REGISTRY.TRANSITION_DENIED');
  if(next.status==='ACTIVE')invariant(typeof next.schemaVersion==='string'&&next.schemaVersion.trim().length>0&&isVerifiedRegistryTimestamp(next.verifiedAt),'TENANT.REGISTRY.SCHEMA_UNVERIFIED');
  else invariant(next.schemaVersion===previous.schemaVersion&&next.verifiedAt===null,'TENANT.REGISTRY.INVALID_VERIFICATION');
}
