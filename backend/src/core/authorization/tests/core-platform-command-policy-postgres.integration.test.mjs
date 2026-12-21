// Disposable PostgreSQL only. JWT port and permission names are test fixtures, not production authorization contracts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createMasterDataSource } from '../../../../dist/core/database/typeorm-master-data-source.js';
import { CorePlatformPermissionEvidenceRepository } from '../../../../dist/core/authorization/repositories/core-platform-permission-evidence.repository.js';
import { CorePlatformCommandPolicyService } from '../../../../dist/core/authorization/services/core-platform-command-policy.service.js';
test('platform permission isolation, session revocation and assignment expiry against registered schema',async()=>{
 const database=process.env.LIBRARY_RBAC_TEST_DB;
 assert.equal(process.env.LIBRARY_TEST_ALLOW_DDL,'YES_I_CREATED_A_DISPOSABLE_DB');
 assert.match(database??'',/^library_test_[a-z0-9_]{1,40}$/);
 const dbPolicy={masterDatabase:database,schemaVersion:'platform-rbac-test',totalConnections:4,masterPool:2,tenantPool:1,maxTenantPools:2,acquireMs:5000,idleMs:5000,statementMs:10000,transactionMs:20000};
 const source=createMasterDataSource(dbPolicy,{host:process.env.LIBRARY_TEST_HOST,port:Number(process.env.LIBRARY_TEST_PORT),username:process.env.LIBRARY_TEST_USER,password:process.env.LIBRARY_TEST_PASSWORD,ca:process.env.LIBRARY_TEST_CA ?? ''});
 try{
  await source.initialize();
  assert.equal((await source.query('SELECT current_database() AS n'))[0].n,database);
  assert.equal((await source.query("SELECT count(*)::int AS n FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f','S')"))[0].n,0);
  const registered=(source.options.migrations??[]).map(M=>new M().name);
  assert.ok(registered.includes('CoreAuthorizationCreateRolePermissionAssignments1796474027886'));
  assert.ok((await source.runMigrations({transaction:'all'})).length>=1);
  const actorId=randomUUID(),sessionId=randomUUID(),roleId=randomUUID(),permissionId=randomUUID(),assignmentId=randomUUID(),permissionAssignmentId=randomUUID(),libraryId=randomUUID();
  const permissionKey='fixture.plan.write';
  await source.query("INSERT INTO public.users(id,display_name,email,status,revision) VALUES ($1,'Fixture actor',$2,'ACTIVE',0)",[actorId,actorId+'@example.invalid']);
  await source.query("INSERT INTO public.user_sessions(id,user_id,device,last_seen_at,status,expires_at,revision) VALUES ($1,$2,'fixture',CURRENT_TIMESTAMP,'ACTIVE',CURRENT_TIMESTAMP+interval '1 hour',0)",[sessionId,actorId]);
  await source.query("INSERT INTO public.roles(id,name,description,scope,revision) VALUES ($1,'Fixture role','Fixture only','PLATFORM',0)",[roleId]);
  await source.query("INSERT INTO public.permissions(id,permission_key,module_key,action_key) VALUES ($1,$2,'fixture','write')",[permissionId,permissionKey]);
  await source.query('INSERT INTO public.permission_role_assignments(id,role_id,permission_id) VALUES ($1,$2,$3)',[permissionAssignmentId,roleId,permissionId]);
  await source.query("INSERT INTO public.libraries(id,code,name,city,status,revision) VALUES ($1,'RBAC1','Fixture library','Patna','DRAFT',0)",[libraryId]);
  // A library assignment alone must not grant a platform permission.
  await source.query('INSERT INTO public.role_user_assignments(id,role_id,user_id,library_id) VALUES ($1,$2,$3,$4)',[randomUUID(),roleId,actorId,libraryId]);
  const identity={async verifyAccessToken(token){assert.equal(token,'test-fixture');return {actorId,sessionId,expiresAtMs:Date.now()+60000};}};
  const repository=new CorePlatformPermissionEvidenceRepository(database);
  const service=new CorePlatformCommandPolicyService(identity,repository,{activeUserStatus:'ACTIVE',activeSessionStatus:'ACTIVE',platformRoleScope:'PLATFORM',permissions:[permissionKey]});
  const authorize=()=>source.transaction('READ COMMITTED',manager=>service.authorize(manager,'test-fixture',permissionKey,true));
  await assert.rejects(authorize(),/FORBIDDEN/);
  await source.query('INSERT INTO public.role_user_assignments(id,role_id,user_id) VALUES ($1,$2,$3)',[assignmentId,roleId,actorId]);
  assert.deepEqual((await authorize()).evidence,{roleId,assignmentId,permissionId});
  await source.query('UPDATE public.role_user_assignments SET expires_at=CURRENT_TIMESTAMP WHERE id=$1',[assignmentId]);
  await assert.rejects(authorize(),/FORBIDDEN/);
  await source.query('UPDATE public.role_user_assignments SET expires_at=NULL WHERE id=$1',[assignmentId]);
  await source.query('UPDATE public.permission_role_assignments SET deleted_at=CURRENT_TIMESTAMP WHERE id=$1',[permissionAssignmentId]);
  await assert.rejects(authorize(),/FORBIDDEN/);
  await source.query('UPDATE public.permission_role_assignments SET deleted_at=NULL WHERE id=$1',[permissionAssignmentId]);
  await source.query('UPDATE public.user_sessions SET revoked_at=CURRENT_TIMESTAMP WHERE id=$1',[sessionId]);
  await assert.rejects(authorize(),/FORBIDDEN/);
 }finally{if(source.isInitialized)await source.destroy();}
});
