// RESPONSIBILITY: Verify a pending library invitation under canonical owner locks; no credential write or activation.
import { createHash, timingSafeEqual } from 'node:crypto';
import { databaseName, invariant, uuid } from '@/core/database/database-policy.js';
import type { PermissionTransaction } from '@/core/authorization/repositories/core-platform-permission-evidence.repository.js';
const denied='IDENTITY.INVITATION.PROOF_DENIED';
const key=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(v);
export function parseInvitationProof(token:unknown){
  invariant(typeof token==='string'&&token.length===83,denied);
  const [version,id,proof,...rest]=token.split('.');
  invariant(version==='v1'&&uuid(id)&&id===id.toLowerCase()&&/^[A-Za-z0-9_-]{43}$/.test(proof)&&rest.length===0,denied);
  invariant(Buffer.from(proof,'base64url').toString('base64url')===proof,denied);
  return Object.freeze({id,digest:createHash('sha256').update(token,'utf8').digest('hex')});
}
export class CoreIdentityInvitationProofRepository {
  private readonly config:Readonly<{roleId:string;roleScope:string;pendingStatus:string}>;
  constructor(private readonly db:string,config:{roleId:string;roleScope:string;pendingStatus:string;platformScope:string;activeStatus:string}){
    const {roleId,roleScope,pendingStatus,platformScope,activeStatus}=config;
    invariant(databaseName(db)&&uuid(roleId)&&roleId===roleId.toLowerCase()&&key(roleScope)&&key(platformScope)&&roleScope!==platformScope&&key(pendingStatus)&&key(activeStatus)&&pendingStatus!==activeStatus,denied);
    this.config=Object.freeze({roleId,roleScope,pendingStatus});
  }
  async verify(tx:PermissionTransaction,token:unknown){
    const proof=parseInvitationProof(token),active=()=>invariant(tx.queryRunner?.isTransactionActive===true,'IDENTITY.INVITATION.TRANSACTION_REQUIRED');
    active(); const db=await tx.query("SELECT current_database() AS name,current_setting('transaction_read_only',true) AS read_only,current_setting('transaction_isolation',true) AS isolation"); active();
    invariant(Array.isArray(db)&&db.length===1&&db[0]?.name===this.db&&db[0]?.read_only==='off'&&db[0]?.isolation==='read committed',denied);
    const lookup=await tx.query('SELECT library_id::text AS library_id FROM public.user_invitations WHERE id=$1::uuid AND token_digest=$2 AND consumed_at IS NULL AND revoked_at IS NULL AND expires_at>clock_timestamp() AND current_database()=$3',[proof.id,proof.digest,this.db]);active();
    invariant(Array.isArray(lookup)&&lookup.length===1&&uuid(lookup[0]?.library_id),denied);const library=lookup[0].library_id;
    const parent=await tx.query("SELECT id::text AS id FROM public.libraries WHERE id=$1::uuid AND deleted_at IS NULL AND status IN ('DRAFT','TRIAL','ACTIVE') AND current_database()=$2 FOR UPDATE",[library,this.db]);active();invariant(Array.isArray(parent)&&parent.length===1&&parent[0]?.id===library,denied);
    const {roleId,roleScope,pendingStatus}=this.config;
    const rows=await tx.query("SELECT i.id::text AS id,i.token_digest,u.id::text AS user_id,u.revision FROM public.user_invitations i JOIN public.users u ON u.id=i.user_id JOIN public.role_user_assignments a ON a.user_id=u.id JOIN public.roles r ON r.id=a.role_id WHERE i.id=$1::uuid AND i.library_id=$2::uuid AND i.token_digest=$3 AND i.consumed_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>clock_timestamp() AND u.deleted_at IS NULL AND u.status=$4 AND u.password_hash IS NULL AND u.email=i.recipient_email AND a.library_id=i.library_id AND a.branch_ref_id IS NULL AND a.deleted_at IS NULL AND (a.expires_at IS NULL OR a.expires_at>clock_timestamp()) AND r.id=$5::uuid AND r.scope=$6 AND r.deleted_at IS NULL AND NOT EXISTS(SELECT 1 FROM public.role_user_assignments extra WHERE extra.user_id=u.id AND extra.id<>a.id AND extra.deleted_at IS NULL AND (extra.expires_at IS NULL OR extra.expires_at>clock_timestamp())) AND current_database()=$7 FOR UPDATE OF i,u FOR SHARE OF a,r",[proof.id,library,proof.digest,pendingStatus,roleId,roleScope,this.db]);active();
    invariant(Array.isArray(rows)&&rows.length===1,denied);const row=rows[0];
    invariant(row?.id===proof.id&&uuid(row.user_id)&&Number.isInteger(row.revision)&&row.revision>=0&&row.revision<2147483647&&typeof row.token_digest==='string'&&/^[a-f0-9]{64}$/.test(row.token_digest)&&timingSafeEqual(Buffer.from(row.token_digest,'hex'),Buffer.from(proof.digest,'hex')),denied);
    // This result is informational only and MUST NOT serve as a reusable authorization grant outside this transaction.
    return Object.freeze({invitationId:proof.id,libraryId:library,userId:row.user_id,revision:row.revision});
  }
}
