// RESPONSIBILITY: Pure Superadmin notice input validation; not a host DTO or authorization decision.
// FLOW: SuperadminCommunicationNoticesCommandService | SuperadminCommunicationNoticesWriteRepository | superadmin-communication-notices-runtime.factory.ts | superadmin-communication-notices-snapshot.domain.ts -> superadmin-communication-notices-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

export interface NoticeMetadata {
  readonly title:string;
  readonly message:string;
  readonly validTill:string|null;
}
function text(value:unknown,min:number,max:number,error:string):string {
  if(typeof value!=='string'||/[\u0000\uD800-\uDFFF]/u.test(value))throw new InternalServerErrorException(error);
  const trimmed=value.trim();
  // Match the frontend's UTF-16 length bound and the database's minimum character bound.
  if([...trimmed].length<min||trimmed.length>max)throw new InternalServerErrorException(error);
  return trimmed;
}
/** Validate a date-only value without assigning a timezone or expiry instant. */
export function validateNoticeDate(value:unknown):string {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000-'))throw new InternalServerErrorException('NOTICE_DATE_INVALID');
  const date=new Date(value+'T00:00:00.000Z');
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)throw new InternalServerErrorException('NOTICE_DATE_INVALID');
  return value;
}
/** Optional expiry is preserved, not treated as indefinite or expired by assumption. */
export function validateNoticeMetadata(title:unknown,message:unknown,validTill:unknown):NoticeMetadata {
  return Object.freeze({title:text(title,3,120,'NOTICE_TITLE_INVALID'),message:text(message,5,4000,'NOTICE_MESSAGE_INVALID'),validTill:validTill===undefined||validTill===null?null:validateNoticeDate(validTill)});
}
