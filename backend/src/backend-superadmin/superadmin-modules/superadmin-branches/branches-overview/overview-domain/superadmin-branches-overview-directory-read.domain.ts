// RESPONSIBILITY: Owner-local internal branch query and result contract, not a public API DTO.
// FLOW: SuperadminBranchesOverviewConditionalWriteRepository | SuperadminBranchesOverviewContextAuthority | SuperadminBranchesOverviewDirectoryReadRepository | SuperadminBranchesOverviewDirectoryReadService | +1 more -> superadmin-branches-overview-directory-read.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

export const isUuid = (v:unknown):v is string => typeof v==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v);
export const isDatabaseName = (v:unknown):v is string => typeof v==='string' && /^[a-z][a-z0-9_]{0,62}$/.test(v);
const statuses=['active','suspended','deactivated','closed'] as const;
const sorts=['id','code','name','city','status'] as const;
export type Status=typeof statuses[number];
export type Sort=typeof sorts[number];
export interface DirectoryFilter { readonly search:string; readonly status:Status|null; readonly page:number; readonly limit:number; readonly sortBy:Sort; readonly sortOrder:'ASC'|'DESC'; }
export interface BranchDirectoryEntry {readonly id:string;readonly libraryId:string;readonly code:string;readonly name:string;readonly city:string;readonly status:Status;readonly revision:number;readonly capacity:number|null;}
export function own(row:unknown,key:string,error='BRANCH.READ.ROW_INVALID'):unknown {
  if(!row||typeof row!=='object'||Array.isArray(row))throw new InternalServerErrorException(error);
  const d=Object.getOwnPropertyDescriptor(row,key);
  if(!d||!('value' in d))throw new InternalServerErrorException(error);
  return d.value;
}
const int=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max;
const clean=(v:unknown,min:number,max:number):v is string=>typeof v==='string'&&v.trim().length>=min&&v.length<=max&&!/[\u0000\uD800-\uDFFF]/u.test(v);
export function normalizeDirectoryFilter(input:unknown):DirectoryFilter {
  const error='BRANCH.READ.FILTER_INVALID';
  if(!input||typeof input!=='object'||Array.isArray(input)||![Object.prototype,null].includes(Object.getPrototypeOf(input)))throw new InternalServerErrorException(error);
  const keys=['search','status','page','limit','sortBy','sortOrder'];
  if(Reflect.ownKeys(input).some(k=>typeof k!=='string'||!keys.includes(k)))throw new InternalServerErrorException(error);
  const read=(key:string,def:unknown)=>Object.hasOwn(input,key)?own(input,key,error):def;
  const search=read('search',''),status=read('status',null),page=read('page',1),limit=read('limit',100),sortBy=read('sortBy','id'),sortOrder=read('sortOrder','ASC');
  if(!clean(search,0,120)||(status!==null&&!statuses.some(s=>s===status))||!int(page,1,10000)||!int(limit,1,100)||!sorts.some(s=>s===sortBy)||(sortOrder!=='ASC'&&sortOrder!=='DESC'))throw new InternalServerErrorException(error);
  return Object.freeze({search:search.trim(),status:status as Status|null,page,limit,sortBy:sortBy as Sort,sortOrder});
}
export function mapDirectoryRow(row:unknown,libraryId:string):BranchDirectoryEntry {
  const id=own(row,'id'),gym=own(row,'library_id'),code=own(row,'code'),name=own(row,'name'),city=own(row,'city'),status=own(row,'status'),revision=own(row,'revision'),capacity=own(row,'capacity');
  if(!isUuid(id)||gym!==libraryId||!clean(code,2,40)||!/^[A-Z0-9_-]+$/.test(code)||!clean(name,2,120)||!clean(city,2,4096)||!statuses.some(s=>s===status)||!int(revision,0,2147483647)||(capacity!==null&&!int(capacity,0,2147483647)))throw new InternalServerErrorException('BRANCH.READ.ROW_INVALID');
  return Object.freeze({id,libraryId,code,name,city,status:status as Status,revision,capacity});
}
