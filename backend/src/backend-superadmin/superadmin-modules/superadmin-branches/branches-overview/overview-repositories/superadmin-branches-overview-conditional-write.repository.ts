// RESPONSIBILITY: Conditional owner-local tenant persistence primitives, never directly exposed to HTTP.
// FLOW: services -> SuperadminBranchesOverviewConditionalWriteRepository -> PostgreSQL (branches, changed, branch_manager_assignments)

import {randomUUID} from 'node:crypto';

import { InternalServerErrorException } from '@nestjs/common';

import {isUuid,isDatabaseName,own,mapDirectoryRow,type BranchDirectoryEntry} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-directory-read.domain.js';
import {createCommand,editCommand,transferCommand,editableStatus,type Profile} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-commands.domain.js';

import type {BranchReadBoundary,BranchReadQuery} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-repositories/superadmin-branches-overview-directory-read.repository.js';

export interface BranchMutationTransaction extends BranchReadQuery {readonly isTransactionActive:boolean;}
const columns='id::text AS id,library_id::text AS library_id,code,name,city,status,revision,capacity';
const guard="library_id=$1::uuid AND current_database()=$2 AND current_setting('library.tenant_database',true)=$2 AND current_setting('library.master_database',true)=$3 AND current_setting('library.tenant_id',true)=$1::uuid::text";
function single(value:unknown):unknown {if(!Array.isArray(value)||value.length!==1)throw new InternalServerErrorException('BRANCH.COMMAND.CONFLICT');const d=Object.getOwnPropertyDescriptor(value,'0');if(!d||!('value'in d))throw new InternalServerErrorException('BRANCH.COMMAND.CONFLICT');return d.value;}
function profileArgs(p:Profile):unknown[]{return [p.code,p.name,p.city,p.address,p.capacity,p.openingDate,p.workingHours,p.weeklyHolidays];}
function checkResult(row:unknown,libraryId:string,id:string,revision:number):BranchDirectoryEntry {const entry=mapDirectoryRow(row,libraryId);if(entry.id!==id||entry.revision!==revision)throw new InternalServerErrorException('BRANCH.COMMAND.RESULT_INVALID');return entry;}
function matchesProfile(entry:BranchDirectoryEntry,p:Profile):boolean {return entry.code===p.code&&entry.name===p.name&&entry.city===p.city&&entry.capacity===p.capacity;}
/**
 * superadmin-branches-overview-conditional-write.repository implementation.
 */
export class SuperadminBranchesOverviewConditionalWriteRepository {
  private async boundary(tx:BranchMutationTransaction,b:BranchReadBoundary):Promise<[string,string,string]> {
    if(tx.isTransactionActive!==true||!isUuid(b.libraryId)||!isDatabaseName(b.databaseIdentifier)||!isDatabaseName(b.masterDatabase)||b.databaseIdentifier===b.masterDatabase)throw new InternalServerErrorException('BRANCH.COMMAND.BOUNDARY_INVALID');
    const p:[string,string,string]=[b.libraryId,b.databaseIdentifier,b.masterDatabase];
    const result=single(await tx.query("SELECT current_database() AS db,current_setting('library.tenant_database',true) AS tenant_db,current_setting('library.master_database',true) AS master_db,current_setting('library.tenant_id',true) AS library_id,current_setting('transaction_read_only',true) AS read_only"));
    if(own(result,'db')!==p[1]||own(result,'tenant_db')!==p[1]||own(result,'master_db')!==p[2]||own(result,'library_id')!==p[0]||own(result,'read_only')!=='off')throw new InternalServerErrorException('BRANCH.COMMAND.BOUNDARY_MISMATCH');
    return p;
  }
  // Requires verified quota reservation, canonical manager eligibility and local durable commit contract. Unbound.
  /**
   * @description Executes create operation.
   * @returns Promise resolving to the operation result.
   */
  async create(tx:BranchMutationTransaction,b:BranchReadBoundary,input:unknown):Promise<BranchDirectoryEntry> {
    const c=createCommand(input),p=await this.boundary(tx,b),id=randomUUID();
    const result=single(await tx.query(`WITH changed AS (INSERT INTO public.branches(id,library_id,code,name,city,address,capacity,opening_date,working_hours,weekly_holidays,status,revision) SELECT $4::uuid,$1::uuid,$5,$6,$7,$8,$9,$10::date,$11,$12,'active',0 WHERE current_database()=$2 AND current_setting('library.tenant_database',true)=$2 AND current_setting('library.master_database',true)=$3 AND current_setting('library.tenant_id',true)=$1::uuid::text RETURNING ${columns}) SELECT * FROM changed`,[...p,id,...profileArgs(c.profile)]));
    const created=checkResult(result,p[0],id,0);if(created.status!=='active'||!matchesProfile(created,c.profile))throw new InternalServerErrorException('BRANCH.COMMAND.RESULT_INVALID');
    await this.insertAssignment(tx,p,id,c.managerUserId,c.reason,null);return created;
  }
  /**
   * @description Executes edit operation.
   * @returns Promise resolving to the operation result.
   */
  async edit(tx:BranchMutationTransaction,b:BranchReadBoundary,input:unknown):Promise<BranchDirectoryEntry> {
    const c=editCommand(input),p=await this.boundary(tx,b);
    const row=single(await tx.query(`WITH changed AS (UPDATE public.branches SET code=$6,name=$7,city=$8,address=$9,capacity=$10,opening_date=$11::date,working_hours=$12,weekly_holidays=$13,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE ${guard} AND id=$4::uuid AND revision=$5 AND deleted_at IS NULL AND status IN ('active','suspended') RETURNING ${columns}) SELECT * FROM changed`,[...p,c.branchId,c.expectedRevision,...profileArgs(c.profile)]));
    const entry=checkResult(row,p[0],c.branchId,c.expectedRevision+1);editableStatus(entry.status);if(!matchesProfile(entry,c.profile))throw new InternalServerErrorException('BRANCH.COMMAND.RESULT_INVALID');return entry;
  }
  // Requires trusted identity eligibility proof and cross-DB saga/outbox before host activation. Never resolves name/email as identity.
  /**
   * @description Executes transfer operation.
   * @returns Promise resolving to the operation result.
   */
  async transfer(tx:BranchMutationTransaction,b:BranchReadBoundary,input:unknown):Promise<BranchDirectoryEntry> {
    const c=transferCommand(input),p=await this.boundary(tx,b),params=[...p,c.branchId,c.expectedRevision];
    const locked=single(await tx.query(`SELECT ${columns} FROM public.branches WHERE ${guard} AND id=$4::uuid AND revision=$5 AND deleted_at IS NULL FOR UPDATE`,params));
    const branch=checkResult(locked,p[0],c.branchId,c.expectedRevision);editableStatus(branch.status);
    const active=await tx.query(`SELECT id::text AS id,user_id::text AS user_id FROM public.branch_manager_assignments WHERE ${guard} AND branch_id=$4::uuid AND ends_at IS NULL AND deleted_at IS NULL FOR UPDATE`,params.slice(0,4));
    const prior=single(active),previousId=own(prior,'id'),previousUser=own(prior,'user_id');
    if(!isUuid(previousId)||!isUuid(previousUser)||previousUser===c.managerUserId)throw new InternalServerErrorException('BRANCH.COMMAND.ASSIGNMENT_CONFLICT');
    const closed=single(await tx.query(`WITH changed AS (UPDATE public.branch_manager_assignments SET ends_at=clock_timestamp(),updated_at=CURRENT_TIMESTAMP WHERE ${guard} AND branch_id=$4::uuid AND id=$5::uuid AND user_id=$6::uuid AND ends_at IS NULL AND deleted_at IS NULL AND starts_at<clock_timestamp() RETURNING id::text AS id,ends_at::text AS end_time) SELECT * FROM changed`,[...p,c.branchId,previousId,previousUser]));
    const end=own(closed,'end_time');if(own(closed,'id')!==previousId||typeof end!=='string'||!Number.isFinite(Date.parse(end)))throw new InternalServerErrorException('BRANCH.COMMAND.RESULT_INVALID');
    await this.insertAssignment(tx,p,c.branchId,c.managerUserId,c.reason,end);
    const updated=single(await tx.query(`WITH changed AS (UPDATE public.branches SET revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE ${guard} AND id=$4::uuid AND revision=$5 AND deleted_at IS NULL RETURNING ${columns}) SELECT * FROM changed`,params));
    const result=checkResult(updated,p[0],c.branchId,c.expectedRevision+1);if(result.status!==branch.status)throw new InternalServerErrorException('BRANCH.COMMAND.RESULT_INVALID');return result;
  }
  private async insertAssignment(tx:BranchMutationTransaction,p:unknown[],branchId:string,userId:string,reason:string,start:string|null):Promise<void> {
    const id=randomUUID();const row=single(await tx.query(`WITH changed AS (INSERT INTO public.branch_manager_assignments(id,library_id,branch_id,user_id,starts_at,reason) SELECT $4::uuid,$1::uuid,$5::uuid,$6::uuid,COALESCE($8::timestamptz,clock_timestamp()),$7 WHERE current_database()=$2 AND current_setting('library.tenant_database',true)=$2 AND current_setting('library.master_database',true)=$3 AND current_setting('library.tenant_id',true)=$1::uuid::text RETURNING id::text AS id,library_id::text AS library_id,branch_id::text AS branch_id,user_id::text AS user_id) SELECT * FROM changed`,[...p,id,branchId,userId,reason,start]));
    if(own(row,'id')!==id||own(row,'library_id')!==p[0]||own(row,'branch_id')!==branchId||own(row,'user_id')!==userId)throw new InternalServerErrorException('BRANCH.COMMAND.RESULT_INVALID');
  }
}
