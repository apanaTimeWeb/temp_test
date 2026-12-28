// RESPONSIBILITY: Executes local pg_dump custom-format backups, SHA-256 checksums, and pg_restore --list integrity verification via execFile (no shell).
// FLOW: SuperadminBackupOperationsStoreRepository -> engine.helper.ts -> UPLOAD_ROOT/platform/backups/<id>.dump

import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { DataSource } from 'typeorm';

import {
  encryptBinaryPayload,
  resolveVaultKey,
} from '@/core/security/core-secret-vault.helper.js';

import {
  resolveBackupRootDir,
  resolvePgBinary,
  resolvePgConnectionFromEnv,
} from '@/backend-superadmin/superadmin-modules/superadmin-data/data-backup-operations/operations-repositories/superadmin-backup-operations-pg-env.helper.js';

export { resolveBackupRootDir, resolvePgBinary, resolvePgConnectionFromEnv };

const execFileAsync = promisify(execFile);
const DUMP_KEY_RE = /^platform\/backups\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:dump|dump\.enc|jsonl|jsonl\.enc))$/i;
const UUID_SAFE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TENANT_SNAPSHOT_TABLES = [
  'branches',
  'admin_shifts',
  'admin_seats',
  'admin_lockers',
  'admin_membership_plans',
  'admin_coupons',
  'admin_members',
  'admin_payments',
  'admin_security_deposits',
  'admin_refunds',
  'admin_expenses',
  'admin_staff',
  'admin_staff_payrolls',
  'manager_member_subscriptions',
  'manager_fines',
  'manager_payment_promises',
  'manager_member_attendances',
  'ledger_entries',
] as const;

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
  const backupKey = resolveVaultKey(process.env, ['BACKUP_ENCRYPTION_KEY']);
  if (options?.scope !== 'FULL_PLATFORM') {
    const libraryId = options?.libraryId?.trim() ?? '';
    if (!UUID_SAFE_RE.test(libraryId)) {
      throw new Error('BACKUP.OPERATIONS.TENANT_LIBRARY_ID_REQUIRED');
    }
    const cfg = resolvePgConnectionFromEnv();
    if (!cfg.database) throw new Error('BACKUP.OPERATIONS.DB_CONFIG_MISSING');
    const startMs = performance.now();
    const rootDir = resolveBackupRootDir();
    await mkdir(rootDir, { recursive: true, mode: 0o750 });
    const lines: string[] = [JSON.stringify({ type: 'MANIFEST', backupId, libraryId, createdAt: new Date().toISOString(), tables: TENANT_SNAPSHOT_TABLES })];
    let tableCount = 0;
    const ds = new DataSource({
      type: 'postgres',
      host: cfg.host,
      port: Number(cfg.port || 5432),
      username: cfg.username,
      password: cfg.password,
      database: cfg.database,
      synchronize: false,
      migrationsRun: false,
    });
    await ds.initialize();
    try {
      for (const tbl of TENANT_SNAPSHOT_TABLES) {
        const rows = (await ds.query(
          `SELECT COALESCE(json_agg(to_jsonb(t))::text, '[]') AS rows_json FROM public."${tbl}" AS t WHERE t.library_id = $1::uuid`,
          [libraryId],
        ).catch(() => [{ rows_json: '[]' }])) as Array<{ rows_json?: string }>;
        const payload = rows[0]?.rows_json ?? '[]';
        lines.push(JSON.stringify({ type: 'TABLE', table: tbl, rowsJson: payload }));
        tableCount += 1;
      }
    } finally {
      await ds.destroy().catch(() => undefined);
    }
    const rawBuf = Buffer.from(lines.join('\n') + '\n', 'utf8');
    const finalBuf = backupKey ? encryptBinaryPayload(rawBuf, backupKey) : rawBuf;
    const storageLocation = backupKey ? `platform/backups/${backupId}.jsonl.enc` : `platform/backups/${backupId}.jsonl`;
    const target = resolveSafeBackupPath(storageLocation);
    const tmpTarget = `${target}.${process.pid}.${randomUUID()}.tmp`;
    await writeFile(tmpTarget, finalBuf, { mode: 0o600 });
    await rename(tmpTarget, target);
    const info = await stat(target);
    const sha256Checksum = await computeFileSha256(target);
    return {
      storageLocation,
      sizeBytes: info.size,
      sha256Checksum,
      durationSeconds: Math.max(1, Math.round((performance.now() - startMs) / 1000)),
      dumpEntryCount: tableCount,
    };
  }
  const pgDump = resolvePgBinary('pg_dump');
  if (!pgDump) throw new Error('BACKUP.OPERATIONS.PG_DUMP_MISSING');
  const cfg = resolvePgConnectionFromEnv();
  if (!cfg.database) throw new Error('BACKUP.OPERATIONS.DB_CONFIG_MISSING');
  const startMs = performance.now();
  const rootDir = resolveBackupRootDir();
  await mkdir(rootDir, { recursive: true, mode: 0o750 });
  const rawStorageLocation = `platform/backups/${backupId}.dump`;
  const rawTarget = resolveSafeBackupPath(rawStorageLocation);
  const tmpTarget = `${rawTarget}.${process.pid}.${randomUUID()}.tmp`;
  const args = ['-h', cfg.host, '-p', cfg.port, '-U', cfg.username, '-d', cfg.database, '--format=custom', '--no-owner', '--no-privileges', '-f', tmpTarget];
  try {
    await execFileAsync(pgDump, args, { timeout: 120_000, env: { ...process.env, PGPASSWORD: cfg.password } });
    await rename(tmpTarget, rawTarget);
    const verified = await verifyDumpArchiveAsync(rawStorageLocation, await computeFileSha256(rawTarget));
    if (backupKey) {
      const encLocation = `platform/backups/${backupId}.dump.enc`;
      const encTarget = resolveSafeBackupPath(encLocation);
      const rawBytes = await readFile(rawTarget);
      await writeFile(encTarget, encryptBinaryPayload(rawBytes, backupKey), { mode: 0o600 });
      await unlink(rawTarget).catch(() => undefined);
      const info = await stat(encTarget);
      const sha256Checksum = await computeFileSha256(encTarget);
      return {
        storageLocation: encLocation,
        sizeBytes: info.size,
        sha256Checksum,
        durationSeconds: Math.max(1, Math.round((performance.now() - startMs) / 1000)),
        dumpEntryCount: verified.tableEntries || verified.entryCount,
      };
    }
    const info = await stat(rawTarget);
    const sha256Checksum = await computeFileSha256(rawTarget);
    return {
      storageLocation: rawStorageLocation,
      sizeBytes: info.size,
      sha256Checksum,
      durationSeconds: Math.max(1, Math.round((performance.now() - startMs) / 1000)),
      dumpEntryCount: verified.tableEntries || verified.entryCount,
    };
  } catch (err) {
    await unlink(tmpTarget).catch(() => undefined);
    throw err;
  }
}
