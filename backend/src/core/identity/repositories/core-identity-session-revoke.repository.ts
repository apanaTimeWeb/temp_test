// RESPONSIBILITY: Identity-owned, target-bound session revocation primitive; no direct HTTP or token issuance.
import { databaseName,invariant,uuid } from '@/core/database/database-policy.js';
import type { PermissionTransaction } from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
export class CoreIdentitySessionRevokeRepository {
 constructor(private readonly db:string){invariant(databaseName(db),'IDENTITY.SESSION_REVOKE.INVALID');}
 async revoke(tx:PermissionTransaction,userId:string,sessionId:string,revision:number){
  invariant(uuid(userId)&&uuid(sessionId)&&Number.isInteger(revision)&&revision>=0&&revision<2147483647,'IDENTITY.SESSION_REVOKE.INVALID');
  const user=userId.toLowerCase(),session=sessionId.toLowerCase(),active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'IDENTITY.SESSION_REVOKE.TRANSACTION_REQUIRED');
  active();const db=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation");active();
  invariant(Array.isArray(db)&&db.length===1&&db[0]?.name===this.db&&db[0]?.read_only==='off'&&db[0]?.isolation==='read committed','IDENTITY.SESSION_REVOKE.DATABASE_MISMATCH');
  const rows=await tx.query("WITH changed AS (UPDATE public.user_sessions SET revoked_at=clock_timestamp(),revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=$1::uuid AND user_id=$2::uuid AND revision=$3 AND revoked_at IS NULL AND deleted_at IS NULL AND expires_at>clock_timestamp() AND current_database()=$4 RETURNING id::text AS id,user_id::text AS user_id,revision,revoked_at IS NOT NULL AS revoked) SELECT * FROM changed",[session,user,revision,this.db]);active();
  invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.id===session&&rows[0]?.user_id===user&&rows[0]?.revision===revision+1&&rows[0]?.revoked===true,'IDENTITY.SESSION_REVOKE.CONFLICT');return Object.freeze({id:session,revision:revision+1});
 }
}
