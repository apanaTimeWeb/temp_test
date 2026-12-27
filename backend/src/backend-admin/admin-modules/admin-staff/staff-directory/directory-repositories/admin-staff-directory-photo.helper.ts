// RESPONSIBILITY: Safe private staff photo validation, local disk persistence, and streaming helper reusing core-local-file-storage.
// FLOW: AdminStaffDirectoryCommandController / QueryController -> helper -> uploads/libraries/<libraryId>/staff/photos/ + admin_staff

import {
  deleteScopedFileQuietly,
  detectAllowedFileMagic,
  readScopedFile,
  resolveLibraryStorageDir,
  saveScopedFile,
} from '@/core/storage/core-local-file-storage.service.js';
import {
  AdminStaffDirectoryNotFoundException,
  AdminStaffDirectoryValidationException,
} from '@/backend-admin/admin-modules/admin-staff/staff-directory/directory-exceptions/admin-staff-directory.exceptions.js';

import type { EntityManager } from 'typeorm';

export const MAX_ADMIN_STAFF_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

export interface UploadedStaffPhotoLike {
  readonly buffer?: Buffer;
  readonly size?: number;
  readonly mimetype?: string;
}

export async function saveAdminStaffPhoto(
  manager: EntityManager,
  libraryId: string,
  staffId: string,
  file: UploadedStaffPhotoLike | undefined,
  branchId?: string,
): Promise<{ hasPhoto: boolean; photoUrl: string; mimeType: string; sizeBytes: number }> {
  if (!file?.buffer || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new AdminStaffDirectoryValidationException('Image file (PNG, JPG, or WEBP) is required.');
  }
  if (file.buffer.length > MAX_ADMIN_STAFF_PHOTO_BYTES) {
    throw new AdminStaffDirectoryValidationException('Profile photo must be 2 MB or smaller.');
  }
  const detected = detectAllowedFileMagic(file.buffer, false);
  if (!detected || detected.ext === 'pdf') {
    throw new AdminStaffDirectoryValidationException('Only valid PNG, JPG, or WEBP image files are allowed.');
  }
  const existing = (await manager.query(
    `SELECT id::text AS id, photo_storage_key
       FROM public.admin_staff
      WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
      FOR UPDATE`,
    [libraryId, staffId, branchId ?? null],
  )) as Array<{ id: string; photo_storage_key: string | null }>;
  if (existing.length === 0) {
    throw new AdminStaffDirectoryNotFoundException();
  }
  const dir = resolveLibraryStorageDir(libraryId, 'staff/photos');
  const saved = await saveScopedFile(dir, file.buffer, detected.ext);
  try {
    await manager.query(
      `UPDATE public.admin_staff
          SET photo_storage_key = $3, photo_mime = $4, updated_at = NOW(), revision = revision + 1
        WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL`,
      [libraryId, staffId, saved.storageKey, detected.mime],
    );
  } catch (err) {
    await deleteScopedFileQuietly(dir, saved.storageKey);
    throw err;
  }
  if (existing[0]?.photo_storage_key) {
    await deleteScopedFileQuietly(dir, existing[0].photo_storage_key);
  }
  return {
    hasPhoto: true,
    photoUrl: `/api/v1/admin/staff_users/${encodeURIComponent(staffId)}/photo`,
    mimeType: detected.mime,
    sizeBytes: saved.sizeBytes,
  };
}

export async function readAdminStaffPhoto(
  manager: EntityManager,
  libraryId: string,
  staffId: string,
  branchId?: string,
): Promise<{ buffer: Buffer; mimeType: string }> {
  const rows = (await manager.query(
    `SELECT photo_storage_key, photo_mime
       FROM public.admin_staff
      WHERE library_id = $1::uuid AND id = $2::uuid AND ($3::uuid IS NULL OR branch_id = $3::uuid) AND deleted_at IS NULL
      LIMIT 1`,
    [libraryId, staffId, branchId ?? null],
  )) as Array<{ photo_storage_key: string | null; photo_mime: string | null }>;
  const key = rows[0]?.photo_storage_key;
  if (!rows.length || !key) {
    throw new AdminStaffDirectoryNotFoundException('Staff profile photo not found');
  }
  const dir = resolveLibraryStorageDir(libraryId, 'staff/photos');
  try {
    const buffer = await readScopedFile(dir, key, { allowPdf: false });
    return { buffer, mimeType: rows[0]?.photo_mime || 'image/png' };
  } catch {
    throw new AdminStaffDirectoryNotFoundException('Staff profile photo file unavailable');
  }
}
