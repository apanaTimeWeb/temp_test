// RESPONSIBILITY: Superadmin module artifact for superadmin-import-migration-conditional-transfer.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminImportMigrationCreateConditionalTransfer1796477600001 as Migration} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-import-migration/migration-migrations/1796477600001-SuperadminImportMigration-CreateConditionalTransfer.js';

const tables=["superadmin_import_preflights","superadmin_import_batches","superadmin_import_validation_issues"];
function runner(active:boolean,failOn?:string){const calls:string[]=[];return {calls,q:{isTransactionActive:active,query:async(sql:string)=>{calls.push(sql);if(failOn&&sql.includes(failOn))throw Error('simulated failure');}}};}
test('no SQL without transaction',async()=>{const f=runner(false);await assert.rejects(new Migration().up(f.q as never),/requires transaction/);await assert.rejects(new Migration().down(f.q as never),/requires transaction/);assert.deepEqual(f.calls,[]);});
test('all candidate tables forbid write and truncate',async()=>{const f=runner(true);await new Migration().up(f.q as never);for(const table of tables){assert.equal(f.calls.filter(s=>s.startsWith('CREATE TABLE public.'+table+' (')).length,1);assert.ok(f.calls.some(s=>s.includes('BEFORE INSERT OR UPDATE OR DELETE ON public.'+table)));assert.ok(f.calls.some(s=>s.includes('BEFORE TRUNCATE ON public.'+table)));}});
test('rollback locks all tables before empty checks and drops reverse order',async()=>{const f=runner(true);await new Migration().down(f.q as never);assert.deepEqual(f.calls.slice(0,tables.length),tables.map(t=>'LOCK TABLE public.'+t+' IN ACCESS EXCLUSIVE MODE'));assert.ok(f.calls.slice(tables.length,2*tables.length).every(s=>s.includes('IF EXISTS (SELECT 1 FROM public.')));assert.deepEqual(f.calls.filter(s=>s.startsWith('DROP TABLE')),tables.slice().reverse().map(t=>'DROP TABLE public.'+t));});
test('failed evidence check prevents drops',async()=>{const f=runner(true,'Refusing to remove nonempty transfer evidence');await assert.rejects(new Migration().down(f.q as never),/simulated failure/);assert.ok(!f.calls.some(s=>s.startsWith('DROP ')));});
