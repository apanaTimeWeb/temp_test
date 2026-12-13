// RESPONSIBILITY: Framework-free domain rules/models for notifications-templates (metadata).
// FLOW: services/repositories -> superadmin-notifications-templates-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

// Pure template metadata validation; no template activation or provider approval.
const channels=['EMAIL','SMS','WHATSAPP'];
export function validateTemplateChannels(values:unknown):readonly string[]{
  if(!Array.isArray(values)||values.length<1||values.length>3)throw new InternalServerErrorException('TEMPLATE_CHANNELS_INVALID');
  const result:string[]=[];
  for(let i=0;i<values.length;i++){const d=Object.getOwnPropertyDescriptor(values,String(i));if(!d||!('value' in d)||!channels.includes(d.value)||result.includes(d.value))throw new InternalServerErrorException('TEMPLATE_CHANNELS_INVALID');result.push(d.value);}
  return Object.freeze(result);
}
export function validateTemplateVariables(values:unknown):readonly string[]{
  if(!Array.isArray(values)||values.length>100)throw new InternalServerErrorException('TEMPLATE_VARIABLES_INVALID');
  const result:string[]=[];
  for(let i=0;i<values.length;i++){const d=Object.getOwnPropertyDescriptor(values,String(i));if(!d||!('value' in d)||typeof d.value!=='string'||!/^[a-z][a-z0-9_]{0,63}$/.test(d.value)||result.includes(d.value))throw new InternalServerErrorException('TEMPLATE_VARIABLES_INVALID');result.push(d.value);}
  return Object.freeze(result);
}
export function validateVariant(channel:unknown,subject:unknown,body:unknown){
  if(typeof channel!=='string'||!channels.includes(channel))throw new InternalServerErrorException('TEMPLATE_CHANNEL_INVALID');
  if(subject!==null&&(channel!=='EMAIL'||typeof subject!=='string'||subject.trim().length<1||subject.length>300||/[\u0000\r\n]/.test(subject)))throw new InternalServerErrorException('TEMPLATE_SUBJECT_INVALID');
  if(typeof body!=='string'||body.trim().length<1||body.length>20000||/\u0000/.test(body))throw new InternalServerErrorException('TEMPLATE_BODY_INVALID');
  return Object.freeze({channel,subject,body});
}
