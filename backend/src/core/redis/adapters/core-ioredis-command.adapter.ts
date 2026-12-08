// RESPONSIBILITY: Adapt an explicitly configured ioredis primary client to the shared command port.
// No offline queuing or implicit resend of non-idempotent XADD/lease operations.
import type {RedisLeaseCommandPort} from '@/core/idempotency/services/core-idempotency-redis-lease.service.js';
export interface IoredisCommandClient {
 readonly status:string;
 readonly options:{readonly commandTimeout?:number;readonly enableOfflineQueue?:boolean;readonly autoResendUnfulfilledCommands?:boolean;readonly maxRetriesPerRequest?:number|null};
 call(command:string,...args:string[]):Promise<unknown>;
}
export class CoreIoredisCommandAdapter implements RedisLeaseCommandPort {
 constructor(private readonly client:IoredisCommandClient){
  const {commandTimeout,enableOfflineQueue,autoResendUnfulfilledCommands,maxRetriesPerRequest}=client.options;
  if(typeof commandTimeout!=='number'||!Number.isInteger(commandTimeout)||commandTimeout<100||commandTimeout>10000||enableOfflineQueue!==false||autoResendUnfulfilledCommands!==false||maxRetriesPerRequest!==0)throw Error('REDIS.COMMAND.CONFIG_INVALID');
 }
 async sendCommand(command:readonly string[]):Promise<unknown>{
  if(this.client.status!=='ready')throw Error('REDIS.COMMAND.UNAVAILABLE');
  const [name,...args]=command;
  if(!['SET','EVAL','XADD'].includes(name)||args.length===0||args.length>64||args.some(x=>typeof x!=='string'||Buffer.byteLength(x)>262144))throw Error('REDIS.COMMAND.INVALID');
  return this.client.call(name,...args);
 }
}
