// RESPONSIBILITY: Internal branch command validation, not a public request DTO.
// FLOW: SuperadminBranchesOverviewConditionalWriteRepository -> superadmin-branches-overview-commands.domain.ts

import { InternalServerErrorException } from '@nestjs/common';

import {isUuid,own,type Status} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-directory-read.domain.js';
import {
  isValidBranchWeeklyHolidays,
  isValidBranchWorkingHours,
} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-schedule.utils.js';

export interface Profile {readonly code:string;readonly name:string;readonly city:string;readonly address:string;readonly capacity:number;readonly openingDate:string;readonly workingHours:string;readonly weeklyHolidays:string|null;}
export interface CreateBranch {readonly profile:Profile;readonly managerUserId:string;readonly reason:string;}
export interface EditBranch {readonly branchId:string;readonly expectedRevision:number;readonly profile:Profile;}
export interface TransferManager {readonly branchId:string;readonly expectedRevision:number;readonly managerUserId:string;readonly reason:string;}
const err='BRANCH.COMMAND.INVALID';
function exact(row:unknown,keys:readonly string[]):object {
  if(!row||typeof row!=='object'||Array.isArray(row)||![Object.prototype,null].includes(Object.getPrototypeOf(row))||Reflect.ownKeys(row).length!==keys.length||Reflect.ownKeys(row).some(k=>typeof k!=='string'||!keys.includes(k)))throw new InternalServerErrorException(err);
  return row;
}
function text(v:unknown,min:number,max:number):string {
  if(typeof v!=='string'||/[\u0000\uD800-\uDFFF]/u.test(v)||v!==v.trim()||[...v].length<min||v.length>max)throw new InternalServerErrorException(err);
  return v;
}
function id(v:unknown):string {if(!isUuid(v))throw new InternalServerErrorException(err);return v;}
function int(v:unknown,min:number,max:number):number {if(typeof v!=='number'||!Number.isInteger(v)||v<min||v>max)throw new InternalServerErrorException(err);return v;}
function date(v:unknown):string {
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||v.startsWith('0000-'))throw new InternalServerErrorException(err);
  const d=new Date(v+'T00:00:00.000Z');if(!Number.isFinite(d.valueOf())||d.toISOString().slice(0,10)!==v)throw new InternalServerErrorException(err);return v;
}
export function profile(input:unknown):Profile {
  const r=exact(input,['code','name','city','address','capacity','openingDate','workingHours','weeklyHolidays']);const g=(k:string)=>own(r,k,err);
  const code=text(g('code'),2,12);if(!/^[A-Z0-9_-]+$/.test(code))throw new InternalServerErrorException(err);
  const holidays=g('weeklyHolidays');
  const workingHours=text(g('workingHours'),1,120);
  if(!isValidBranchWorkingHours(workingHours))throw new InternalServerErrorException(err);
  const normalizedHolidays=holidays===null?null:text(holidays,1,120);
  if(normalizedHolidays!==null&&!isValidBranchWeeklyHolidays(normalizedHolidays))throw new InternalServerErrorException(err);
  return Object.freeze({code,name:text(g('name'),3,100),city:text(g('city'),2,120),address:text(g('address'),5,500),capacity:int(g('capacity'),10,5000),openingDate:date(g('openingDate')),workingHours,weeklyHolidays:normalizedHolidays});
}
export function createCommand(input:unknown):CreateBranch {const r=exact(input,['profile','managerUserId','reason']);return Object.freeze({profile:profile(own(r,'profile',err)),managerUserId:id(own(r,'managerUserId',err)),reason:text(own(r,'reason',err),5,4000)});}
export function editCommand(input:unknown):EditBranch {const r=exact(input,['branchId','expectedRevision','profile']);return Object.freeze({branchId:id(own(r,'branchId',err)),expectedRevision:int(own(r,'expectedRevision',err),0,2147483646),profile:profile(own(r,'profile',err))});}
export function transferCommand(input:unknown):TransferManager {const r=exact(input,['branchId','expectedRevision','managerUserId','reason']);return Object.freeze({branchId:id(own(r,'branchId',err)),expectedRevision:int(own(r,'expectedRevision',err),0,2147483646),managerUserId:id(own(r,'managerUserId',err)),reason:text(own(r,'reason',err),5,4000)});}
export function editableStatus(status:Status):void {if(status!=='active'&&status!=='suspended')throw new InternalServerErrorException('BRANCH.COMMAND.LIFECYCLE_DENIED');}
