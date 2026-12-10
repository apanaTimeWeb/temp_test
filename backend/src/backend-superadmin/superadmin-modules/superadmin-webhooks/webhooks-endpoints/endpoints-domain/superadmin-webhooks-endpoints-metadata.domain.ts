// RESPONSIBILITY: Syntax validation only; no network access or SSRF authorization.
// FLOW: services/repositories -> superadmin-webhooks-endpoints-metadata.domain.ts

import { isIP } from 'node:net';

import { InternalServerErrorException } from '@nestjs/common';

const events = ["tenant.created","tenant.suspended","branch.created","subscription.renewed","subscription.expired","payment.success","payment.failed","attendance.checkin","attendance.biometric_sync","invoice.generated","invoice.overdue","member.admitted","member.expired"] as const;
export function validateEndpoint(url:unknown, selected:unknown):Readonly<{url:string;events:readonly string[]}> {
  if(typeof url!=='string'||url.length>2048||!/^https:\/\//.test(url)||/[\s?#@\\]/.test(url))throw new InternalServerErrorException('WEBHOOK_URL_INVALID');
  const parsed=new URL(url);
  if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.port||isIP(parsed.hostname.replace(/^\[|\]$/g,''))||!/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(parsed.hostname)||/\.(?:local|internal|localhost|test|invalid)$/.test(parsed.hostname))throw new InternalServerErrorException('WEBHOOK_URL_INVALID');
  if(!Array.isArray(selected)||selected.length<1||selected.length>events.length)throw new InternalServerErrorException('WEBHOOK_EVENTS_INVALID');
  const result:string[]=[];
  for(let i=0;i<selected.length;i++){
    const d=Object.getOwnPropertyDescriptor(selected,String(i));
    if(!d||!('value' in d)||!events.some(e=>e===d.value)||result.includes(d.value))throw new InternalServerErrorException('WEBHOOK_EVENTS_INVALID');
    result.push(d.value);
  }
  return Object.freeze({url:parsed.href,events:Object.freeze(result)});
}
