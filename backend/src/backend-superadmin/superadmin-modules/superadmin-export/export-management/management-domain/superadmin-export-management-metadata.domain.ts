// RESPONSIBILITY: Framework-free domain rules/models for export-management (metadata).
// FLOW: services/repositories -> superadmin-export-management-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

const kinds=Object.freeze(['catalogs','patrons','circulations','financials','configurations','audit_logs']);
const uuid=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
/**
 * Validate candidate export metadata without resolving branch ownership or authorizing a job.
 * Reject empty, duplicate and unknown entity selections and inconsistent scope shape.
 * No password, provider access, export data or side effects.
 */
export function validateExportMetadata(scope:unknown,libraryId:unknown,branchId:unknown,entities:unknown):readonly string[] {
  if(!uuid(libraryId)||!((scope==='TENANT'&&branchId===null)||(scope==='BRANCH'&&uuid(branchId))))throw new InternalServerErrorException('EXPORT_SCOPE_INVALID');
  if(!Array.isArray(entities)||entities.length<1||entities.length>kinds.length)throw new InternalServerErrorException('EXPORT_ENTITIES_INVALID');
  const selected:string[]=[];
  for(let i=0;i<entities.length;i++){
    const item=Object.getOwnPropertyDescriptor(entities,String(i));
    if(!item||!('value' in item)||typeof item.value!=='string'||!kinds.includes(item.value)||selected.includes(item.value))throw new InternalServerErrorException('EXPORT_ENTITIES_INVALID');
    selected.push(item.value);
  }
  return Object.freeze(selected);
}
