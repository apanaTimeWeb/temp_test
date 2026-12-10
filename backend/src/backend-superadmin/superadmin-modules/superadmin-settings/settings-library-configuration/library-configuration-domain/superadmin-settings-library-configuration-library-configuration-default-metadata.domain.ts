// RESPONSIBILITY: Internal metadata validation; no public DTO or access authority.
// FLOW: services/repositories -> superadmin-settings-library-configuration-library-configuration-default-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

const clean=(v:string)=>!/[\u0000\uD800-\uDFFF]/u.test(v);
const keys=["appName","primaryColor","secondaryColor","gracePeriodDays","penaltyMinorPerDay","currency","enableLateFees","daysBefore","enableAutoSuspend","enableAutoRestore","upiIdentifierRef","acceptCash","acceptUpi","acceptCard","acceptBank","libraryName","libraryTimezone","revision"];
function field(row:object,key:string,accept:(v:unknown)=>boolean):unknown {
  const d=Object.getOwnPropertyDescriptor(row,key);
  if(!d||!('value' in d)||!accept(d.value))throw new InternalServerErrorException('METADATA_INVALID:'+key);
  return d.value;
}
export interface CandidateMetadata {
  readonly appName: string;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly gracePeriodDays: number;
  readonly penaltyMinorPerDay: string | null;
  readonly currency: string;
  readonly enableLateFees: boolean;
  readonly daysBefore: number;
  readonly enableAutoSuspend: boolean;
  readonly enableAutoRestore: boolean;
  readonly upiIdentifierRef: string | null;
  readonly acceptCash: boolean;
  readonly acceptUpi: boolean;
  readonly acceptCard: boolean;
  readonly acceptBank: boolean;
  readonly libraryName: string;
  readonly libraryTimezone: string;
  readonly revision: number;
}
export function validateMetadata(row:unknown):Readonly<CandidateMetadata> {
  if(!row||typeof row!=='object'||Array.isArray(row)||![Object.prototype,null].includes(Object.getPrototypeOf(row))||Reflect.ownKeys(row).length!==keys.length)throw new InternalServerErrorException('METADATA_SHAPE_INVALID');
  const appName=field(row,"appName",v=>typeof v==='string' && clean(v) && v===v.trim() && [...v].length>=2 && v.length<=80);
  const primaryColor=field(row,"primaryColor",v=>typeof v==='string' && /^#[0-9A-Fa-f]{6}$/.test(v));
  const secondaryColor=field(row,"secondaryColor",v=>typeof v==='string' && /^#[0-9A-Fa-f]{6}$/.test(v));
  const gracePeriodDays=field(row,"gracePeriodDays",v=>typeof v==='number' && Number.isInteger(v) && v>=0 && v<=365);
  const penaltyMinorPerDay=field(row,"penaltyMinorPerDay",v=>v===null);
  const currency=field(row,"currency",v=>typeof v==='string' && ["INR","USD","AED","EUR","GBP"].includes(v));
  const enableLateFees=field(row,"enableLateFees",v=>typeof v==='boolean');
  const daysBefore=field(row,"daysBefore",v=>typeof v==='number' && Number.isInteger(v) && v>=0 && v<=365);
  const enableAutoSuspend=field(row,"enableAutoSuspend",v=>typeof v==='boolean');
  const enableAutoRestore=field(row,"enableAutoRestore",v=>typeof v==='boolean');
  const upiIdentifierRef=field(row,"upiIdentifierRef",v=>v===null);
  const acceptCash=field(row,"acceptCash",v=>typeof v==='boolean');
  const acceptUpi=field(row,"acceptUpi",v=>typeof v==='boolean');
  const acceptCard=field(row,"acceptCard",v=>typeof v==='boolean');
  const acceptBank=field(row,"acceptBank",v=>typeof v==='boolean');
  const libraryName=field(row,"libraryName",v=>typeof v==='string' && clean(v) && v===v.trim() && [...v].length>=2 && v.length<=120);
  const libraryTimezone=field(row,"libraryTimezone",v=>typeof v==='string' && ["Asia/Kolkata","UTC","America/New_York","Europe/London","Asia/Dubai"].includes(v));
  const revision=field(row,"revision",v=>typeof v==='number' && Number.isInteger(v) && v>=0 && v<=2147483647);
  return Object.freeze({appName:appName as string,primaryColor:primaryColor as string,secondaryColor:secondaryColor as string,gracePeriodDays:gracePeriodDays as number,penaltyMinorPerDay:penaltyMinorPerDay as string | null,currency:currency as string,enableLateFees:enableLateFees as boolean,daysBefore:daysBefore as number,enableAutoSuspend:enableAutoSuspend as boolean,enableAutoRestore:enableAutoRestore as boolean,upiIdentifierRef:upiIdentifierRef as string | null,acceptCash:acceptCash as boolean,acceptUpi:acceptUpi as boolean,acceptCard:acceptCard as boolean,acceptBank:acceptBank as boolean,libraryName:libraryName as string,libraryTimezone:libraryTimezone as string,revision:revision as number});
}
