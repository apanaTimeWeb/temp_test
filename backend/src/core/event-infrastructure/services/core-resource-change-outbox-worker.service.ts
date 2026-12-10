// RESPONSIBILITY: Single in-process bounded poll loop; DB SKIP LOCKED coordinates multiple instances.
import type {DispatchResult} from '@/core/event-infrastructure/services/core-resource-change-outbox-dispatch.service.js';
export interface DispatchPort {dispatchOne():Promise<DispatchResult>}
export type WorkerSignal='PUBLISHED'|'RETRY_SCHEDULED'|'DEAD_LETTER'|'DISPATCH_ERROR';
export class CoreResourceChangeOutboxWorker {
 private task:Promise<void>|null=null;private stopping=false;private wake:(()=>void)|null=null;
 private readonly config:Readonly<{pollMs:number;errorMs:number;batchSize:number}>;
 constructor(private readonly dispatcher:DispatchPort,config:{pollMs:number;errorMs:number;batchSize:number},private readonly report:(signal:WorkerSignal)=>void){
  const c={...config};if(!Number.isSafeInteger(c.pollMs)||c.pollMs<100||c.pollMs>60000||!Number.isSafeInteger(c.errorMs)||c.errorMs<c.pollMs||c.errorMs>300000||!Number.isSafeInteger(c.batchSize)||c.batchSize<1||c.batchSize>100)throw Error('EVENT.WORKER.CONFIG_INVALID');this.config=Object.freeze(c);
 }
 private emit(signal:WorkerSignal):void{try{this.report(signal);}catch{/* telemetry is never the delivery authority */}}
 private wait(ms:number):Promise<void>{if(this.stopping)return Promise.resolve();return new Promise(resolve=>{const finish=()=>{clearTimeout(timer);this.wake=null;resolve();};const timer=setTimeout(finish,ms);this.wake=finish;});}
 private async runBatch():Promise<'IDLE'|'BUSY'|'ERROR'>{
  // runBatch is private to the worker lifecycle in production; single invocation per loop.
  for(let i=0;i<this.config.batchSize&&!this.stopping;i++){try{const result=await this.dispatcher.dispatchOne();if(result==='EMPTY')return 'IDLE';if(!['PUBLISHED','RETRY_SCHEDULED','DEAD_LETTER'].includes(result))throw Error('EVENT.WORKER.RESULT_INVALID');this.emit(result);}catch{this.emit('DISPATCH_ERROR');return 'ERROR';}}return 'BUSY';
 }
 start():void{if(this.task!==null)return;this.stopping=false;this.task=this.loop();}
 private async loop():Promise<void>{while(!this.stopping){const result=await this.runBatch();await this.wait(result==='ERROR'?this.config.errorMs:this.config.pollMs);}}
 async stop():Promise<void>{if(this.task===null)return;this.stopping=true;this.wake?.();const current=this.task;await current;if(this.task===current)this.task=null;}
}
