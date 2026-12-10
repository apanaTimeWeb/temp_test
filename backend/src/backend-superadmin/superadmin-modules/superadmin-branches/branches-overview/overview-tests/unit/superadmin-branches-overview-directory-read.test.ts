// RESPONSIBILITY: Superadmin module artifact for superadmin-branches-overview-directory-read.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {normalizeDirectoryFilter} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-domain/superadmin-branches-overview-directory-read.domain.js';
import {SuperadminBranchesOverviewDirectoryReadService as Service,type ActiveBranchTenant,type BranchTenantReadLease} from '@/backend-superadmin/superadmin-modules/superadmin-branches/branches-overview/overview-services/superadmin-branches-overview-directory-read.service.js';

const lib='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',actor='00000000-0000-4000-8000-000000000003',branch='00000000-0000-4000-8000-000000000004';
const record:ActiveBranchTenant={libraryId:lib,databaseIdentifier:'tenant_one',status:'ACTIVE',revision:3,schemaVersion:'v1',attemptId:other,verifiedAt:'2026-12-06T00:00:00.000Z'};
const identity={database_name:'tenant_one',expected_database:'tenant_one',master_database:'master_db',library_id:lib};
const row={id:branch,library_id:lib,code:'BR-01',name:'Main',city:'Patna',status:'active',revision:0,capacity:null};
function setup(opts:{grant?:unknown;tenant?:ActiveBranchTenant;second?:ActiveBranchTenant;identity?:unknown;rows?:unknown;fail?:boolean}={}){
  const calls:{sql:string;params?:unknown[]}[]=[];let grants=0,reads=0,leases=0;
  const authority={authorize:async()=>{grants++;return 'grant' in opts?opts.grant:{actorId:actor,libraryId:lib};}};
  const registry={active:async()=>{reads++;return reads===2&&opts.second?opts.second:opts.tenant??record;}};
  const lease:BranchTenantReadLease={async withReadTransaction(tenant,work){leases++;assert.equal(tenant.libraryId,lib);return work({async query(sql,params){calls.push({sql,params});if(opts.fail&&calls.length===2)throw Error('database unavailable');return calls.length===1?opts.identity??[identity]:opts.rows??[row];}});}};
  return {service:new Service(authority,registry,lease,'master_db'),calls,counts:()=>({grants,reads,leases})};
}
test('returns immutable tenant-scoped rows and never fabricates missing capacity',async()=>{const f=setup();const x=await f.service.list(lib,{});assert.deepEqual(x,[{id:branch,libraryId:lib,code:'BR-01',name:'Main',city:'Patna',status:'active',revision:0,capacity:null}]);assert.ok(Object.isFrozen(x)&&Object.isFrozen(x[0]));assert.deepEqual(f.counts(),{grants:1,reads:2,leases:1});});
test('search is parameterized, pagination bounded and ordering allowlisted',async()=>{const f=setup();const attack="' OR 1=1 --%_";await f.service.list(lib,{search:attack,sortBy:'name',sortOrder:'DESC',status:'active',page:3,limit:10});const q=f.calls[1];assert.ok(!q.sql.includes(attack));assert.match(q.sql,/ORDER BY b.name DESC, b.id DESC/);assert.match(q.sql,/b.library_id=\$1::uuid AND b.deleted_at IS NULL/);assert.ok(q.sql.includes("current_setting('library.tenant_id',true)=$1::uuid::text"));assert.deepEqual(q.params,[lib,'tenant_one','master_db','active',attack,10,20]);});
test('invalid request or accessor rejected before authorization and DB',async()=>{let invoked=false;const accessor={get search(){invoked=true;return 'x';}};for(const x of [{page:0},{limit:101},{sortBy:'name; DROP TABLE branches'},{sortOrder:'desc'},{status:'all'},{unknown:true},accessor]){const f=setup();await assert.rejects(f.service.list(lib,x),/FILTER_INVALID/);assert.deepEqual(f.counts(),{grants:0,reads:0,leases:0});}assert.equal(invoked,false);});
test('denies missing, mismatched or malformed actor scope before tenant lookup',async()=>{for(const grant of [null,{actorId:'bad',libraryId:lib},{actorId:actor,libraryId:other}]){const f=setup({grant});await assert.rejects(f.service.list(lib,{}),/FORBIDDEN/);assert.deepEqual(f.counts(),{grants:1,reads:0,leases:0});}});
test('rejects inactive or incorrect tenant registry binding before acquiring lease',async()=>{for(const tenant of [{...record,status:'SUSPENDED'},{...record,libraryId:other},{...record,databaseIdentifier:'master_db'}]){const f=setup({tenant});await assert.rejects(f.service.list(lib,{}),/REGISTRY_INVALID/);assert.equal(f.counts().leases,0);}});
test('mismatched session database, master or tenant identity cannot query branch table',async()=>{for(const value of [{...identity,database_name:'master_db'},{...identity,expected_database:'other_db'},{...identity,library_id:other},{...identity,master_database:null}]){const f=setup({identity:[value]});await assert.rejects(f.service.list(lib,{}),/BOUNDARY_MISMATCH/);assert.equal(f.calls.length,1);}});
test('rejects leaked cross-tenant, malformed and duplicate rows',async()=>{for(const rows of [[{...row,library_id:other}],[{...row,status:'unknown'}],[{...row,capacity:-1}],[row,row],new Array(1)]){const f=setup({rows});await assert.rejects(f.service.list(lib,{}),/ROW/);}});
test('registry changes discard read results rather than returning stale data',async()=>{const f=setup({second:{...record,revision:4}});await assert.rejects(f.service.list(lib,{}),/REGISTRY_CHANGED/);assert.equal(f.calls.length,2);});
test('empty results are legitimate, query errors propagate and filters are frozen',async()=>{assert.deepEqual(await setup({rows:[]}).service.list(lib,{}),[]);await assert.rejects(setup({fail:true}).service.list(lib,{}),/database unavailable/);assert.ok(Object.isFrozen(normalizeDirectoryFilter({})));});
