// RESPONSIBILITY: Internal metadata validation; no public DTO or access authority.
// FLOW: services/repositories -> superadmin-plans-promotions-promotion-redemption-metadata.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

const keys=["promotionId","libraryId","subscriptionId","redeemedAt","idempotencyKey"];
function field(row:object,key:string,accept:(v:unknown)=>boolean):unknown {
  const d=Object.getOwnPropertyDescriptor(row,key);
  if(!d||!('value' in d)||!accept(d.value))throw new InternalServerErrorException('METADATA_INVALID:'+key);
  return d.value;
}
export interface CandidateMetadata {
  readonly promotionId: string;
  readonly libraryId: string;
  readonly subscriptionId: string | null;
  readonly redeemedAt: string;
  readonly idempotencyKey: string;
}
export function validateMetadata(row:unknown):Readonly<CandidateMetadata> {
  if(!row||typeof row!=='object'||Array.isArray(row)||![Object.prototype,null].includes(Object.getPrototypeOf(row))||Reflect.ownKeys(row).length!==keys.length)throw new InternalServerErrorException('METADATA_SHAPE_INVALID');
  const promotionId=field(row,"promotionId",v=>typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v));
  const libraryId=field(row,"libraryId",v=>typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v));
  const subscriptionId=field(row,"subscriptionId",v=>v===null || typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v));
  const redeemedAt=field(row,"redeemedAt",v=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString()===v);
  const idempotencyKey=field(row,"idempotencyKey",v=>typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v));
  return Object.freeze({promotionId:promotionId as string,libraryId:libraryId as string,subscriptionId:subscriptionId as string | null,redeemedAt:redeemedAt as string,idempotencyKey:idempotencyKey as string});
}
