// RESPONSIBILITY: Resolves PostgreSQL CLI binaries (pg_dump/pg_restore) and env-based connection config without hardcoded credentials or shell strings.
// FLOW: backup-engine.helper.ts -> pg-env.helper.ts

import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

export interface PgBackupConnectionConfig {
  readonly host: string;
  readonly port: string;
  readonly database: string;
  readonly username: string;
  readonly password: string;
}

export function resolveBackupRootDir(): string {
  const configured = process.env.UPLOAD_ROOT?.trim();
  const base = configured ? path.resolve(configured) : path.resolve(process.cwd(), 'uploads');
  return path.resolve(base, 'platform', 'backups');
}

export function resolvePgBinary(tool: 'pg_dump' | 'pg_restore'): string | null {
  const exe = process.platform === 'win32' ? `${tool}.exe` : tool;
  const envBin = process.env.PG_BIN_DIR?.trim();
  if (envBin && existsSync(path.join(envBin, exe))) return path.join(envBin, exe);
  for (const dir of (process.env.PATH ?? '').split(path.delimiter).filter(Boolean)) {
    const candidate = path.join(dir, exe);
    if (existsSync(candidate)) return candidate;
  }
  const fixedDirs = ['/usr/bin', '/usr/local/bin', '/opt/homebrew/bin'];
  if (process.platform === 'win32' && existsSync('C:\\Program Files\\PostgreSQL')) {
    const vers = readdirSync('C:\\Program Files\\PostgreSQL').sort((a, b) => Number(b) - Number(a));
    for (const v of vers) fixedDirs.push(path.join('C:\\Program Files\\PostgreSQL', v, 'bin'));
  } else if (existsSync('/usr/lib/postgresql')) {
    const vers = readdirSync('/usr/lib/postgresql').sort((a, b) => Number(b) - Number(a));
    for (const v of vers) fixedDirs.push(path.join('/usr/lib/postgresql', v, 'bin'));
  }
  for (const dir of fixedDirs) {
    const candidate = path.join(dir, exe);
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

export function resolvePgConnectionFromEnv(): PgBackupConnectionConfig {
  const rawUrl = process.env.DATABASE_URL?.trim();
  if (rawUrl) {
    const parsed = new URL(rawUrl);
    return {
      host: parsed.hostname || '127.0.0.1',
      port: parsed.port || '5432',
      database: decodeURIComponent(parsed.pathname.replace(/^\//, '')),
      username: decodeURIComponent(parsed.username || 'postgres'),
      password: decodeURIComponent(parsed.password || ''),
    };
  }
  return {
    host: process.env.DB_HOST?.trim() || '127.0.0.1',
    port: process.env.DB_PORT?.trim() || '5432',
    database: process.env.DB_NAME?.trim() || process.env.MASTER_DB_NAME?.trim() || '',
    username: process.env.DB_USERNAME?.trim() || process.env.DB_USER?.trim() || 'postgres',
    password: process.env.DB_PASSWORD ?? '',
  };
}
