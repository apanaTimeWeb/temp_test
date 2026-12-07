// Opt-in verification against an empty disposable master database and an isolated Redis.
import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import test from 'node:test';
import { JwtService } from '@nestjs/jwt';
import { createMasterDataSource } from '../../../../../../../dist/core/database/typeorm-master-data-source.js';
import { bootstrapPlansHost } from '../../../../../../../dist/main.js';

test('registered library reads enforce database permissions through the actual host', {
  skip: process.env.LIBRARY_TEST_ALLOW_DDL !== 'YES_I_CREATED_A_DISPOSABLE_DB',
}, async () => {
  const database = process.env.LIBRARY_TEST_DB;
  assert.match(database, /^library_test_[a-z0-9_]+$/);
  const policy = { masterDatabase: database, schemaVersion: 'directory-fixture', totalConnections: 8, masterPool: 4, tenantPool: 1, maxTenantPools: 2, acquireMs: 5000, idleMs: 5000, statementMs: 10000, transactionMs: 20000 };
  const master = { host: process.env.LIBRARY_TEST_HOST, port: Number(process.env.LIBRARY_TEST_PORT), username: process.env.LIBRARY_TEST_USER, password: process.env.LIBRARY_TEST_PASSWORD, ca: process.env.LIBRARY_TEST_CA };
  const source = createMasterDataSource(policy, master);
  const port = Number(process.env.LIBRARY_TEST_HTTP_PORT);
  const issuer = 'directory-fixture', audience = 'directory-host';
  const keys = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: {type:'pkcs8',format:'pem'}, publicKeyEncoding: {type:'spki',format:'pem'} });
  const permissions = (prefix) => Object.fromEntries(['create','replace','list','detail'].map(action => [action+'Permission',prefix+'.'+action]));
  const libraries = { ...permissions('libraries'), planDirectoryPermission:'libraries.plans', organizationReadPermission:'libraries.organization', ownerSearchPermission:'libraries.search.owner' };
  const tier = { actorLimit: 100, ipLimit: 100, windowMs: 1000 };
  const platform = { scopeKey: randomUUID(), activeUserStatus:'ACTIVE', activeSessionStatus:'ACTIVE', platformRoleScope:'PLATFORM', currencies:['INR'], catalog:permissions('plans'), promotions:permissions('promotions'), libraries };
  const config = { port, database:policy, master, identity:{ issuer,audience,publicKey:keys.publicKey,maxLifetimeSeconds:300 }, platform,
    redis:{url:process.env.LIBRARY_TEST_REDIS_URL,ca:process.env.LIBRARY_TEST_REDIS_CA,commandTimeout:3000,connectTimeout:5000,namespace:'fixture:'+randomUUID(),leaseMs:30000},
    rate:{preauthLimit:100,preauthWindowMs:1000,read:tier,write:tier},outbox:{enabled:false,streamKey:'fixture:events',maxAttempts:3,retryBaseMs:1000,retryMaxMs:5000,pollMs:1000,errorMs:2000,batchSize:10} };
  let host;
  const previous = [process.env.PLANS_HOST_ENABLED,process.env.PLANS_HOST_CONFIG_JSON];
  try {
    await source.initialize();
    assert.equal((await source.query("SELECT COUNT(*)::int AS count FROM pg_tables WHERE schemaname='public'"))[0].count,0,'requires empty disposable database');
    await source.runMigrations({transaction:'all'});
    const actor=randomUUID(),session=randomUUID(),role=randomUUID(),library=randomUUID();
    await source.query("INSERT INTO users(id,display_name,email,status,revision) VALUES ($1,'Fixture',$2,'ACTIVE',0)",[actor,actor+'@example.invalid']);
    await source.query("INSERT INTO user_sessions(id,user_id,device,last_seen_at,status,expires_at,revision) VALUES ($1,$2,'fixture',now(),'ACTIVE',now()+interval '1 hour',0)",[session,actor]);
    await source.query("INSERT INTO roles(id,name,description,scope,revision) VALUES ($1,'Fixture role','Fixture','PLATFORM',0)",[role]);
    await source.query('INSERT INTO role_user_assignments(id,role_id,user_id) VALUES ($1,$2,$3)',[randomUUID(),role,actor]);
    const grants = {};
    for (const permission of [...Object.values(platform.catalog),...Object.values(platform.promotions),...Object.values(libraries)]) {
      const id=randomUUID();
      await source.query("INSERT INTO permissions(id,permission_key,module_key,action_key) VALUES ($1,$2,'fixture',$3)",[id,permission,permission]);
      grants[permission]=id;
    }
    const grant = key=>source.query('INSERT INTO permission_role_assignments(id,role_id,permission_id) VALUES ($1,$2,$3)',[randomUUID(),role,grants[key]]);
    await grant(libraries.listPermission);
    process.env.PLANS_HOST_ENABLED='true';
    process.env.PLANS_HOST_CONFIG_JSON=JSON.stringify(config);
    host=await bootstrapPlansHost();
    const jwt=new JwtService(),token=await jwt.signAsync({sub:actor,sid:session,token_use:'access'},{privateKey:keys.privateKey,algorithm:'RS256',issuer,audience,expiresIn:180});
    const url='http://127.0.0.1:'+port+'/api/v1/superadmin/libraries/directory';
    const get=(path='')=>fetch(url+path,{headers:{authorization:'Bearer '+token}});
    assert.equal((await fetch(url)).status,401);
    const empty=await get();assert.equal(empty.status,200);assert.deepEqual((await empty.json()).data,[]);
    await source.query("INSERT INTO libraries(id,code,name,city,state,created_at,status,revision,owner_name,country_code,tax_registration_number) VALUES ($1,'FIX','Fixture','Lucknow','Uttar Pradesh','2023-01-15T23:59:00Z','DRAFT',0,'Fixture Owner','IN','09AAACG1234A1Z5')",[library]);
    assert.equal((await (await get()).json()).data[0].id,library);
    assert.equal((await get('/plans')).status,403);
    await grant(libraries.planDirectoryPermission);
    const plans=await get('/plans');assert.equal(plans.status,200);const item=(await plans.json()).data[0];assert.equal(item.plan,null);assert.equal(item.nextRenewal,null);
    const planId=randomUUID();
    await source.query("INSERT INTO superadmin_saas_plans(id,name,currency,monthly_minor,is_popular,active,revision) VALUES ($1,'Directory Plan','INR',9999,false,true,0)",[planId]);
    await source.query("INSERT INTO superadmin_saas_subscriptions(id,library_id,plan_id,billing_cycle,status,starts_at,renewal_date,recurring_amount_minor,currency,revision) VALUES ($1,$2,$3,'MONTHLY','ACTIVE',CURRENT_TIMESTAMP,'2027-01-31',9999,'INR',0)",[randomUUID(),library,planId]);
    const current=await get('/plans');
    assert.equal(current.status,200);
    const subscription=(await current.json()).data[0];
    assert.equal(subscription.location,'Lucknow, Uttar Pradesh');
    assert.equal(subscription.joinedAt,'2023-01-15');
    assert.equal(subscription.plan.id,planId);
    assert.equal(subscription.nextRenewal,'2027-01-31');
    assert.equal((await get('/plans?search=Fixture%20Owner')).status,403);
    await grant(libraries.ownerSearchPermission);
    const search=await get('/plans?search=Fixture%20Owner');
    assert.equal(search.status,200);
    assert.equal((await search.json()).data[0].id,library);
    assert.deepEqual((await (await get('/plans?status=Maintenance')).json()).data,[]);
    assert.equal((await get('/plans?plan=unsupported')).status,400);
    const path='/'+library+'/organization';
    assert.equal((await get(path)).status,403);
    await grant(libraries.organizationReadPermission);
    const org=await get(path);assert.equal(org.status,200);const contact=(await org.json()).data;assert.equal(contact.owner,'Fixture Owner');assert.equal(contact.gstNumber,'09AAACG1234A1Z5');
    assert.equal((await get('/'+randomUUID()+'/organization')).status,404);
    assert.equal((await source.query("SELECT count(*)::int AS count FROM audit_logs WHERE operation='LIBRARIES.ORGANIZATION.READ' AND library_id=$1",[library]))[0].count,1);
    await source.query('UPDATE user_sessions SET revoked_at=now() WHERE id=$1',[session]);
    assert.equal((await get()).status,403);
  } finally {
    await host?.stop();
    if(source.isInitialized)await source.destroy();
    for(const [i,key] of ['PLANS_HOST_ENABLED','PLANS_HOST_CONFIG_JSON'].entries()){
      if(previous[i]===undefined) delete process.env[key]; else process.env[key]=previous[i];
    }
  }
});
