// RESPONSIBILITY: Atomic local-disk persistence, magic-byte check, audit, and cleanup for Superadmin personal avatars.
// FLOW: SuperadminLibrariesProfileConfigurationAvatarController -> avatar.helper.ts -> core-local-file-storage (platform/avatars/) + PostgreSQL

import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { DataSource } from 'typeorm';

import {
  deleteScopedFileQuietly,
  detectAllowedFileMagic,
  readScopedFile,
  resolvePlatformStorageDir,
  saveScopedFile,
} from '@/core/storage/core-local-file-storage.service.js';
import { extractReturningRows } from '@/backend-superadmin/superadmin-core/superadmin-utils/normalize-pg-rows.js';

import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-constants.js';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-events.constants.js';
import {
  appendProfileAuditAndOutbox,
  assertProfileDataSource,
  mapProfilePgError,
  normalizeAuditMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-repositories/superadmin-libraries-profile-configuration-helpers.js';
import type { ProfileWriteActorMeta } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';

export interface UploadedAvatarFileLike {
  readonly originalname: string;
  readonly mimetype: string;
  readonly size: number;
  readonly buffer: Buffer;
}

const MAX_BYTES = SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.MAX_AVATAR_BYTES;
const CODES = SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES;

export async function saveOwnAvatar(
  dataSource: DataSource,
  actorId: string,
  file: UploadedAvatarFileLike | undefined,
  meta?: ProfileWriteActorMeta,
): Promise<{ hasAvatar: true; mimeType: string; sizeBytes: number; revision: number }> {
  const ds = assertProfileDataSource(dataSource);
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new BadRequestException(CODES.AVATAR_INVALID);
  }
  if (file.buffer.length > MAX_BYTES || file.size > MAX_BYTES) {
    throw new BadRequestException(CODES.AVATAR_INVALID);
  }
  const detected = detectAllowedFileMagic(file.buffer, false);
  if (!detected) {
    throw new BadRequestException(CODES.AVATAR_INVALID);
  }

  const avatarDir = resolvePlatformStorageDir('avatars');
  const stored = await saveScopedFile(avatarDir, file.buffer, detected.ext);
  const auditMeta = normalizeAuditMeta(meta);
  try {
    const result = await ds.transaction(async (tx) => {
      const existing = (await tx.query(
        `SELECT avatar_storage_key, revision FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`,
        [actorId],
      )) as Array<{ avatar_storage_key: string | null; revision: number }>;
      if (existing.length === 0) throw new NotFoundException(CODES.NOT_FOUND);
      const rows = extractReturningRows<{ revision: number }>(
        await tx.query(
          `UPDATE public.users
           SET avatar_storage_key = $2, avatar_mime = $3, avatar_size_bytes = $4, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL
           RETURNING revision`,
          [actorId, stored.storageKey, detected.mime, stored.sizeBytes],
        ),
      );
      if (rows.length === 0) throw new NotFoundException(CODES.NOT_FOUND);
      await appendProfileAuditAndOutbox(tx, {
        actorId,
        eventType: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS.AVATAR_UPDATED,
        auditMeta,
        oldRevision: existing[0].revision,
        newRevision: rows[0].revision,
        resourceType: 'PROFILE_AVATAR',
        resourceId: actorId,
      });
      return { previousKey: existing[0].avatar_storage_key, revision: rows[0].revision };
    });
    if (result.previousKey) await deleteScopedFileQuietly(avatarDir, result.previousKey);
    return { hasAvatar: true, mimeType: detected.mime, sizeBytes: stored.sizeBytes, revision: result.revision };
  } catch (error) {
    await deleteScopedFileQuietly(avatarDir, stored.storageKey);
    mapProfilePgError(error);
  }
}

export async function readOwnAvatar(
  dataSource: DataSource,
  actorId: string,
): Promise<{ buffer: Buffer; mimeType: string }> {
  const ds = assertProfileDataSource(dataSource);
  try {
    const rows = (await ds.query(
      `SELECT avatar_storage_key, avatar_mime FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
      [actorId],
    )) as Array<{ avatar_storage_key: string | null; avatar_mime: string | null }>;
    const key = rows[0]?.avatar_storage_key;
    if (!key) throw new NotFoundException(CODES.AVATAR_NOT_FOUND);
    const buffer = await readScopedFile(resolvePlatformStorageDir('avatars'), key);
    return { buffer, mimeType: rows[0]?.avatar_mime || 'application/octet-stream' };
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === 'ENOENT') throw new NotFoundException(CODES.AVATAR_NOT_FOUND);
    mapProfilePgError(err);
  }
}

export async function removeOwnAvatar(
  dataSource: DataSource,
  actorId: string,
  meta?: ProfileWriteActorMeta,
): Promise<{ hasAvatar: false; revision: number }> {
  const ds = assertProfileDataSource(dataSource);
  const auditMeta = normalizeAuditMeta(meta);
  try {
    const result = await ds.transaction(async (tx) => {
      const existing = (await tx.query(
        `SELECT avatar_storage_key, revision FROM public.users WHERE id = $1::uuid AND deleted_at IS NULL FOR UPDATE`,
        [actorId],
      )) as Array<{ avatar_storage_key: string | null; revision: number }>;
      if (existing.length === 0) throw new NotFoundException(CODES.NOT_FOUND);
      const rows = extractReturningRows<{ revision: number }>(
        await tx.query(
          `UPDATE public.users
           SET avatar_storage_key = NULL, avatar_mime = NULL, avatar_size_bytes = NULL, revision = revision + 1, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1::uuid AND deleted_at IS NULL
           RETURNING revision`,
          [actorId],
        ),
      );
      if (rows.length === 0) throw new NotFoundException(CODES.NOT_FOUND);
      await appendProfileAuditAndOutbox(tx, {
        actorId,
        eventType: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_EVENTS.AVATAR_REMOVED,
        auditMeta,
        oldRevision: existing[0].revision,
        newRevision: rows[0].revision,
        resourceType: 'PROFILE_AVATAR',
        resourceId: actorId,
      });
      return { previousKey: existing[0].avatar_storage_key, revision: rows[0].revision };
    });
    if (result.previousKey) await deleteScopedFileQuietly(resolvePlatformStorageDir('avatars'), result.previousKey);
    return { hasAvatar: false, revision: result.revision };
  } catch (error) {
    mapProfilePgError(error);
  }
}
