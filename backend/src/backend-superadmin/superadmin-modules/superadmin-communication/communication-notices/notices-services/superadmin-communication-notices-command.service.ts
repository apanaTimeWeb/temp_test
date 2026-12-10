// RESPONSIBILITY: Conditional metadata command composition; host must provide verified transaction-bound authorization, retry and audit/outbox.
// FLOW: superadmin-communication-notices-runtime.factory.ts -> SuperadminCommunicationNoticesCommandService -> NoticeCommandHost | SuperadminCommunicationNoticesWriteRepository

import {createHash} from 'node:crypto';

import {invariant} from '@/core/database/database-policy.js';

import {noticeId,revision,snapshotMetadata,type NoticeSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-snapshot.domain.js';
import {active,type NoticeTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-transaction.repository.js';

import type {NoticeMetadata} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-metadata.domain.js';
import type {SuperadminCommunicationNoticesWriteRepository} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-write.repository.js';

export type NoticeAction='CREATE'|'REPLACE'|'DELETE';
export interface NoticeCommandIdentity {readonly actorId:string;readonly scopeKey:string;readonly operation:NoticeAction;readonly key:string;readonly fingerprint:string;readonly resourceId:string|null}
export interface NoticeReceipt {readonly id:string;readonly revision:number}
// Internal dependency candidate. Retry owner MUST verify authorization before reservation, after lock, on replay and before completion.
export interface NoticeCommandHost {run(identity:NoticeCommandIdentity,authorize:(tx:NoticeTransaction)=>Promise<void>,work:(tx:NoticeTransaction)=>Promise<NoticeReceipt>):Promise<NoticeReceipt>;authorize(tx:NoticeTransaction,identity:NoticeCommandIdentity):Promise<boolean>;recordChange(tx:NoticeTransaction,identity:NoticeCommandIdentity,change:Readonly<{id:string;oldRevision:number|null;newRevision:number;deleted:boolean}>):Promise<void>}
/**
 * superadmin-communication-notices-command.service implementation.
 */
export class SuperadminCommunicationNoticesCommandService {
 constructor(private readonly host:NoticeCommandHost,private readonly repo:Pick<SuperadminCommunicationNoticesWriteRepository,'create'|'lockCurrent'|'replace'|'softDelete'>,private readonly scopeKey:string){noticeId(scopeKey);}
 async create(actor:unknown,key:unknown,input:NoticeMetadata):Promise<NoticeReceipt>{const draft=snapshotMetadata(input);return this.execute(actor,key,'CREATE',null,null,draft);}
 async replace(actor:unknown,key:unknown,id:unknown,expected:unknown,input:NoticeMetadata):Promise<NoticeReceipt>{return this.execute(actor,key,'REPLACE',noticeId(id),revision(expected),snapshotMetadata(input));}
 async delete(actor:unknown,key:unknown,id:unknown,expected:unknown):Promise<NoticeReceipt>{return this.execute(actor,key,'DELETE',noticeId(id),revision(expected),null);}
 private async execute(actor:unknown,key:unknown,operation:NoticeAction,id:string|null,expected:number|null,draft:NoticeMetadata|null):Promise<NoticeReceipt>{
  invariant(typeof key==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(key),'NOTICES.IDEMPOTENCY.INVALID');
  const identity=Object.freeze({actorId:noticeId(actor),scopeKey:noticeId(this.scopeKey),operation,key,resourceId:id,fingerprint:createHash('sha256').update(JSON.stringify({operation,id,expected,draft})).digest('hex')});
  return this.host.run(identity,tx=>this.authorize(tx,identity),tx=>this.mutate(tx,identity,expected,draft));
 }
 private async mutate(tx:NoticeTransaction,i:NoticeCommandIdentity,expected:number|null,draft:NoticeMetadata|null):Promise<NoticeReceipt>{
  await this.authorize(tx,i);let before:NoticeSnapshot|null=null;let after:NoticeSnapshot;
  if(i.operation==='CREATE'){after=await this.repo.create(tx,i.actorId,draft!);}else{
   before=await this.repo.lockCurrent(tx,i.resourceId,expected);await this.authorize(tx,i);
   after=i.operation==='REPLACE'?await this.repo.replace(tx,i.resourceId,expected,draft!):await this.repo.softDelete(tx,i.resourceId,expected);
   invariant(after.id===before.id&&after.postedById===before.postedById&&after.createdAt===before.createdAt&&after.revision===before.revision+1,'NOTICES.WRITE.INVALID');
  }
  await this.authorize(tx,i);await this.host.recordChange(tx,i,Object.freeze({id:after.id,oldRevision:before?.revision??null,newRevision:after.revision,deleted:after.deletedAt!==null}));await this.authorize(tx,i);
  return Object.freeze({id:after.id,revision:after.revision});
 }
 private async authorize(tx:NoticeTransaction,i:NoticeCommandIdentity):Promise<void>{active(tx);invariant(await this.host.authorize(tx,i)===true,'NOTICES.FORBIDDEN');active(tx);}
}
