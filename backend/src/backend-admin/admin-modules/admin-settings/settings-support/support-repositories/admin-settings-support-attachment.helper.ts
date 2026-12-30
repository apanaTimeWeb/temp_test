// RESPONSIBILITY: Safe private per-library disk storage and magic-byte validation for admin support ticket attachments (no SVG).
// FLOW: AdminSettingsSupportService -> helper -> CoreLocalFileStorage (libraries/{libraryId}/support)

import path from 'node:path';

import {
  deleteScopedFileQuietly,
  detectAllowedFileMagic,
  readScopedFile,
  resolveLibraryStorageDir,
  resolveUploadRoot,
  saveScopedFile,
} from '@/core/storage/core-local-file-storage.service.js';
import { assertCoreLibraryStorageQuota } from '@/core/storage/core-storage-quota.helper.js';
import { AdminSettingsSupportValidationException } from '@/backend-admin/admin-modules/admin-settings/settings-support/support-exceptions/admin-settings-support.exceptions.js';

import type { EntityManager } from 'typeorm';

export const MAX_ADMIN_SUPPORT_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const LEGACY_SUPPORT_UPLOAD_ROOT = path.resolve(resolveUploadRoot(), 'support-attachments');

export interface UploadedAdminSupportFileLike {
  readonly originalname: string;
  readonly mimetype: string;
  readonly size: number;
  readonly buffer: Buffer;
}

export interface ValidatedAdminSupportAttachment {
  readonly storageKey: string;
  readonly displayName: string;
  readonly mimeType: string;
  readonly sizeBytes: number;
}

export function sanitizeAdminAttachmentName(rawName: string): string {
  const base = path.basename(String(rawName || 'attachment'))
    .replaceAll(/[\u0000-\u001f\u007f"\\/:*?<>|]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  return (base || 'attachment').slice(0, 120);
}

export async function saveValidatedAdminSupportAttachment(
  libraryId: string,
  file: UploadedAdminSupportFileLike | undefined,
  manager?: Pick<EntityManager, 'query'>,
): Promise<ValidatedAdminSupportAttachment> {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new AdminSettingsSupportValidationException('Attachment file is empty or missing');
  }
  if (file.buffer.length > MAX_ADMIN_SUPPORT_ATTACHMENT_BYTES || file.size > MAX_ADMIN_SUPPORT_ATTACHMENT_BYTES) {
    throw new AdminSettingsSupportValidationException('Attachment exceeds maximum size of 5 MB');
  }
  const detected = detectAllowedFileMagic(file.buffer, true);
  if (!detected) {
    throw new AdminSettingsSupportValidationException('Unsupported file format. Only PNG, JPG, WEBP, and PDF files are allowed.');
  }
  if (manager) {
    await assertCoreLibraryStorageQuota(manager, libraryId, file.buffer.length);
  }
  const stored = await saveScopedFile(resolveLibraryStorageDir(libraryId, 'support'), file.buffer, detected.ext);
  return {
    storageKey: stored.storageKey,
    displayName: sanitizeAdminAttachmentName(file.originalname),
    mimeType: detected.mime,
    sizeBytes: stored.sizeBytes,
  };
}

export async function readAdminSupportAttachmentBuffer(libraryId: string, storageKey: string): Promise<Buffer> {
  return readScopedFile(resolveLibraryStorageDir(libraryId, 'support'), storageKey, {
    allowPdf: true,
    legacyFallbackDir: LEGACY_SUPPORT_UPLOAD_ROOT,
  });
}

export async function deleteAdminSupportAttachmentQuietly(libraryId: string, storageKey: string): Promise<void> {
  await deleteScopedFileQuietly(resolveLibraryStorageDir(libraryId, 'support'), storageKey, {
    allowPdf: true,
    legacyFallbackDir: LEGACY_SUPPORT_UPLOAD_ROOT,
  });
}
