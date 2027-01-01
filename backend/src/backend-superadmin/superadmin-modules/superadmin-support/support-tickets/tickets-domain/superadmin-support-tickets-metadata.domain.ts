// RESPONSIBILITY: Framework-free domain rules/models for support-tickets (metadata).
// FLOW: services/repositories -> superadmin-support-tickets-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

// Candidate support metadata. No assignment, access grant, escalation or tenant authority.
export function validateTicketMetadata(subject:unknown,description:unknown,priority:unknown){
  if(typeof subject!=='string'||subject.trim().length<1||subject.length>300||/\u0000/.test(subject))throw new InternalServerErrorException('TICKET_SUBJECT_INVALID');
  if(typeof description!=='string'||description.trim().length<1||description.length>20000||/\u0000/.test(description))throw new InternalServerErrorException('TICKET_DESCRIPTION_INVALID');
  if(typeof priority!=='string'||!['Urgent','High','Medium','Low'].includes(priority))throw new InternalServerErrorException('TICKET_PRIORITY_INVALID');
  return Object.freeze({subject:subject.trim(),description:description.trim(),priority});
}
const PUBLIC_TENANT_MESSAGE_ROLES = new Set([
  'tenant_admin', 'library_admin', 'admin', 'manager', 'branch_manager', 'superadmin', 'support_agent', 'system',
]);
/** Strict classification only. Internal notes must never enter tenant-facing results. */
export function isTenantVisibleMessage(row:unknown):boolean{
  if(!row||typeof row!=='object'||Array.isArray(row))return false;
  for(const key of ['isInternalNote','is_internal_note','internal'] as const){
    const d=Object.getOwnPropertyDescriptor(row,key);
    if(d&&(!('value' in d)||!(d.value===undefined||d.value===false)))return false;
  }
  const sr=Object.getOwnPropertyDescriptor(row,'senderRole');
  const rr=Object.getOwnPropertyDescriptor(row,'role');
  if((sr&&!('value' in sr))||(rr&&!('value' in rr)))return false;
  const role=String(sr?.value??rr?.value??'').trim().toLowerCase();
  return PUBLIC_TENANT_MESSAGE_ROLES.has(role);
}
