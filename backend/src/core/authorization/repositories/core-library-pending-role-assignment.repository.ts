// RESPONSIBILITY: Canonical authorization owner grants only a configured library role to a pending identity.
import {randomUUID} from 'node:crypto';
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
export interface AssignmentTx {readonly queryRunner?:{readonly isTransactionActive:boolean}|null;query(sql:string,params?:unknown[]):Promise<unknown>}
export interface PendingRoleConfig {readonly roleId:string;readonly roleScope:string;readonly pendingStatus:string;readonly platformScope:string;readonly activeStatus:string}
const invalid='AUTH.LIBRARY_ASSIGNMENT.INVALID';
const lowerId=(x:unknown):x is string=>uuid(x)&&x===x.toLowerCase();
const key=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(x);
function active(tx:AssignmentTx):void{invariant(tx.queryRunner?.isTransactionActive===true,'AUTH.LIBRARY_ASSIGNMENT.TRANSACTION_REQUIRED');}
export class CoreLibraryPendingRoleAssignmentRepository {
 private readonly config:Readonly<PendingRoleConfig>;
 constructor(private readonly db:string,config:PendingRoleConfig){const {roleId,roleScope,pendingStatus,platformScope,activeStatus}=config;invariant(databaseName(db)&&lowerId(roleId)&&key(roleScope)&&key(platformScope)&&roleScope!==platformScope&&key(pendingStatus)&&key(activeStatus)&&pendingStatus!==activeStatus,invalid);this.config=Object.freeze({roleId,roleScope,pendingStatus,platformScope,activeStatus});}
 async assign(tx:AssignmentTx,libraryId:string,userId:string):Promise<Readonly<{id:string;revision:0}>>{
  invariant(lowerId(libraryId)&&lowerId(userId),invalid);active(tx);
  const identity=await tx.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation,current_setting('transaction_read_only',true) AS read_only");active(tx);invariant(Array.isArray(identity)&&identity.length===1&&identity[0]?.name===this.db&&identity[0]?.isolation==='read committed'&&identity[0]?.read_only==='off','AUTH.LIBRARY_ASSIGNMENT.DATABASE_MISMATCH');
  const parent=await tx.query("SELECT id::text AS id FROM public.libraries WHERE id=$1::uuid AND deleted_at IS NULL AND status IN ('DRAFT','TRIAL','ACTIVE') AND current_database()=$2 FOR UPDATE",[libraryId,this.db]);active(tx);invariant(Array.isArray(parent)&&parent.length===1&&parent[0]?.id===libraryId,'AUTH.LIBRARY_ASSIGNMENT.LIBRARY_UNAVAILABLE');
  const {roleId,roleScope,pendingStatus}=this.config;
  const eligible=await tx.query('SELECT u.id::text AS user_id,r.id::text AS role_id FROM public.users u CROSS JOIN public.roles r WHERE u.id=$1::uuid AND u.status=$2 AND u.password_hash IS NULL AND u.deleted_at IS NULL AND r.id=$3::uuid AND r.scope=$4 AND r.deleted_at IS NULL FOR UPDATE OF u FOR SHARE OF r',[userId,pendingStatus,roleId,roleScope]);active(tx);invariant(Array.isArray(eligible)&&eligible.length===1&&eligible[0]?.user_id===userId&&eligible[0]?.role_id===roleId,'AUTH.LIBRARY_ASSIGNMENT.NOT_ELIGIBLE');
  const id=randomUUID();
  const rows=await tx.query('WITH assigned AS (INSERT INTO public.role_user_assignments(id,role_id,user_id,library_id,branch_ref_id,expires_at) SELECT $1::uuid,$2::uuid,$3::uuid,$4::uuid,NULL,NULL WHERE current_database()=$5 AND NOT EXISTS(SELECT 1 FROM public.role_user_assignments WHERE user_id=$3::uuid AND deleted_at IS NULL) ON CONFLICT DO NOTHING RETURNING id::text AS id,role_id::text AS role_id,user_id::text AS user_id,library_id::text AS library_id,branch_ref_id) SELECT * FROM assigned',[id,roleId,userId,libraryId,this.db]);active(tx);invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.id===id&&rows[0]?.role_id===roleId&&rows[0]?.user_id===userId&&rows[0]?.library_id===libraryId&&rows[0]?.branch_ref_id===null,'AUTH.LIBRARY_ASSIGNMENT.CONFLICT');return Object.freeze({id,revision:0});
 }
}
