// RESPONSIBILITY: Resolves local backup path and pg_restore binary for restore-operations verification (WET module-local helper).
// FLOW: superadmin-restore-operations-engine.helper.ts -> OS paths

import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

export function resolveBackupRootDir(): string {
  const envRoot = process.env.UPLOAD_ROOT?.trim();
  const base = envRoot ? path.resolve(envRoot) : path.resolve(process.cwd(), 'uploads');
  return path.resolve(base, 'platform', 'backups');
}

export function resolvePgRestoreBinary(): string | null {
  const envOverride = process.env.PG_RESTORE_PATH?.trim();
  if (envOverride && existsSync(envOverride)) return envOverride;
  const exe = process.platform === 'win32' ? 'pg_restore.exe' : 'pg_restore';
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
