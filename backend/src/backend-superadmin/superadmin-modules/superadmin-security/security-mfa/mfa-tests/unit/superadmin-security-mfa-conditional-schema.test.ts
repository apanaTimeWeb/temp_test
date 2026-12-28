// RESPONSIBILITY: Superadmin module artifact for superadmin-security-mfa-conditional-schema.test.ts.

import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';

import {SuperadminSecurityMfaCreateConditionalSchema1796477400004} from '@/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-migrations/1796477400004-SuperadminSecurityMfa-CreateConditionalSchema.js';

const table='public.superadmin_security_mfa_policies';
const expected=["PK_superadmin_security_mfa_policies","FK_superadmin_security_mfa_policies_actor","CHK_superadmin_security_mfa_policies_scope","CHK_superadmin_security_mfa_policies_method","CHK_superadmin_security_mfa_policies_grace","CHK_superadmin_security_mfa_policies_revision","CHK_superadmin_security_mfa_policies_not_deleted","UQ_superadmin_security_mfa_policies_scope","IDX_superadmin_security_mfa_policies_actor"];
const entityUrl = new URL('../../mfa-repositories/superadmin-security-mfa-mfa-policy.entity.ts', import.meta.url);
const entityPath = existsSync(entityUrl) ? entityUrl : new URL(entityUrl.href.replace('/dist/', '/src/'));
const entity=readFileSync(entityPath,'utf8');
const collect=()=>{const queries:string[]=[];return {queries,runner:{isTransactionActive:true,query:async(sql:string)=>{queries.push(sql);return [];}} as never};};
test('conditional up emits named schema and fail-closed DML guards',async()=>{const {queries,runner}=collect();await new SuperadminSecurityMfaCreateConditionalSchema1796477400004().up(runner);assert.match(queries[0],/^CREATE TABLE public\./);const all=queries.join('\n');assert.ok(all.includes(table));for(const n of expected)assert.ok(all.includes('"'+n+'"'),n);assert.match(all,/REFERENCES public\.users\(id\) ON DELETE RESTRICT/);assert.ok(all.includes('BEFORE INSERT OR UPDATE OR DELETE'));assert.ok(all.includes('BEFORE TRUNCATE'));assert.ok(all.includes("ERRCODE = '55000'"));assert.equal(queries.some(q=>/^INSERT |^UPDATE |^DELETE /i.test(q)),false);});
test('entity declares identical named checks/indexes/FK and canonical owner table',()=>{assert.ok(entity.includes("@Entity('superadmin_security_mfa_policies')"));for(const n of expected.slice(1))assert.ok(entity.includes(n),n);assert.ok(entity.includes("extends BaseMasterEntity"));assert.ok(entity.includes("onDelete:'RESTRICT'"));});
test('down locks and checks emptiness before drop; error propagates',async()=>{const {queries,runner}=collect();await new SuperadminSecurityMfaCreateConditionalSchema1796477400004().down(runner);assert.equal(queries.length,4);assert.ok(queries[0].startsWith('LOCK TABLE '+table));assert.ok(queries[1].includes('IF EXISTS (SELECT 1 FROM '+table));assert.equal(queries[2],'DROP TABLE '+table);const attempted:string[]=[];const refusing={isTransactionActive:true,query:async(sql:string)=>{attempted.push(sql);if(sql.startsWith('DO $$'))throw Error('nonempty');}} as never;await assert.rejects(new SuperadminSecurityMfaCreateConditionalSchema1796477400004().down(refusing),/nonempty/);assert.equal(attempted.length,2);});
test('inactive transaction rejects both directions before any SQL',async()=>{let calls=0;const q={isTransactionActive:false,query:async()=>{calls++;return [];}} as never;const migration=new SuperadminSecurityMfaCreateConditionalSchema1796477400004();await assert.rejects(migration.up(q),/requires transaction/);await assert.rejects(migration.down(q),/requires transaction/);assert.equal(calls,0);});
