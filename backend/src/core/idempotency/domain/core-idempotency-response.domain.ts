// RESPONSIBILITY: Validate and snapshot a complete, approved mutation response for durable replay.
// This is a persistence boundary, not a second API envelope or a public response interceptor.
import { invariant, uuid } from '@/core/database/database-policy.js';
export type ReplayJson = null | boolean | number | string | readonly ReplayJson[] | { readonly [key: string]: ReplayJson };
export interface MutationResponse { readonly statusCode: number; readonly body: ReplayJson; }
export interface ResponseReplayPolicy {
  // Trusted endpoint-specific schema and sensitivity policy. Never accept it from a request.
  approve(response: Readonly<MutationResponse>): boolean;
}
const err = 'IDEMPOTENCY.RESPONSE.INVALID';
const MAX_BYTES = 262144, MAX_NODES = 5000, MAX_DEPTH = 16;
function own(value: object, key: string): unknown {
  const d = Object.getOwnPropertyDescriptor(value,key);
  invariant(d && 'value' in d,err); return d.value;
}
function plain(value: unknown): value is Record<string,unknown> {
  return value !== null && typeof value === 'object' && [Object.prototype,null].includes(Object.getPrototypeOf(value));
}
function snapshot(value: unknown): ReplayJson {
  let nodes=0, bytes=0;
  const seen = new Set<object>();
  function charge(s:string){bytes+=Buffer.byteLength(s);invariant(bytes<=MAX_BYTES,err);}
  function visit(x:unknown,depth:number):ReplayJson {
    invariant(++nodes<=MAX_NODES && depth<=MAX_DEPTH,err);
    if(x===null || typeof x==='boolean') return x;
    if(typeof x==='number'){invariant(Number.isFinite(x)&&(!Number.isInteger(x)||Number.isSafeInteger(x)),err);return x;}
    if(typeof x==='string'){charge(x);return x;}
    invariant(typeof x==='object' && x!==null && !seen.has(x),err);
    seen.add(x);
    try {
      if(Array.isArray(x)){
        invariant(x.length<=MAX_NODES && Reflect.ownKeys(x).length===x.length+1,err);
        return Object.freeze(Array.from({length:x.length},(_,i)=>visit(own(x,String(i)),depth+1)));
      }
      invariant(plain(x),err);
      const result:Record<string,ReplayJson>=Object.create(null);
      for(const k of Reflect.ownKeys(x)){
        invariant(typeof k==='string' && !['__proto__','constructor','prototype'].includes(k),err);
        charge(k); result[k]=visit(own(x,k),depth+1);
      }
      return Object.freeze(result);
    } finally { seen.delete(x); }
  }
  const copy=visit(value,0);
  invariant(Buffer.byteLength(JSON.stringify(copy))<=MAX_BYTES,err);
  return copy;
}
// A transaction that may have mutated data can only complete with an approved 2xx response.
// Do not persist a failure response in the same transaction as partially successful writes.
export function snapshotMutationResponse(value: unknown, policy: ResponseReplayPolicy): Readonly<MutationResponse> {
  invariant(plain(value) && Reflect.ownKeys(value).length===2,err);
  const statusCode=own(value,'statusCode'), body=snapshot(own(value,'body'));
  invariant(typeof statusCode==='number'&&[200,201,202].includes(statusCode)&&plain(body),err);
  const keys=Reflect.ownKeys(body);
  invariant(keys.every(k=>['success','message','data','requestId','statusCode'].includes(String(k))),err);
  invariant(own(body,'success')===true&&typeof own(body,'message')==='string'&&uuid(own(body,'requestId')),err);
  own(body,'data');
  invariant(!Object.hasOwn(body,'statusCode')||own(body,'statusCode')===statusCode,err);
  const response=Object.freeze({statusCode,body});
  invariant(policy.approve(response)===true,'IDEMPOTENCY.RESPONSE.NOT_APPROVED');
  return response;
}
