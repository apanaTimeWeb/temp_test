// RESPONSIBILITY: Construct a MASTER_DB TypeORM DataSource; no implicit initialization, DDL or credentials.
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { validatePolicy, invariant, type DatabasePolicy } from '@/core/database/database-policy.js';
import { MASTER_CORE_ENTITIES, MASTER_CORE_MIGRATIONS } from '@/core/database/master-schema.registry.js';
import { MASTER_PUBLIC_AUTH_ENTITIES, MASTER_PUBLIC_AUTH_MIGRATIONS } from '@/core/database/master-public-auth-schema.registry.js';
import { MASTER_SUPERADMIN_ENTITIES, MASTER_SUPERADMIN_MIGRATIONS } from '@/core/database/master-superadmin-schema.registry.js';
import { CanonicalConstraintNamingStrategy } from '@/core/database/canonical-constraint-naming.strategy.js';

export interface MasterConnectionSettings {
  host: string;
  port: number;
  username: string;
  password: string;
  ca: string;
}
export function createMasterDataSource(policyInput: DatabasePolicy, connection: MasterConnectionSettings): DataSource {
  const policy = validatePolicy(policyInput);
  invariant(typeof connection.host === 'string' && connection.host.length > 0, 'DATABASE.CONFIG.HOST_INVALID');
  invariant(Number.isInteger(connection.port) && connection.port > 0 && connection.port <= 65535, 'DATABASE.CONFIG.PORT_INVALID');
  invariant(Boolean(connection.username && connection.password && (process.env.DB_SSL === 'false' || connection.ca)), 'DATABASE.CONFIG.SECRET_REQUIRED');
  return new DataSource({
    type: 'postgres', database: policy.masterDatabase, schema: 'public',
    host: connection.host, port: connection.port, username: connection.username, password: connection.password,
    ssl: process.env.DB_SSL === 'false' ? false : { ca: connection.ca, rejectUnauthorized: true },
    entities: [...MASTER_CORE_ENTITIES,...MASTER_PUBLIC_AUTH_ENTITIES,...MASTER_SUPERADMIN_ENTITIES],
    migrations: [...MASTER_CORE_MIGRATIONS,...MASTER_PUBLIC_AUTH_MIGRATIONS,...MASTER_SUPERADMIN_MIGRATIONS],
    namingStrategy: new CanonicalConstraintNamingStrategy(),
    synchronize: false, migrationsRun: false, dropSchema: false,
    installExtensions: false, migrationsTransactionMode: 'all',
    poolSize: policy.masterPool,
    extra: {
      max: policy.masterPool, options: '-c search_path=public', connectionTimeoutMillis: policy.acquireMs,
      idleTimeoutMillis: policy.idleMs, statement_timeout: policy.statementMs,
      idle_in_transaction_session_timeout: policy.transactionMs
    },
    logging: false
  });
}
