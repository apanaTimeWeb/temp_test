// RESPONSIBILITY: Canonical identity owner for a pending invitation to an already assigned library user.
// No account creation, role grant, delivery, password change or activation is performed here.
import {createHash,createHmac,createSecretKey,randomUUID,type KeyObject} from 'node:crypto';
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
export interface InvitationTx {readonly queryRunner?:{readonly isTransactionActive:boolean}|null;query(sql:string,params?:unknown[]):Promise<unknown>}
export interface InvitationConfig {readonly roleId:string;readonly roleScope:string;readonly userStatus:string;readonly ttlMinutes:number}
const invalid='IDENTITY.INVITATION.INVALID',denied='IDENTITY.INVITATION.NOT_ELIGIBLE';
const lowerId=(v:unknown):v is string=>uuid(v)&&v===v.toLowerCase();
const key=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(v);
function active(tx:InvitationTx):void{invariant(tx.queryRunner?.isTransactionActive===true,'IDENTITY.INVITATION.TRANSACTION_REQUIRED');}
// Dedicated server secret, never a client value or JWT signing key. The delivery owner can reconstruct
// the token from a verified live row and the same key; no raw token enters persistence or receipts.
export class InvitationTokenCodec {
 private readonly secret:KeyObject;
 constructor(secret:Uint8Array){invariant(secret instanceof Uint8Array&&secret.byteLength===32,'IDENTITY.INVITATION.KEY_INVALID');this.secret=createSecretKey(Buffer.from(secret));}
 derive(id:string,libraryId:string,userId:string):string{invariant(lowerId(id)&&lowerId(libraryId)&&lowerId(userId),invalid);return 'v1.'+id+'.'+createHmac('sha256',this.secret).update('library-invitation:v1:'+id+':'+libraryId+':'+userId).digest('base64url');}
 digest(id:string,libraryId:string,userId:string):string{return createHash('sha256').update(this.derive(id,libraryId,userId),'utf8').digest('hex');}
}
export class CoreIdentityLibraryInvitationRepository {
 private readonly config:Readonly<InvitationConfig>;
 constructor(private readonly db:string,config:InvitationConfig,private readonly codec:InvitationTokenCodec){
  const {roleId,roleScope,userStatus,ttlMinutes}=config;
  invariant(databaseName(db)&&lowerId(roleId)&&key(roleScope)&&key(userStatus)&&Number.isInteger(ttlMinutes)&&ttlMinutes>=15&&ttlMinutes<=1440&&codec instanceof InvitationTokenCodec,invalid);this.config=Object.freeze({roleId,roleScope,userStatus,ttlMinutes});
 }
 async issue(tx:InvitationTx,libraryId:string,userId:string):Promise<Readonly<{id:string;revision:0}>>{
  invariant(lowerId(libraryId)&&lowerId(userId),invalid);active(tx);
  const identity=await tx.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation,current_setting('transaction_read_only',true) AS read_only");active(tx);
  invariant(Array.isArray(identity)&&identity.length===1&&identity[0]?.name===this.db&&identity[0]?.isolation==='read committed'&&identity[0]?.read_only==='off','IDENTITY.INVITATION.DATABASE_MISMATCH');
  const parent=await tx.query("SELECT id::text AS id FROM public.libraries WHERE id=$1::uuid AND deleted_at IS NULL AND status IN ('DRAFT','TRIAL','ACTIVE') AND current_database()=$2 FOR UPDATE",[libraryId,this.db]);active(tx);invariant(Array.isArray(parent)&&parent.length===1&&parent[0]?.id===libraryId,denied);
  const {roleId,roleScope,userStatus,ttlMinutes}=this.config;
  const eligibility=" FROM public.users u JOIN public.role_user_assignments a ON a.user_id=u.id JOIN public.roles r ON r.id=a.role_id WHERE u.id=$1::uuid AND a.library_id=$2::uuid AND a.branch_ref_id IS NULL AND r.id=$3::uuid AND r.scope=$4 AND u.status=$5 AND u.password_hash IS NULL AND u.deleted_at IS NULL AND a.deleted_at IS NULL AND r.deleted_at IS NULL AND (a.expires_at IS NULL OR a.expires_at>clock_timestamp()) AND current_database()=$6";
  const params=[userId,libraryId,roleId,roleScope,userStatus,this.db];
  const eligible=await tx.query('SELECT u.id::text AS id,u.email'+eligibility+' FOR SHARE OF u,a,r',params);active(tx);
  invariant(Array.isArray(eligible)&&eligible.length===1&&eligible[0]?.id===userId&&typeof eligible[0]?.email==='string',denied);
  const email=eligible[0].email;invariant(email.length<=254&&/^[^\s@\x00-\x1f\x7f]+@[^\s@\x00-\x1f\x7f]+\.[^\s@\x00-\x1f\x7f]+$/.test(email),denied);
  const id=randomUUID(),digest=this.codec.digest(id,libraryId,userId);
  // Parent lock serializes cooperating issuance; recheck live identity/assignment and duplicate recipient before inserting.
  const inserted=await tx.query('WITH issued AS (INSERT INTO public.user_invitations(id,library_id,user_id,recipient_email,token_digest,expires_at) SELECT $7::uuid,$2::uuid,u.id,u.email,$8,clock_timestamp()+($9::integer*interval \'1 minute\')'+eligibility+' AND u.email=$10 AND NOT EXISTS(SELECT 1 FROM public.user_invitations i WHERE i.library_id=$2::uuid AND (i.user_id=u.id OR lower(i.recipient_email)=lower(u.email)) AND i.consumed_at IS NULL AND i.revoked_at IS NULL AND i.expires_at>clock_timestamp()) RETURNING id::text AS id,library_id::text AS library_id,user_id::text AS user_id) SELECT * FROM issued',[...params,id,digest,ttlMinutes,email]);active(tx);
  invariant(Array.isArray(inserted)&&inserted.length===1&&inserted[0]?.id===id&&inserted[0]?.library_id===libraryId&&inserted[0]?.user_id===userId,'IDENTITY.INVITATION.CONFLICT');
  // Revision 0 is immutable creation-receipt metadata; the invitation table has no revision column.
  return Object.freeze({id,revision:0});
 }
}
