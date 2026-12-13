// RESPONSIBILITY: Framework-free domain rules/models for notifications-overview-dispatch (metadata).
// FLOW: services/repositories -> superadmin-notifications-overview-dispatch-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

// Candidate dispatch target metadata. Never resolves recipients or grants delivery authority.
const uuid=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x);
const roles=['SUPERADMIN','LIBRARY_ADMIN','BRANCH_MANAGER','STAFF','MEMBER','ALL_ROLES'];
export function validateDispatchTarget(scope:unknown,libraryId:unknown,branchId:unknown,role:unknown){
  if(libraryId!==null&&!uuid(libraryId)||branchId!==null&&!uuid(branchId)||role!==null&&(typeof role!=='string'||!roles.includes(role)))throw new InternalServerErrorException('DISPATCH_TARGET_INVALID');
  const valid=scope==='GLOBAL'&&libraryId===null&&branchId===null&&role===null||scope==='ACCOUNT_SPECIFIC'&&libraryId!==null&&branchId===null||scope==='BRANCH_SPECIFIC'&&libraryId!==null&&branchId!==null||scope==='ROLE_SPECIFIC'&&libraryId===null&&branchId===null&&role!==null;
  if(!valid)throw new InternalServerErrorException('DISPATCH_TARGET_INVALID');
  return Object.freeze({scope,libraryId,branchId,role});
}
export function validateDispatchChannels(values:unknown):readonly string[]{
  if(!Array.isArray(values)||values.length<1||values.length>3)throw new InternalServerErrorException('DISPATCH_CHANNEL_INVALID');
  const result:string[]=[];for(let i=0;i<values.length;i++){const d=Object.getOwnPropertyDescriptor(values,String(i));if(!d||!('value' in d)||!['EMAIL','SMS','WHATSAPP'].includes(d.value)||result.includes(d.value))throw new InternalServerErrorException('DISPATCH_CHANNEL_INVALID');result.push(d.value);}return Object.freeze(result);
}
