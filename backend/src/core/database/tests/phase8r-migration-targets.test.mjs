import test from 'node:test';
import assert from 'node:assert/strict';
import {migrationTargets} from './phase8r-migration-targets.mjs';
test('quoted public schema and unquoted tables resolve to the owner table',()=>{
  const r=migrationTargets('CREATE TABLE "public"."users" (id uuid REFERENCES public.roles(id)); ALTER TABLE "public".users ADD COLUMN a int; DROP TABLE IF EXISTS "public"."users"');
  assert.deepEqual(r.creates,['users']);assert.deepEqual(r.alters,['users']);assert.deepEqual(r.refs,['roles']);assert.deepEqual(r.drops,['users']);
});
test('index options and escaped SQL quotes retain exact table target',()=>{
  const r=migrationTargets(String.raw`CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS \"IDX_users\" ON ONLY \"public\".\"users\" (id)`);
  assert.deepEqual(r.indexTargets,['users']);
});
test('other schemas stay qualified so ownership checks reject them',()=>{
  const r=migrationTargets('CREATE TABLE tenant.users (id uuid); ALTER TABLE "tenant"."users" ADD COLUMN a int;');
  assert.deepEqual(r.creates,['tenant.users']);assert.deepEqual(r.alters,['tenant.users']);
});
