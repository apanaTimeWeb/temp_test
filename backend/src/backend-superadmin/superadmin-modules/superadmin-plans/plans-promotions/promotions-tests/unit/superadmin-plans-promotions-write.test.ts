// RESPONSIBILITY: Conditional command orchestration tests. All host adapters are test doubles.

import test from 'node:test';
import assert from 'node:assert/strict';

import { apiFailure } from '@/core/http/services/core-api-error.service.js';
import { SuperadminPlansPromotionsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.js';
import { SuperadminPlansPromotionsWriteService as Service, type RetryTransaction, type CommandAuthority, type CommandPolicy, type CommandEffects } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-services/superadmin-plans-promotions-write.service.js';
import { validatePromotionDraft } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-domain/superadmin-plans-promotions-snapshot.domain.js';

import type { WriteTransaction, WriteReceipt } from '@/backend-superadmin/superadmin-modules/superadmin-plans/plans-promotions/promotions-repositories/superadmin-plans-promotions-write.repository.js';

const id='11111111-1111-4111-8111-111111111111', actor='22222222-2222-4222-8222-222222222222', scope='33333333-3333-4333-8333-333333333333', request='44444444-4444-4444-8444-444444444444', key='55555555-5555-4555-8555-555555555555';
const draft=()=>({code:'PROMO',description:null,active:true,discount_kind:'FIXED',discount_amount_minor:'9223372036854775807',currency:'INR',discount_percent:null,expires_at:new Date('2030-01-01T00:00:00Z'),max_uses:0});
function fixture(options:{denied?:boolean;policy?:boolean;effects?:boolean;replay?:WriteReceipt;badReceipt?:boolean;inactive?:boolean;endAfter?:'lock'|'write';wrongCurrent?:boolean;onAuth?:()=>void}={}) {
 const trace:string[]=[], identities:Parameters<RetryTransaction['run']>[0][]=[], inputs:unknown[]=[];
 const runner={isTransactionActive:!options.inactive};
 const transaction:WriteTransaction={queryRunner:runner,async query(){throw Error('unexpected direct query');}};
 const authority:CommandAuthority={async authorize(target){trace.push('authorize');options.onAuth?.();return {actorId:actor,scopeKey:scope,requestId:request,allowed:!options.denied,operation:target.operation,resourceId:target.id};}};
 const retry:RetryTransaction={async run(identity,work){trace.push('begin');identities.push(identity);if(options.replay){trace.push('replay');return options.replay;}try{const result=await work(transaction);trace.push('commit');return result;}catch(e){trace.push('rollback');throw e;}}};
 const repository={async lockCurrent(tx:WriteTransaction,target:unknown,revision:unknown){assert.equal(tx,transaction);trace.push('lock');if(options.endAfter==='lock')runner.isTransactionActive=false;return validatePromotionDraft(target,options.wrongCurrent?Number(revision)+1:revision,draft());},async insert(tx:WriteTransaction,input:unknown){assert.equal(tx,transaction);trace.push('insert');inputs.push(input);if(options.endAfter==='write')runner.isTransactionActive=false;return {id,revision:options.badReceipt?3:0};},async replace(tx:WriteTransaction,target:unknown,revision:unknown,input:unknown){assert.equal(tx,transaction);trace.push('replace');inputs.push(input);if(options.endAfter==='write')runner.isTransactionActive=false;return {id:String(target),revision:Number(revision)+1};}};
 const policy:CommandPolicy={async check(tx,context){assert.equal(tx,transaction);assert.ok(Object.isFrozen(context.candidate));assert.equal(context.grant.actorId,actor);trace.push('policy');return options.policy!==false;}};
 const effects:CommandEffects={async record(tx,context){assert.equal(tx,transaction);assert.equal(context.receipt.id,id);trace.push('effects');return options.effects!==false;}};
 return {service:new Service(repository,authority,retry,policy,effects),trace,identities,inputs};
}
test('create orders authority, transaction policy, write, durable effects and commit',async()=>{const f=fixture();assert.deepEqual(await f.service.create(key,draft()),{id,revision:0});assert.deepEqual(f.trace,['authorize','begin','policy','insert','effects','commit']);assert.equal(f.identities[0].actorId,actor);assert.equal(f.identities[0].scopeKey,scope);assert.match(f.identities[0].fingerprint,/^[a-f0-9]{64}$/);});
test('replace locks current revision before policy and mutation',async()=>{const f=fixture();assert.deepEqual(await f.service.replace(id,4,key,draft()),{id,revision:5});assert.deepEqual(f.trace,['authorize','begin','lock','policy','replace','effects','commit']);});
test('invalid key, invalid draft and invalid revision fail before authorization',async()=>{const f=fixture();await assert.rejects(f.service.create('bad',draft()),/INVALID/);await assert.rejects(f.service.create(key,{}),/INVALID/);await assert.rejects(f.service.replace(id,2147483647,key,draft()),/INVALID/);assert.deepEqual(f.trace,[]);});
test('authority denial cannot reserve idempotency or write',async()=>{const f=fixture({denied:true});await assert.rejects(f.service.create(key,draft()),/FORBIDDEN/);assert.deepEqual(f.trace,['authorize']);});
test('lifecycle denial rolls back without mutation or effects',async()=>{const f=fixture({policy:false});await assert.rejects(f.service.replace(id,4,key,draft()),/POLICY_DENIED/);assert.deepEqual(f.trace,['authorize','begin','lock','policy','rollback']);});
test('effects failure and invalid receipt cause transaction failure',async()=>{const f=fixture({effects:false});await assert.rejects(f.service.create(key,draft()),/EFFECTS_REQUIRED/);assert.equal(f.trace.at(-1),'rollback');const g=fixture({badReceipt:true});await assert.rejects(g.service.create(key,draft()),/RESULT_INVALID/);assert.ok(!g.trace.includes('effects'));assert.equal(g.trace.at(-1),'rollback');});
test('matching retry reauthorizes but does not execute write or effects again',async()=>{const f=fixture({replay:{id,revision:5}});assert.deepEqual(await f.service.replace(id,4,key,draft()),{id,revision:5});assert.deepEqual(f.trace,['authorize','begin','replay']);const g=fixture({replay:{id,revision:4}});await assert.rejects(g.service.replace(id,4,key,draft()),/RESULT_INVALID/);});
test('request snapshot cannot change during authorization and fingerprint is stable',async()=>{const input=draft(),before=draft();const f=fixture({onAuth:()=>{input.code='CHANGED';}});await f.service.create(key,input);assert.deepEqual(f.inputs[0],before);const g=fixture();await g.service.create(key,before);assert.equal(f.identities[0].fingerprint,g.identities[0].fingerprint);const h=fixture();await h.service.create(key,{...before,code:'DIFFERENT'});assert.notEqual(h.identities[0].fingerprint,g.identities[0].fingerprint);});
test('inactive transaction fails before policy or write',async()=>{const f=fixture({inactive:true});await assert.rejects(f.service.create(key,draft()),/TRANSACTION_REQUIRED/);assert.deepEqual(f.trace,['authorize','begin','rollback']);});

test('transaction ending during row lock prevents policy and mutation',async()=>{const f=fixture({endAfter:'lock'});await assert.rejects(f.service.replace(id,4,key,draft()),/TRANSACTION_REQUIRED/);assert.deepEqual(f.trace,['authorize','begin','lock','rollback']);});
test('wrong locked revision fails before policy or mutation',async()=>{const f=fixture({wrongCurrent:true});await assert.rejects(f.service.replace(id,4,key,draft()),/RESULT_INVALID/);assert.deepEqual(f.trace,['authorize','begin','lock','rollback']);});
test('transaction ending during insert or replace prevents effects',async()=>{const f=fixture({endAfter:'write'});await assert.rejects(f.service.create(key,draft()),/TRANSACTION_REQUIRED/);assert.deepEqual(f.trace,['authorize','begin','policy','insert','rollback']);const g=fixture({endAfter:'write'});await assert.rejects(g.service.replace(id,4,key,draft()),/TRANSACTION_REQUIRED/);assert.deepEqual(g.trace,['authorize','begin','lock','policy','replace','rollback']);});
test('write repository maps PG 23505 unique violation to PROMOTIONS.CODE.CONFLICT (409)',async()=>{
 const repo=new SuperadminPlansPromotionsWriteRepository('library_os_master');
 const tx:WriteTransaction={queryRunner:{isTransactionActive:true},async query(sql){if(sql.startsWith('SELECT current_database()'))return [{database_name:'library_os_master',read_only:'off'}];throw Object.assign(new Error('duplicate key value violates unique constraint'),{driverError:{code:'23505'}});}};
 const errInsert=await repo.insert(tx,draft()).catch((e:unknown)=>e);
 assert.ok(errInsert instanceof Error);
 assert.equal(errInsert.message,'PROMOTIONS.CODE.CONFLICT');
 assert.equal(apiFailure(errInsert,request).statusCode,409);
 assert.equal(apiFailure(errInsert,request).errorCode,'PROMOTIONS.CODE.CONFLICT');
 const errReplace=await repo.replace(tx,id,0,draft()).catch((e:unknown)=>e);
 assert.ok(errReplace instanceof Error);
 assert.equal(errReplace.message,'PROMOTIONS.CODE.CONFLICT');
 assert.equal(apiFailure(errReplace,request).statusCode,409);
});
