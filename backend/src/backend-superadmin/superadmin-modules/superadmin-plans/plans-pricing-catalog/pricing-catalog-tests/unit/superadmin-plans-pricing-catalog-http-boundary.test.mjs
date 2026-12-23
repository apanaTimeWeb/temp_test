// RESPONSIBILITY: Actual HTTP boundary and repository behavior with transport doubles, not live HTTP E2E.
import test from 'node:test';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
import {CorePlatformRequestService} from '../../../../../../../dist/core/http/services/core-platform-request.service.js';
import {SuperadminPlansPricingCatalogHttpBoundary} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-controllers/superadmin-plans-pricing-catalog-http.boundary.js';
import {SuperadminPlansPricingCatalogReadRepository} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-read.repository.js';
import {parsePlanWireDraft} from '../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-transport.domain.js';
const id=randomUUID(),actorId=randomUUID(),sessionId=randomUUID(),key=randomUUID(),originalRequestId=randomUUID(),database='master_test',draft={name:'Plan',currency:'INR',monthlyMinor:'9223372036854775807',yearlyMinor:null,halfYearlyMinor:null,branchLimit:null,memberLimit:0,adminLimit:null,staffLimit:null,seatLimit:null,lockerLimit:null,smsCredits:null,whatsappCredits:null,storageLimitBytes:null,apiAccess:null,exportAccess:null,advancedReports:null,freeTrial:null,trialDays:null,backupPolicy:null,supportLevel:null,tierType:null,isPopular:false,active:true};
const headers={authorization:'Bearer aaa.bbb.ccc',peerIp:'127.0.0.1',idempotencyKey:key};
const row={...draft,id,revision:0};
function fixture(){let calls=0,fail=null;const auth=new CorePlatformRequestService({async verifyAccessToken(){return {actorId,sessionId,expiresAtMs:Date.now()+60000};}},{async consume(){}});const queries={async listPage(ctx,input){calls++;assert.equal(ctx.actorId,actorId);assert.deepEqual(input,{page:2,limit:1});return {items:[row],meta:{total:2,page:2,limit:1,totalPages:2,hasNextPage:false,hasPrevPage:true}};},async detail(ctx,target){calls++;return target===id?row:null;}};const commands={async create(ctx,k,input){calls++;if(fail)throw Error(fail);assert.equal(ctx.actorId,actorId);assert.equal(k,key);assert.deepEqual(input,draft);return {replayed:true,cacheHeader:'IDEMPOTENCY_HIT',value:{statusCode:201,body:{success:true,message:'Created',data:row,requestId:originalRequestId,statusCode:201}}};},async replace(ctx,target,rev,k,input){calls++;assert.equal(target,id);assert.equal(rev,'"0"');return {replayed:false,cacheHeader:null,value:{statusCode:200,body:{success:true,message:'Updated',data:{...row,revision:1},requestId:ctx.requestId,statusCode:200}}};}};return {boundary:new SuperadminPlansPricingCatalogHttpBoundary(auth,queries,commands),get calls(){return calls;},fail(code){fail=code;}};}
test('list, detail, create and replacement map exact status, pagination and durable replay headers',async()=>{const f=fixture(),list=await f.boundary.list(headers,{page:'2',limit:'1'});assert.equal(list.statusCode,200);assert.equal(list.body.meta.total,2);assert.deepEqual(list.body.data,[row]);const detail=await f.boundary.detail(headers,id);assert.equal(detail.headers.ETag,'"0"');const created=await f.boundary.create(headers,draft);assert.equal(created.statusCode,201);assert.equal(created.headers['X-Cache'],'IDEMPOTENCY_HIT');assert.equal(created.headers['X-Request-Id'],originalRequestId);assert.equal(created.body.requestId,originalRequestId);const replaced=await f.boundary.replace({...headers,ifMatch:'"0"'},id,draft);assert.equal(replaced.statusCode,200);assert.equal(replaced.headers.ETag,'"1"');assert.equal(replaced.headers['X-Cache'],undefined);assert.equal(f.calls,4);});
test('invalid auth/headers/body and unsupported cursor fail before business work; 404 and conflict canonical',async()=>{const f=fixture();for(const [result,status] of [[await f.boundary.create({...headers,authorization:'invalid'},draft),401],[await f.boundary.create({...headers,idempotencyKey:undefined},draft),400],[await f.boundary.replace({...headers,ifMatch:'*'},id,draft),400],[await f.boundary.create(headers,{...draft,actorId}),400],[await f.boundary.list(headers,{afterId:id}),400]]){assert.equal(result.statusCode,status);assert.equal(result.body.data,null);}assert.equal(f.calls,0);assert.equal((await f.boundary.detail(headers,randomUUID())).statusCode,404);f.fail('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');const conflict=await f.boundary.create(headers,draft);assert.equal(conflict.statusCode,409);assert.equal(conflict.body.errorCode,'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');});
test('numbered repository uses actual count and stable UUID order in same verified read transaction',async()=>{const r=new SuperadminPlansPricingCatalogReadRepository(database),sql=[];let total='3',rows=[{id,revision:0,...parsePlanWireDraft(draft).draft}];const q={async query(text,args){sql.push([text,args]);if(text.startsWith('SELECT current_database'))return [{database_name:database,read_only:'on',isolation:'repeatable read'}];if(text.startsWith('SELECT count(*)'))return [{total}];return rows;}};const p=await r.listPage(q,{page:'3',limit:'1'});assert.equal(p.meta.total,3);assert.equal(p.meta.hasNextPage,false);assert.equal(p.items[0].id,id);assert.match(sql[1][0],/deleted_at IS NULL/);assert.match(sql[2][0],/ORDER BY id ASC LIMIT \$2 OFFSET \$3/);assert.deepEqual(sql[2][1],[database,1,2]);total='0';rows=[];assert.equal((await r.listPage(q,{page:1,limit:1})).meta.total,0);total='9007199254740992';await assert.rejects(r.listPage(q,{}),/ROWS.INVALID/);});

test('Rule 117 list and detail emit raw markdown, preserve nulls, and keep JSON and auth behavior',async()=>{
 const f=fixture();
 const rag=await f.boundary.list(headers,{page:'2',limit:'1',format:'rag'});
 assert.equal(rag.statusCode,200);assert.equal(rag.headers['Content-Type'],'text/markdown; charset=utf-8');
 assert.equal(typeof rag.body,'string');assert.match(rag.body,/9223372036854775807/);
 assert.match(rag.body,/Branches=Not configured, Members=0/);assert.match(rag.body,/API=Not configured/);
 assert.doesNotMatch(rag.body,/Unlimited|auto|\[Standard\]/);
 const detail=await f.boundary.detail(headers,id,{format:'rag'});
 assert.equal(detail.statusCode,200);assert.equal(typeof detail.body,'string');assert.equal(detail.headers.ETag,'"0"');
 const json=await f.boundary.list(headers,{page:'2',limit:'1',format:'json'});
 assert.deepEqual(json.body.data,[row]);assert.equal(json.body.meta.total,2);
 const calls=f.calls;
 for(const invalid of [{format:'xml'},{format:['rag']},{format:'rag',afterId:id}]){
  const result=await f.boundary.list(headers,invalid);assert.equal(result.statusCode,400);assert.equal(result.body.data,null);
 }
 assert.equal((await f.boundary.detail(headers,id,{page:'1',format:'rag'})).statusCode,400);
 assert.equal((await f.boundary.list({...headers,authorization:'invalid'},{format:'rag'})).statusCode,401);
 assert.equal(f.calls,calls);
 assert.equal((await f.boundary.detail(headers,randomUUID(),{format:'rag'})).statusCode,404);
});

test('search/tierType filters, catalog-wide summary discounts, and zero fake popular fallback',async()=>{
 const {parsePlanReadProjection}=await import('../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-domain/superadmin-plans-pricing-catalog-transport.domain.js');
 const {buildPlanListWhereClause,computeCatalogSummary,computePlanDiscountPct}=await import('../../../../../../../dist/backend-superadmin/superadmin-modules/superadmin-plans/plans-pricing-catalog/pricing-catalog-repositories/superadmin-plans-pricing-catalog-summary.helpers.js');
 const parsed=parsePlanReadProjection({page:'1',limit:'12',search:'50%_pro',tierType:'Custom'},true);
 assert.deepEqual(parsed.query,{page:'1',limit:'12'});
 assert.deepEqual(parsed.filters,{search:'50%_pro',tierType:'CUSTOM'});
 assert.throws(()=>parsePlanReadProjection({tierType:'Invalid'},true),/VALIDATION\.DTO\.FAILED/);
 const where=buildPlanListWhereClause('deleted_at IS NULL','master_db',parsed.filters);
 assert.match(where.whereSql,/ESCAPE '\\'/);
 assert.equal(where.params[1],'%50\\%\\_pro%');
 assert.equal(where.params[2],'CUSTOM');
 assert.equal(computePlanDiscountPct('100000','540000',6),10);
 assert.equal(computePlanDiscountPct('100000','600000',6),null);
 const summary=computeCatalogSummary(
  [{id,name:'Starter',active:true,is_popular:false,monthly_minor:'100000',half_yearly_minor:'540000',yearly_minor:'1000000',member_limit:200,tier_type:'STARTER'},
   {id:randomUUID(),name:'Pro',active:true,is_popular:false,monthly_minor:'200000',half_yearly_minor:'540000',yearly_minor:'999000',member_limit:1000,tier_type:'PROFESSIONAL'}],
  [{plan_id:id,cnt:3}],
 );
 assert.equal(summary.popularPlanName,null);
 assert.equal(summary.maxMemberTierType,'PROFESSIONAL');
 assert.equal(summary.halfYearlyDiscountMinPct,10);
 assert.equal(summary.halfYearlyDiscountMaxPct,55);
 assert.equal(summary.activeSubscriberCounts[id],3);
});
