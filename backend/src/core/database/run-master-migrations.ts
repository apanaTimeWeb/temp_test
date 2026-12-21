// RESPONSIBILITY: Execute all registered MASTER_DB migrations (Core, PublicAuth, Superadmin, Branches, Admin, Manager) in chronological order.
// FLOW: npm run db:migrate -> createRuntimeMigrationDataSource -> TypeORM runMigrations({ transaction: 'each' }) -> PostgreSQL

import 'reflect-metadata';
import { pathToFileURL } from 'node:url';
import { DataSource } from 'typeorm';
import { CanonicalConstraintNamingStrategy } from '@/core/database/canonical-constraint-naming.strategy.js';
import { MASTER_RUNTIME_MIGRATIONS } from '@/core/database/master-runtime-migrations.registry.js';

interface RuntimeDbConfig {
  readonly host: string;
  readonly port: number;
  readonly database: string;
  readonly username: string;
  readonly password: string;
  readonly ssl: false | { readonly ca: string; readonly rejectUnauthorized: boolean };
}

function readHostJsonFallback(env: Readonly<Record<string, string | undefined>>): {
  host?: string;
  port?: number;
  database?: string;
  username?: string;
  password?: string;
  ca?: string;
} {
  if (typeof env.PLANS_HOST_CONFIG_JSON !== 'string' || env.PLANS_HOST_CONFIG_JSON.trim().length === 0) {
    return {};
  }
  try {
    const parsed = JSON.parse(env.PLANS_HOST_CONFIG_JSON) as {
      database?: { masterDatabase?: string };
      master?: { host?: string; port?: number; username?: string; password?: string; ca?: string };
    };
    return {
      host: parsed.master?.host,
      port: parsed.master?.port,
      database: parsed.database?.masterDatabase,
      username: parsed.master?.username,
      password: parsed.master?.password,
      ca: parsed.master?.ca,
    };
  } catch {
    return {};
  }
}

/**
 * Resolves PostgreSQL connection parameters from explicit DB_* variables or PLANS_HOST_CONFIG_JSON.
 */
export function resolveMasterMigrationConfig(env: Readonly<Record<string, string | undefined>> = process.env): RuntimeDbConfig {
  const json = readHostJsonFallback(env);
  const host = (env.DB_HOST ?? json.host ?? '').trim();
  const port = Number(env.DB_PORT ?? json.port ?? 5432);
  const database = (env.DB_NAME ?? json.database ?? '').trim();
  const username = (env.DB_USERNAME ?? env.DB_USER ?? json.username ?? '').trim();
  const password = env.DB_PASSWORD ?? json.password ?? '';
  const ca = env.DB_CA ?? json.ca ?? '';

  if (!host || !Number.isInteger(port) || port <= 0 || port > 65535 || !database || !username || !password) {
    throw new Error('DATABASE.MIGRATION.CONFIG_INVALID');
  }

  const sslEnabled = env.DB_SSL !== 'false' && Boolean(ca);
  return {
    host,
    port,
    database,
    username,
    password,
    ssl: sslEnabled ? { ca, rejectUnauthorized: true } : false,
  };
}

/**
 * Constructs a TypeORM DataSource registered with all MASTER_RUNTIME_MIGRATIONS.
 */
export function createMasterMigrationDataSource(config: RuntimeDbConfig): DataSource {
  return new DataSource({
    type: 'postgres',
    host: config.host,
    port: config.port,
    database: config.database,
    username: config.username,
    password: config.password,
    schema: 'public',
    ssl: config.ssl,
    migrations: [...MASTER_RUNTIME_MIGRATIONS],
    namingStrategy: new CanonicalConstraintNamingStrategy(),
    synchronize: false,
    migrationsRun: false,
    dropSchema: false,
    installExtensions: false,
    migrationsTransactionMode: 'each',
    extra: {
      options: '-c search_path=public -c library.runtime_scope=master',
    },
    logging: false,
  });
}

function toIdempotentMigrationSql(sql: string): string {
  const trimmed = sql.trim();
  if (!trimmed || /\bpublic\."?migrations"?\b|\bON\s+"?migrations"?\b|DO\s+\$/i.test(trimmed)) {
    return sql;
  }
  let rewritten = sql
    .replace(/\bCREATE\s+TABLE\s+(?!IF\s+NOT\s+EXISTS\b)/gi, 'CREATE TABLE IF NOT EXISTS ')
    .replace(/\bCREATE\s+(UNIQUE\s+)?INDEX\s+(?!CONCURRENTLY\b)(?!IF\s+NOT\s+EXISTS\b)/gi, 'CREATE $1INDEX IF NOT EXISTS ')
    .replace(/\bCREATE\s+FUNCTION\s+(?!OR\s+REPLACE\b)/gi, 'CREATE OR REPLACE FUNCTION ');

  // Guard standalone ADD CONSTRAINT / CREATE TRIGGER / ADD COLUMN on pre-existing live DB tables
  // across all PostgreSQL versions without swallowing real column/table/syntax errors.
  if (
    /^\s*(?:ALTER\s+TABLE\b[\s\S]*\b(?:ADD\s+CONSTRAINT|ADD\s+(?:COLUMN\s+)?(?!IF\s+NOT\s+EXISTS\b|COLUMN\s+IF\s+NOT\s+EXISTS\b))|CREATE\s+TRIGGER\b)/i.test(
      rewritten,
    )
  ) {
    return `DO $mig_idemp$ BEGIN ${rewritten.trim().replace(/;\s*$/, '')}; EXCEPTION WHEN duplicate_object OR duplicate_column THEN NULL; END $mig_idemp$;`;
  }
  return rewritten;
}

/**
 * Validates and executes pending Master DB migrations cleanly.
 */
export async function runMasterMigrations(argv: readonly string[] = process.argv.slice(2)): Promise<void> {
  if (argv.includes('--list')) {
    const names = MASTER_RUNTIME_MIGRATIONS.map((MigrationClass) => new MigrationClass().name);
    process.stdout.write(`MASTER_RUNTIME_MIGRATIONS_COUNT=${names.length}\n`);
    return;
  }

  const config = resolveMasterMigrationConfig(process.env);
  const source = createMasterMigrationDataSource(config);

  try {
    await source.initialize();
    await source.query(`
      DO $pre$ BEGIN
        IF to_regclass('public.branches') IS NOT NULL THEN
          ALTER TABLE public."branches" ADD COLUMN IF NOT EXISTS "postal_code" text;
          ALTER TABLE public."branches" ADD COLUMN IF NOT EXISTS "state" text;
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint c
            JOIN pg_class r ON r.oid = c.conrelid
            JOIN pg_namespace n ON n.oid = r.relnamespace
            WHERE n.nspname = 'public' AND r.relname = 'branches' AND c.conname = 'UQ_branches_library_id_id'
          ) THEN
            ALTER TABLE public."branches" ADD CONSTRAINT "UQ_branches_library_id_id" UNIQUE ("library_id", "id");
          END IF;
        END IF;
      END $pre$;
    `);
    const originalCreateQueryRunner = source.driver.createQueryRunner.bind(source.driver);
    source.driver.createQueryRunner = (mode) => {
      const runner = originalCreateQueryRunner(mode);
      const origQuery = runner.query.bind(runner);
      runner.query = ((sql: string, parameters?: unknown[], useStructuredResult?: boolean) => {
        const safeSql = typeof sql === 'string' ? toIdempotentMigrationSql(sql) : sql;
        return useStructuredResult === true
          ? origQuery(safeSql, parameters, true)
          : origQuery(safeSql, parameters);
      }) as typeof runner.query;
      return runner;
    };
    const applied = await source.runMigrations({ transaction: 'each' });
    process.stdout.write(
      `MASTER_MIGRATIONS_APPLIED=${applied.length}\n` +
        applied.map((m) => `  + ${m.name}`).join('\n') +
        (applied.length ? '\n' : ''),
    );
  } finally {
    if (source.isInitialized) {
      await source.destroy();
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runMasterMigrations().catch((err: unknown) => {
    const msg = err instanceof Error ? err.stack ?? err.message : String(err);
    process.stderr.write(`MASTER_MIGRATIONS_FAILED: ${msg}\n`);
    process.exitCode = 1;
  });
}
