// RESPONSIBILITY: Executes local pg_dump custom-format backups, SHA-256 checksums, and pg_restore --list integrity verification via execFile (no shell).
// FLOW: SuperadminBackupOperationsStoreRepository -> engine.helper.ts -> UPLOAD_ROOT/platform/backups/<id>.dump

import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rename, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import {
  resolveBackupRootDir,
  resolvePgBinary,
  resolvePgConnectionFromEnv,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-pg-env.helper.js';

export { resolveBackupRootDir, resolvePgBinary, resolvePgConnectionFromEnv };

const execFileAsync = promisify(execFile);
const DUMP_KEY_RE = /^platform\/backups\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.dump)$/i;

export interface LocalBackupArtifactResult {
  readonly storageLocation: string;
  readonly sizeBytes: number;
  readonly sha256Checksum: string;
  readonly durationSeconds: number;
  readonly dumpEntryCount: number;
}

export async function computeFileSha256(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

export function resolveSafeBackupPath(storageLocation: string): string {
  const match = DUMP_KEY_RE.exec(String(storageLocation ?? '').trim());
  if (!match?.[1]) throw new Error('BACKUP.OPERATIONS.BACKUP_PATH_INVALID');
  const root = resolveBackupRootDir();
  const full = path.resolve(root, match[1]);
  if (!full.startsWith(`${root}${path.sep}`)) throw new Error('BACKUP.OPERATIONS.BACKUP_PATH_INVALID');
  return full;
}

export async function verifyDumpArchiveAsync(
  storageLocation: string,
  expectedSha256: string | null,
): Promise<{ checksumMatch: boolean; actualSha256: string; entryCount: number; tableEntries: number }> {
  const pgRestore = resolvePgBinary('pg_restore');
  if (!pgRestore) throw new Error('BACKUP.OPERATIONS.PG_RESTORE_MISSING');
  const filePath = resolveSafeBackupPath(storageLocation);
  const actualSha256 = await computeFileSha256(filePath);
  const checksumMatch = Boolean(expectedSha256 && actualSha256.toLowerCase() === expectedSha256.trim().toLowerCase());
  const { stdout } = await execFileAsync(pgRestore, ['--list', filePath], { timeout: 60_000, maxBuffer: 10 * 1024 * 1024 });
  const lines = stdout.split(/\r?\n/).filter((line) => line.trim() && !line.startsWith(';'));
  const tableEntries = lines.filter((line) => /\bTABLE\b/i.test(line) && !/\bTABLE DATA\b/i.test(line)).length;
  return { checksumMatch, actualSha256, entryCount: lines.length, tableEntries };
}

export interface LocalBackupDumpOptions {
  readonly scope?: string | null;
  readonly libraryId?: string | null;
}

export async function executeLocalPgDumpAsync(
  backupId: string,
  options?: LocalBackupDumpOptions,
): Promise<LocalBackupArtifactResult> {
  if (options?.scope !== 'FULL_PLATFORM') {
    throw new Error('BACKUP.OPERATIONS.TENANT_SNAPSHOT_NOT_IMPLEMENTED');
  }
  const pgDump = resolvePgBinary('pg_dump');
  if (!pgDump) throw new Error('BACKUP.OPERATIONS.PG_DUMP_MISSING');
  const cfg = resolvePgConnectionFromEnv();
  if (!cfg.database) throw new Error('BACKUP.OPERATIONS.DB_CONFIG_MISSING');
  const startMs = performance.now();
  const rootDir = resolveBackupRootDir();
  await mkdir(rootDir, { recursive: true, mode: 0o750 });
  const storageLocation = `platform/backups/${backupId}.dump`;
  const target = resolveSafeBackupPath(storageLocation);
  const tmpTarget = `${target}.${process.pid}.${randomUUID()}.tmp`;
  const args = ['-h', cfg.host, '-p', cfg.port, '-U', cfg.username, '-d', cfg.database, '--format=custom', '--no-owner', '--no-privileges', '-f', tmpTarget];
  try {
    await execFileAsync(pgDump, args, { timeout: 120_000, env: { ...process.env, PGPASSWORD: cfg.password } });
    await rename(tmpTarget, target);
    const info = await stat(target);
    const sha256Checksum = await computeFileSha256(target);
    const verified = await verifyDumpArchiveAsync(storageLocation, sha256Checksum);
    return {
      storageLocation, sizeBytes: info.size, sha256Checksum,
      durationSeconds: Math.max(1, Math.round((performance.now() - startMs) / 1000)),
      dumpEntryCount: verified.tableEntries || verified.entryCount,
    };
  } catch (err) {
    await unlink(tmpTarget).catch(() => undefined);
    throw err;
  }
}
