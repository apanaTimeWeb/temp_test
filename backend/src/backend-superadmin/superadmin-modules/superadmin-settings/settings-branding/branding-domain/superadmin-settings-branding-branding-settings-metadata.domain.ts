// RESPONSIBILITY: Internal metadata validation; no public DTO or access authority.
// FLOW: services/repositories -> superadmin-settings-branding-branding-settings-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

const clean=(v:string)=>!/[\u0000\uD800-\uDFFF]/u.test(v);
const keys=["displayName","primaryColor","revision"];
function field(row:object,key:string,accept:(v:unknown)=>boolean):unknown {
  const d=Object.getOwnPropertyDescriptor(row,key);
  if(!d||!('value' in d)||!accept(d.value))throw new InternalServerErrorException('METADATA_INVALID:'+key);
  return d.value;
}
export interface CandidateMetadata {
  readonly displayName: string;
  readonly primaryColor: string;
  readonly revision: number;
}
export function validateMetadata(row:unknown):Readonly<CandidateMetadata> {
  if(!row||typeof row!=='object'||Array.isArray(row)||![Object.prototype,null].includes(Object.getPrototypeOf(row))||Reflect.ownKeys(row).length!==keys.length)throw new InternalServerErrorException('METADATA_SHAPE_INVALID');
  const displayName=field(row,"displayName",v=>typeof v==='string' && clean(v) && v===v.trim() && [...v].length>=2 && v.length<=80);
  const primaryColor=field(row,"primaryColor",v=>typeof v==='string' && /^#[0-9A-Fa-f]{6}$/.test(v));
  const revision=field(row,"revision",v=>typeof v==='number' && Number.isInteger(v) && v>=0 && v<=2147483647);
  return Object.freeze({displayName:displayName as string,primaryColor:primaryColor as string,revision:revision as number});
}
