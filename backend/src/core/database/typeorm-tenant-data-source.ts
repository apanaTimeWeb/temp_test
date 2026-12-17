// RESPONSIBILITY: Construct tenant PostgreSQL DataSource for a trusted registry record, not HTTP input.
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { validatePolicy,invariant,databaseName,uuid,type DatabasePolicy } from '@/core/database/database-policy.js';
import { TENANT_ENTITIES,TENANT_MIGRATIONS } from '@/core/database/tenant-schema.registry.js';
import { CanonicalConstraintNamingStrategy } from '@/core/database/canonical-constraint-naming.strategy.js';
import type { TenantRecord } from '@/core/database/tenant-registry.js';
import type { MasterConnectionSettings } from '@/core/database/typeorm-master-data-source.js';
export function createTenantDataSource(policyInput:DatabasePolicy,record:Readonly<TenantRecord>,connection:MasterConnectionSettings):DataSource {
  const p=validatePolicy(policyInput);
  invariant(uuid(record.libraryId)&&databaseName(record.databaseIdentifier)&&record.databaseIdentifier!==p.masterDatabase,'TENANT.REGISTRY.INVALID');
  invariant(record.status==='MIGRATING'||record.status==='VERIFYING'||(record.status==='ACTIVE'&&record.schemaVersion===p.schemaVersion),'TENANT.REGISTRY.NOT_READY');
  const sslDisabled=process.env.DB_SSL==='false';
  invariant(typeof connection.host==='string'&&connection.host.length>0&&Number.isInteger(connection.port)&&connection.port>0&&connection.port<=65535&&Boolean(connection.username&&connection.password&&(sslDisabled||connection.ca)),'DATABASE.CONFIG.INVALID');
  return new DataSource({type:'postgres',database:record.databaseIdentifier,schema:'public',host:connection.host,port:connection.port,username:connection.username,password:connection.password,ssl:sslDisabled?false:{ca:connection.ca,rejectUnauthorized:true},entities:TENANT_ENTITIES,migrations:TENANT_MIGRATIONS,namingStrategy:new CanonicalConstraintNamingStrategy(),synchronize:false,migrationsRun:false,migrationsTableName:'migrations',dropSchema:false,installExtensions:false,migrationsTransactionMode:'all',poolSize:p.tenantPool,extra:{max:p.tenantPool,options:'-c search_path=public -c library.tenant_database='+record.databaseIdentifier+' -c library.master_database='+p.masterDatabase+' -c library.tenant_id='+record.libraryId,connectionTimeoutMillis:p.acquireMs,idleTimeoutMillis:p.idleMs,statement_timeout:p.statementMs,idle_in_transaction_session_timeout:p.transactionMs},logging:false});
}
