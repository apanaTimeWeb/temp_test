// RESPONSIBILITY: Verifies local custom-format .dump backup artifacts with streaming SHA-256 and pg_restore --list (no shell, strict UUID guard).
// FLOW: SuperadminRestoreOperationsStoreRepository -> engine.helper.ts -> UPLOAD_ROOT/platform/backups/<id>.dump

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import {
  SuperadminRestoreOperationsInternalException,
  SuperadminRestoreOperationsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-exceptions/superadmin-restore-operations-exceptions.js';
import {
  resolveBackupRootDir,
  resolvePgRestoreBinary,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-restore-operations/operations-repositories/superadmin-restore-operations-pg-env.helper.js';

const execFileAsync = promisify(execFile);
const DUMP_KEY_RE = /^platform\/backups\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:dump(?:\.enc)?|jsonl(?:\.enc)?))$/i;

export interface DumpArchiveVerificationResult {
  readonly checksumMatch: boolean;
  readonly actualSha256: string;
  readonly sizeBytes: number;
  readonly entryCount: number;
  readonly tableEntries: number;
  readonly durationSeconds: number;
}

export function resolveSafeBackupPath(storageLocation: string): string {
  const match = DUMP_KEY_RE.exec(String(storageLocation ?? '').trim());
  if (!match?.[1]) throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.BACKUP_PATH_INVALID', 'Backup storage path is invalid.');
  const root = resolveBackupRootDir();
  const full = path.resolve(root, match[1]);
  if (!full.startsWith(`${root}${path.sep}`)) throw new SuperadminRestoreOperationsValidationException('RESTORE.OPERATIONS.BACKUP_PATH_INVALID', 'Backup storage path escapes backup root.');
  return full;
}

async function computeFileSha256(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve(hash.digest('hex')));
  });
}

export async function verifySnapshotDumpAsync(
  storageLocation: string,
  expectedSha256: string | null,
): Promise<DumpArchiveVerificationResult> {
  const startMs = performance.now();
  const filePath = resolveSafeBackupPath(storageLocation);
  const info = await stat(filePath);
  const actualSha256 = await computeFileSha256(filePath);
  const checksumMatch = Boolean(expectedSha256 && actualSha256.toLowerCase() === expectedSha256.trim().toLowerCase());
  const isRawDump = filePath.toLowerCase().endsWith('.dump');
  if (!isRawDump) {
    return {
      checksumMatch,
      actualSha256,
      sizeBytes: info.size,
      entryCount: info.size > 0 ? 1 : 0,
      tableEntries: 0,
      durationSeconds: Math.max(1, Math.round((performance.now() - startMs) / 1000)),
    };
  }
  const pgRestore = resolvePgRestoreBinary();
  if (!pgRestore) throw new SuperadminRestoreOperationsInternalException('RESTORE.OPERATIONS.PG_RESTORE_MISSING', 'pg_restore binary is unavailable.');
  const { stdout } = await execFileAsync(pgRestore, ['--list', filePath], { timeout: 60_000, maxBuffer: 10 * 1024 * 1024 });
  const lines = stdout.split(/\r?\n/).filter((line) => line.trim() && !line.startsWith(';'));
  const tableEntries = lines.filter((line) => /\bTABLE\b/i.test(line) && !/\bTABLE DATA\b/i.test(line)).length;
  return {
    checksumMatch,
    actualSha256,
    sizeBytes: info.size,
    entryCount: lines.length,
    tableEntries,
    durationSeconds: Math.max(1, Math.round((performance.now() - startMs) / 1000)),
  };
}
