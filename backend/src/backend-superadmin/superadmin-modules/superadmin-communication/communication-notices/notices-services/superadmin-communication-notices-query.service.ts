// RESPONSIBILITY: Internal platform metadata queries with authorization before and after one bounded consistent read transaction.
// FLOW: superadmin-communication-notices-runtime.factory.ts -> SuperadminCommunicationNoticesQueryService -> NoticeReadSource | NoticeReadAuthorization | SuperadminCommunicationNoticesReadRepository

import {invariant} from '@/core/database/database-policy.js';

import {noticeId,pageInput,type NoticePage,type NoticeSnapshot} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-domain/superadmin-communication-notices-snapshot.domain.js';
import {active,type NoticeReadSource,type NoticeTransaction} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-transaction.repository.js';

import type {SuperadminCommunicationNoticesReadRepository} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/notices-repositories/superadmin-communication-notices-read.repository.js';

export interface NoticeReadAuthorization {authorize(tx:NoticeTransaction,actorId:string,resourceId:string|null):Promise<boolean>}
/**
 * superadmin-communication-notices-query.service implementation.
 */
export class SuperadminCommunicationNoticesQueryService {
 constructor(private readonly source:NoticeReadSource,private readonly auth:NoticeReadAuthorization,private readonly repository:Pick<SuperadminCommunicationNoticesReadRepository,'findPage'|'findById'>){}
 async list(actorId:unknown,page:unknown,limit:unknown):Promise<Readonly<NoticePage>>{
  const actor=noticeId(actorId),p=pageInput(page,limit);return this.read(actor,null,tx=>this.repository.findPage(tx,p.page,p.limit));
 }
 async detail(actorId:unknown,id:unknown):Promise<Readonly<NoticeSnapshot>|null>{
  const actor=noticeId(actorId),key=noticeId(id);return this.read(actor,key,tx=>this.repository.findById(tx,key));
 }
 private async read<T>(actor:string,id:string|null,work:(tx:NoticeTransaction)=>Promise<T>):Promise<T>{
  // Separate final authorization transaction ensures revocation can be observed after the data snapshot closes.
  const result=await this.source.transaction('REPEATABLE READ',async tx=>{await this.check(tx,actor,id);const value=await work(tx);active(tx);return value;});
  await this.source.transaction('REPEATABLE READ',tx=>this.check(tx,actor,id));return result;
 }
 private async check(tx:NoticeTransaction,actor:string,id:string|null):Promise<void>{active(tx);invariant(await this.auth.authorize(tx,actor,id)===true,'NOTICES.FORBIDDEN');active(tx);}
}
