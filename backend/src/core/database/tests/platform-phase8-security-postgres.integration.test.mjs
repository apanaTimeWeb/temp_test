// RESPONSIBILITY: Explicit host-only composition test of conditional security DDL; no live activation.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMasterDataSource} from '../../../../dist/core/database/typeorm-master-data-source.js';
import {SuperadminSecurityIpFirewallCreateConditionalSchema1796477400001} from '../../../../dist/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/ip-firewall-migrations/1796477400001-SuperadminSecurityIpFirewall-CreateConditionalSchema.js';
import {SuperadminSecurityLoginSecurityCreateConditionalSchema1796477400002} from '../../../../dist/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-migrations/1796477400002-SuperadminSecurityLoginSecurity-CreateConditionalSchema.js';
import {SuperadminSecurityPasswordPolicyCreateConditionalSchema1796477400003} from '../../../../dist/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/password-policy-migrations/1796477400003-SuperadminSecurityPasswordPolicy-CreateConditionalSchema.js';
import {SuperadminSecurityMfaCreateConditionalSchema1796477400004} from '../../../../dist/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/mfa-migrations/1796477400004-SuperadminSecurityMfa-CreateConditionalSchema.js';
import {SuperadminSecurityThreatsCreateConditionalSchema1796477400005} from '../../../../dist/backend-superadmin/superadmin-modules/superadmin-security/security-threats/threats-migrations/1796477400005-SuperadminSecurityThreats-CreateConditionalSchema.js';

const cohort=[
 ['superadmin_security_ip_rules',new SuperadminSecurityIpFirewallCreateConditionalSchema1796477400001(),9,3,0,3],
 ['superadmin_security_login_policies',new SuperadminSecurityLoginSecurityCreateConditionalSchema1796477400002(),11,6,1,1],
 ['superadmin_security_password_policies',new SuperadminSecurityPasswordPolicyCreateConditionalSchema1796477400003(),12,5,1,1],
 ['superadmin_security_mfa_policies',new SuperadminSecurityMfaCreateConditionalSchema1796477400004(),13,5,1,1],
 ['superadmin_security_threat_records',new SuperadminSecurityThreatsCreateConditionalSchema1796477400005(),10,5,0,3],
];
const blocked=e=>e?.code==='55000'&&e?.message?.includes('Security authority not activated');
test('conditional security cohort: explicit DDL, named constraints, denied DML, reversible empty schema',async()=>{
 const database=process.env.LIBRARY_SECURITY_TEST_DB;
 assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
 assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
 const policy={masterDatabase:database,schemaVersion:'phase8-security-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
 const ds=createMasterDataSource(policy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA});
 try{
  await ds.initialize();
  assert.equal((await ds.query('SELECT current_database() AS name'))[0].name,database);
  assert.equal((await ds.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0);
  for(const [table,migration] of cohort){assert.equal(ds.migrations.some(m=>m.name===migration.name),false);assert.equal(ds.entityMetadatas.some(m=>m.tableName===table),false);}
  await ds.runMigrations({transaction:'all'});
  for(const [table] of cohort)assert.equal((await ds.query('SELECT to_regclass($1) AS name',['public.'+table]))[0].name,null);
  await ds.transaction(async m=>{assert.ok(m.queryRunner?.isTransactionActive);for(const [,migration] of cohort)await migration.up(m.queryRunner);});
  for(const [table,,columns,checks,uniques,extraIndexes] of cohort){
   assert.equal((await ds.query("SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema='public' AND table_name=$1",[table]))[0].n,columns);
   const constraints=await ds.query('SELECT contype,conname FROM pg_constraint WHERE conrelid=$1::regclass',['public.'+table]);
   for(const [kind,count] of [['p',1],['f',1],['c',checks],['u',uniques]])assert.equal(constraints.filter(c=>c.contype===kind).length,count);
   assert.ok(constraints.some(c=>c.conname==='PK_'+table));
   assert.ok(constraints.some(c=>c.conname==='FK_'+table+'_actor'));
   assert.equal((await ds.query('SELECT count(*)::int AS n FROM pg_indexes WHERE schemaname=\'public\' AND tablename=$1',[table]))[0].n,1+uniques+extraIndexes);
   assert.equal((await ds.query('SELECT count(*)::int AS n FROM public.'+table))[0].n,0);
   for(const statement of ['INSERT INTO public.'+table+' DEFAULT VALUES','UPDATE public.'+table+' SET revision=revision','DELETE FROM public.'+table,'TRUNCATE public.'+table])await assert.rejects(ds.query(statement),blocked);
  }
  await ds.transaction(async m=>{assert.ok(m.queryRunner?.isTransactionActive);for(const [,migration] of [...cohort].reverse())await migration.down(m.queryRunner);});
  for(const [table] of cohort)assert.equal((await ds.query('SELECT to_regclass($1) AS name',['public.'+table]))[0].name,null);
 }finally{if(ds.isInitialized)await ds.destroy();}
});
