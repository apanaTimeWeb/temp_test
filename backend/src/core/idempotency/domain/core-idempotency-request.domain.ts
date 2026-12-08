// RESPONSIBILITY: Snapshot validated command inputs and derive stable retry identity. No HTTP contract is declared here.
import { createHash } from 'node:crypto';
import { invariant, uuid } from '@/core/database/database-policy.js';
export interface IdempotencyScope { readonly actorId:string; readonly scopeKey:string; readonly operation:string; readonly key:string; }
export interface IdempotencyIdentity extends IdempotencyScope { readonly fingerprint:string; }
export type CommandJson = null | boolean | number | string | readonly CommandJson[] | {readonly [key:string]:CommandJson};
const err='IDEMPOTENCY.INPUT_INVALID';
const v4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const limit=262144;
function own(value:object,key:string):unknown {const d=Object.getOwnPropertyDescriptor(value,key);invariant(d&&'value' in d&&d.enumerable,err);return d.value;}
function plain(value:unknown):value is Record<string,unknown>{return value!==null&&typeof value==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(value));}
export function snapshotIdempotencyScope(value:unknown):Readonly<IdempotencyScope>{
 invariant(plain(value),err);
 const actorId=own(value,'actorId'),scopeKey=own(value,'scopeKey'),operation=own(value,'operation'),key=own(value,'key');
 invariant(uuid(actorId)&&uuid(scopeKey)&&scopeKey===scopeKey.toLowerCase()&&typeof operation==='string'&&/^[a-z][a-z0-9.-]{0,95}$/.test(operation)&&typeof key==='string'&&v4.test(key),err);
 return Object.freeze({actorId:actorId.toLowerCase(),scopeKey,operation,key:key.toLowerCase()});
}
export function snapshotIdempotencyIdentity(value:unknown):Readonly<IdempotencyIdentity>{
 invariant(plain(value),err);const scope=snapshotIdempotencyScope(value),fingerprint=own(value,'fingerprint');
 invariant(typeof fingerprint==='string'&&/^[a-f0-9]{64}$/.test(fingerprint),err);
 return Object.freeze({...scope,fingerprint});
}
export function prepareIdempotentCommand(scope:IdempotencyScope,validatedCommand:unknown):Readonly<{identity:IdempotencyIdentity;command:CommandJson}>{
 const identityScope=snapshotIdempotencyScope(scope);let nodes=0,bytes=0;const seen=new Set<object>();
 function charge(value:string){bytes+=Buffer.byteLength(value);invariant(bytes<=limit,err);}
 function visit(value:unknown,depth:number):CommandJson{
  invariant(++nodes<=5000&&depth<=16,err);
  if(value===null||typeof value==='boolean')return value;
  if(typeof value==='string'){charge(value);return value;}
  if(typeof value==='number'){invariant(Number.isFinite(value)&&(!Number.isInteger(value)||Number.isSafeInteger(value))&&!Object.is(value,-0),err);return value;}
  invariant(value!==null&&typeof value==='object'&&!seen.has(value),err);seen.add(value);
  try{
   if(Array.isArray(value)){invariant(value.length<=5000&&Reflect.ownKeys(value).length===value.length+1,err);return Object.freeze(Array.from({length:value.length},(_,i)=>visit(own(value,String(i)),depth+1)));}
   invariant(plain(value),err);const keys=Reflect.ownKeys(value);invariant(keys.length<=5000&&keys.every(k=>typeof k==='string'&&!['__proto__','prototype','constructor'].includes(k)),err);
   const result:Record<string,CommandJson>=Object.create(null);for(const k of (keys as string[]).sort()){charge(k);result[k]=visit(own(value,k),depth+1);}return Object.freeze(result);
  }finally{seen.delete(value);}
 }
 const command=visit(validatedCommand,0),encoded=JSON.stringify(command);invariant(Buffer.byteLength(encoded)<=limit,err);
 // Endpoint owner must include every mutation-affecting field, path identity and revision in validatedCommand.
 const fingerprint=createHash('sha256').update(encoded,'utf8').digest('hex');
 return Object.freeze({identity:Object.freeze({...identityScope,fingerprint}),command});
}
