// RESPONSIBILITY: Exercise owner-local search repository with SQL doubles, no live database.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SuperadminPlansPricingCatalogSearchRepository } from '../../pricing-catalog-repositories/superadmin-plans-pricing-catalog-search.repository.ts';

const database='master_test';
const row={id:'11111111-1111-4111-8111-111111111111',revision:0,name:'Test',currency:'INR',monthly_minor:'99900',yearly_minor:null,half_yearly_minor:null,branch_limit:null,member_limit:0,admin_limit:null,staff_limit:null,seat_limit:null,locker_limit:null,sms_credits:null,whatsapp_credits:null,storage_limit_bytes:null,api_access:null,export_access:false,advanced_reports:null,free_trial:null,trial_days:null,backup_policy:null,support_level:null,tier_type:'PROFESSIONAL',is_popular:false,active:true};
function fixture(total='1',rows=[row]) {
 const calls=[];
 const q={async query(sql,args){calls.push([sql,args]);if(sql.startsWith('SELECT current_database'))return [{database_name:database,read_only:'on',isolation:'repeatable read'}];if(sql.startsWith('SELECT count(*)'))return [{total}];return rows;}};
 return {repo:new SuperadminPlansPricingCatalogSearchRepository(database),q,calls};
}
test('default paging and explicit filter mapping retain actual persisted enum and false values',async()=>{
 const f=fixture();
 const page=await f.repo.searchPage(f.q,{});
 assert.equal(page.meta.total,1);assert.equal(page.meta.limit,100);
 assert.deepEqual(f.calls[1][1],[database,null,null,null,null]);
 assert.deepEqual(f.calls[2][1],[database,null,null,null,null,100,0]);
 await f.repo.searchPage(f.q,{search:' Test ',tierType:'Professional',isPopular:false,active:true,sortBy:'monthlyMinor',sortOrder:'DESC',page:1,limit:5});
 assert.deepEqual(f.calls[4][1],[database,'%Test%','PROFESSIONAL',false,true]);
 assert.match(f.calls[5][0],/ORDER BY monthly_minor DESC, id ASC/);
 assert.match(f.calls[5][0],/deleted_at IS NULL/);
 assert.match(f.calls[5][0],/ILIKE \$2 ESCAPE '\\'/);
 await f.repo.searchPage(f.q,{search:'100%_\\test'});
 assert.deepEqual(f.calls[7][1],[database,'%100\\%\\_\\\\test%',null,null,null]);
});
test('invalid sort, prototype keys, enum and malformed filters fail before any SQL',async()=>{
 const f=fixture();
 for(const input of [{sortBy:'constructor'},{sortBy:'__proto__'},{sortBy:'x;drop'},{sortOrder:'desc'},{tierType:'PROFESSIONAL'},{isPopular:'false'},{active:0},{search:123},{search:'x'.repeat(101)},{page:undefined},{afterId:'x'},Object.create({sortBy:'name'}),{get sortBy(){throw Error('getter executed');}}]) {
  await assert.rejects(f.repo.searchPage(f.q,input),/VALIDATION.DTO.FAILED/);
 }
 assert.equal(f.calls.length,0);
});
test('rejects out-of-range count, inconsistent page rows, duplicate row IDs',async()=>{
 for(const [total,rows] of [['9007199254740992',[]],['2',[row]],['2',[row,row]],['0',[row]]]) {
  const f=fixture(total,rows);await assert.rejects(f.repo.searchPage(f.q,{}),/PLANS.ROWS.INVALID/);
 }
});
test('empty result and out of range page preserve canonical metadata',async()=>{
 const f=fixture('0',[]);assert.deepEqual((await f.repo.searchPage(f.q,{})).items,[]);
 const p=fixture('1',[]);const result=await p.repo.searchPage(p.q,{page:2,limit:1});assert.equal(result.meta.total,1);assert.equal(result.meta.hasPrevPage,true);assert.equal(result.items.length,0);
});
