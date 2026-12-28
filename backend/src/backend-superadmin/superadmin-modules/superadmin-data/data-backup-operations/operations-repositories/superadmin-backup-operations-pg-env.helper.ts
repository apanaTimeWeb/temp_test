// RESPONSIBILITY: Resolves local backup directory, PostgreSQL CLI binaries, and connection env for backup-operations (WET module-local helper).
// FLOW: superadmin-backup-operations-engine.helper.ts -> OS paths & env

import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

export interface PgConnectionConfig {
  readonly host: string;
  readonly port: string;
  readonly database: string;
  readonly username: string;
  readonly password: string;
}

export function resolveBackupRootDir(): string {
  const envRoot = process.env.UPLOAD_ROOT?.trim();
  const base = envRoot ? path.resolve(envRoot) : path.resolve(process.cwd(), 'uploads');
  return path.resolve(base, 'platform', 'backups');
}

export function resolvePgBinary(tool: 'pg_dump' | 'pg_restore' | 'psql'): string | null {
  const envOverride =
    tool === 'pg_dump'
      ? process.env.PG_DUMP_PATH?.trim()
      : tool === 'pg_restore'
        ? process.env.PG_RESTORE_PATH?.trim()
        : process.env.PSQL_PATH?.trim();
  if (envOverride && existsSync(envOverride)) return envOverride;
  const exe = process.platform === 'win32' ? `${tool}.exe` : tool;
  const candidates: string[] = [];
  if (process.platform === 'win32') {
    const pgBase = 'C:\\Program Files\\PostgreSQL';
    if (existsSync(pgBase)) {
      const versions = readdirSync(pgBase)
        .filter((d) => /^\d+/.test(d))
        .sort((a, b) => Number.parseFloat(b) - Number.parseFloat(a));
      for (const ver of versions) candidates.push(path.join(pgBase, ver, 'bin', exe));
    }
  } else {
    candidates.push(`/usr/bin/${exe}`, `/usr/local/bin/${exe}`);
    if (existsSync('/usr/lib/postgresql')) {
      const versions = readdirSync('/usr/lib/postgresql')
        .filter((d) => /^\d+/.test(d))
        .sort((a, b) => Number.parseFloat(b) - Number.parseFloat(a));
      for (const ver of versions) candidates.push(`/usr/lib/postgresql/${ver}/bin/${exe}`);
    }
  }
  const pathDirs = (process.env.PATH ?? '').split(path.delimiter).filter(Boolean);
  for (const dir of pathDirs) candidates.push(path.join(dir, exe));
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

export function resolvePgConnectionFromEnv(): PgConnectionConfig {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (rawUrl) {
    const parsed = new URL(rawUrl);
    return {
      host: parsed.hostname || '127.0.0.1',
      port: parsed.port || '5432',
      database: parsed.pathname.replace(/^\//, ''),
      username: decodeURIComponent(parsed.username || 'postgres'),
      password: decodeURIComponent(parsed.password || ''),
    };
  }
  return {
    host: process.env.DB_HOST?.trim() || '127.0.0.1',
    port: process.env.DB_PORT?.trim() || '5432',
    database: process.env.DB_NAME?.trim() || process.env.POSTGRES_DB?.trim() || '',
    username: process.env.DB_USER?.trim() || process.env.POSTGRES_USER?.trim() || 'postgres',
    password: process.env.DB_PASSWORD ?? process.env.POSTGRES_PASSWORD ?? '',
  };
}
