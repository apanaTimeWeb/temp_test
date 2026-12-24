// RESPONSIBILITY: Writes, reads, verifies, and removes durable local import staging artifacts under UPLOAD_ROOT/platform/imports/<batchId>.json.
// FLOW: SuperadminImportMigrationStoreRepository -> artifact.helper.ts -> local disk

import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const IMPORT_KEY_RE = /^platform\/imports\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.json)$/i;

export interface StagedImportArtifact {
  readonly batchId: string;
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly entityType: string;
  readonly duplicateStrategy: string;
  readonly stagedAt: string;
  readonly rowCount: number;
  readonly rows: readonly Record<string, unknown>[];
}

export function resolveImportRootDir(): string {
  const envRoot = process.env.UPLOAD_ROOT?.trim();
  const base = envRoot ? path.resolve(envRoot) : path.resolve(process.cwd(), 'uploads');
  return path.resolve(base, 'platform', 'imports');
}

export function resolveSafeImportPath(artifactRef: string): string {
  const match = IMPORT_KEY_RE.exec(String(artifactRef ?? '').trim());
  if (!match?.[1]) throw new Error('IMPORT.MIGRATION.ARTIFACT_PATH_INVALID');
  const root = resolveImportRootDir();
  const full = path.resolve(root, match[1]);
  if (!full.startsWith(`${root}${path.sep}`)) throw new Error('IMPORT.MIGRATION.ARTIFACT_PATH_INVALID');
  return full;
}

export async function writeImportStageArtifactAsync(input: {
  readonly batchId: string;
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly entityType: string;
  readonly duplicateStrategy: string;
  readonly rows: readonly Record<string, unknown>[];
}): Promise<{ artifactRef: string; sha256Checksum: string; sizeBytes: number }> {
  const artifactRef = `platform/imports/${input.batchId}.json`;
  const rootDir = resolveImportRootDir();
  await mkdir(rootDir, { recursive: true, mode: 0o750 });
  const target = resolveSafeImportPath(artifactRef);
  const tmpTarget = `${target}.${process.pid}.${randomUUID()}.tmp`;
  const payload = JSON.stringify({
    batchId: input.batchId,
    libraryId: input.libraryId,
    branchId: input.branchId,
    entityType: input.entityType,
    duplicateStrategy: input.duplicateStrategy,
    stagedAt: new Date().toISOString(),
    rowCount: input.rows.length,
    rows: input.rows,
  } satisfies StagedImportArtifact);
  const buffer = Buffer.from(payload, 'utf8');
  const sha256Checksum = createHash('sha256').update(buffer).digest('hex');
  try {
    await writeFile(tmpTarget, buffer, { mode: 0o640 });
    await rename(tmpTarget, target);
    const info = await stat(target);
    return { artifactRef, sha256Checksum, sizeBytes: info.size };
  } catch (err) {
    await unlink(tmpTarget).catch(() => undefined);
    throw err;
  }
}

export async function readImportStageArtifactAsync(artifactRef: string): Promise<StagedImportArtifact> {
  const target = resolveSafeImportPath(artifactRef);
  const raw = await readFile(target, 'utf8');
  const parsed = JSON.parse(raw) as Partial<StagedImportArtifact>;
  if (!parsed || !Array.isArray(parsed.rows)) {
    throw new Error('IMPORT.MIGRATION.ARTIFACT_CORRUPT');
  }
  return {
    batchId: String(parsed.batchId ?? ''),
    libraryId: String(parsed.libraryId ?? ''),
    branchId: parsed.branchId ? String(parsed.branchId) : null,
    entityType: String(parsed.entityType ?? ''),
    duplicateStrategy: String(parsed.duplicateStrategy ?? 'SKIP'),
    stagedAt: String(parsed.stagedAt ?? ''),
    rowCount: parsed.rows.length,
    rows: parsed.rows as Record<string, unknown>[],
  };
}

export async function removeImportStageArtifactAsync(batchId: string): Promise<void> {
  try {
    const full = resolveSafeImportPath(`platform/imports/${batchId}.json`);
    await unlink(full);
  } catch {
    // Missing artifact during rollback is safe to ignore.
  }
}
