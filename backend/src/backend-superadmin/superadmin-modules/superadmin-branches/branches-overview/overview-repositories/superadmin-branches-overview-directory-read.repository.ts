// RESPONSIBILITY: Parameterized read of the registered TENANT_DB branches table only.
// FLOW: SuperadminBranchesOverviewConditionalWriteRepository | SuperadminBranchesOverviewDirectoryReadService -> SuperadminBranchesOverviewDirectoryReadRepository -> PostgreSQL (branches)

import { InternalServerErrorException } from '@nestjs/common';

import {isUuid,isDatabaseName,own,mapDirectoryRow,normalizeDirectoryFilter,type BranchDirectoryEntry} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-directory-read.domain.js';

export interface BranchReadQuery {query(sql:string,parameters?:unknown[]):Promise<unknown>;}
export interface BranchReadBoundary {readonly libraryId:string;readonly databaseIdentifier:string;readonly masterDatabase:string;}
const identitySql="SELECT current_database() AS database_name, current_setting('library.tenant_database', true) AS expected_database, current_setting('library.master_database', true) AS master_database, current_setting('library.tenant_id', true) AS library_id";
const columns={id:'b.id',code:'b.code',name:'b.name',city:'b.city',status:'b.status'} as const;
export class SuperadminBranchesOverviewDirectoryReadRepository {
  /** Must be called inside the host's same-connection, read-only transaction. */
  async list(source:BranchReadQuery,boundary:BranchReadBoundary,filter:unknown):Promise<readonly BranchDirectoryEntry[]> {
    const f=normalizeDirectoryFilter(filter);
    await this.assertBoundary(source,boundary);
    const {libraryId,databaseIdentifier,masterDatabase}=boundary;
    // Literal allowlist controls ORDER BY. Search remains data, not SQL or a wildcard pattern.
    const sort=columns[f.sortBy];
    const sql=`SELECT b.id::text AS id,b.library_id::text AS library_id,b.code,b.name,b.city,b.status,b.revision,b.capacity
      FROM public.branches b
      WHERE b.library_id=$1::uuid AND b.deleted_at IS NULL
        AND current_database()=$2 AND current_setting('library.tenant_database',true)=$2
        AND current_setting('library.tenant_id',true)=$1::uuid::text AND current_setting('library.master_database',true)=$3
        AND ($4::text IS NULL OR b.status=$4)
        AND ($5::text='' OR strpos(lower(b.code),lower($5))>0 OR strpos(lower(b.name),lower($5))>0 OR strpos(lower(b.city),lower($5))>0)
      ORDER BY ${sort} ${f.sortOrder}${f.sortBy==='id'?'':', b.id '+f.sortOrder}
      LIMIT $6 OFFSET $7`;
    const rows=await source.query(sql,[libraryId,databaseIdentifier,masterDatabase,f.status,f.search,f.limit,(f.page-1)*f.limit]);
    if(!Array.isArray(rows)||rows.length>f.limit)throw new InternalServerErrorException('BRANCH.READ.ROWS_INVALID');
    const seen=new Set<string>(),result:BranchDirectoryEntry[]=[];
    for(let i=0;i<rows.length;i++){
      const d=Object.getOwnPropertyDescriptor(rows,String(i));
      if(!d||!('value' in d))throw new InternalServerErrorException('BRANCH.READ.ROWS_INVALID');
      const entry=mapDirectoryRow(d.value,libraryId);
      if(seen.has(entry.id)||(f.status!==null&&entry.status!==f.status))throw new InternalServerErrorException('BRANCH.READ.ROWS_INVALID');
      seen.add(entry.id);result.push(entry);
    }
    return Object.freeze(result);
  }
  /**
   * @description Executes detail operation.
   * @returns Promise resolving to the operation result.
   */
  async detail(source:BranchReadQuery,boundary:BranchReadBoundary,id:unknown):Promise<BranchDirectoryEntry|null> {
    if(!isUuid(id))throw new InternalServerErrorException('BRANCH.READ.ID_INVALID');
    await this.assertBoundary(source,boundary);
    const {libraryId,databaseIdentifier,masterDatabase}=boundary;
    const result=await source.query(`SELECT b.id::text AS id,b.library_id::text AS library_id,b.code,b.name,b.city,b.status,b.revision,b.capacity
      FROM public.branches b WHERE b.library_id=$1::uuid AND b.id=$4::uuid AND b.deleted_at IS NULL
      AND current_database()=$2 AND current_setting('library.tenant_database',true)=$2
      AND current_setting('library.tenant_id',true)=$1::uuid::text AND current_setting('library.master_database',true)=$3 LIMIT 2`,[libraryId,databaseIdentifier,masterDatabase,id]);
    if(!Array.isArray(result)||result.length>1)throw new InternalServerErrorException('BRANCH.READ.ROWS_INVALID');
    if(result.length===0)return null;
    const d=Object.getOwnPropertyDescriptor(result,'0');if(!d||!('value' in d))throw new InternalServerErrorException('BRANCH.READ.ROWS_INVALID');
    const row=mapDirectoryRow(d.value,libraryId);if(row.id!==id)throw new InternalServerErrorException('BRANCH.READ.ROW_INVALID');return row;
  }
  private async assertBoundary(source:BranchReadQuery,boundary:BranchReadBoundary):Promise<void> {
    const {libraryId,databaseIdentifier,masterDatabase}=boundary;
    if(!isUuid(libraryId)||!isDatabaseName(databaseIdentifier)||!isDatabaseName(masterDatabase)||databaseIdentifier===masterDatabase)throw new InternalServerErrorException('BRANCH.READ.BOUNDARY_INVALID');
    const identity=await source.query(identitySql);
    const error='BRANCH.READ.BOUNDARY_MISMATCH';
    if(!Array.isArray(identity)||identity.length!==1||own(identity[0],'database_name',error)!==databaseIdentifier||own(identity[0],'expected_database',error)!==databaseIdentifier||own(identity[0],'master_database',error)!==masterDatabase||own(identity[0],'library_id',error)!==libraryId)throw new InternalServerErrorException(error);
  }

}
