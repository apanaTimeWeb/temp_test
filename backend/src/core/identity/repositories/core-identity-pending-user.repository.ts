// RESPONSIBILITY: Create a non-active global user for the authorized library account workflow.
import {randomUUID} from 'node:crypto';
import {databaseName,invariant,uuid} from '@/core/database/database-policy.js';
import type {InvitationTx} from '@/core/identity/repositories/core-identity-library-invitation.repository.js';
export interface PendingUserInput {readonly displayName:string;readonly email:string;readonly phone:string|null}
const invalid='IDENTITY.PENDING_USER.INVALID';
export function snapshotPendingUser(input:unknown):Readonly<PendingUserInput>{
 invariant(input&&typeof input==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(input))&&Reflect.ownKeys(input).length===3,invalid);
 const get=(k:string):unknown=>{const d=Object.getOwnPropertyDescriptor(input,k);invariant(d&&'value'in d,invalid);return d.value;};
 const displayName=get('displayName'),email=get('email'),phone=get('phone');
 invariant(typeof displayName==='string'&&displayName.trim()===displayName&&displayName.length>=2&&displayName.length<=120&&!/[\x00-\x1f\x7f]/.test(displayName)&&typeof email==='string'&&email.length<=254&&/^[A-Za-z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(email)&&(phone===null||typeof phone==='string'&&/^\+[1-9][0-9]{7,14}$/.test(phone)),invalid);
 return Object.freeze({displayName,email:email.toLowerCase(),phone});
}
function active(tx:InvitationTx):void{invariant(tx.queryRunner?.isTransactionActive===true,'IDENTITY.PENDING_USER.TRANSACTION_REQUIRED');}
export class CoreIdentityPendingUserRepository {
 constructor(private readonly db:string,private readonly pendingStatus:string,activeStatus:string){invariant(databaseName(db)&&typeof pendingStatus==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(pendingStatus)&&typeof activeStatus==='string'&&pendingStatus!==activeStatus,invalid);}
 async create(tx:InvitationTx,libraryId:string,input:unknown):Promise<Readonly<{id:string;revision:0}>>{
  invariant(uuid(libraryId)&&libraryId===libraryId.toLowerCase(),invalid);const data=snapshotPendingUser(input);active(tx);
  const identity=await tx.query("SELECT current_database() AS name,current_setting('transaction_isolation',true) AS isolation,current_setting('transaction_read_only',true) AS read_only");active(tx);invariant(Array.isArray(identity)&&identity.length===1&&identity[0]?.name===this.db&&identity[0]?.isolation==='read committed'&&identity[0]?.read_only==='off','IDENTITY.PENDING_USER.DATABASE_MISMATCH');
  const parent=await tx.query("SELECT id::text AS id FROM public.libraries WHERE id=$1::uuid AND deleted_at IS NULL AND status IN ('DRAFT','TRIAL','ACTIVE') AND current_database()=$2 FOR UPDATE",[libraryId,this.db]);active(tx);invariant(Array.isArray(parent)&&parent.length===1&&parent[0]?.id===libraryId,'IDENTITY.PENDING_USER.LIBRARY_UNAVAILABLE');
  const id=randomUUID();
  const rows=await tx.query('WITH created AS (INSERT INTO public.users(id,display_name,email,phone,status,revision,password_hash,username) SELECT $1::uuid,$2,$3,$4,$5,0,NULL,NULL WHERE current_database()=$6 AND NOT EXISTS(SELECT 1 FROM public.users WHERE lower(email)=$3) ON CONFLICT (email) DO NOTHING RETURNING id::text AS id,revision,status,password_hash IS NULL AS no_password) SELECT * FROM created',[id,data.displayName,data.email,data.phone,this.pendingStatus,this.db]);active(tx);
  invariant(Array.isArray(rows)&&rows.length===1&&rows[0]?.id===id&&rows[0]?.revision===0&&rows[0]?.status===this.pendingStatus&&rows[0]?.no_password===true,'IDENTITY.PENDING_USER.CONFLICT');return Object.freeze({id,revision:0});
 }
}
