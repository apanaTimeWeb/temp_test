// RESPONSIBILITY: Compose owner-authorized retry work with Redis lease and durable PostgreSQL transaction.
import {invariant} from '@/core/database/database-policy.js';
import {prepareIdempotentCommand,snapshotIdempotencyIdentity,type CommandJson,type IdempotencyIdentity,type IdempotencyScope} from '@/core/idempotency/domain/core-idempotency-request.domain.js';
import type {MutationResponse,ResponseReplayPolicy} from '@/core/idempotency/domain/core-idempotency-response.domain.js';
import type {IdempotencyReplay} from '@/core/idempotency/repositories/core-idempotency-transaction.repository.js';
import type {RetryLease} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
export interface AuthorizedResponseTransactionPort<Tx>{
 runAuthorizedResponse(identity:IdempotencyIdentity,policy:ResponseReplayPolicy,authorize:(tx:Tx)=>Promise<boolean>,work:(tx:Tx)=>Promise<MutationResponse>):Promise<IdempotencyReplay<Readonly<MutationResponse>>>;
}
export interface RetryLeasePort {acquire(scope:IdempotencyScope):Promise<RetryLease>;}
export interface RetryCommandHandlers<Tx>{
 // This must bind the verified actor, permission and resource scope to current DB evidence on EVERY attempt, including replay.
 authorize(tx:Tx,identity:Readonly<IdempotencyIdentity>,command:CommandJson):Promise<boolean>;
 execute(tx:Tx,command:CommandJson):Promise<MutationResponse>;
 responsePolicy:ResponseReplayPolicy;
}
export interface OwnerPreparedRetryHandlers<Tx>{
 authorize(tx:Tx):Promise<boolean>;
 execute(tx:Tx):Promise<MutationResponse>;
 responsePolicy:ResponseReplayPolicy;
}
export class CoreIdempotencyCommandService<Tx>{
 constructor(private readonly leases:RetryLeasePort,private readonly transactions:AuthorizedResponseTransactionPort<Tx>,private readonly reportLeaseIssue:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void){}
 async run(scope:IdempotencyScope,validatedCommand:unknown,handlers:RetryCommandHandlers<Tx>){
  const {identity,command}=prepareIdempotentCommand(scope,validatedCommand);
  invariant(handlers&&typeof handlers.authorize==='function'&&typeof handlers.execute==='function'&&typeof handlers.responsePolicy?.approve==='function','IDEMPOTENCY.COMMAND.HANDLERS_INVALID');
  const authorize=handlers.authorize.bind(handlers),execute=handlers.execute.bind(handlers),approve=handlers.responsePolicy.approve.bind(handlers.responsePolicy);
  return this.runOwnerPrepared(identity,{authorize:tx=>authorize(tx,identity,command),execute:tx=>execute(tx,command),responsePolicy:{approve}});
 }
 // Internal owner-only compatibility path: callers must derive the fingerprint from the exact frozen command.
 // Keeps the established endpoint operation/fingerprint; legacy receipt rows remain fail-closed, never duplicated.
 async runOwnerPrepared(input:IdempotencyIdentity,handlers:OwnerPreparedRetryHandlers<Tx>){
  const identity=snapshotIdempotencyIdentity(input);
  invariant(handlers&&typeof handlers.authorize==='function'&&typeof handlers.execute==='function'&&typeof handlers.responsePolicy?.approve==='function','IDEMPOTENCY.COMMAND.HANDLERS_INVALID');
  const authorize=handlers.authorize.bind(handlers),execute=handlers.execute.bind(handlers),approve=handlers.responsePolicy.approve.bind(handlers.responsePolicy);
  return withIdempotencyLease(this.leases,identity,this.reportLeaseIssue,()=>this.transactions.runAuthorizedResponse(identity,{approve},authorize,execute));
 }
}
// Shared lease lifecycle for both HTTP responses and internal receipts.
export async function withIdempotencyLease<T>(leases:RetryLeasePort,identity:IdempotencyScope,report:(code:'RELEASE_FAILED'|'LEASE_EXPIRED')=>void,work:()=>Promise<T>):Promise<T>{
 const lease=await leases.acquire(identity);
 try{return await work();}
 finally{
  let issue:'RELEASE_FAILED'|'LEASE_EXPIRED'|undefined;
  try{if(await lease.release()==='NOT_OWNER')issue='LEASE_EXPIRED';}catch{issue='RELEASE_FAILED';}
  if(issue){try{report(issue);}catch{/* telemetry never changes transaction outcome */}}
 }
}
