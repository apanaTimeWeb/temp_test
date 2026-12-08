// RESPONSIBILITY: Validate explicit host-only environment configuration (Rule 0G-A). No defaults for secrets or permissions.
import type { LibraryRuntimeConfig } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-overview/overview-services/superadmin-libraries-overview-runtime.factory.js';
import {z} from 'zod';
import {validatePolicy} from '@/core/database/database-policy.js';
import type {DatabasePolicy} from '@/core/database/database-policy.js';
import type {MasterConnectionSettings} from '@/core/database/typeorm-master-data-source.js';
import type {PlatformTokenConfig} from '@/core/identity/services/core-platform-access-token.service.js';
import type {PlatformPolicyConfiguration} from '@/core/authorization/services/core-platform-command-policy.service.js';
import type {RateTier} from '@/core/http/services/core-platform-rate-limit.service.js';
import type {OutboxDispatchConfig} from '@/core/event-infrastructure/services/core-resource-change-outbox-dispatch.service.js';
const integer=(min:number,max:number)=>z.number().int().min(min).max(max);
const key=z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/);
const namespace=z.string().regex(/^[a-z][a-z0-9:_-]{0,63}$/);
const permission=z.object({createPermission:key,replacePermission:key,listPermission:key,detailPermission:key}).strict();
const tier=z.object({actorLimit:integer(1,100000),ipLimit:integer(1,100000),windowMs:integer(1000,3600000)}).strict();
const positive=integer(1,2147483647),secret=z.string().min(1).max(32768);
const schema=z.object({
 port:integer(1024,65535),database:z.object({masterDatabase:z.string().regex(/^[a-z][a-z0-9_]{0,62}$/),schemaVersion:z.string().min(1).max(100),totalConnections:positive,masterPool:positive,tenantPool:positive,maxTenantPools:positive,acquireMs:integer(100,30000),idleMs:integer(100,300000),statementMs:integer(100,60000),transactionMs:integer(100,120000)}).strict(),
 master:z.object({host:z.string().min(1).max(253),port:integer(1,65535),username:secret,password:secret,ca:secret}).strict(),
 redis:z.object({url:z.string().max(4096).refine(s=>{try{const u=new URL(s);return u.protocol==='rediss:'&&!!u.hostname&&!!u.password;}catch{return false;}}),ca:secret,commandTimeout:integer(100,10000),connectTimeout:integer(100,30000),namespace,leaseMs:integer(1000,300000)}).strict(),
 identity:z.object({publicKey:secret,issuer:z.string().min(1).max(512),audience:z.string().min(1).max(256),maxLifetimeSeconds:integer(60,900)}).strict(),
 platform:z.object({activeUserStatus:key,activeSessionStatus:key,platformRoleScope:key,scopeKey:z.string().uuid().regex(/^[0-9a-f-]+$/),currencies:z.array(z.string().regex(/^[A-Z]{3}$/)).min(1).max(256),catalog:permission,promotions:permission,libraries:permission.extend({planDirectoryPermission:key,organizationReadPermission:key,ownerSearchPermission:key.optional(),statusPermission:key.optional(),settingsPermission:key.optional()}).strict().optional()}).strict(),
 rate:z.object({preauthLimit:integer(1,100000),preauthWindowMs:integer(1000,3600000),read:tier,write:tier}).strict(),
 outbox:z.object({enabled:z.boolean(),streamKey:z.string().regex(/^[a-z][a-z0-9:_-]{0,127}$/),maxAttempts:integer(1,20),retryBaseMs:integer(1000,86400000),retryMaxMs:integer(1000,86400000),pollMs:integer(100,60000),errorMs:integer(100,300000),batchSize:integer(1,100)}).strict()
}).strict();
interface HostLeafConfig {masterDatabase:string;command:{scopeKey:string;createPermission:string;replacePermission:string;currencies:readonly string[]};query:{listPermission:string;detailPermission:string};platform:PlatformPolicyConfiguration;redis:{namespace:string;ttlMs:number}}
interface HostPlansConfig {identity:PlatformTokenConfig;rate:{namespace:string;read:RateTier;write:RateTier};catalog:HostLeafConfig;promotions:HostLeafConfig}
export interface PlansHostConfig {readonly port:number;readonly database:DatabasePolicy;readonly master:MasterConnectionSettings;readonly redis:{url:string;ca:string;commandTimeout:number;connectTimeout:number};readonly plans:HostPlansConfig;readonly libraries?:LibraryRuntimeConfig;readonly ingress:{namespace:string;limit:number;windowMs:number};readonly outbox:OutboxDispatchConfig&{enabled:boolean;pollMs:number;errorMs:number;batchSize:number};readonly permissionKeys:readonly string[]}
export function readPlansHostConfig(env:Readonly<Record<string,string|undefined>>):PlansHostConfig{
 if(env.PLANS_HOST_ENABLED!=='true'||typeof env.PLANS_HOST_CONFIG_JSON!=='string'||env.PLANS_HOST_CONFIG_JSON.length>131072)throw Error('HOST.CONFIG.DISABLED_OR_INVALID');
 let value:unknown;try{value=JSON.parse(env.PLANS_HOST_CONFIG_JSON);}catch{throw Error('HOST.CONFIG.INVALID');}
 const parsed=schema.safeParse(value);if(!parsed.success)throw Error('HOST.CONFIG.INVALID');const c=parsed.data;
 const database=validatePolicy(c.database),p=c.platform,keys=[...Object.values(p.catalog),...Object.values(p.promotions),...Object.values(p.libraries??{})];
 if(new Set(keys).size!==keys.length||new Set(p.currencies).size!==p.currencies.length||c.outbox.retryMaxMs<c.outbox.retryBaseMs||c.outbox.errorMs<c.outbox.pollMs||c.redis.commandTimeout>=database.transactionMs)throw Error('HOST.CONFIG.INVALID');
 const platform={activeUserStatus:p.activeUserStatus,activeSessionStatus:p.activeSessionStatus,platformRoleScope:p.platformRoleScope,permissions:keys};
 const leaf=(x:typeof p.catalog)=>({masterDatabase:database.masterDatabase,command:{scopeKey:p.scopeKey,createPermission:x.createPermission,replacePermission:x.replacePermission,currencies:p.currencies},query:{listPermission:x.listPermission,detailPermission:x.detailPermission},platform,redis:{namespace:c.redis.namespace,ttlMs:c.redis.leaseMs}});
 const libraries=p.libraries && {
  masterDatabase:database.masterDatabase,scopeKey:p.scopeKey,platform,
  redis:{namespace:c.redis.namespace,ttlMs:c.redis.leaseMs},
  permissions:{LIST:p.libraries.listPermission,DETAIL:p.libraries.detailPermission,CREATE:p.libraries.createPermission,REPLACE:p.libraries.replacePermission,
   READ_PLAN_DIRECTORY:p.libraries.planDirectoryPermission,READ_ORGANIZATION:p.libraries.organizationReadPermission,SEARCH_OWNER:p.libraries.ownerSearchPermission,UPDATE_STATUS:p.libraries.statusPermission,UPDATE_SETTINGS:p.libraries.settingsPermission}
 };
 return {libraries,port:c.port,database,master:c.master,redis:{url:c.redis.url,ca:c.redis.ca,commandTimeout:c.redis.commandTimeout,connectTimeout:c.redis.connectTimeout},plans:{identity:c.identity,rate:{namespace:c.redis.namespace,read:c.rate.read,write:c.rate.write},catalog:leaf(p.catalog),promotions:leaf(p.promotions)},ingress:{namespace:c.redis.namespace,limit:c.rate.preauthLimit,windowMs:c.rate.preauthWindowMs},outbox:{...c.outbox,masterDatabase:database.masterDatabase},permissionKeys:keys};
}
