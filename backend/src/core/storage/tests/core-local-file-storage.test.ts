// RESPONSIBILITY: Unit tests for core local file storage (auto-create folders, UUID isolation, magic bytes, traversal, fallback).
// FLOW: node --test -> core-local-file-storage.test.ts

import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  deleteScopedFileQuietly,
  detectAllowedFileMagic,
  readScopedFile,
  resolveLibraryStorageDir,
  resolvePlatformStorageDir,
  resolveSafeStoragePath,
  saveScopedFile,
} from '@/core/storage/core-local-file-storage.service.js';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const LIB_ID = '55555555-5555-4555-8555-555555555501';

test('auto-creates platform & per-library directories, validates magic bytes, blocks traversal, and supports legacy fallback', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'libos-storage-'));
  try {
    const avatarDir = resolvePlatformStorageDir('avatars', root);
    const libPhotoDir = resolveLibraryStorageDir(LIB_ID, 'members/photos', root);
    assert.match(avatarDir, /platform[\\/]avatars$/);
    assert.match(libPhotoDir, /libraries[\\/]55555555-5555-4555-8555-555555555501[\\/]members[\\/]photos$/);

    // Rejects invalid libraryId and path traversal
    assert.throws(() => resolveLibraryStorageDir('../etc', 'members/photos', root), /LIBRARY_ID\.INVALID/);
    assert.throws(() => resolveSafeStoragePath(avatarDir, '../secret.png'), /KEY\.INVALID/);
    assert.throws(() => resolveSafeStoragePath(avatarDir, 'shell.php.png'), /KEY\.INVALID/);

    // Magic-byte verification
    assert.deepEqual(detectAllowedFileMagic(PNG_MAGIC), { mime: 'image/png', ext: 'png' });
    assert.equal(detectAllowedFileMagic(Buffer.from('MZ fake exe')), null);
    assert.equal(detectAllowedFileMagic(Buffer.from('%PDF-1.4'), false), null);
    assert.deepEqual(detectAllowedFileMagic(Buffer.from('%PDF-1.4'), true), { mime: 'application/pdf', ext: 'pdf' });

    // Save -> Read -> Delete round-trip
    const saved = await saveScopedFile(avatarDir, PNG_MAGIC, 'png');
    assert.equal(saved.sizeBytes, PNG_MAGIC.length);
    const readBack = await readScopedFile(avatarDir, saved.storageKey);
    assert.deepEqual(readBack, PNG_MAGIC);
    await deleteScopedFileQuietly(avatarDir, saved.storageKey);
    await assert.rejects(() => readScopedFile(avatarDir, saved.storageKey));

    // Legacy fallback read & cleanup
    const legacyDir = path.join(root, 'legacy-flat');
    const legacyKey = '11111111-1111-4111-8111-111111111111.png';
    const savedLegacy = await saveScopedFile(legacyDir, PNG_MAGIC, 'png');
    await writeFile(path.join(legacyDir, legacyKey), PNG_MAGIC);
    const fromFallback = await readScopedFile(libPhotoDir, legacyKey, { legacyFallbackDir: legacyDir });
    assert.deepEqual(fromFallback, PNG_MAGIC);
    await deleteScopedFileQuietly(libPhotoDir, savedLegacy.storageKey, { legacyFallbackDir: legacyDir });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
