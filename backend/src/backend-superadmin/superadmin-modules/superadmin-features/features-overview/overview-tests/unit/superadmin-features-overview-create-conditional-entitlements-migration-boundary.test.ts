// RESPONSIBILITY: Superadmin module artifact for superadmin-features-overview-create-conditional-entitlements-migration-boundary.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';

import {SuperadminFeaturesOverviewCreateConditionalEntitlements1796477300001} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-migrations/1796477300001-SuperadminFeaturesOverview-CreateConditionalEntitlements.js';

const table='public.superadmin_plan_feature_entitlements';
const collect=(active:boolean)=>{const queries:string[]=[];return {queries,runner:{isTransactionActive:active,query:async(sql:string)=>{queries.push(sql);return [];}} as never};};
test('candidate up and down reject inactive transactions before SQL',async()=>{const {queries,runner}=collect(false);const migration=new SuperadminFeaturesOverviewCreateConditionalEntitlements1796477300001();await assert.rejects(migration.up(runner),/requires transaction/);await assert.rejects(migration.down(runner),/requires transaction/);assert.deepEqual(queries,[]);});
test('candidate schema is qualified and all writes blocked; down locks before checking emptiness',async()=>{const {queries,runner}=collect(true);const migration=new SuperadminFeaturesOverviewCreateConditionalEntitlements1796477300001();await migration.up(runner);assert.ok(queries[0].startsWith('CREATE TABLE '+table));assert.ok(queries.some(q=>q.includes('BEFORE INSERT OR UPDATE OR DELETE ON '+table)));assert.ok(queries.some(q=>q.includes('BEFORE TRUNCATE ON '+table)));assert.ok(queries.some(q=>q.includes('CREATE FUNCTION public.')));for(const q of queries)assert.equal(/REFERENCES (?!public\.)[a-z_]+\(/.test(q),false);queries.length=0;await migration.down(runner);assert.equal(queries[0],'LOCK TABLE '+table+' IN ACCESS EXCLUSIVE MODE');assert.ok(queries[1].includes('IF EXISTS (SELECT 1 FROM '+table));assert.equal(queries[2],'DROP TABLE '+table);assert.ok(queries[3].startsWith('DROP FUNCTION public.'));});
test('nonempty evidence rejection never reaches drop',async()=>{const attempted:string[]=[];const q={isTransactionActive:true,query:async(sql:string)=>{attempted.push(sql);if(sql.startsWith('DO $$'))throw Error('nonempty');}} as never;await assert.rejects(new SuperadminFeaturesOverviewCreateConditionalEntitlements1796477300001().down(q),/nonempty/);assert.equal(attempted.length,2);});
