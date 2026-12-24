// RESPONSIBILITY: Actual HTTP boundary and repository behavior with transport doubles, not live HTTP E2E.
import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {CorePlatformRequestService} from '../../../../../../../dist/core/http/services/core-platform-request.service.js';
import {SuperadminPlansPromotionsHttpBoundary} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-controllers/superadmin-plans-promotions-http.boundary.js';
import {SuperadminPlansPromotionsReadRepository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-read.repository.js';
import {parsePromotionWireDraft} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-transport.domain.js';
const id=randomUUID(),actorId=randomUUID(),sessionId=randomUUID(),key=randomUUID(),originalRequestId=randomUUID(),database='master_test',draft={code:'PROMO',description:null,active:true,discountKind:'FIXED',discountAmountMinor:'9223372036854775807',currency:'INR',discountPercent:null,expiresAt:'2030-01-01T00:00:00.000Z',maxUses:0};
const headers={authorization:'Bearer aaa.bbb.ccc',peerIp:'127.0.0.1',idempotencyKey:key};
const row={...draft,id,revision:0};
function fixture(){let calls=0,fail=null;const auth=new CorePlatformRequestService({async verifyAccessToken(){return {actorId,sessionId,expiresAtMs:Date.now()+60000};}},{async consume(){}});const queries={async listPage(ctx,input){calls++;assert.equal(ctx.actorId,actorId);assert.deepEqual(input,{page:2,limit:1});return {items:[row],meta:{total:2,page:2,limit:1,totalPages:2,hasNextPage:false,hasPrevPage:true}};},async detail(ctx,target){calls++;return target===id?row:null;}};const commands={async create(ctx,k,input){calls++;if(fail)throw Error(fail);assert.equal(ctx.actorId,actorId);assert.equal(k,key);assert.deepEqual(input,draft);return {replayed:true,cacheHeader:'IDEMPOTENCY_HIT',value:{statusCode:201,body:{success:true,message:'Created',data:row,requestId:originalRequestId,statusCode:201}}};},async replace(ctx,target,rev,k,input){calls++;assert.equal(target,id);assert.equal(rev,'"0"');return {replayed:false,cacheHeader:null,value:{statusCode:200,body:{success:true,message:'Updated',data:{...row,revision:1},requestId:ctx.requestId,statusCode:200}}};}};return {boundary:new SuperadminPlansPromotionsHttpBoundary(auth,queries,commands),get calls(){return calls;},fail(code){fail=code;}};}
test('list, detail, create and replacement map exact status, pagination and durable replay headers',async()=>{const f=fixture(),list=await f.boundary.list(headers,{page:'2',limit:'1'});assert.equal(list.statusCode,200);assert.equal(list.body.meta.total,2);assert.deepEqual(list.body.data,[row]);const detail=await f.boundary.detail(headers,id);assert.equal(detail.headers.ETag,'"0"');const created=await f.boundary.create(headers,draft);assert.equal(created.statusCode,201);assert.equal(created.headers['X-Cache'],'IDEMPOTENCY_HIT');assert.equal(created.headers['X-Request-Id'],originalRequestId);assert.equal(created.body.requestId,originalRequestId);const replaced=await f.boundary.replace({...headers,ifMatch:'"0"'},id,draft);assert.equal(replaced.statusCode,200);assert.equal(replaced.headers.ETag,'"1"');assert.equal(replaced.headers['X-Cache'],undefined);assert.equal(f.calls,4);});
test('invalid auth/headers/body and unsupported cursor fail before business work; 404 and conflict canonical',async()=>{const f=fixture();for(const [result,status] of [[await f.boundary.create({...headers,authorization:'invalid'},draft),401],[await f.boundary.create({...headers,idempotencyKey:undefined},draft),400],[await f.boundary.replace({...headers,ifMatch:'*'},id,draft),400],[await f.boundary.create(headers,{...draft,actorId}),400],[await f.boundary.list(headers,{afterId:id}),400]]){assert.equal(result.statusCode,status);assert.equal(result.body.data,null);}assert.equal(f.calls,0);assert.equal((await f.boundary.detail(headers,randomUUID())).statusCode,404);f.fail('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');const conflict=await f.boundary.create(headers,draft);assert.equal(conflict.statusCode,409);assert.equal(conflict.body.errorCode,'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');});
test('numbered repository uses actual count and stable UUID order in same verified read transaction',async()=>{const r=new SuperadminPlansPromotionsReadRepository(database),sql=[];let total='3',rows=[{id,revision:0,...parsePromotionWireDraft(draft).draft}];const q={async query(text,args){sql.push([text,args]);if(text.startsWith('SELECT current_database'))return [{database_name:database,read_only:'on',isolation:'repeatable read'}];if(text.startsWith('SELECT count(*)'))return [{total}];return rows;}};const p=await r.listPage(q,{page:'3',limit:'1'});assert.equal(p.meta.total,3);assert.equal(p.meta.hasNextPage,false);assert.equal(p.items[0].id,id);assert.match(sql[1][0],/deleted_at IS NULL/);assert.match(sql[2][0],/ORDER BY p\.id ASC LIMIT \$2 OFFSET \$3/);assert.deepEqual(sql[2][1],[database,1,2]);total='0';rows=[];assert.equal((await r.listPage(q,{page:1,limit:1})).meta.total,0);total='9007199254740992';await assert.rejects(r.listPage(q,{}),/ROWS.INVALID/);});
test('search, status filters, planOptions, soft-delete, decimal percent and applicablePlanIds work cleanly',async()=>{
 const planId=randomUUID();
 const pct={...draft,discountKind:'PERCENT',discountAmountMinor:null,currency:null,discountPercent:'12.5000',applicablePlanIds:[planId]};
 assert.deepEqual(parsePromotionWireDraft(pct).candidate.applicablePlanIds,[planId]);
 assert.throws(()=>parsePromotionWireDraft({...pct,discountPercent:12.5}));
 const auth=new CorePlatformRequestService({async verifyAccessToken(){return {actorId,sessionId,expiresAtMs:Date.now()+60000};}},{async consume(){}});
 const seen=[];
 const q={
  async listPage(_ctx,input){seen.push(input);return {items:[{...row,usesCount:2}],meta:{total:1,page:1,limit:12,totalPages:1,hasNextPage:false,hasPrevPage:false},summary:{totalPromotions:1,activeCount:1,inactiveCount:0,expiredCount:0,totalUses:2,totalMaxUses:10}};},
  async detail(_ctx){return row;},
  async listPlanOptions(){return [{id:planId,name:'Pro',tierType:'PROFESSIONAL',currency:'INR',monthlyMinor:'199900'}];},
 };
 const c={
  async create(){throw Error('unused');},
  async replace(){throw Error('unused');},
  async remove(ctx,target,rev,k){assert.equal(target,id);assert.equal(rev,'"0"');assert.equal(k,key);return {replayed:false,cacheHeader:null,value:{statusCode:200,body:{success:true,message:'Deleted',data:{id,revision:1,deleted:true},requestId:ctx.requestId,statusCode:200}}};},
 };
 const b=new SuperadminPlansPromotionsHttpBoundary(auth,q,c);
 const res=await b.list(headers,{search:'SAVE_20%',status:'ACTIVE',page:'1',limit:'12'});
 assert.equal(res.statusCode,200);
 assert.equal(res.body.summary.totalUses,2);
 assert.equal(seen[0].search,'SAVE_20%');
 assert.equal(seen[0].status,'ACTIVE');
 assert.equal((await b.list(headers,{status:'ACTIVE',active:'false'})).statusCode,400);
 assert.equal((await b.planOptions(headers)).statusCode,200);
 const del=await b.remove({...headers,ifMatch:'"0"'},id);
 assert.equal(del.statusCode,200);
 assert.equal(del.body.data.deleted,true);
 assert.equal(del.headers.ETag,'"1"');
 const r=new SuperadminPlansPromotionsReadRepository(database),sql=[];
 const rq={async query(text,args){sql.push([text,args]);if(text.startsWith('SELECT current_database'))return [{database_name:database,read_only:'on',isolation:'repeatable read'}];if(text.startsWith('SELECT count(*)'))return [{total:'0'}];return [];}};
 await r.listPage(rq,{search:'50%_off',status:'EXPIRED'});
 assert.match(sql[1][0],/ESCAPE '\\'/);
 assert.match(sql[1][0],/expires_at <= CURRENT_TIMESTAMP/);
 assert.equal(sql[1][1][1],'%50\\%\\_off%');
});
