// RESPONSIBILITY: Superadmin module artifact for superadmin-webhook-deliveries-retries-conditional.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import { SuperadminWebhookDeliveriesRetriesCreateConditionalDeliveries1796477700006 as Migration } from '@/backend-superadmin/superadmin-modules/superadmin-webhook-deliveries/webhook-deliveries-retries/retries-migrations/1796477700006-SuperadminWebhookDeliveriesRetries-CreateConditionalDeliveries.js';

function runner(active:boolean,fail=false){const sql:string[]=[];return {sql,q:{isTransactionActive:active,query:async(s:string)=>{sql.push(s);if(fail&&s.includes('Refusing to remove nonempty'))throw Error('nonempty');}}};}
test('delivery precedes attempt and both restrictive relations are present',async()=>{const r=runner(true);await new Migration().up(r.q as never);const ddl=r.sql.filter(s=>s.startsWith('CREATE TABLE'));assert.equal(ddl.length,2);assert.ok(ddl[0].includes('REFERENCES public.superadmin_webhooks_webhook_endpoints(id) ON DELETE RESTRICT'));assert.ok(ddl[1].includes('REFERENCES public.superadmin_webhook_deliveries_webhook_deliveries(id) ON DELETE RESTRICT'));assert.ok(ddl[1].includes('UNIQUE (delivery_id,attempt_number)'));assert.doesNotMatch(ddl[1],/updated_at|deleted_at|payload/);});
test('both tables fail closed for writes and truncate',async()=>{const r=runner(true);await new Migration().up(r.q as never);assert.equal(r.sql.filter(s=>s.includes('BEFORE INSERT OR UPDATE OR DELETE')).length,2);assert.equal(r.sql.filter(s=>s.includes('BEFORE TRUNCATE')).length,2);});
test('rollback locks both before testing emptiness and drops child first',async()=>{const r=runner(true);await new Migration().down(r.q as never);assert.ok(r.sql.slice(0,2).every(s=>s.startsWith('LOCK TABLE')));assert.ok(r.sql.filter(s=>s.startsWith('DROP TABLE'))[0].endsWith('_attempts'));const x=runner(true,true);await assert.rejects(new Migration().down(x.q as never),/nonempty/);assert.ok(!x.sql.some(s=>s.startsWith('DROP ')));});
test('transaction required for both directions',async()=>{const r=runner(false);await assert.rejects(new Migration().up(r.q as never),/transaction/);await assert.rejects(new Migration().down(r.q as never),/transaction/);assert.deepEqual(r.sql,[]);});
