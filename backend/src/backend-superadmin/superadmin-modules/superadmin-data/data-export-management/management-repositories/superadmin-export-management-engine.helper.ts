// RESPONSIBILITY: Generates real local CSV/JSON data export artifacts from PostgreSQL with atomic temp write, SHA-256 checksum, and strict UUID path guard.
// FLOW: SuperadminExportManagementStoreRepository -> engine.helper.ts -> UPLOAD_ROOT/platform/exports/<jobId>.{json|csv}

import { createHash, randomUUID } from 'node:crypto';
import { mkdir, rename, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

export interface ExportArtifactResult {
  readonly artifactRef: string;
  readonly sha256Checksum: string;
  readonly sizeBytes: number;
  readonly fileName: string;
  readonly contentType: string;
}

const EXPORT_KEY_RE = /^platform\/exports\/([0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(json|csv|xlsx|zip))$/i;

export function resolveExportRootDir(): string {
  const envRoot = process.env.UPLOAD_ROOT?.trim();
  const base = envRoot ? path.resolve(envRoot) : path.resolve(process.cwd(), 'uploads');
  return path.resolve(base, 'platform', 'exports');
}

export function resolveSafeExportPath(artifactRef: string): string {
  const match = EXPORT_KEY_RE.exec(String(artifactRef ?? '').trim());
  if (!match?.[1]) throw new Error('EXPORT.MANAGEMENT.ARTIFACT_PATH_INVALID');
  const root = resolveExportRootDir();
  const full = path.resolve(root, match[1]);
  if (!full.startsWith(`${root}${path.sep}`)) throw new Error('EXPORT.MANAGEMENT.ARTIFACT_PATH_INVALID');
  return full;
}

function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : value instanceof Date ? value.toISOString() : typeof value === 'object' ? JSON.stringify(value) : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function serializeDatasetToCsv(datasetMap: Record<string, ReadonlyArray<Record<string, unknown>>>): string {
  const sections: string[] = [];
  for (const [entity, rows] of Object.entries(datasetMap)) {
    const keys = rows.length > 0 ? Object.keys(rows[0]!) : ['status'];
    const header = ['_entity', ...keys].map(escapeCsvCell).join(',');
    const body = rows.length > 0
      ? rows.map((row) => [entity, ...keys.map((k) => row[k])].map(escapeCsvCell).join(','))
      : [[entity, 'NO_RECORDS'].map(escapeCsvCell).join(',')];
    sections.push([header, ...body].join('\n'));
  }
  return sections.join('\n\n') + '\n';
}

export function resolveExportFileMeta(format: string): { ext: 'json' | 'csv' | 'xlsx' | 'zip'; contentType: string } {
  if (format === 'JSON') return { ext: 'json', contentType: 'application/json; charset=utf-8' };
  if (format === 'XLSX') return { ext: 'xlsx', contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };
  if (format === 'ZIP') return { ext: 'zip', contentType: 'application/zip' };
  return { ext: 'csv', contentType: 'text/csv; charset=utf-8' };
}

export async function writeExportArtifactAsync(input: {
  readonly jobId: string;
  readonly format: string;
  readonly datasetMap: Record<string, ReadonlyArray<Record<string, unknown>>>;
}): Promise<ExportArtifactResult> {
  const { ext, contentType } = resolveExportFileMeta(input.format);
  const fileName = `${input.jobId}.${ext}`;
  const artifactRef = `platform/exports/${fileName}`;
  const rootDir = resolveExportRootDir();
  await mkdir(rootDir, { recursive: true, mode: 0o750 });
  const target = resolveSafeExportPath(artifactRef);
  const tmpTarget = `${target}.${process.pid}.${randomUUID()}.tmp`;
  const payload = ext === 'json'
    ? JSON.stringify({ generatedAt: new Date().toISOString(), datasets: input.datasetMap }, null, 2)
    : serializeDatasetToCsv(input.datasetMap);
  const buffer = Buffer.from(payload, 'utf8');
  const sha256Checksum = createHash('sha256').update(buffer).digest('hex');
  try {
    await writeFile(tmpTarget, buffer, { mode: 0o640 });
    await rename(tmpTarget, target);
    const info = await stat(target);
    return { artifactRef, sha256Checksum, sizeBytes: info.size, fileName, contentType };
  } catch (err) {
    await unlink(tmpTarget).catch(() => undefined);
    throw err;
  }
}
