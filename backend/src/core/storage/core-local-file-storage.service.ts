// RESPONSIBILITY: Zero-business local disk file storage helper with auto-created tenant/platform folders, magic-byte validation, and traversal guards.
// FLOW: Owning backend controllers/helpers -> core-local-file-storage.service.ts -> UPLOAD_ROOT (default: backend/uploads/)

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const IMAGE_KEY_REGEX = /^[0-9a-f-]{36}\.(png|jpg|webp)$/i;
const DOC_KEY_REGEX = /^[0-9a-f-]{36}\.(png|jpg|webp|pdf)$/i;

export type PlatformStorageCategory = 'avatars' | 'branding';
export type LibraryStorageCategory = 'branding' | 'members/photos' | 'members/kyc' | 'staff/photos' | 'support' | 'exports';

export interface DetectedUploadType {
  readonly mime: string;
  readonly ext: 'png' | 'jpg' | 'webp' | 'pdf';
}

export interface StoredFileMeta {
  readonly storageKey: string;
  readonly sizeBytes: number;
}

const IMAGE_MAGIC: ReadonlyArray<DetectedUploadType & { readonly match: (buf: Buffer) => boolean }> = [
  {
    mime: 'image/png',
    ext: 'png',
    match: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
      b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a,
  },
  {
    mime: 'image/jpeg',
    ext: 'jpg',
    match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    mime: 'image/webp',
    ext: 'webp',
    match: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString('ascii') === 'RIFF' &&
      b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

const PDF_MAGIC: DetectedUploadType & { readonly match: (buf: Buffer) => boolean } = {
  mime: 'application/pdf',
  ext: 'pdf',
  match: (b) => b.length >= 5 && b.subarray(0, 5).toString('ascii') === '%PDF-',
};

/** Resolves upload root (optional UPLOAD_ROOT override; defaults to backend/uploads/ without needing .env). */
export function resolveUploadRoot(customRoot?: string): string {
  const configured = customRoot?.trim() || process.env.UPLOAD_ROOT?.trim();
  return configured ? path.resolve(configured) : path.resolve(process.cwd(), 'uploads');
}

export function resolvePlatformStorageDir(category: PlatformStorageCategory, customRoot?: string): string {
  return path.resolve(resolveUploadRoot(customRoot), 'platform', category);
}

export function resolveLibraryStorageDir(
  libraryId: string,
  category: LibraryStorageCategory,
  customRoot?: string,
): string {
  const cleanId = libraryId.trim();
  if (!UUID_REGEX.test(cleanId)) {
    throw new Error('STORAGE.LIBRARY_ID.INVALID');
  }
  const root = resolveUploadRoot(customRoot);
  const resolved = path.resolve(root, 'libraries', cleanId, ...category.split('/'));
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new Error('STORAGE.PATH.INVALID');
  }
  return resolved;
}

export function detectAllowedFileMagic(buffer: Buffer, allowPdf = false): DetectedUploadType | null {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return null;
  const candidates = allowPdf ? [...IMAGE_MAGIC, PDF_MAGIC] : IMAGE_MAGIC;
  const hit = candidates.find((entry) => entry.match(buffer));
  return hit ? { mime: hit.mime, ext: hit.ext } : null;
}

export function resolveSafeStoragePath(dir: string, storageKey: string, allowPdf = false): string {
  const cleanKey = path.basename(String(storageKey || ''));
  const pattern = allowPdf ? DOC_KEY_REGEX : IMAGE_KEY_REGEX;
  if (!pattern.test(cleanKey) || cleanKey !== storageKey) {
    throw new Error('STORAGE.KEY.INVALID');
  }
  const rootDir = path.resolve(dir);
  const resolved = path.resolve(rootDir, cleanKey);
  if (!resolved.startsWith(`${rootDir}${path.sep}`)) {
    throw new Error('STORAGE.PATH.INVALID');
  }
  return resolved;
}

/** Auto-creates the target directory and atomically writes the buffer under a random UUID filename. */
export async function saveScopedFile(
  dir: string,
  buffer: Buffer,
  ext: DetectedUploadType['ext'],
): Promise<StoredFileMeta> {
  const storageKey = `${randomUUID()}.${ext}`;
  const target = resolveSafeStoragePath(dir, storageKey, ext === 'pdf');
  const tmpTarget = `${target}.${process.pid}.${randomUUID()}.tmp`;
  await mkdir(dir, { recursive: true, mode: 0o750 });
  await writeFile(tmpTarget, buffer, { mode: 0o640 });
  try {
    await rename(tmpTarget, target);
  } catch (err) {
    await unlink(tmpTarget).catch(() => undefined);
    throw err;
  }
  return { storageKey, sizeBytes: buffer.length };
}

/** Reads a file from primary scoped directory, falling back optionally to a legacy flat directory. */
export async function readScopedFile(
  dir: string,
  storageKey: string,
  options?: { readonly allowPdf?: boolean; readonly legacyFallbackDir?: string },
): Promise<Buffer> {
  const allowPdf = Boolean(options?.allowPdf);
  const primary = resolveSafeStoragePath(dir, storageKey, allowPdf);
  try {
    return await readFile(primary);
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === 'ENOENT' && options?.legacyFallbackDir) {
      const legacy = resolveSafeStoragePath(options.legacyFallbackDir, storageKey, allowPdf);
      return readFile(legacy);
    }
    throw err;
  }
}

/** Best-effort deletion from primary scoped directory (and optional legacy flat directory). */
export async function deleteScopedFileQuietly(
  dir: string,
  storageKey: string,
  options?: { readonly allowPdf?: boolean; readonly legacyFallbackDir?: string },
): Promise<void> {
  const allowPdf = Boolean(options?.allowPdf);
  try {
    await unlink(resolveSafeStoragePath(dir, storageKey, allowPdf));
  } catch {
    // Missing or already removed
  }
  if (options?.legacyFallbackDir) {
    try {
      await unlink(resolveSafeStoragePath(options.legacyFallbackDir, storageKey, allowPdf));
    } catch {
      // Missing or already removed
    }
  }
}
