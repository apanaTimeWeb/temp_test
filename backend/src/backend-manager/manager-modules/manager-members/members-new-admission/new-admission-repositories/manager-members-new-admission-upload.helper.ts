// RESPONSIBILITY: Safe private disk persistence & magic-byte validation for member admission photos & KYC docs.
// FLOW: ManagerMembersNewAdmissionService -> helper -> private uploads/member-{photos|documents} + PostgreSQL

import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';

import {
  ManagerNewAdmissionForbiddenException,
  ManagerNewAdmissionNotFoundException,
  ManagerNewAdmissionValidationException,
} from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-exceptions/manager-members-new-admission.exceptions.js';

import type { EntityManager } from 'typeorm';
import type { ManagerAdmissionActorContext } from '@/backend-manager/manager-modules/manager-members/members-new-admission/new-admission-types/manager-members-new-admission.types.js';

export const MAX_MEMBER_PHOTO_BYTES = 2 * 1024 * 1024;
export const MAX_MEMBER_DOC_BYTES = 5 * 1024 * 1024;

const PHOTO_ROOT = path.resolve(process.cwd(), 'uploads', 'member-photos');
const DOC_ROOT = path.resolve(process.cwd(), 'uploads', 'member-documents');

export interface UploadedAdmissionFileLike {
  readonly originalname: string;
  readonly mimetype: string;
  readonly size: number;
  readonly buffer: Buffer;
}

const IMAGE_MAGIC: ReadonlyArray<{ mime: string; ext: string; match: (buf: Buffer) => boolean }> = [
  {
    mime: 'image/png', ext: 'png',
    match: (b) => b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a,
  },
  { mime: 'image/jpeg', ext: 'jpg', match: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    mime: 'image/webp', ext: 'webp',
    match: (b) => b.length >= 12 && b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

const DOC_MAGIC: ReadonlyArray<{ mime: string; ext: string; match: (buf: Buffer) => boolean }> = [
  ...IMAGE_MAGIC,
  { mime: 'application/pdf', ext: 'pdf', match: (b) => b.length >= 5 && b.subarray(0, 5).toString('ascii') === '%PDF-' },
];

function sanitizeDisplayName(rawName: string): string {
  const base = path.basename(String(rawName || 'file')).replaceAll(/[\u0000-\u001f\u007f"\\/:*?<>|]/g, '_').replace(/\s+/g, ' ').trim();
  return (base || 'file').slice(0, 120);
}

function resolveSafePath(root: string, storageKey: string, allowedExtRe: RegExp): string {
  const cleanKey = path.basename(storageKey);
  if (!allowedExtRe.test(cleanKey)) {
    throw new ManagerNewAdmissionValidationException('Invalid file storage key');
  }
  const resolved = path.resolve(root, cleanKey);
  if (!resolved.startsWith(`${root}${path.sep}`)) {
    throw new ManagerNewAdmissionValidationException('Invalid file storage path');
  }
  return resolved;
}

async function assertScopedMember(manager: EntityManager, libraryId: string, memberId: string, actor: ManagerAdmissionActorContext) {
  const rows = (await manager.query(
    `SELECT id, branch_id, photo_storage_key, photo_mime, documents FROM public.admin_members
      WHERE library_id = $1::uuid AND id = $2::uuid AND deleted_at IS NULL LIMIT 1`,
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
  const detected = IMAGE_MAGIC.find((entry) => entry.match(file.buffer));
  if (!detected) {
    throw new ManagerNewAdmissionValidationException('Unsupported photo format. Only PNG, JPG, and WEBP are allowed.');
  }
  const member = await assertScopedMember(manager, libraryId, memberId, actor);
  const storageKey = `${randomUUID()}.${detected.ext}`;
  await mkdir(PHOTO_ROOT, { recursive: true });
  const target = resolveSafePath(PHOTO_ROOT, storageKey, /^[0-9a-f-]{36}\.(png|jpg|webp)$/i);
  await writeFile(target, file.buffer);
  try {
    await manager.query(
      `UPDATE public.admin_members
          SET photo_storage_key = $3, photo_mime = $4, photo_size_bytes = $5, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $6::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, storageKey, detected.mime, file.buffer.length, memberId],
    );
  } catch (err) {
    await unlink(target).catch(() => undefined);
    throw err;
  }
  if (member.photo_storage_key) {
    await unlink(resolveSafePath(PHOTO_ROOT, member.photo_storage_key, /^[0-9a-f-]{36}\.(png|jpg|webp)$/i)).catch(() => undefined);
  }
  return { memberId, storageKey, mimeType: detected.mime, sizeBytes: file.buffer.length };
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
  const detected = DOC_MAGIC.find((entry) => entry.match(file.buffer));
  if (!detected) {
    throw new ManagerNewAdmissionValidationException('Unsupported document format. Only PDF, PNG, JPG, and WEBP are allowed.');
  }
  const member = await assertScopedMember(manager, libraryId, memberId, actor);
  const storageKey = `${randomUUID()}.${detected.ext}`;
  await mkdir(DOC_ROOT, { recursive: true });
  const target = resolveSafePath(DOC_ROOT, storageKey, /^[0-9a-f-]{36}\.(png|jpg|webp|pdf)$/i);
  await writeFile(target, file.buffer);

  const docId = (meta.id?.trim() || `doc-${randomUUID().slice(0, 8)}`).slice(0, 64);
  const displayName = sanitizeDisplayName(file.originalname);
  const entry: Record<string, string | number> = {
    id: docId,
    type: (meta.type?.trim() || 'KYC Document').slice(0, 64),
    number: (meta.number?.trim() || '').slice(0, 64),
    fileName: displayName,
    storageKey,
    mimeType: detected.mime,
    sizeBytes: file.buffer.length,
    status: 'Verified',
    uploadDate: new Intl.DateTimeFormat('en-CA').format(new Date()),
  };
  const existing = Array.isArray(member.documents) ? member.documents : [];
  const nextDocs = [...existing.filter((d) => String((d as Record<string, unknown>)?.id ?? '') !== docId), entry].slice(0, 20);
  try {
    await manager.query(
      `UPDATE public.admin_members SET documents = $3::jsonb, revision = revision + 1, updated_at = NOW()
        WHERE library_id = $1::uuid AND branch_id = $2::uuid AND id = $4::uuid AND deleted_at IS NULL`,
      [libraryId, member.branch_id, JSON.stringify(nextDocs), memberId],
    );
  } catch (err) {
    await unlink(target).catch(() => undefined);
    throw err;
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
  const buf = await readFile(resolveSafePath(PHOTO_ROOT, member.photo_storage_key, /^[0-9a-f-]{36}\.(png|jpg|webp)$/i));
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
  const buf = await readFile(resolveSafePath(DOC_ROOT, storageKey, /^[0-9a-f-]{36}\.(png|jpg|webp|pdf)$/i));
  return {
    buffer: buf,
    mimeType: typeof match?.mimeType === 'string' ? match.mimeType : 'application/octet-stream',
    fileName: sanitizeDisplayName(typeof match?.fileName === 'string' ? match.fileName : storageKey),
  };
}
