// RESPONSIBILITY: Safe private per-library disk persistence & magic-byte validation for member admission photos & KYC docs.
// FLOW: ManagerMembersNewAdmissionService -> helper -> CoreLocalFileStorage (libraries/{libraryId}/members/{photos|kyc}) + PostgreSQL

import { randomUUID } from 'node:crypto';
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
import {
  ManagerNewAdmissionForbiddenException,
  ManagerNewAdmissionNotFoundException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';
import { MANAGER_NEW_ADMISSION_EVENTS } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-constants/manager-members-new-admission.constants.js';
import { recordAdmissionAuditAndOutbox } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-repositories/manager-members-new-admission-audit.helper.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAdmissionActorContext } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

export const MAX_MEMBER_PHOTO_BYTES = 2 * 1024 * 1024;
export const MAX_MEMBER_DOC_BYTES = 5 * 1024 * 1024;

const LEGACY_PHOTO_ROOT = path.resolve(resolveUploadRoot(), 'member-photos');
const LEGACY_DOC_ROOT = path.resolve(resolveUploadRoot(), 'member-documents');

export interface UploadedAdmissionFileLike {
  readonly originalname: string;
  readonly mimetype: string;
  readonly size: number;
  readonly buffer: Buffer;
}

function sanitizeDisplayName(rawName: string): string {
  const base = path.basename(String(rawName || 'file')).replaceAll(/[\u0000-\u001f\u007f"\\/:*?<>|]/g, '_').replace(/\s+/g, ' ').trim();
  return (base || 'file').slice(0, 120);
}

async function resolveTenantDate(manager: EntityManager, libraryId: string): Promise<string> {
  const rows = (await manager.query(
    `SELECT to_char(NOW() AT TIME ZONE COALESCE(NULLIF(BTRIM(timezone), ''), 'Asia/Kolkata'), 'YYYY-MM-DD') AS "businessDate"
       FROM public.libraries WHERE id = $1::uuid AND deleted_at IS NULL LIMIT 1`,
    [libraryId],
  )) as Array<{ businessDate?: string }>;
  const raw = rows[0]?.businessDate;
  return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? raw
    : new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

async function assertScopedMember(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerAdmissionActorContext, forUpdate = false) {
  const rows = (await manager.query(
    `SELECT id, branch_id, photo_storage_key, photo_mime, documents FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1${forUpdate ? ' FOR UPDATE' : ''}`,
    [libraryId, memberId],
  )) as Array<{ id: string; branch_id: string; photo_storage_key: string | null; photo_mime: string | null; documents: unknown }>;
  const row = rows[0];
  if (!row) throw new ManagerNewAdmissionNotFoundException('Member not found');
  if (actor.actorBranchId && row.branch_id !== actor.actorBranchId) {
    throw new ManagerNewAdmissionForbiddenException('Cross-branch access denied');
  }
  return row;
}

export async function saveMemberPhotoTx(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  file: UploadedAdmissionFileLike | undefined,
  actor: ManagerAdmissionActorContext,
): Promise<{ memberId: string; storageKey: string; mimeType: string; sizeBytes: number }> {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new ManagerNewAdmissionValidationException('Photo file is empty or missing');
  }
  if (file.buffer.length > MAX_MEMBER_PHOTO_BYTES || file.size > MAX_MEMBER_PHOTO_BYTES) {
    throw new ManagerNewAdmissionValidationException('Photo exceeds maximum size of 2 MB');
  }
  const detected = detectAllowedFileMagic(file.buffer, false);
  if (!detected) {
    throw new ManagerNewAdmissionValidationException('Unsupported photo format. Only PNG, JPG, and WEBP are allowed.');
  }
  const member = await assertScopedMember(manager, libraryId, memberId, actor, true);
  await assertCoreLibraryStorageQuota(manager, libraryId, file.buffer.length);
  const photoDir = resolveLibraryStorageDir(libraryId, 'members/photos');
  const stored = await saveScopedFile(photoDir, file.buffer, detected.ext);
  try {
    await manager.query(
      `UPDATE public.admin_members
          SET photo_storage_key = $3, photo_mime = $4, photo_size_bytes = $5, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, stored.storageKey, detected.mime, stored.sizeBytes, memberId],
    );
    await recordAdmissionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: memberId, operation: 'MEMBER_PHOTO_UPLOADED', detail: 'Member photo uploaded',
      newValue: { branchId: member.branch_id, mimeType: detected.mime, sizeBytes: stored.sizeBytes },
      outboxEvents: [{ eventType: MANAGER_NEW_ADMISSION_EVENTS.PHOTO_UPLOADED, aggregateId: memberId, payload: { memberId, branchId: member.branch_id, mimeType: detected.mime, sizeBytes: stored.sizeBytes } }],
    });
  } catch (err) {
    await deleteScopedFileQuietly(photoDir, stored.storageKey);
    throw err;
  }
  if (member.photo_storage_key) {
    await deleteScopedFileQuietly(photoDir, member.photo_storage_key, { legacyFallbackDir: LEGACY_PHOTO_ROOT });
  }
  return { memberId, storageKey: stored.storageKey, mimeType: detected.mime, sizeBytes: stored.sizeBytes };
}

export async function saveMemberDocumentTx(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  file: UploadedAdmissionFileLike | undefined,
  meta: { readonly id?: string; readonly type?: string; readonly number?: string },
  actor: ManagerAdmissionActorContext,
): Promise<{ memberId: string; document: Record<string, string | number> }> {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    throw new ManagerNewAdmissionValidationException('KYC document file is empty or missing');
  }
  if (file.buffer.length > MAX_MEMBER_DOC_BYTES || file.size > MAX_MEMBER_DOC_BYTES) {
    throw new ManagerNewAdmissionValidationException('KYC document exceeds maximum size of 5 MB');
  }
  const detected = detectAllowedFileMagic(file.buffer, true);
  if (!detected) {
    throw new ManagerNewAdmissionValidationException('Unsupported document format. Only PDF, PNG, JPG, and WEBP are allowed.');
  }
  const member = await assertScopedMember(manager, libraryId, memberId, actor, true);
  const docId = (meta.id?.trim() || `doc-${randomUUID().slice(0, 8)}`).slice(0, 64);
  if (!/^[a-zA-Z0-9._-]+$/.test(docId)) {
    throw new ManagerNewAdmissionValidationException('Invalid document identifier format');
  }
  const existing = Array.isArray(member.documents) ? member.documents : [];
  const replaced = existing.find((d) => String((d as Record<string, unknown>)?.id ?? '') === docId) as Record<string, unknown> | undefined;
  const oldStorageKey = typeof replaced?.storageKey === 'string' ? replaced.storageKey : null;
  const filtered = existing.filter((d) => String((d as Record<string, unknown>)?.id ?? '') !== docId);
  if (filtered.length >= 20) {
    throw new ManagerNewAdmissionValidationException('Maximum 20 KYC documents allowed per member.');
  }
  await assertCoreLibraryStorageQuota(manager, libraryId, file.buffer.length);
  const docDir = resolveLibraryStorageDir(libraryId, 'members/kyc');
  const stored = await saveScopedFile(docDir, file.buffer, detected.ext);
  const displayName = sanitizeDisplayName(file.originalname);
  const uploadDate = await resolveTenantDate(manager, libraryId);
  const entry: Record<string, string | number> = {
    id: docId,
    type: (meta.type?.trim() || 'KYC Document').slice(0, 64),
    number: (meta.number?.trim() || '').slice(0, 64),
    fileName: displayName,
    storageKey: stored.storageKey,
    mimeType: detected.mime,
    sizeBytes: stored.sizeBytes,
    status: 'Pending',
    uploadDate,
  };
  const nextDocs = [...filtered, entry];
  try {
    await manager.query(
      `UPDATE public.admin_members SET documents = $3::jsonb, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, JSON.stringify(nextDocs), memberId],
    );
    await recordAdmissionAuditAndOutbox(manager, {
      actor, libraryId, resourceId: memberId, operation: 'MEMBER_DOCUMENT_UPLOADED', detail: 'Member KYC document uploaded',
      newValue: { branchId: member.branch_id, docId, type: entry.type, status: 'Pending', sizeBytes: stored.sizeBytes },
      outboxEvents: [{ eventType: MANAGER_NEW_ADMISSION_EVENTS.DOCUMENT_UPLOADED, aggregateId: memberId, payload: { memberId, branchId: member.branch_id, docId, docType: entry.type, sizeBytes: stored.sizeBytes } }],
    });
  } catch (err) {
    await deleteScopedFileQuietly(docDir, stored.storageKey, { allowPdf: true });
    throw err;
  }
  if (oldStorageKey && oldStorageKey !== stored.storageKey) {
    await deleteScopedFileQuietly(docDir, oldStorageKey, { allowPdf: true, legacyFallbackDir: LEGACY_DOC_ROOT });
  }
  return { memberId, document: entry };
}

export async function readMemberPhotoFile(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  actor: ManagerAdmissionActorContext,
): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
  const member = await assertScopedMember(manager, libraryId, memberId, actor);
  if (!member.photo_storage_key) throw new ManagerNewAdmissionNotFoundException('Member photo not found');
  const buf = await readScopedFile(resolveLibraryStorageDir(libraryId, 'members/photos'), member.photo_storage_key, {
    legacyFallbackDir: LEGACY_PHOTO_ROOT,
  });
  return { buffer: buf, mimeType: member.photo_mime || 'application/octet-stream', fileName: member.photo_storage_key };
}

export async function readMemberDocumentFile(
  manager: EntityManager,
  libraryId: string,
  memberId: string,
  docId: string,
  actor: ManagerAdmissionActorContext,
): Promise<{ buffer: Buffer; mimeType: string; fileName: string }> {
  const member = await assertScopedMember(manager, libraryId, memberId, actor);
  const docs = Array.isArray(member.documents) ? (member.documents as Array<Record<string, unknown>>) : [];
  const match = docs.find((d) => String(d?.id ?? '') === docId);
  const storageKey = typeof match?.storageKey === 'string' ? match.storageKey : '';
  if (!storageKey) throw new ManagerNewAdmissionNotFoundException('KYC document file not found');
  const buf = await readScopedFile(resolveLibraryStorageDir(libraryId, 'members/kyc'), storageKey, {
    allowPdf: true,
    legacyFallbackDir: LEGACY_DOC_ROOT,
  });
  return {
    buffer: buf,
    mimeType: typeof match?.mimeType === 'string' ? match.mimeType : 'application/octet-stream',
    fileName: sanitizeDisplayName(typeof match?.fileName === 'string' ? match.fileName : storageKey),
  };
}
