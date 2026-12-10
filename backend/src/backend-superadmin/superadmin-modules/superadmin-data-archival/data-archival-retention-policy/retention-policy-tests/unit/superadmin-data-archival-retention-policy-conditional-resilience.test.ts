// RESPONSIBILITY: Superadmin module artifact for superadmin-data-archival-retention-policy-conditional-resilience.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminDataArchivalRetentionPolicyCreateConditionalResilience1796477500003 as Migration} from '@/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/retention-policy-migrations/1796477500003-SuperadminDataArchivalRetentionPolicy-CreateConditionalResilience.js';

const tables=["superadmin_retention_rules","superadmin_archive_records","superadmin_legal_holds"];
function runner(active:boolean, failOn?:string){const calls:string[]=[];return {calls,q:{isTransactionActive:active,query:async(sql:string)=>{calls.push(sql);if(failOn&&sql.includes(failOn))throw Error('simulated query failure');}}};}
test('candidate DDL rejects inactive transaction before any SQL',async()=>{const f=runner(false);const m=new Migration();await assert.rejects(m.up(f.q as never),/requires transaction/);await assert.rejects(m.down(f.q as never),/requires transaction/);assert.deepEqual(f.calls,[]);});
test('candidate DDL creates each owner table and blocks write and truncate',async()=>{const f=runner(true);await new Migration().up(f.q as never);for(const table of tables){assert.equal(f.calls.filter(s=>s.startsWith('CREATE TABLE public.'+table+' (')).length,1);assert.ok(f.calls.some(s=>s.includes('BEFORE INSERT OR UPDATE OR DELETE ON public.'+table)));assert.ok(f.calls.some(s=>s.includes('BEFORE TRUNCATE ON public.'+table)));}assert.ok(f.calls.some(s=>s.includes("ERRCODE = '55000'")));});
test('rollback locks every table and checks all evidence before reverse drops',async()=>{const f=runner(true);await new Migration().down(f.q as never);assert.deepEqual(f.calls.slice(0,tables.length),tables.map(t=>'LOCK TABLE public.'+t+' IN ACCESS EXCLUSIVE MODE'));assert.deepEqual(f.calls.filter(s=>s.startsWith('DROP TABLE')),tables.slice().reverse().map(t=>'DROP TABLE public.'+t));assert.ok(f.calls.slice(tables.length,2*tables.length).every(s=>s.includes('IF EXISTS (SELECT 1 FROM public.')));});
test('failed nonempty check prevents all drops',async()=>{const f=runner(true,'Refusing to remove nonempty resilience evidence');await assert.rejects(new Migration().down(f.q as never),/simulated query failure/);assert.ok(!f.calls.some(s=>s.startsWith('DROP ')));});
