// RESPONSIBILITY: Internal metadata validation; no public DTO or access authority.
// FLOW: services/repositories -> superadmin-settings-general-platform-settings-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

const clean=(v:string)=>!/[\u0000\uD800-\uDFFF]/u.test(v);
const keys=["scopeKey","platformName","supportEmail","supportPhone","currency","timezone","defaultLanguage","defaultMemberCapacity","openingTime","closingTime","slotDurationMinutes","checkInGraceMinutes","autoApproveMembers","weekendSchedule","revision"];
function field(row:object,key:string,accept:(v:unknown)=>boolean):unknown {
  const d=Object.getOwnPropertyDescriptor(row,key);
  if(!d||!('value' in d)||!accept(d.value))throw new InternalServerErrorException('METADATA_INVALID:'+key);
  return d.value;
}
export interface CandidateMetadata {
  readonly scopeKey: string;
  readonly platformName: string;
  readonly supportEmail: string;
  readonly supportPhone: string | null;
  readonly currency: string;
  readonly timezone: string;
  readonly defaultLanguage: string;
  readonly defaultMemberCapacity: number;
  readonly openingTime: string;
  readonly closingTime: string;
  readonly slotDurationMinutes: number;
  readonly checkInGraceMinutes: number;
  readonly autoApproveMembers: boolean;
  readonly weekendSchedule: string;
  readonly revision: number;
}
export function validateMetadata(row:unknown):Readonly<CandidateMetadata> {
  if(!row||typeof row!=='object'||Array.isArray(row)||![Object.prototype,null].includes(Object.getPrototypeOf(row))||Reflect.ownKeys(row).length!==keys.length)throw new InternalServerErrorException('METADATA_SHAPE_INVALID');
  const scopeKey=field(row,"scopeKey",v=>typeof v==='string' && ["PLATFORM"].includes(v));
  const platformName=field(row,"platformName",v=>typeof v==='string' && clean(v) && v===v.trim() && [...v].length>=1 && v.length<=80);
  const supportEmail=field(row,"supportEmail",v=>typeof v==='string' && clean(v) && v.length<=254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
  const supportPhone=field(row,"supportPhone",v=>v===null || (typeof v==='string' && clean(v) && v===v.trim() && v.length>=1 && v.length<=30));
  const currency=field(row,"currency",v=>typeof v==='string' && ["INR","USD","AED","EUR","GBP"].includes(v));
  const timezone=field(row,"timezone",v=>typeof v==='string' && ["Asia/Kolkata","UTC","America/New_York","Europe/London","Asia/Dubai"].includes(v));
  const defaultLanguage=field(row,"defaultLanguage",v=>typeof v==='string' && ["en","hi","fr","es","de","ar","nl"].includes(v));
  const defaultMemberCapacity=field(row,"defaultMemberCapacity",v=>typeof v==='number' && Number.isInteger(v) && v>=10 && v<=50000);
  const openingTime=field(row,"openingTime",v=>typeof v==='string' && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v));
  const closingTime=field(row,"closingTime",v=>typeof v==='string' && /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v));
  const slotDurationMinutes=field(row,"slotDurationMinutes",v=>typeof v==='number' && Number.isInteger(v) && v>=30 && v<=1440);
  const checkInGraceMinutes=field(row,"checkInGraceMinutes",v=>typeof v==='number' && Number.isInteger(v) && v>=0 && v<=120);
  const autoApproveMembers=field(row,"autoApproveMembers",v=>typeof v==='boolean');
  const weekendSchedule=field(row,"weekendSchedule",v=>typeof v==='string' && ["REGULAR","HALF_DAY","CLOSED"].includes(v));
  const revision=field(row,"revision",v=>typeof v==='number' && Number.isInteger(v) && v>=0 && v<=2147483647);
  return Object.freeze({scopeKey:scopeKey as string,platformName:platformName as string,supportEmail:supportEmail as string,supportPhone:supportPhone as string | null,currency:currency as string,timezone:timezone as string,defaultLanguage:defaultLanguage as string,defaultMemberCapacity:defaultMemberCapacity as number,openingTime:openingTime as string,closingTime:closingTime as string,slotDurationMinutes:slotDurationMinutes as number,checkInGraceMinutes:checkInGraceMinutes as number,autoApproveMembers:autoApproveMembers as boolean,weekendSchedule:weekendSchedule as string,revision:revision as number});
}
