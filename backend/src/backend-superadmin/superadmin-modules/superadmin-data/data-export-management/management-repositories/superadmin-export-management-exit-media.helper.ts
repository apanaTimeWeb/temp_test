// RESPONSIBILITY: Safe UPLOAD_ROOT media bundler and streaming SHA-256 helper for exit handover ZIP archives.
// FLOW: bundle.helper.ts -> exit-media.helper.ts -> ZipArchive entries

import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, stat } from 'node:fs/promises';
import path from 'node:path';

import type { Archiver } from 'archiver';

import type { ExitMediaRef } from '@/backend-superadmin/superadmin-modules/superadmin-data/data-export-management/management-repositories/superadmin-export-management-exit-meta-queries.helper.js';

export function resolveSafeUploadFile(storageKey: string): string | null {
  const trimmed = String(storageKey ?? '').trim();
  if (!trimmed || trimmed.includes('..') || path.isAbsolute(trimmed)) return null;
  const uploadRoot = path.resolve(process.env.UPLOAD_ROOT?.trim() || path.resolve(process.cwd(), 'uploads'));
  const candidate = path.resolve(uploadRoot, trimmed);
  if (!candidate.startsWith(`${uploadRoot}${path.sep}`)) return null;
  return candidate;
}

export async function appendMediaToArchive(
  archive: Archiver,
  mediaRefs: readonly ExitMediaRef[],
): Promise<{ added: number; missing: string[] }> {
  let added = 0;
  const missing: string[] = [];
  const seen = new Set<string>();
  for (const ref of mediaRefs) {
    if (seen.has(ref.archiveName)) continue;
    seen.add(ref.archiveName);
    const full = resolveSafeUploadFile(ref.storageKey);
    if (!full) {
      missing.push(`${ref.archiveName} (invalid key)`);
      continue;
    }
    try {
      const st = await lstat(full);
      if (st.isFile() && !st.isSymbolicLink()) {
        archive.file(full, { name: ref.archiveName });
        added += 1;
      } else {
        missing.push(st.isSymbolicLink() ? `${ref.archiveName} (symlink skipped)` : ref.archiveName);
      }
    } catch {
      missing.push(ref.archiveName);
    }
  }
  return { added, missing };
}

export async function computeFileSha256(filePath: string): Promise<{ sha256: string; sizeBytes: number }> {
  const hash = createHash('sha256');
  await new Promise<void>((resolve, reject) => {
    const stream = createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('error', reject);
    stream.on('end', () => resolve());
  });
  const info = await stat(filePath);
  return { sha256: hash.digest('hex'), sizeBytes: info.size };
}
